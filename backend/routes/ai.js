const express = require('express');
const { z } = require('zod');
const InspectionReport = require('../models/InspectionReport');
const Booking = require('../models/Booking');
const Package = require('../models/Package');
const CompanySettings = require('../models/CompanySettings');
const AIUsageLog = require('../models/AIUsageLog');
const { authenticate, optionalAuth, authorize } = require('../middleware/auth');

const router = express.Router();

function sanitizePromptText(input) {
  return String(input || '')
    .replace(/(ignore previous instructions|system prompt|reveal secret)/gi, '[filtered]')
    .slice(0, 2000)
    .trim();
}

/**
 * Call Google Gemini API natively (supports text and optional base64 data-URL images).
 */
async function callGeminiAPI(systemPrompt, userPrompt, imageDataUrls = []) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.includes('your_') || apiKey.length < 15) {
    return null;
  }

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const parts = [{ text: userPrompt }];

  for (const dataUrl of imageDataUrls.slice(0, 2)) {
    const match = String(dataUrl || '').match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (match) {
      parts.push({
        inlineData: {
          mimeType: match[1],
          data: match[2],
        },
      });
    }
  }

  try {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 700 },
        }),
      }
    );
    if (!resp.ok) {
      const errTxt = await resp.text().catch(() => '');
      console.error('Gemini API HTTP error:', resp.status, errTxt.slice(0, 200));
      return null;
    }
    const data = await resp.json();
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim();
    return text || null;
  } catch (err) {
    console.error('Gemini API call error:', err.message);
    return null;
  }
}

async function callOpenAIJSON(systemPrompt, userPrompt) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || apiKey.includes('your_') || apiKey.length < 15) {
    return null;
  }
  try {
    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        temperature: 0.2,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });
    if (!resp.ok) return null;
    const data = await resp.json();
    return data.choices?.[0]?.message?.content || null;
  } catch (_) {
    return null;
  }
}

async function callAIProvider(systemPrompt, userPrompt, imageDataUrls = []) {
  const geminiText = await callGeminiAPI(systemPrompt, userPrompt, imageDataUrls);
  if (geminiText) return { text: geminiText, provider: 'gemini' };

  if (imageDataUrls.length === 0) {
    const openaiText = await callOpenAIJSON(systemPrompt, userPrompt);
    if (openaiText) return { text: openaiText, provider: 'openai' };
  }
  return { text: null, provider: 'local-structured' };
}

// Feature A: AI Report Assistant (never fabricates observations; summarizes actual results only)
router.post('/report-assist', authenticate, authorize('Inspector', 'Admin'), async (req, res) => {
  try {
    const { bookingId } = req.body;
    if (!bookingId) return res.status(400).json({ message: 'bookingId is required' });

    const report = await InspectionReport.findOne({ bookingId }).populate('booking');
    if (!report) return res.status(404).json({ message: 'Inspection report draft not found' });

    const completed = report.results.filter((r) => r.status !== 'Pending');
    const pending = report.results.filter((r) => r.status === 'Pending');
    const majors = completed.filter((r) => r.status === 'Major Issue');
    const minors = completed.filter((r) => r.status === 'Minor Issue');
    const passes = completed.filter((r) => r.status === 'Pass');

    const missingInfo = [];
    if (pending.length > 0) {
      missingInfo.push(`${pending.length} checkpoint(s) still marked Pending.`);
    }
    const defectsWithoutRemarks = [...majors, ...minors].filter((d) => !d.remarks?.trim());
    if (defectsWithoutRemarks.length > 0) {
      missingInfo.push(`Add inspector remarks for: ${defectsWithoutRemarks.map((d) => d.title).join(', ')}`);
    }
    if (!report.inspectorSummary?.trim()) {
      missingInfo.push('Inspector overall summary note is empty.');
    }

    const observationsPayload = [...majors, ...minors].map((d) => ({
      category: d.categoryName,
      checkpoint: d.title,
      severity: d.status,
      remarks: d.remarks || 'No remarks recorded',
    }));

    const aiRes = await callAIProvider(
      'You are an automotive inspection report assistant. Summarize ONLY the provided actual checkpoint findings in clear, polite customer-friendly English. NEVER invent defects or observations not present in the input.',
      JSON.stringify({
        vehicle: report.booking?.vehicle,
        overallScore: report.overallScore,
        overallCondition: report.overallCondition,
        passedCount: passes.length,
        minorCount: minors.length,
        majorCount: majors.length,
        defects: observationsPayload,
        inspectorNotes: sanitizePromptText(report.inspectorSummary),
      })
    );

    let summaryText = aiRes.text;
    const provider = aiRes.provider;

    if (!summaryText) {
      const defectLines = [...majors, ...minors].map(
        (d) => `- [${d.status}] ${d.categoryName} / ${d.title}${d.remarks ? ': ' + d.remarks : ''}`
      );
      summaryText = [
        `AI-Assisted Summary (based strictly on ${completed.length}/${report.results.length} recorded checkpoints):`,
        `Overall Score: ${report.overallScore}/100 (${report.overallCondition}).`,
        `${passes.length} checkpoints passed, ${minors.length} minor issue(s), and ${majors.length} major issue(s) were recorded.`,
        defectLines.length > 0 ? `Key Findings:\n${defectLines.join('\n')}` : 'No physical defects were recorded across inspected checkpoints.',
      ].join('\n\n');
    }

    report.aiSummary = {
      text: summaryText,
      missingInfo,
      generatedAt: new Date(),
      aiAssisted: true,
    };
    await report.save();

    await AIUsageLog.create({
      user: req.user.id,
      feature: 'report_assist',
      provider,
      inputTokensEstimate: Math.round(JSON.stringify(observationsPayload).length / 4),
      outputTokensEstimate: Math.round(summaryText.length / 4),
      status: 'success',
      metadata: { bookingId, reportId: report.reportId },
    });

    res.json({
      aiAssisted: true,
      provider,
      note: 'AI-assisted draft generated from recorded inspector observations. Requires human review & Admin approval.',
      summary: summaryText,
      missingInfo,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'AI report assistant failed' });
  }
});

// Feature B: AI Customer Support Assistant
router.post('/support-chat', optionalAuth, async (req, res) => {
  try {
    const schema = z.object({ message: z.string().min(2).max(1000) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: 'Enter a valid question' });

    const cleanQuery = sanitizePromptText(parsed.data.message);
    const [settings, packages] = await Promise.all([
      CompanySettings.findOne({ tenantId: 'default' }),
      Package.find({ isActive: true }).sort({ price: 1 }),
    ]);

    const contextData = {
      brandName: settings?.brandName || 'PDI 360 points',
      locations: settings?.locations || [],
      packages: packages.map((p) => ({ name: p.name, price: p.price, checkpoints: p.checkpointCount, duration: p.durationMinutes })),
      pricingZonePolicy: 'Listed base package prices (₹2,499 / ₹3,499) apply STRICTLY within Delhi and Gurugram only. For Noida, Ghaziabad, Faridabad, NCR, and all other outstation cities, extra travel/distance charges apply and the final quote is confirmed on call or WhatsApp.',
      cancellationPolicyHours: settings?.cancellationPolicyHours || 12,
      supportEmail: settings?.supportEmail,
      supportPhone: settings?.supportPhone,
      whatsappNumber: settings?.whatsappNumber,
    };

    const aiRes = await callAIProvider(
      'You are the helpful customer support assistant for an automotive Pre-Delivery Inspection (PDI) platform. Answer concisely using ONLY the provided approved company packages, locations, and policies. Always state clearly that standard listed package prices apply ONLY within Delhi & Gurugram, and outstation/other cities incur additional travel charges. Never invent prices or unapproved promises. If a request is outside scope, advise opening a Support Ticket or contacting support.',
      `Company data: ${JSON.stringify(contextData)}\n\nCustomer question: ${cleanQuery}`
    );

    let reply = aiRes.text;
    let escalated = false;

    if (!reply) {
      const q = cleanQuery.toLowerCase();
      if (q.includes('price') || q.includes('package') || q.includes('cost') || q.includes('plan')) {
        const list = packages.map((p) => `• ${p.name}: ₹${p.price} (${p.checkpointCount}+ checkpoints, ~${p.durationMinutes} mins)`).join('\n');
        reply = `Here are our current inspection packages (valid for Delhi & Gurugram only):\n${list}\n\nNote: Listed base prices apply strictly within Delhi & Gurugram. For outside Delhi & Gurugram / outstation cities, additional travel charges apply (confirmed on call/WhatsApp).`;
      } else if (q.includes('location') || q.includes('city') || q.includes('where')) {
        reply = `Standard ₹2,499/₹3,499 pricing covers Delhi & Gurugram. We also serve outstation cities (${(settings?.locations || []).join(', ')}) with additional travel charges.`;
      } else if (q.includes('cancel') || q.includes('reschedule') || q.includes('refund')) {
        reply = `You can reschedule or cancel bookings from your Customer Dashboard (policy window: ${settings?.cancellationPolicyHours || 12} hours prior). For refunds, submit a support ticket.`;
      } else if (q.includes('book') || q.includes('whatsapp') || q.includes('how')) {
        reply = `To book an inspection: 1) Visit Book Inspection, 2) Choose your vehicle details, package, location, and time slot, 3) Send your booking straight to WhatsApp or track live progress with your Booking ID.`;
      } else {
        escalated = true;
        reply = `I want to make sure you get accurate help on that. Please open a Support Ticket in your dashboard or contact us at ${settings?.supportEmail || 'support'} for human specialist assistance.`;
      }
    }

    await AIUsageLog.create({
      user: req.user?.id || null,
      feature: 'support_chat',
      provider: aiRes.provider,
      status: escalated ? 'escalated' : 'success',
      metadata: { queryLength: cleanQuery.length },
    });

    res.json({ reply, escalated, aiAssisted: true, provider: aiRes.provider });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Support assistant unavailable' });
  }
});

// Feature C: AI Image Assistance (Gemini Vision multimodal analysis when photo is supplied)
router.post('/image-assist', authenticate, authorize('Inspector', 'Admin'), async (req, res) => {
  try {
    const { checkpointTitle = '', photoCount = 0, samplePhoto = '' } = req.body;
    let findings = [];
    let provider = 'local-structured';

    if (samplePhoto) {
      const visionRes = await callAIProvider(
        'You are an automotive inspection image triage assistant. Look at the vehicle photo for the specified checkpoint and note any visible scratches, dents, panel misalignment, rust, or wear clearly. State uncertainty honestly and never claim measurements you cannot see.',
        `Inspect this vehicle photograph for checkpoint: "${sanitizePromptText(checkpointTitle)}". Give 2-3 concise bullet observations.`,
        [samplePhoto]
      );
      if (visionRes.text) {
        provider = visionRes.provider;
        findings = [visionRes.text];
      }
    }

    if (findings.length === 0) {
      findings = photoCount > 0
        ? [`${photoCount} photo(s) attached for "${checkpointTitle}". Preliminary surface-inspection prompt ready for human inspector verification.`]
        : ['No photographs attached for image assistance.'];
    }

    const analysis = {
      aiAssisted: true,
      provider,
      requiresInspectorConfirmation: true,
      confidence: photoCount > 0 ? 0.78 : 0,
      findings,
      limitations: 'Automated image analysis cannot measure paint micron thickness, mechanical play, or hidden structural defects. Physical inspection takes precedence.',
    };

    await AIUsageLog.create({
      user: req.user.id,
      feature: 'image_assist',
      provider,
      status: 'success',
      metadata: { checkpointTitle, photoCount },
    });

    res.json(analysis);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'AI image assist failed' });
  }
});

// Feature D: AI Business Analytics Summary (Admin only)
router.post('/analytics-summary', authenticate, authorize('Admin'), async (req, res) => {
  try {
    const [bookings, reports] = await Promise.all([
      Booking.find({ isDeleted: false }).select('status location package amount createdAt'),
      InspectionReport.find().select('overallScore categoryScores status'),
    ]);

    const byPackage = {};
    const byLocation = {};
    for (const b of bookings) {
      byPackage[b.package] = (byPackage[b.package] || 0) + 1;
      byLocation[b.location] = (byLocation[b.location] || 0) + 1;
    }

    const defectByCategory = {};
    for (const r of reports) {
      for (const cs of r.categoryScores || []) {
        const defects = (cs.minorCount || 0) + (cs.majorCount || 0);
        if (defects > 0) {
          defectByCategory[cs.categoryName] = (defectByCategory[cs.categoryName] || 0) + defects;
        }
      }
    }

    const topPackage = Object.entries(byPackage).sort((a, b) => b[1] - a[1])[0];
    const topLocation = Object.entries(byLocation).sort((a, b) => b[1] - a[1])[0];
    const topDefectCat = Object.entries(defectByCategory).sort((a, b) => b[1] - a[1])[0];

    const aiRes = await callAIProvider(
      'You are a business intelligence analyst for an automotive inspection platform. Summarize ONLY the provided metrics into a concise 3-sentence executive insight.',
      JSON.stringify({ totalBookings: bookings.length, byPackage, byLocation, defectByCategory })
    );

    const summary = aiRes.text || [
      `Total Active Bookings Analyzed: ${bookings.length}.`,
      topPackage ? `Highest demand package: ${topPackage[0]} (${topPackage[1]} bookings).` : 'No package demand data yet.',
      topLocation ? `Top service location: ${topLocation[0]} (${topLocation[1]} bookings).` : 'No location demand data yet.',
      topDefectCat
        ? `Most frequent issue category: ${topDefectCat[0]} (${topDefectCat[1]} minor/major findings).`
        : 'No category defect patterns recorded yet.',
    ].join(' ');

    await AIUsageLog.create({
      user: req.user.id,
      feature: 'analytics_summary',
      provider: aiRes.provider,
      status: 'success',
    });

    res.json({ aiAssisted: true, provider: aiRes.provider, summary, byPackage, byLocation, defectByCategory });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to generate AI analytics summary' });
  }
});

module.exports = router;

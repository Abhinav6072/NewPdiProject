import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
  Wrench, Save, Send, PauseCircle, Sparkles, Camera, CheckCircle2, AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const RESULT_OPTIONS = ['Pass', 'Minor Issue', 'Major Issue', 'Not Applicable'];

function compressPhotoFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 720;
        const scale = Math.min(1, maxW / img.width);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.65));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function InspectorDashboard() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [report, setReport] = useState(null);
  const [activeCategory, setActiveCategory] = useState('');
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiInfo, setAiInfo] = useState(null);
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const loadAssigned = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/inspections/assigned');
      setItems(res.data.items || []);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load assigned jobs');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAssigned();
  }, [loadAssigned]);

  const openInspection = async (bookingId) => {
    try {
      const res = await axios.get(`/api/inspections/${bookingId}`);
      const loadedReport = res.data.report;

      // Recover unsynced local draft if present
      const backupRaw = localStorage.getItem(`pdi_draft_${bookingId}`);
      if (backupRaw) {
        try {
          const backup = JSON.parse(backupRaw);
          if (backup?.results?.length === loadedReport.results?.length) {
            loadedReport.results = backup.results;
            if (backup.inspectorSummary) loadedReport.inspectorSummary = backup.inspectorSummary;
          }
        } catch (_) {
          // ignore corrupt local draft
        }
      }

      setSelectedBooking(res.data.booking);
      setReport(loadedReport);
      const cats = [...new Set((loadedReport.results || []).map((r) => r.categoryName))];
      setActiveCategory(cats[0] || '');
      setAiInfo(loadedReport.aiSummary?.text ? { summary: loadedReport.aiSummary.text, missingInfo: loadedReport.aiSummary.missingInfo } : null);
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to open inspection');
    }
  };

  const updateResult = (index, field, value) => {
    setReport((prev) => {
      const nextResults = [...prev.results];
      nextResults[index] = { ...nextResults[index], [field]: value };
      const updated = { ...prev, results: nextResults };
      if (selectedBooking?.bookingId) {
        localStorage.setItem(`pdi_draft_${selectedBooking.bookingId}`, JSON.stringify({
          results: nextResults,
          inspectorSummary: updated.inspectorSummary,
        }));
      }
      return updated;
    });
  };

  const handlePhotoUpload = async (index, fileList) => {
    if (!fileList?.length) return;
    try {
      const encoded = [];
      for (const f of Array.from(fileList).slice(0, 3)) {
        encoded.push(await compressPhotoFile(f));
      }
      const existing = report.results[index].photos || [];
      updateResult(index, 'photos', [...existing, ...encoded]);
      showToast('Photo evidence attached');
    } catch (_) {
      showToast('Failed to process photo');
    }
  };

  const runImageAssist = async (item) => {
    try {
      const res = await axios.post('/api/ai/image-assist', {
        checkpointTitle: item.title,
        photoCount: item.photos?.length || 0,
        samplePhoto: item.photos?.[0] || '',
      });
      showToast(`${res.data.findings[0]} (${res.data.limitations})`);
    } catch (_) {
      showToast('AI image assist unavailable');
    }
  };

  const saveDraft = async (statusOverride = 'Draft') => {
    if (!selectedBooking || !report) return;
    setSaving(true);
    try {
      const res = await axios.put(`/api/inspections/${selectedBooking.bookingId}/draft`, {
        results: report.results,
        inspectorSummary: report.inspectorSummary,
        status: statusOverride,
      });
      setReport(res.data.report);
      localStorage.removeItem(`pdi_draft_${selectedBooking.bookingId}`);
      showToast(statusOverride === 'Paused' ? 'Inspection paused & saved' : 'Draft saved to database');
      loadAssigned();
    } catch (err) {
      showToast(err.response?.data?.message || 'Save failed — local backup preserved');
    } finally {
      setSaving(false);
    }
  };

  const runAiSummary = async () => {
    if (!selectedBooking) return;
    setAiLoading(true);
    try {
      await saveDraft('Draft');
      const res = await axios.post('/api/ai/report-assist', { bookingId: selectedBooking.bookingId });
      setAiInfo(res.data);
      showToast('AI-assisted draft generated (requires human confirmation)');
    } catch (err) {
      showToast(err.response?.data?.message || 'AI assist failed');
    } finally {
      setAiLoading(false);
    }
  };

  const submitInspection = async () => {
    if (!selectedBooking || !report) return;
    setSaving(true);
    try {
      await axios.post(`/api/inspections/${selectedBooking.bookingId}/submit`, {
        results: report.results,
        inspectorSummary: report.inspectorSummary,
      });
      localStorage.removeItem(`pdi_draft_${selectedBooking.bookingId}`);
      showToast('Inspection submitted for Admin review!');
      setSelectedBooking(null);
      setReport(null);
      loadAssigned();
    } catch (err) {
      showToast(err.response?.data?.message || 'Submission failed');
    } finally {
      setSaving(false);
    }
  };

  const categories = report ? [...new Set(report.results.map((r) => r.categoryName))] : [];
  const completedCount = report ? report.results.filter((r) => r.status !== 'Pending').length : 0;
  const totalCount = report ? report.results.length : 0;
  const liveProgress = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="bg-slate-50 min-h-screen pb-16">
      <div className="bg-slate-950 text-white py-8 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-sky-400">Mobile-First Inspector Workbench</p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1 flex items-center gap-2">
              <Wrench className="w-6 h-6 text-orange-400" /> {user?.name} ({user?.role})
            </h1>
          </div>
          {selectedBooking && (
            <button
              onClick={() => { setSelectedBooking(null); setReport(null); }}
              className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-semibold hover:bg-slate-700"
            >
              ← Back to Assigned Queue
            </button>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {toast && (
          <div className="mb-4 p-3.5 rounded-xl bg-slate-900 text-white text-sm shadow">{toast}</div>
        )}

        {!selectedBooking ? (
          <div className="space-y-4">
            <h2 className="font-display font-bold text-lg text-slate-900">Assigned Inspections ({items.length})</h2>
            {loading ? (
              <div className="bg-white p-10 rounded-2xl border text-center text-slate-500">Loading queue...</div>
            ) : items.length === 0 ? (
              <div className="bg-white p-10 rounded-2xl border text-center text-slate-500 text-sm">
                No inspections currently assigned to you. Ask an Admin to assign a booking.
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {items.map(({ booking, report: r }) => (
                  <div key={booking._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="font-mono text-xs font-bold text-slate-500">{booking.bookingId}</span>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-50 text-sky-700">{booking.status}</span>
                      </div>
                      <h3 className="font-display font-bold text-lg text-slate-900">
                        {booking.vehicle?.brand} {booking.vehicle?.model} ({booking.vehicle?.year})
                      </h3>
                      <p className="text-xs text-slate-600 mt-1">
                        Customer: {booking.customer?.name} ({booking.customer?.phone})
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {booking.location} • {booking.dealerInfo || 'Customer Location'} • {new Date(booking.preferredDate).toLocaleDateString()} ({booking.preferredTime})
                      </p>
                      {r && (
                        <div className="mt-3">
                          <div className="flex justify-between text-xs font-semibold mb-1">
                            <span>Checklist Progress</span>
                            <span>{r.progressPercent}%</span>
                          </div>
                          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full bg-orange-500" style={{ width: `${r.progressPercent}%` }} />
                          </div>
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => openInspection(booking.bookingId)}
                      className="w-full py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-sm font-semibold"
                    >
                      {r ? 'Resume Inspection' : 'Start Inspection'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Progress & Actions Bar */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 text-xs font-mono text-slate-500">
                  <span>{selectedBooking.bookingId}</span>
                  <span>•</span>
                  <span>{report?.reportId}</span>
                </div>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  {selectedBooking.vehicle?.brand} {selectedBooking.vehicle?.model} ({selectedBooking.location})
                </h2>
                <div className="mt-2 max-w-md">
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>Completed: {completedCount}/{totalCount} checkpoints</span>
                    <span className="text-orange-600">{liveProgress}%</span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-orange-500 transition-all" style={{ width: `${liveProgress}%` }} />
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  disabled={saving}
                  onClick={() => saveDraft('Draft')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
                >
                  <Save className="w-4 h-4" /> Save Draft
                </button>
                <button
                  disabled={saving}
                  onClick={() => saveDraft('Paused')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold"
                >
                  <PauseCircle className="w-4 h-4" /> Pause
                </button>
                <button
                  disabled={aiLoading}
                  onClick={runAiSummary}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold"
                >
                  <Sparkles className="w-4 h-4" /> {aiLoading ? 'Generating...' : 'AI Report Assist'}
                </button>
                <button
                  disabled={saving}
                  onClick={submitInspection}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold"
                >
                  <Send className="w-4 h-4" /> Submit for Review
                </button>
              </div>
            </div>

            {report?.adminRemarks && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-sm flex items-start gap-2">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <div><strong>Admin Review Note:</strong> {report.adminRemarks}</div>
              </div>
            )}

            {/* Category Selector Pills */}
            <div className="flex gap-2 overflow-x-auto pb-2">
              {categories.map((cat) => {
                const catItems = report.results.filter((r) => r.categoryName === cat);
                const done = catItems.filter((r) => r.status !== 'Pending').length;
                return (
                  <button
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                      activeCategory === cat
                        ? 'bg-slate-950 text-white border-slate-950'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {cat} ({done}/{catItems.length})
                  </button>
                );
              })}
            </div>

            {/* Active Category Checkpoints */}
            <div className="space-y-4">
              {(report?.results || []).map((item, idx) => {
                if (item.categoryName !== activeCategory) return null;
                return (
                  <div key={idx} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-semibold text-slate-900 text-sm">{item.title}</h3>
                      <span className="text-[11px] font-semibold text-slate-400">{item.categoryName}</span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {RESULT_OPTIONS.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => updateResult(idx, 'status', opt)}
                          className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all ${
                            item.status === opt
                              ? opt === 'Pass'
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : opt === 'Minor Issue'
                                  ? 'bg-amber-500 text-white border-amber-500'
                                  : opt === 'Major Issue'
                                    ? 'bg-red-600 text-white border-red-600'
                                    : 'bg-slate-700 text-white border-slate-700'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                      <input
                        type="text"
                        placeholder="Inspector remarks / measurements (e.g. paint micron reading, tyre tread mm)..."
                        value={item.remarks || ''}
                        onChange={(e) => updateResult(idx, 'remarks', e.target.value)}
                        className="flex-1 w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                      />
                      <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold cursor-pointer shrink-0">
                        <Camera className="w-4 h-4 text-slate-700" /> Add Photo
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={(e) => handlePhotoUpload(idx, e.target.files)}
                        />
                      </label>
                      {item.photos?.length > 0 && (
                        <button
                          type="button"
                          onClick={() => runImageAssist(item)}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-sky-50 text-sky-700 text-xs font-semibold shrink-0"
                        >
                          <Sparkles className="w-3.5 h-3.5" /> AI Image Assist
                        </button>
                      )}
                    </div>

                    {item.photos?.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {item.photos.map((src, pIdx) => (
                          <img key={pIdx} src={src} alt="Checkpoint evidence" className="w-16 h-16 object-cover rounded-lg border" />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Overall Inspector Summary & AI Assistant Output */}
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2">
                <label className="block font-display font-bold text-sm text-slate-900">Inspector Overall Observations</label>
                <textarea
                  rows={4}
                  value={report?.inspectorSummary || ''}
                  onChange={(e) => setReport((prev) => ({ ...prev, inspectorSummary: e.target.value }))}
                  placeholder="Summarize road test impressions, structural findings, and key takeaways..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              {aiInfo && (
                <div className="bg-sky-50 rounded-2xl border border-sky-200 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-sky-900 font-bold text-sm">
                    <CheckCircle2 className="w-4 h-4" /> AI Report Assistant Draft
                  </div>
                  <p className="text-xs text-slate-800 whitespace-pre-line leading-relaxed">{aiInfo.summary}</p>
                  {aiInfo.missingInfo?.length > 0 && (
                    <div className="text-xs text-amber-800 bg-amber-100/70 p-3 rounded-xl">
                      <strong>Missing Checks Detected:</strong>
                      <ul className="list-disc pl-4 mt-1">
                        {aiInfo.missingInfo.map((m, i) => <li key={i}>{m}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default InspectorDashboard;

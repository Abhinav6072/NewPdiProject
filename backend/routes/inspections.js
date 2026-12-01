const express = require('express');
const Booking = require('../models/Booking');
const InspectionCategory = require('../models/InspectionCategory');
const InspectionCheckpoint = require('../models/InspectionCheckpoint');
const InspectionReport = require('../models/InspectionReport');
const { authenticate, authorize } = require('../middleware/auth');
const { computeInspectionMetrics } = require('../utils/scoring');
const { logAudit, notifyUser } = require('../utils/audit');

const router = express.Router();

// Inspector: list assigned inspections
router.get('/assigned', authenticate, authorize('Inspector', 'Admin'), async (req, res) => {
  try {
    const query = { isDeleted: false, status: { $ne: 'Cancelled' } };
    if (req.user.role === 'Inspector') {
      query.assignedInspector = req.user.id;
    }

    const bookings = await Booking.find(query)
      .populate('assignedInspector', 'name email')
      .sort({ preferredDate: 1 });

    const bookingIds = bookings.map((b) => b._id);
    const reports = await InspectionReport.find({ booking: { $in: bookingIds } })
      .select('booking reportId status progressPercent overallScore overallCondition lastSavedAt');

    const reportByBooking = new Map(reports.map((r) => [r.booking.toString(), r]));
    const items = bookings.map((b) => ({
      booking: b,
      report: reportByBooking.get(b._id.toString()) || null,
    }));

    res.json({ items });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load assigned inspections' });
  }
});

// Checklist template
router.get('/checklist-template', authenticate, async (req, res) => {
  try {
    const [categories, checkpoints] = await Promise.all([
      InspectionCategory.find({ isActive: true }).sort({ order: 1 }),
      InspectionCheckpoint.find({ isActive: true }).sort({ order: 1 }),
    ]);
    res.json({ categories, checkpoints });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load checklist template' });
  }
});

// Load or initialize inspection draft for a booking
router.get('/:bookingId', authenticate, authorize('Inspector', 'Admin'), async (req, res) => {
  try {
    const booking = await Booking.findOne({ bookingId: req.params.bookingId, isDeleted: false });
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (req.user.role === 'Inspector' && booking.assignedInspector?.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden: inspection not assigned to you' });
    }

    let report = await InspectionReport.findOne({ booking: booking._id });
    if (!report) {
      const checkpoints = await InspectionCheckpoint.find({ isActive: true }).sort({ order: 1 });
      const initialResults = checkpoints.map((cp) => ({
        checkpointId: cp._id,
        categoryName: cp.categoryName,
        title: cp.title,
        status: 'Pending',
        remarks: '',
        photos: [],
      }));

      report = await InspectionReport.create({
        booking: booking._id,
        bookingId: booking.bookingId,
        inspector: booking.assignedInspector || req.user.id,
        status: 'Draft',
        results: initialResults,
        auditHistory: [{ action: 'Inspection initialized', actor: req.user.id, at: new Date() }],
      });
    }

    res.json({ booking, report });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load inspection session' });
  }
});

// Save draft / pause / resume progress
router.put('/:bookingId/draft', authenticate, authorize('Inspector', 'Admin'), async (req, res) => {
  try {
    const booking = await Booking.findOne({ bookingId: req.params.bookingId, isDeleted: false });
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (req.user.role === 'Inspector' && booking.assignedInspector?.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden: inspection not assigned to you' });
    }

    const report = await InspectionReport.findOne({ booking: booking._id });
    if (!report) return res.status(404).json({ message: 'Inspection session not initialized' });

    if (['Approved', 'Published'].includes(report.status) && req.user.role !== 'Admin') {
      return res.status(400).json({ message: 'Cannot edit an already approved inspection report' });
    }

    const { results, inspectorSummary, status: requestedStatus, aiSummary } = req.body;

    if (Array.isArray(results)) {
      report.results = results;
    }
    if (typeof inspectorSummary === 'string') {
      report.inspectorSummary = inspectorSummary;
    }
    if (aiSummary && typeof aiSummary === 'object') {
      report.aiSummary = {
        text: aiSummary.text || '',
        missingInfo: Array.isArray(aiSummary.missingInfo) ? aiSummary.missingInfo : [],
        generatedAt: aiSummary.generatedAt || new Date(),
        aiAssisted: true,
      };
    }

    const metrics = computeInspectionMetrics(report.results);
    report.progressPercent = metrics.progressPercent;
    report.overallScore = metrics.overallScore;
    report.overallCondition = metrics.overallCondition;
    report.categoryScores = metrics.categoryScores;
    report.lastSavedAt = new Date();
    if (requestedStatus === 'Paused' || requestedStatus === 'Draft') {
      report.status = requestedStatus;
    }

    await report.save();

    if (['Inspector Assigned', 'Confirmed', 'Pending'].includes(booking.status)) {
      booking.status = 'Inspection In Progress';
      booking.statusHistory.push({
        status: 'Inspection In Progress',
        note: 'Inspector started vehicle inspection',
        updatedBy: req.user.id,
        updatedAt: new Date(),
      });
      await booking.save();
    }

    res.json({ message: 'Draft saved', report, bookingStatus: booking.status });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to save draft' });
  }
});

// Submit completed inspection for admin review
router.post('/:bookingId/submit', authenticate, authorize('Inspector', 'Admin'), async (req, res) => {
  try {
    const booking = await Booking.findOne({ bookingId: req.params.bookingId, isDeleted: false });
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (req.user.role === 'Inspector' && booking.assignedInspector?.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden: inspection not assigned to you' });
    }

    const report = await InspectionReport.findOne({ booking: booking._id });
    if (!report) return res.status(404).json({ message: 'Report not found' });

    if (Array.isArray(req.body?.results)) {
      report.results = req.body.results;
    }
    if (typeof req.body?.inspectorSummary === 'string') {
      report.inspectorSummary = req.body.inspectorSummary;
    }

    const metrics = computeInspectionMetrics(report.results);
    report.progressPercent = metrics.progressPercent;
    report.overallScore = metrics.overallScore;
    report.overallCondition = metrics.overallCondition;
    report.categoryScores = metrics.categoryScores;
    report.status = 'Submitted';
    report.submittedAt = new Date();
    report.auditHistory.push({
      action: 'Submitted for Admin review',
      actor: req.user.id,
      at: new Date(),
    });
    await report.save();

    booking.status = 'Inspection Submitted';
    booking.statusHistory.push({
      status: 'Inspection Submitted',
      note: 'Inspector submitted checklist for admin review',
      updatedBy: req.user.id,
      updatedAt: new Date(),
    });
    await booking.save();

    if (booking.userId) {
      await notifyUser({
        userId: booking.userId,
        title: 'Inspection Completed',
        message: `Physical inspection for ${booking.bookingId} is submitted and under admin quality review.`,
        type: 'report',
      });
    }

    await logAudit({
      req,
      action: 'INSPECTION_SUBMITTED',
      resourceType: 'InspectionReport',
      resourceId: report.reportId,
      details: { bookingId: booking.bookingId, overallScore: report.overallScore },
    });

    res.json({ message: 'Inspection submitted for admin review', report, booking });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to submit inspection' });
  }
});

module.exports = router;

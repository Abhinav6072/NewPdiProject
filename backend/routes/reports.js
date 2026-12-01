const express = require('express');
const InspectionReport = require('../models/InspectionReport');
const Booking = require('../models/Booking');
const CompanySettings = require('../models/CompanySettings');
const { authenticate, authorize } = require('../middleware/auth');
const { logAudit, notifyUser } = require('../utils/audit');

const router = express.Router();

// Customer: list my approved/published reports only
router.get('/me', authenticate, async (req, res) => {
  try {
    const bookings = await Booking.find({
      isDeleted: false,
      $or: [
        { userId: req.user.id },
        { 'customer.email': req.user.email.toLowerCase() },
      ],
    }).select('_id');

    const bookingIds = bookings.map((b) => b._id);
    const reports = await InspectionReport.find({
      booking: { $in: bookingIds },
      status: { $in: ['Approved', 'Published'] },
    })
      .populate('booking')
      .populate('inspector', 'name specialty')
      .sort({ approvedAt: -1 });

    res.json({ reports });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load reports' });
  }
});

// Admin: review queue
router.get('/admin/queue', authenticate, authorize('Admin'), async (req, res) => {
  try {
    const reports = await InspectionReport.find()
      .populate('booking')
      .populate('inspector', 'name email')
      .populate('approvedBy', 'name')
      .sort({ updatedAt: -1 });
    res.json({ reports });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load reports queue' });
  }
});

// Public: QR verification endpoint (only approved/published reports)
router.get('/verify/:verificationCode', async (req, res) => {
  try {
    const code = req.params.verificationCode.trim().toUpperCase();
    const report = await InspectionReport.findOne({
      verificationCode: code,
      status: { $in: ['Approved', 'Published'] },
    })
      .populate('booking', 'bookingId vehicle location preferredDate package')
      .populate('inspector', 'name')
      .populate('approvedBy', 'name');

    if (!report) {
      return res.status(404).json({ message: 'Report verification code not found or not yet published' });
    }

    const settings = await CompanySettings.findOne({ tenantId: 'default' }).select('brandName supportEmail');

    res.json({
      verified: true,
      brandName: settings?.brandName || 'PDI 360 points',
      reportId: report.reportId,
      verificationCode: report.verificationCode,
      bookingId: report.bookingId,
      vehicle: report.booking?.vehicle,
      package: report.booking?.package,
      location: report.booking?.location,
      inspectionDate: report.submittedAt || report.updatedAt,
      approvedAt: report.approvedAt,
      approvedBy: report.approvedBy?.name || 'Admin',
      inspectorName: report.inspector?.name || 'Certified Inspector',
      overallScore: report.overallScore,
      overallCondition: report.overallCondition,
      status: report.status,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Verification error' });
  }
});

// Admin: approve, publish, or request corrections
router.patch('/:reportId/review', authenticate, authorize('Admin'), async (req, res) => {
  try {
    const { action, adminRemarks = '' } = req.body;
    if (!['approve', 'publish', 'request_changes'].includes(action)) {
      return res.status(400).json({ message: 'Invalid review action' });
    }

    const report = await InspectionReport.findOne({ reportId: req.params.reportId });
    if (!report) return res.status(404).json({ message: 'Report not found' });

    const booking = await Booking.findById(report.booking);
    if (!booking) return res.status(404).json({ message: 'Associated booking not found' });

    report.adminRemarks = adminRemarks;

    if (action === 'request_changes') {
      report.status = 'Changes Requested';
      booking.status = 'Inspection In Progress';
      report.auditHistory.push({ action: 'Changes requested by Admin', actor: req.user.id, note: adminRemarks, at: new Date() });
      booking.statusHistory.push({ status: 'Inspection In Progress', note: `Admin requested corrections: ${adminRemarks}`, updatedBy: req.user.id, updatedAt: new Date() });

      await notifyUser({
        userId: report.inspector,
        title: 'Inspection Corrections Requested',
        message: `Report ${report.reportId} (${booking.bookingId}) requires updates: ${adminRemarks}`,
        type: 'alert',
        link: '/inspector',
      });
    } else if (action === 'approve' || action === 'publish') {
      report.status = action === 'publish' ? 'Published' : 'Approved';
      report.approvedBy = req.user.id;
      report.approvedAt = new Date();
      booking.status = action === 'publish' ? 'Report Published' : 'Approved';

      report.auditHistory.push({
        action: `Report ${report.status} by Admin`,
        actor: req.user.id,
        note: adminRemarks,
        at: new Date(),
      });
      booking.statusHistory.push({
        status: booking.status,
        note: `Report ${report.reportId} ${report.status.toLowerCase()}`,
        updatedBy: req.user.id,
        updatedAt: new Date(),
      });

      if (booking.userId) {
        await notifyUser({
          userId: booking.userId,
          title: 'Inspection Report Ready',
          message: `Your inspection report ${report.reportId} is ${report.status.toLowerCase()} and ready for download.`,
          type: 'report',
          link: '/dashboard',
        });
      }
    }

    await report.save();
    await booking.save();

    await logAudit({
      req,
      action: `REPORT_${action.toUpperCase()}`,
      resourceType: 'InspectionReport',
      resourceId: report.reportId,
      details: { bookingId: booking.bookingId, adminRemarks },
    });

    res.json({ message: `Report ${report.status}`, report, booking });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to review report' });
  }
});

// Get full report details (strict ownership & approval check)
router.get('/:reportId', authenticate, async (req, res) => {
  try {
    const report = await InspectionReport.findOne({ reportId: req.params.reportId })
      .populate('booking')
      .populate('inspector', 'name phone specialty')
      .populate('approvedBy', 'name');

    if (!report) return res.status(404).json({ message: 'Report not found' });

    const booking = report.booking;
    const isAdmin = req.user.role === 'Admin';
    const isInspector = report.inspector?._id?.toString() === req.user.id;
    const isOwner = booking && (
      booking.userId?.toString() === req.user.id ||
      booking.customer?.email === req.user.email.toLowerCase()
    );

    if (!isAdmin && !isInspector && !isOwner) {
      return res.status(403).json({ message: 'Forbidden: access denied' });
    }
    if (isOwner && !isAdmin && !isInspector && !['Approved', 'Published'].includes(report.status)) {
      return res.status(403).json({ message: 'Report is still under admin review and not yet published' });
    }

    const settings = await CompanySettings.findOne({ tenantId: 'default' });
    res.json({ report, company: settings });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load report' });
  }
});

module.exports = router;

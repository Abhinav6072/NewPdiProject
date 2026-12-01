const express = require('express');
const { z } = require('zod');
const Booking = require('../models/Booking');
const Package = require('../models/Package');
const Payment = require('../models/Payment');
const Coupon = require('../models/Coupon');
const InspectionReport = require('../models/InspectionReport');
const CompanySettings = require('../models/CompanySettings');
const { authenticate, optionalAuth, authorize } = require('../middleware/auth');
const { logAudit, notifyUser } = require('../utils/audit');
const { buildWhatsAppBookingUrl, sendWhatsAppCloudBookingAlert } = require('../utils/whatsapp');
const { computeCouponDiscount } = require('./coupons');

const router = express.Router();

const createBookingSchema = z.object({
  customer: z.object({
    name: z.string().min(2, 'Customer name is required'),
    phone: z.string().min(7, 'Valid phone number is required'),
    email: z.string().email('Valid email is required'),
  }),
  vehicle: z.object({
    brand: z.string().min(1, 'Vehicle brand is required'),
    model: z.string().min(1, 'Vehicle model is required'),
    variant: z.string().optional().default(''),
    year: z.coerce.number().int().min(1980).max(new Date().getFullYear() + 1).optional(),
    fuelType: z.string().optional().default('Petrol'),
    transmission: z.string().optional().default('Automatic'),
    registrationNumber: z.string().optional().default(''),
    vin: z.string().optional().default(''),
  }),
  dealerInfo: z.string().optional().default(''),
  location: z.string().min(2, 'Inspection location is required'),
  preferredDate: z.string().min(1, 'Preferred date is required'),
  preferredTime: z.string().min(1, 'Preferred time slot is required'),
  package: z.string().min(1, 'Inspection package is required'),
  couponCode: z.string().optional().default(''),
  additionalInstructions: z.string().optional().default(''),
});

// Create a new booking (supports guest or logged-in customer)
router.post('/', optionalAuth, async (req, res) => {
  try {
    const parsed = createBookingSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.errors[0]?.message || 'Invalid booking data',
        errors: parsed.error.errors,
      });
    }

    const data = parsed.data;
    const pkg = await Package.findOne({
      $or: [{ name: data.package }, { slug: data.package }],
      isActive: true,
    });

    const baseAmount = pkg ? pkg.price : 2499;
    let discountAmount = 0;
    let finalAmount = baseAmount;
    let appliedCouponCode = '';

    if (data.couponCode?.trim()) {
      const coupon = await Coupon.findOne({ code: data.couponCode.trim().toUpperCase() });
      const calc = computeCouponDiscount(coupon, baseAmount);
      if (calc.valid) {
        discountAmount = calc.discountAmount;
        finalAmount = calc.finalAmount;
        appliedCouponCode = coupon.code;
        coupon.usedCount += 1;
        await coupon.save();
      }
    }

    const booking = new Booking({
      ...data,
      userId: req.user?.id || null,
      package: pkg ? pkg.name : data.package,
      packageId: pkg ? pkg._id : null,
      couponCode: appliedCouponCode,
      discountAmount,
      amount: finalAmount,
      preferredDate: new Date(data.preferredDate),
    });
    await booking.save();

    const payment = await Payment.create({
      booking: booking._id,
      bookingId: booking.bookingId,
      user: req.user?.id || null,
      customerEmail: booking.customer.email,
      amount: booking.amount,
      status: 'Pending',
    });

    await notifyUser({
      userId: req.user?.id,
      title: 'Booking Received',
      message: `Your inspection booking ${booking.bookingId} for ${booking.vehicle.brand} ${booking.vehicle.model} is received.`,
      type: 'booking',
      link: `/track?id=${booking.bookingId}`,
    });

    const settings = await CompanySettings.findOne({ tenantId: 'default' });
    const businessWaNumber = settings?.whatsappNumber || settings?.supportPhone || '';
    const brandName = settings?.brandName || 'PDI 360 points';
    const whatsappBookingUrl = buildWhatsAppBookingUrl(businessWaNumber, booking, brandName);
    const whatsappResult = await sendWhatsAppCloudBookingAlert(businessWaNumber, booking, brandName);

    await logAudit({
      req,
      action: 'BOOKING_CREATED',
      resourceType: 'Booking',
      resourceId: booking.bookingId,
      details: { package: booking.package, location: booking.location, whatsappAutoSent: whatsappResult.sent },
    });

    res.status(201).json({
      message: 'Booking created successfully',
      bookingId: booking.bookingId,
      booking,
      payment,
      whatsappBookingUrl,
      whatsappAutoSent: whatsappResult.sent,
    });
  } catch (err) {
    console.error(err);
    res.status(400).json({ message: 'Failed to create booking', error: err.message });
  }
});

// Logged-in customer bookings
router.get('/me', authenticate, async (req, res) => {
  try {
    const bookings = await Booking.find({
      isDeleted: false,
      $or: [
        { userId: req.user.id },
        { 'customer.email': req.user.email.toLowerCase() },
      ],
    })
      .populate('assignedInspector', 'name phone specialty')
      .sort({ createdAt: -1 });

    res.json({ bookings });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error fetching bookings' });
  }
});

// Admin: list all bookings with search, filter, pagination
router.get('/all', authenticate, authorize('Admin'), async (req, res) => {
  try {
    const { status = '', search = '', location = '', page = 1, limit = 50 } = req.query;
    const query = { isDeleted: false };

    if (status) query.status = status;
    if (location) query.location = new RegExp(location, 'i');
    if (search) {
      const rx = new RegExp(search.trim(), 'i');
      query.$or = [
        { bookingId: rx },
        { 'customer.name': rx },
        { 'customer.email': rx },
        { 'customer.phone': rx },
        { 'vehicle.brand': rx },
        { 'vehicle.model': rx },
      ];
    }

    const skip = (Math.max(1, Number(page)) - 1) * Number(limit);
    const [bookings, total] = await Promise.all([
      Booking.find(query)
        .populate('assignedInspector', 'name email phone')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Booking.countDocuments(query),
    ]);

    res.json({ bookings, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Public booking status tracker (sanitized — no PII exposed)
router.get('/track/:bookingId', async (req, res) => {
  try {
    const booking = await Booking.findOne({
      bookingId: req.params.bookingId.trim().toUpperCase(),
      isDeleted: false,
    }).populate('assignedInspector', 'name');

    if (!booking) return res.status(404).json({ message: 'Booking ID not found' });

    const report = await InspectionReport.findOne({
      booking: booking._id,
      status: { $in: ['Approved', 'Published'] },
    }).select('reportId verificationCode status overallScore overallCondition publishedAt approvedAt');

    res.json({
      tracking: {
        bookingId: booking.bookingId,
        status: booking.status,
        vehicle: `${booking.vehicle.brand} ${booking.vehicle.model}${booking.vehicle.variant ? ' ' + booking.vehicle.variant : ''}`,
        package: booking.package,
        location: booking.location,
        preferredDate: booking.preferredDate,
        preferredTime: booking.preferredTime,
        paymentStatus: booking.paymentStatus,
        inspectorName: booking.assignedInspector?.name || null,
        statusHistory: booking.statusHistory,
        report: report || null,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get single booking (ownership enforced)
router.get('/:bookingId', authenticate, async (req, res) => {
  try {
    const booking = await Booking.findOne({ bookingId: req.params.bookingId, isDeleted: false })
      .populate('assignedInspector', 'name email phone specialty');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const isOwner = booking.userId?.toString() === req.user.id ||
      booking.customer.email === req.user.email.toLowerCase();
    const isAssignedInspector = booking.assignedInspector?._id?.toString() === req.user.id;
    const isAdmin = req.user.role === 'Admin';

    if (!isOwner && !isAssignedInspector && !isAdmin) {
      return res.status(403).json({ message: 'Forbidden: access denied' });
    }
    res.json({ booking });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Admin: assign inspector to booking
router.patch('/:bookingId/assign', authenticate, authorize('Admin'), async (req, res) => {
  try {
    const { inspectorId } = req.body;
    if (!inspectorId) return res.status(400).json({ message: 'inspectorId is required' });

    const booking = await Booking.findOne({ bookingId: req.params.bookingId, isDeleted: false });
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    booking.assignedInspector = inspectorId;
    if (booking.status === 'Pending' || booking.status === 'Confirmed') {
      booking.status = 'Inspector Assigned';
    }
    booking.statusHistory.push({
      status: booking.status,
      note: 'Inspector assigned by Admin',
      updatedBy: req.user.id,
      updatedAt: new Date(),
    });
    await booking.save();

    await notifyUser({
      userId: inspectorId,
      title: 'New Inspection Assigned',
      message: `Booking ${booking.bookingId} (${booking.vehicle.brand} ${booking.vehicle.model}) at ${booking.location}.`,
      type: 'booking',
      link: '/inspector',
    });
    if (booking.userId) {
      await notifyUser({
        userId: booking.userId,
        title: 'Inspector Assigned',
        message: `An inspector has been assigned to booking ${booking.bookingId}.`,
        type: 'booking',
      });
    }

    await logAudit({
      req,
      action: 'BOOKING_ASSIGNED',
      resourceType: 'Booking',
      resourceId: booking.bookingId,
      details: { inspectorId },
    });

    const populated = await Booking.findById(booking._id).populate('assignedInspector', 'name email phone');
    res.json({ message: 'Inspector assigned', booking: populated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Admin or assigned Inspector: update status
router.patch('/:bookingId/status', authenticate, authorize('Admin', 'Inspector'), async (req, res) => {
  try {
    const { status, note = '' } = req.body;
    if (!status) return res.status(400).json({ message: 'Missing status' });

    const booking = await Booking.findOne({ bookingId: req.params.bookingId, isDeleted: false });
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (req.user.role === 'Inspector' && booking.assignedInspector?.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden: booking not assigned to you' });
    }

    booking.status = status;
    booking.statusHistory.push({
      status,
      note: note || `Status changed to ${status}`,
      updatedBy: req.user.id,
      updatedAt: new Date(),
    });
    await booking.save();

    if (booking.userId) {
      await notifyUser({
        userId: booking.userId,
        title: `Booking ${status}`,
        message: `Booking ${booking.bookingId} status is now: ${status}.`,
        type: 'booking',
      });
    }

    await logAudit({
      req,
      action: 'BOOKING_STATUS_UPDATED',
      resourceType: 'Booking',
      resourceId: booking.bookingId,
      details: { status, note },
    });

    res.json({ message: 'Status updated', booking });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Reschedule booking (owner or Admin)
router.patch('/:bookingId/reschedule', authenticate, async (req, res) => {
  try {
    const { preferredDate, preferredTime } = req.body;
    if (!preferredDate || !preferredTime) {
      return res.status(400).json({ message: 'preferredDate and preferredTime are required' });
    }
    const booking = await Booking.findOne({ bookingId: req.params.bookingId, isDeleted: false });
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const isOwner = booking.userId?.toString() === req.user.id ||
      booking.customer.email === req.user.email.toLowerCase();
    if (!isOwner && req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'Forbidden' });
    }
    if (['Completed', 'Cancelled', 'Report Published'].includes(booking.status)) {
      return res.status(400).json({ message: `Cannot reschedule a booking in ${booking.status} state` });
    }

    booking.preferredDate = new Date(preferredDate);
    booking.preferredTime = preferredTime;
    booking.statusHistory.push({
      status: booking.status,
      note: `Rescheduled to ${preferredDate} (${preferredTime})`,
      updatedBy: req.user.id,
      updatedAt: new Date(),
    });
    await booking.save();
    res.json({ message: 'Booking rescheduled', booking });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Cancel booking (owner or Admin)
router.patch('/:bookingId/cancel', authenticate, async (req, res) => {
  try {
    const booking = await Booking.findOne({ bookingId: req.params.bookingId, isDeleted: false });
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const isOwner = booking.userId?.toString() === req.user.id ||
      booking.customer.email === req.user.email.toLowerCase();
    if (!isOwner && req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'Forbidden' });
    }
    if (['Completed', 'Report Published', 'Cancelled'].includes(booking.status)) {
      return res.status(400).json({ message: `Booking is already ${booking.status}` });
    }

    const settings = await CompanySettings.findOne({ tenantId: 'default' });
    const minHours = settings?.cancellationPolicyHours ?? 12;
    const hoursUntil = (new Date(booking.preferredDate) - new Date()) / (1000 * 60 * 60);
    if (req.user.role !== 'Admin' && hoursUntil < minHours && hoursUntil > -24 && booking.status === 'Inspection In Progress') {
      return res.status(400).json({ message: 'Cannot cancel an inspection currently in progress' });
    }

    booking.status = 'Cancelled';
    booking.statusHistory.push({
      status: 'Cancelled',
      note: req.body?.reason || 'Cancelled by user',
      updatedBy: req.user.id,
      updatedAt: new Date(),
    });
    await booking.save();

    await logAudit({
      req,
      action: 'BOOKING_CANCELLED',
      resourceType: 'Booking',
      resourceId: booking.bookingId,
    });

    res.json({ message: 'Booking cancelled', booking });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

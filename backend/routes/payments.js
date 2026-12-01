const express = require('express');
const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const { authenticate, authorize } = require('../middleware/auth');
const { logAudit, notifyUser } = require('../utils/audit');

const router = express.Router();

// Online self-checkout disabled (payments are collected directly on inspection and recorded by Admin)
router.post('/checkout', (req, res) => {
  res.status(403).json({
    message: 'Online payment gateway is disabled. Payment is collected directly during inspection and verified by Admin.',
  });
});

// Admin: record verified offline / direct UPI payment for a booking
router.post('/mark-paid', authenticate, authorize('Admin'), async (req, res) => {
  try {
    const { bookingId, gateway = 'Cash / Direct UPI' } = req.body;
    if (!bookingId) return res.status(400).json({ message: 'bookingId is required' });

    const booking = await Booking.findOne({ bookingId, isDeleted: false });
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (booking.paymentStatus === 'Paid') {
      return res.status(400).json({ message: 'Booking is already marked Paid' });
    }

    let payment = await Payment.findOne({ booking: booking._id });
    if (!payment) {
      payment = new Payment({
        booking: booking._id,
        bookingId: booking.bookingId,
        user: booking.userId || null,
        customerEmail: booking.customer.email,
        amount: booking.amount || 2499,
      });
    }

    payment.gateway = gateway;
    payment.status = 'Paid';
    payment.paidAt = new Date();
    await payment.save();

    booking.paymentStatus = 'Paid';
    if (booking.status === 'Pending') {
      booking.status = 'Confirmed';
      booking.statusHistory.push({
        status: 'Confirmed',
        note: `Payment verified by Admin (${payment.transactionId})`,
        updatedBy: req.user.id,
        updatedAt: new Date(),
      });
    }
    await booking.save();

    if (booking.userId) {
      await notifyUser({
        userId: booking.userId,
        title: 'Payment Verified',
        message: `Payment of ₹${payment.amount} recorded for booking ${booking.bookingId}. Invoice: ${payment.invoiceNumber}`,
        type: 'payment',
      });
    }

    await logAudit({
      req,
      actor: req.user,
      action: 'PAYMENT_MARKED_PAID',
      resourceType: 'Payment',
      resourceId: payment.transactionId,
      details: { bookingId: booking.bookingId, amount: payment.amount, gateway },
    });

    res.json({ message: 'Payment recorded by Admin', payment, booking });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to record payment' });
  }
});

// Logged-in customer payment history
router.get('/me', authenticate, async (req, res) => {
  try {
    const payments = await Payment.find({
      $or: [
        { user: req.user.id },
        { customerEmail: req.user.email.toLowerCase() },
      ],
    })
      .populate('booking', 'bookingId vehicle package location preferredDate status')
      .sort({ createdAt: -1 });
    res.json({ payments });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load payment history' });
  }
});

// Admin: all transactions & revenue stats
router.get('/all', authenticate, authorize('Admin'), async (req, res) => {
  try {
    const payments = await Payment.find()
      .populate('booking', 'bookingId vehicle customer package status')
      .sort({ createdAt: -1 });

    const totalRevenue = payments
      .filter((p) => p.status === 'Paid')
      .reduce((acc, p) => acc + (p.amount || 0), 0);

    res.json({ payments, totalRevenue });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load payments' });
  }
});

// Admin: refund payment
router.patch('/:transactionId/refund', authenticate, authorize('Admin'), async (req, res) => {
  try {
    const payment = await Payment.findOne({ transactionId: req.params.transactionId });
    if (!payment) return res.status(404).json({ message: 'Transaction not found' });
    if (payment.status !== 'Paid') {
      return res.status(400).json({ message: 'Only paid transactions can be refunded' });
    }

    payment.status = 'Refunded';
    payment.refundedAt = new Date();
    payment.refundReason = req.body?.reason || 'Refund issued by Admin';
    await payment.save();

    await Booking.findByIdAndUpdate(payment.booking, { paymentStatus: 'Refunded' });

    await logAudit({
      req,
      action: 'PAYMENT_REFUNDED',
      resourceType: 'Payment',
      resourceId: payment.transactionId,
      details: { amount: payment.amount, reason: payment.refundReason },
    });

    res.json({ message: 'Refund processed', payment });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Refund failed' });
  }
});

module.exports = router;

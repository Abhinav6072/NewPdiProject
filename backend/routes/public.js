const express = require('express');
const { z } = require('zod');
const CompanySettings = require('../models/CompanySettings');
const Package = require('../models/Package');
const InspectionCategory = require('../models/InspectionCategory');
const Coupon = require('../models/Coupon');
const SupportTicket = require('../models/SupportTicket');
const { optionalAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/config', async (req, res) => {
  try {
    const now = new Date();
    const [settings, packages, categories, coupons] = await Promise.all([
      CompanySettings.findOne({ tenantId: 'default' }),
      Package.find({ isActive: true }).sort({ price: 1 }),
      InspectionCategory.find({ isActive: true }).sort({ order: 1 }),
      Coupon.find({ isActive: true, $or: [{ expiresAt: null }, { expiresAt: { $gte: now } }] }).sort({ createdAt: -1 }),
    ]);
    res.json({ settings, packages, categories, coupons });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load site configuration' });
  }
});

router.post('/contact', optionalAuth, async (req, res) => {
  try {
    const schema = z.object({
      name: z.string().min(2),
      email: z.string().email(),
      phone: z.string().optional().default(''),
      bookingId: z.string().optional().default(''),
      subject: z.string().min(3),
      message: z.string().min(5),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.errors[0]?.message || 'Invalid contact input' });
    }

    const ticket = await SupportTicket.create({
      ...parsed.data,
      user: req.user?.id || null,
    });
    res.status(201).json({ message: 'Inquiry submitted successfully', ticketId: ticket.ticketId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to submit inquiry' });
  }
});

module.exports = router;

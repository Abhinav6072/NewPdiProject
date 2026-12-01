const express = require('express');
const Coupon = require('../models/Coupon');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

function computeCouponDiscount(coupon, baseAmount) {
  if (!coupon || !coupon.isActive) return { valid: false, reason: 'Coupon is inactive or not found' };
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
    return { valid: false, reason: 'Coupon has expired' };
  }
  if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, reason: 'Coupon usage limit reached' };
  }
  if (baseAmount < (coupon.minOrderAmount || 0)) {
    return { valid: false, reason: `Minimum order ₹${coupon.minOrderAmount} required` };
  }

  let discount = coupon.discountType === 'percent'
    ? Math.round((baseAmount * coupon.discountValue) / 100)
    : Math.round(coupon.discountValue);

  if (coupon.maxDiscount > 0 && discount > coupon.maxDiscount) {
    discount = coupon.maxDiscount;
  }
  discount = Math.min(discount, baseAmount);

  return {
    valid: true,
    discountAmount: discount,
    finalAmount: Math.max(0, baseAmount - discount),
  };
}

// Public: validate coupon for a package price
router.post('/validate', async (req, res) => {
  try {
    const code = String(req.body?.code || '').trim().toUpperCase();
    const amount = Number(req.body?.amount || 0);
    if (!code) return res.status(400).json({ message: 'Enter a coupon code' });

    const coupon = await Coupon.findOne({ code });
    const calc = computeCouponDiscount(coupon, amount);
    if (!calc.valid) return res.status(400).json({ message: calc.reason });

    res.json({
      valid: true,
      code: coupon.code,
      title: coupon.title,
      discountAmount: calc.discountAmount,
      finalAmount: calc.finalAmount,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to validate coupon' });
  }
});

// Public: list active public coupons for Home/Packages promo display
router.get('/active', async (req, res) => {
  const now = new Date();
  const coupons = await Coupon.find({
    isActive: true,
    $or: [{ expiresAt: null }, { expiresAt: { $gte: now } }],
  }).sort({ createdAt: -1 });
  res.json({ coupons });
});

// Admin CRUD
router.get('/', authenticate, authorize('Admin'), async (req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 });
  res.json({ coupons });
});

router.post('/', authenticate, authorize('Admin'), async (req, res) => {
  try {
    const payload = { ...req.body };
    if (!payload.code) {
      payload.code = 'PDI' + Math.random().toString(36).substring(2, 7).toUpperCase();
    } else {
      payload.code = String(payload.code).trim().toUpperCase();
    }
    const coupon = await Coupon.create(payload);
    res.status(201).json({ message: 'Coupon generated', coupon });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.patch('/:id', authenticate, authorize('Admin'), async (req, res) => {
  const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json({ message: 'Coupon updated', coupon });
});

router.delete('/:id', authenticate, authorize('Admin'), async (req, res) => {
  await Coupon.findByIdAndDelete(req.params.id);
  res.json({ message: 'Coupon deleted' });
});

module.exports = router;
module.exports.computeCouponDiscount = computeCouponDiscount;

const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  transactionId: { type: String, unique: true, index: true },
  invoiceNumber: { type: String, unique: true, index: true },
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
  bookingId: { type: String, required: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  customerEmail: { type: String, required: true, lowercase: true },
  amount: { type: Number, required: true, min: 0 },
  currency: { type: String, default: 'INR' },
  gateway: { type: String, enum: ['Razorpay', 'Stripe', 'UPI/Card', 'PayAtSite'], default: 'UPI/Card' },
  status: { type: String, enum: ['Pending', 'Paid', 'Failed', 'Refunded'], default: 'Pending', index: true },
  paidAt: { type: Date, default: null },
  refundedAt: { type: Date, default: null },
  refundReason: { type: String, default: '' },
}, { timestamps: true });

paymentSchema.pre('save', function (next) {
  if (!this.transactionId) {
    this.transactionId = 'TXN_' + Date.now().toString(36).toUpperCase() + '_' + Math.random().toString(36).substring(2, 6).toUpperCase();
  }
  if (!this.invoiceNumber) {
    this.invoiceNumber = 'INV-' + new Date().getFullYear() + '-' + Math.floor(100000 + Math.random() * 900000);
  }
  next();
});

module.exports = mongoose.model('Payment', paymentSchema);

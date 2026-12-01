const mongoose = require('mongoose');

const BOOKING_STATUSES = [
  'Pending',
  'Confirmed',
  'Inspector Assigned',
  'Inspection In Progress',
  'Inspection Submitted',
  'Under Admin Review',
  'Approved',
  'Report Published',
  'Completed',
  'Cancelled',
];

const bookingSchema = new mongoose.Schema({
  bookingId: { type: String, unique: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  customer: {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
  },
  vehicle: {
    brand: { type: String, required: true, trim: true },
    model: { type: String, required: true, trim: true },
    variant: { type: String, trim: true, default: '' },
    year: { type: Number },
    fuelType: { type: String, trim: true, default: 'Petrol' },
    transmission: { type: String, trim: true, default: 'Automatic' },
    registrationNumber: { type: String, trim: true, default: '' },
    vin: { type: String, trim: true, default: '' },
  },
  dealerInfo: { type: String, trim: true, default: '' },
  location: { type: String, required: true, trim: true },
  preferredDate: { type: Date, required: true },
  preferredTime: { type: String, required: true, trim: true },
  package: { type: String, required: true, trim: true },
  packageId: { type: mongoose.Schema.Types.ObjectId, ref: 'Package', default: null },
  couponCode: { type: String, default: '' },
  discountAmount: { type: Number, default: 0 },
  amount: { type: Number, default: 0 },
  paymentStatus: { type: String, enum: ['Unpaid', 'Paid', 'Refunded'], default: 'Unpaid' },
  additionalInstructions: { type: String, trim: true, default: '' },
  assignedInspector: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  status: { type: String, enum: BOOKING_STATUSES, default: 'Pending', index: true },
  statusHistory: [{
    status: { type: String, required: true },
    note: { type: String, default: '' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    updatedAt: { type: Date, default: Date.now },
  }],
  isDeleted: { type: Boolean, default: false },
}, { timestamps: true });

bookingSchema.pre('save', function (next) {
  if (!this.bookingId) {
    this.bookingId = 'BK_' + Date.now().toString(36).toUpperCase() + '_' + Math.random().toString(36).substring(2, 6).toUpperCase();
  }
  if (this.isNew && (!this.statusHistory || this.statusHistory.length === 0)) {
    this.statusHistory = [{ status: this.status, note: 'Booking created', updatedAt: new Date() }];
  }
  next();
});

module.exports = mongoose.model('Booking', bookingSchema);
module.exports.BOOKING_STATUSES = BOOKING_STATUSES;

const mongoose = require('mongoose');

const companySettingsSchema = new mongoose.Schema({
  tenantId: { type: String, default: 'default', unique: true },
  brandName: { type: String, default: 'PDI 360 points' },
  tagline: { type: String, default: 'Precision Automotive & Pre-Delivery Inspection Platform' },
  supportEmail: { type: String, default: 'carinspection360points@gmail.com' },
  supportPhone: { type: String, default: '+91 97113 12556' },
  whatsappNumber: { type: String, default: '919711312556' },
  cloudinaryCloudName: { type: String, default: '' },
  headquartersAddress: { type: String, default: '1, Najafgarh Extension, Najafgarh, Delhi, 110043' },
  cancellationPolicyHours: { type: Number, default: 12 },
  reportDisclaimer: {
    type: String,
    default: 'Inspection observations reflect vehicle condition at the time and place of physical inspection.',
  },
  promoBanner: {
    isActive: { type: Boolean, default: true },
    badge: { type: String, default: 'LIMITED OFFER' },
    text: { type: String, default: 'Book a New Car PDI 360-Point Inspection today and get instant digital report delivery!' },
    ctaLabel: { type: String, default: 'Book Now' },
    ctaLink: { type: String, default: '/book' },
  },
  heroBanners: [{
    title: { type: String, required: true },
    subtitle: { type: String, default: '' },
    badge: { type: String, default: 'Featured' },
    imageUrl: { type: String, default: '' },
    ctaText: { type: String, default: 'Book Inspection' },
    ctaLink: { type: String, default: '/book' },
    isActive: { type: Boolean, default: true },
  }],
  offers: [{
    title: { type: String, required: true },
    code: { type: String, default: '' },
    discountText: { type: String, default: '' },
    description: { type: String, default: '' },
    validTill: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
  }],
  locations: [{ type: String }],
  vehicleBrands: [{ type: String }],
  faqs: [{
    question: { type: String, required: true },
    answer: { type: String, required: true },
  }],
  testimonials: [{
    customerName: String,
    city: String,
    vehicle: String,
    rating: { type: Number, default: 5 },
    quote: String,
  }],
}, { timestamps: true });

module.exports = mongoose.model('CompanySettings', companySettingsSchema);

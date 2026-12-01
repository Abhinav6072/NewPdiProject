const mongoose = require('mongoose');

const inspectionCategorySchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, trim: true },
  slug: { type: String, required: true, unique: true, trim: true },
  order: { type: Number, default: 0 },
  description: { type: String, default: '' },
  weight: { type: Number, default: 1 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('InspectionCategory', inspectionCategorySchema);

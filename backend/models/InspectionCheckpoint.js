const mongoose = require('mongoose');

const inspectionCheckpointSchema = new mongoose.Schema({
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'InspectionCategory', required: true, index: true },
  categoryName: { type: String, required: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  severityWeight: { type: Number, default: 1, min: 1, max: 5 },
  order: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('InspectionCheckpoint', inspectionCheckpointSchema);

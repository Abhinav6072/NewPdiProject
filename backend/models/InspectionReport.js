const mongoose = require('mongoose');

const inspectionResultItemSchema = new mongoose.Schema({
  checkpointId: { type: mongoose.Schema.Types.ObjectId, ref: 'InspectionCheckpoint' },
  categoryName: { type: String, required: true },
  title: { type: String, required: true },
  status: {
    type: String,
    enum: ['Pending', 'Pass', 'Minor Issue', 'Major Issue', 'Not Applicable'],
    default: 'Pending',
  },
  remarks: { type: String, default: '' },
  photos: [{ type: String }],
  videoUrl: { type: String, default: '' },
  aiTag: { type: String, default: '' },
}, { _id: false });

const inspectionReportSchema = new mongoose.Schema({
  reportId: { type: String, unique: true, index: true },
  verificationCode: { type: String, unique: true, index: true },
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
  bookingId: { type: String, required: true, index: true },
  inspector: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  status: {
    type: String,
    enum: ['Draft', 'Paused', 'Submitted', 'Under Admin Review', 'Changes Requested', 'Approved', 'Published'],
    default: 'Draft',
    index: true,
  },
  startedAt: { type: Date, default: Date.now },
  lastSavedAt: { type: Date, default: Date.now },
  submittedAt: { type: Date, default: null },
  approvedAt: { type: Date, default: null },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  adminRemarks: { type: String, default: '' },
  progressPercent: { type: Number, default: 0, min: 0, max: 100 },
  overallScore: { type: Number, default: 0, min: 0, max: 100 },
  overallCondition: {
    type: String,
    enum: ['Pending', 'Excellent', 'Good', 'Fair', 'Needs Attention', 'Critical'],
    default: 'Pending',
  },
  categoryScores: [{
    categoryName: String,
    score: Number,
    passCount: Number,
    minorCount: Number,
    majorCount: Number,
    naCount: Number,
  }],
  results: [inspectionResultItemSchema],
  inspectorSummary: { type: String, default: '' },
  aiSummary: {
    text: { type: String, default: '' },
    missingInfo: [{ type: String }],
    generatedAt: { type: Date, default: null },
    aiAssisted: { type: Boolean, default: false },
  },
  auditHistory: [{
    action: String,
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    note: String,
    at: { type: Date, default: Date.now },
  }],
}, { timestamps: true });

inspectionReportSchema.pre('save', function (next) {
  if (!this.reportId) {
    this.reportId = 'RPT_' + Date.now().toString(36).toUpperCase() + '_' + Math.random().toString(36).substring(2, 5).toUpperCase();
  }
  if (!this.verificationCode) {
    this.verificationCode = 'VRF-' + Math.random().toString(36).substring(2, 10).toUpperCase();
  }
  next();
});

module.exports = mongoose.model('InspectionReport', inspectionReportSchema);

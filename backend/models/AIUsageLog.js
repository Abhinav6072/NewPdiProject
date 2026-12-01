const mongoose = require('mongoose');

const aiUsageLogSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  feature: {
    type: String,
    enum: ['report_assist', 'support_chat', 'image_assist', 'analytics_summary'],
    required: true,
  },
  provider: { type: String, default: 'local-structured' },
  inputTokensEstimate: { type: Number, default: 0 },
  outputTokensEstimate: { type: Number, default: 0 },
  status: { type: String, enum: ['success', 'escalated', 'blocked', 'error'], default: 'success' },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true });

module.exports = mongoose.model('AIUsageLog', aiUsageLogSchema);

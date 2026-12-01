const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, trim: true, default: '' },
  passwordHash: { type: String, required: true },
  role: { type: mongoose.Schema.Types.ObjectId, ref: 'Role', default: null },
  isActive: { type: Boolean, default: true },
  assignedLocations: [{ type: String }],
  specialty: { type: String, default: '' },
  refreshTokenHash: { type: String, default: null },
  lastLoginAt: { type: Date, default: null },
  isDeleted: { type: Boolean, default: false },
}, { timestamps: true });

userSchema.virtual('password')
  .set(function (pw) {
    this.passwordHash = bcrypt.hashSync(pw, 10);
  });

userSchema.methods.comparePassword = function (pw) {
  return bcrypt.compareSync(pw, this.passwordHash);
};

module.exports = mongoose.model('User', userSchema);

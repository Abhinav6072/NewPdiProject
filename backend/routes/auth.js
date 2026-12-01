const express = require('express');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const User = require('../models/User');
const Role = require('../models/Role');
const { authenticate } = require('../middleware/auth');
const { logAudit } = require('../utils/audit');
const {
  resolveRoleName,
  hashToken,
  generateAccessToken,
  generateRefreshToken,
  setAuthCookies,
  clearAuthCookies,
} = require('../utils/token');

const router = express.Router();

const signupSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().email('Valid email required'),
  phone: z.string().max(20).optional().default(''),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
});

const loginSchema = z.object({
  email: z.string().email('Valid email required'),
  password: z.string().min(1, 'Password is required'),
  portal: z.enum(['client', 'admin']).optional().default('client'),
});

router.get('/ping', (req, res) => res.json({ message: 'Auth service alive' }));

router.post('/signup', async (req, res) => {
  try {
    const parsed = signupSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.errors[0]?.message || 'Invalid signup input' });
    }
    const { name, email, phone, password } = parsed.data;
    const normalizedEmail = email.toLowerCase().trim();

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) return res.status(409).json({ message: 'An account with this email already exists' });

    let role = await Role.findOne({ name: 'Customer' });
    if (!role) role = await Role.create({ name: 'Customer', permissions: ['booking:create', 'booking:read_own'] });

    const user = new User({ name, email: normalizedEmail, phone, role: role._id });
    user.password = password;

    const refreshToken = generateRefreshToken();
    user.refreshTokenHash = hashToken(refreshToken);
    user.lastLoginAt = new Date();
    await user.save();

    const populated = await User.findById(user._id).populate('role');
    const accessToken = generateAccessToken(populated);
    setAuthCookies(res, accessToken, refreshToken);

    await logAudit({
      req,
      actor: { id: user._id, email: user.email, role: 'Customer' },
      action: 'USER_SIGNUP',
      resourceType: 'User',
      resourceId: user._id,
    });

    res.status(201).json({
      message: 'Account created successfully',
      user: {
        id: populated._id,
        name: populated.name,
        email: populated.email,
        phone: populated.phone,
        role: resolveRoleName(populated.role),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error during signup' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.errors[0]?.message || 'Invalid credentials format' });
    }
    const { email, password, portal } = parsed.data;
    const user = await User.findOne({ email: email.toLowerCase().trim(), isDeleted: false }).populate('role');
    if (!user || !user.comparePassword(password)) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    if (!user.isActive) {
      return res.status(403).json({ message: 'Account is deactivated. Contact administrator.' });
    }

    const roleName = resolveRoleName(user.role);
    if (portal === 'admin' && roleName !== 'Admin') {
      await logAudit({
        req,
        actor: { id: user._id, email: user.email, role: roleName },
        action: 'UNAUTHORIZED_ADMIN_LOGIN_ATTEMPT',
        resourceType: 'User',
        resourceId: user._id,
      });
      return res.status(403).json({ message: 'Access denied: only Administrator accounts are authorized for the Admin Panel.' });
    }

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken();
    user.refreshTokenHash = hashToken(refreshToken);
    user.lastLoginAt = new Date();
    await user.save();

    setAuthCookies(res, accessToken, refreshToken);

    await logAudit({
      req,
      actor: { id: user._id, email: user.email, role: roleName },
      action: 'USER_LOGIN',
      resourceType: 'User',
      resourceId: user._id,
    });

    res.json({
      message: 'Logged in',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: roleName,
        assignedLocations: user.assignedLocations || [],
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error during login' });
  }
});

router.get('/me', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate('role').select('-passwordHash -refreshTokenHash');
    if (!user || !user.isActive || user.isDeleted) {
      return res.status(401).json({ message: 'Session no longer active' });
    }
    res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: resolveRoleName(user.role),
        assignedLocations: user.assignedLocations || [],
        specialty: user.specialty || '',
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.patch('/profile', authenticate, async (req, res) => {
  try {
    const schema = z.object({
      name: z.string().min(2).max(80).optional(),
      phone: z.string().max(20).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: 'Invalid profile update' });

    const user = await User.findByIdAndUpdate(req.user.id, parsed.data, { new: true })
      .populate('role')
      .select('-passwordHash -refreshTokenHash');
    res.json({
      message: 'Profile updated',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: resolveRoleName(user.role),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/refresh', async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken;
    const oldAccess = req.cookies?.accessToken;
    if (!refreshToken || !oldAccess) {
      return res.status(401).json({ message: 'Missing refresh credentials' });
    }
    const payload = jwt.verify(oldAccess, process.env.JWT_ACCESS_SECRET, { ignoreExpiration: true });
    const user = await User.findById(payload.sub).populate('role');
    if (!user || !user.isActive || user.refreshTokenHash !== hashToken(refreshToken)) {
      return res.status(401).json({ message: 'Invalid or rotated refresh token' });
    }

    const newAccess = generateAccessToken(user);
    const newRefresh = generateRefreshToken();
    user.refreshTokenHash = hashToken(newRefresh);
    await user.save();

    setAuthCookies(res, newAccess, newRefresh);
    res.json({ message: 'Session refreshed' });
  } catch (err) {
    console.error(err);
    res.status(401).json({ message: 'Unable to refresh session' });
  }
});

router.post('/logout', async (req, res) => {
  try {
    const token = req.cookies?.accessToken;
    if (token) {
      try {
        const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET, { ignoreExpiration: true });
        await User.findByIdAndUpdate(payload.sub, { refreshTokenHash: null });
      } catch (_) {
        // ignore invalid token during logout
      }
    }
  } finally {
    clearAuthCookies(res);
    res.json({ message: 'Logged out' });
  }
});

module.exports = router;

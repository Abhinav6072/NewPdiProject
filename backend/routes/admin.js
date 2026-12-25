const express = require('express');
const User = require('../models/User');
const Role = require('../models/Role');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Package = require('../models/Package');
const InspectionCategory = require('../models/InspectionCategory');
const InspectionCheckpoint = require('../models/InspectionCheckpoint');
const InspectionReport = require('../models/InspectionReport');
const CompanySettings = require('../models/CompanySettings');
const SupportTicket = require('../models/SupportTicket');
const AuditLog = require('../models/AuditLog');
const AIUsageLog = require('../models/AIUsageLog');
const { authenticate, authorize } = require('../middleware/auth');
const { logAudit } = require('../utils/audit');

const router = express.Router();

// Protect every admin route
router.use(authenticate, authorize('Admin'));

// Overview KPIs & analytics
router.get('/overview', async (req, res) => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [
      totalBookings,
      todaysBookings,
      pendingBookings,
      completedInspections,
      paidPayments,
      recentBookings,
      recentAuditLogs,
      roles,
    ] = await Promise.all([
      Booking.countDocuments({ isDeleted: false }),
      Booking.countDocuments({ isDeleted: false, createdAt: { $gte: startOfToday } }),
      Booking.countDocuments({ isDeleted: false, status: { $in: ['Pending', 'Confirmed', 'Inspector Assigned'] } }),
      Booking.countDocuments({ isDeleted: false, status: { $in: ['Approved', 'Report Published', 'Completed'] } }),
      Payment.find({ status: 'Paid' }).select('amount'),
      Booking.find({ isDeleted: false }).sort({ createdAt: -1 }).limit(6).populate('assignedInspector', 'name'),
      AuditLog.find().sort({ createdAt: -1 }).limit(12),
      Role.find(),
    ]);

    const roleIds = Object.fromEntries(roles.map((r) => [r.name, r._id]));
    const [activeInspectors, totalCustomers, pendingReports] = await Promise.all([
      roleIds.Inspector ? User.countDocuments({ role: roleIds.Inspector, isActive: true, isDeleted: false }) : 0,
      roleIds.Customer ? User.countDocuments({ role: roleIds.Customer, isDeleted: false }) : 0,
      InspectionReport.countDocuments({ status: { $in: ['Submitted', 'Under Admin Review'] } }),
    ]);

    const totalRevenue = paidPayments.reduce((s, p) => s + (p.amount || 0), 0);

    res.json({
      kpis: {
        totalBookings,
        todaysBookings,
        pendingBookings,
        completedInspections,
        activeInspectors,
        totalCustomers,
        pendingReports,
        totalRevenue,
      },
      recentBookings,
      recentAuditLogs,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load admin overview' });
  }
});

// List users (filterable by role)
router.get('/users', async (req, res) => {
  try {
    const users = await User.find({ isDeleted: false })
      .populate('role', 'name')
      .select('-passwordHash -refreshTokenHash')
      .sort({ createdAt: -1 });
    res.json({
      users: users.map((u) => ({
        ...u.toObject(),
        roleName: u.role?.name || 'Customer',
      })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load users' });
  }
});

// Create Inspector or Admin account
router.post('/inspectors', async (req, res) => {
  try {
    const { name, email, phone = '', password, assignedLocations = [], specialty = '', roleName = 'Inspector' } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }
    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) return res.status(409).json({ message: 'Email already registered' });

    const role = await Role.findOne({ name: roleName });
    if (!role) return res.status(400).json({ message: 'Invalid role' });

    const user = new User({
      name,
      email: email.toLowerCase().trim(),
      phone,
      role: role._id,
      assignedLocations,
      specialty,
      isActive: true,
    });
    user.password = password;
    await user.save();

    await logAudit({
      req,
      action: 'USER_CREATED_BY_ADMIN',
      resourceType: 'User',
      resourceId: user._id,
      details: { email: user.email, roleName },
    });

    res.status(201).json({ message: `${roleName} account created`, user: { id: user._id, name: user.name, email: user.email, roleName } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to create account' });
  }
});

// Update user active status or assigned locations
router.patch('/users/:id', async (req, res) => {
  try {
    const updates = {};
    if (typeof req.body.isActive === 'boolean') updates.isActive = req.body.isActive;
    if (Array.isArray(req.body.assignedLocations)) updates.assignedLocations = req.body.assignedLocations;
    if (typeof req.body.specialty === 'string') updates.specialty = req.body.specialty;

    const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true })
      .populate('role', 'name')
      .select('-passwordHash -refreshTokenHash');
    if (!user) return res.status(404).json({ message: 'User not found' });

    await logAudit({
      req,
      action: 'USER_UPDATED_BY_ADMIN',
      resourceType: 'User',
      resourceId: user._id,
      details: updates,
    });

    res.json({ message: 'User updated', user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to update user' });
  }
});

// Company Settings management
router.get('/settings', async (req, res) => {
  const settings = await CompanySettings.findOne({ tenantId: 'default' });
  res.json({ settings });
});

router.put('/settings', async (req, res) => {
  try {
    const cleanUpdates = { ...req.body };
    delete cleanUpdates._id;
    delete cleanUpdates.__v;
    delete cleanUpdates.tenantId;
    delete cleanUpdates.createdAt;
    delete cleanUpdates.updatedAt;

    if (Array.isArray(cleanUpdates.locations)) {
      cleanUpdates.locations = cleanUpdates.locations.map((s) => String(s).trim()).filter(Boolean);
    }
    if (Array.isArray(cleanUpdates.vehicleBrands)) {
      cleanUpdates.vehicleBrands = cleanUpdates.vehicleBrands.map((s) => String(s).trim()).filter(Boolean);
    }

    const settings = await CompanySettings.findOneAndUpdate(
      { tenantId: 'default' },
      { $set: cleanUpdates },
      { new: true, upsert: true, runValidators: true }
    );
    await logAudit({ req, action: 'SETTINGS_UPDATED', resourceType: 'CompanySettings', resourceId: 'default' });
    res.json({ message: 'Company settings updated', settings });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message || 'Failed to update settings' });
  }
});

// Packages CRUD
router.get('/packages', async (req, res) => {
  const packages = await Package.find().sort({ price: 1 });
  res.json({ packages });
});

router.post('/packages', async (req, res) => {
  try {
    const pkg = await Package.create(req.body);
    res.status(201).json({ message: 'Package created', pkg });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.put('/packages/:id', async (req, res) => {
  try {
    const pkg = await Package.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ message: 'Package updated', pkg });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/packages/:id', async (req, res) => {
  await Package.findByIdAndDelete(req.params.id);
  res.json({ message: 'Package deleted' });
});

// Checkpoints CRUD
router.get('/checkpoints', async (req, res) => {
  const [categories, checkpoints] = await Promise.all([
    InspectionCategory.find().sort({ order: 1 }),
    InspectionCheckpoint.find().sort({ order: 1 }),
  ]);
  res.json({ categories, checkpoints });
});

router.post('/checkpoints', async (req, res) => {
  try {
    const { categoryId, title, description = '', severityWeight = 2 } = req.body;
    const cat = await InspectionCategory.findById(categoryId);
    if (!cat) return res.status(404).json({ message: 'Category not found' });

    const cp = await InspectionCheckpoint.create({
      category: cat._id,
      categoryName: cat.name,
      title,
      description,
      severityWeight,
    });
    res.status(201).json({ message: 'Checkpoint added', checkpoint: cp });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/checkpoints/:id', async (req, res) => {
  await InspectionCheckpoint.findByIdAndDelete(req.params.id);
  res.json({ message: 'Checkpoint removed' });
});

// Support Tickets & Audit Logs & AI Usage Logs
router.get('/tickets', async (req, res) => {
  const tickets = await SupportTicket.find().sort({ createdAt: -1 });
  res.json({ tickets });
});

router.patch('/tickets/:id', async (req, res) => {
  const ticket = await SupportTicket.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json({ message: 'Ticket updated', ticket });
});

router.get('/audit-logs', async (req, res) => {
  const [auditLogs, aiLogs] = await Promise.all([
    AuditLog.find().sort({ createdAt: -1 }).limit(100),
    AIUsageLog.find().sort({ createdAt: -1 }).limit(50),
  ]);
  res.json({ auditLogs, aiLogs });
});

module.exports = router;

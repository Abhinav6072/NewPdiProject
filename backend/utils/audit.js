const AuditLog = require('../models/AuditLog');
const Notification = require('../models/Notification');

/**
 * Record a non-blocking audit log entry.
 */
async function logAudit({ req, actor, action, resourceType = '', resourceId = '', details = {} }) {
  try {
    await AuditLog.create({
      actor: actor?.id || actor?._id || req?.user?.id || null,
      actorEmail: actor?.email || req?.user?.email || 'system',
      actorRole: actor?.role || req?.user?.role || 'system',
      action,
      resourceType,
      resourceId: resourceId ? String(resourceId) : '',
      details,
      ip: req?.ip || '',
    });
  } catch (err) {
    console.error('AuditLog error:', err.message);
  }
}

/**
 * Create a user notification non-blockingly.
 */
async function notifyUser({ userId, title, message, type = 'info', link = '' }) {
  if (!userId) return;
  try {
    await Notification.create({ user: userId, title, message, type, link });
  } catch (err) {
    console.error('Notification error:', err.message);
  }
}

module.exports = { logAudit, notifyUser };

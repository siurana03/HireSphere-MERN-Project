const ActivityLog = require('../models/ActivityLog');

/**
 * Record an audit/activity entry without blocking the main request on non-critical failures.
 */
const logActivity = async ({ userId, action, entityType, entityId = null, details = '' }) => {
  try {
    if (!userId) return;
    await ActivityLog.create({
      userId,
      action,
      entityType,
      entityId,
      details,
    });
  } catch (err) {
    console.error('Activity log write failed:', err.message);
  }
};

module.exports = { logActivity };

const Notification = require('../models/Notification');

/**
 * Persist a notification in MongoDB and emit a real-time Socket.IO event if connected.
 */
const createNotification = async (app, { userId, title, message, type = 'system', relatedId = null }) => {
  if (!userId) return null;

  const notification = await Notification.create({
    userId,
    title,
    message,
    type,
    relatedId,
  });

  if (app && typeof app.get === 'function') {
    const io = app.get('io');
    if (io) {
      io.to(`user:${userId.toString()}`).emit('notification:new', notification);
    }
  }

  return notification;
};

module.exports = { createNotification };

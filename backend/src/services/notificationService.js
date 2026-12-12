const Notification = require('../models/Notification');

exports.notify = async ({
  recipient,
  sender,
  type,
  title,
  message,
  link
}) => {
  if (!recipient) return null;

  if (sender && String(recipient) === String(sender)) {
    return null;
  }

  const notification = await Notification.create({
    recipient,
    sender,
    type,
    title,
    message,
    link
  });

  try {
    const { emitNotification } = require('../realtime/socket');
    await emitNotification(notification);
  } catch (error) {
    console.error('[Notification delivery]', error.message);
  }

  return notification;
};

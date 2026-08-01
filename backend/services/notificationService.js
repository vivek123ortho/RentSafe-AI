import Notification from "../models/Notification.js";

/**
 * Creates a persisted Notification and, if a Socket.io instance is passed,
 * emits it in real-time to the recipient's private room (see server.js's
 * "join" handler — each connected client joins a room named after their
 * own user ID). This is best-effort: if the emit fails for any reason, the
 * notification is still saved and will show up next time the recipient
 * fetches their notification list.
 */
export const createAndEmitNotification = async ({
  io,
  recipient,
  type,
  title,
  message,
  relatedProperty = null,
  relatedBooking = null,
}) => {
  const notification = await Notification.create({
    recipient,
    type,
    title,
    message,
    relatedProperty,
    relatedBooking,
  });

  try {
    if (io) {
      io.to(recipient.toString()).emit("notification", notification);
    }
  } catch (err) {
    console.warn("Failed to emit real-time notification:", err.message);
  }

  return notification;
};

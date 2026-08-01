import { createContext, useContext, useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import toast from "react-hot-toast";
import { useAuth } from "./AuthContext";
import { notificationService } from "../services/notificationService";

const NotificationContext = createContext(null);

// Socket.io connects to the server root, not the "/api"-prefixed REST base —
// derive it from VITE_API_URL rather than hardcoding a second env var.
const SOCKET_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/api\/?$/, "");

export const NotificationProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const socketRef = useRef(null);

  // Fetch persisted notifications whenever the user logs in
  useEffect(() => {
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    const fetchNotifications = async () => {
      try {
        const res = await notificationService.getAll({ limit: 20 });
        setNotifications(res.notifications);
        setUnreadCount(res.unreadCount);
      } catch (err) {
        // Background fetch — fail silently (not disruptive to show a toast
        // for something the user didn't directly trigger) but log for
        // debugging network/server issues.
        console.warn("Failed to load notifications:", err.message);
      }
    };
    fetchNotifications();
  }, [isAuthenticated]);

  // Connect Socket.io and join the user's private room whenever logged in
  useEffect(() => {
    if (!isAuthenticated || !user?._id) {
      socketRef.current?.disconnect();
      socketRef.current = null;
      return;
    }

    const socket = io(SOCKET_URL, { withCredentials: true });
    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("join", user._id);
    });

    socket.on("connect_error", (err) => {
      console.warn("Notification socket connection error:", err.message);
    });

    socket.on("notification", (notification) => {
      setNotifications((prev) => {
        // Defensive de-duplication: guards against the same notification
        // ever appearing twice (e.g. from a brief overlapping socket
        // connection during React StrictMode's double-effect-invocation in
        // development, or a reconnect racing with an in-flight event).
        if (prev.some((n) => n._id === notification._id)) return prev;
        return [notification, ...prev];
      });
      setUnreadCount((prev) => prev + 1);
      toast(notification.title, { icon: "🔔" });
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [isAuthenticated, user?._id]);

  const markAsRead = async (id) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      // User-initiated action — give feedback rather than failing silently,
      // since a click that visibly does nothing looks broken.
      toast.error(err.response?.data?.message || "Failed to mark notification as read");
    }
  };

  const markAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to mark all notifications as read");
    }
  };

  return (
    <NotificationContext.Provider value={{ notifications, unreadCount, markAsRead, markAllAsRead }}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) throw new Error("useNotifications must be used within a NotificationProvider");
  return context;
};

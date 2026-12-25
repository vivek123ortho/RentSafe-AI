// MUST be the very first import. In ES modules, all `import` statements are
// hoisted and executed before any other top-level code in this file runs —
// so if dotenv.config() were called later (even earlier in the source text),
// modules imported above it (like ./config/passport.js) would already have
// read process.env before the .env file was loaded, causing them to see
// undefined values. Importing "dotenv/config" here runs dotenv's loading
// as a side effect of the import itself, guaranteeing it happens first.
import "dotenv/config";

import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import mongoSanitize from "express-mongo-sanitize";
import xss from "xss-clean";
import http from "http";
import { Server as SocketIOServer } from "socket.io";
import passport from "./config/passport.js";

import connectDB from "./config/db.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";
import { apiLimiter } from "./middleware/rateLimiter.js";

connectDB();

const app = express();
const server = http.createServer(app);

// Trust Render / reverse-proxy headers so express-rate-limit uses real client IPs
app.set("trust proxy", 1);

// Socket.io setup (used later for real-time chat, Phase 6+)
const io = new SocketIOServer(server, {
  cors: { origin: process.env.CLIENT_URL, credentials: true },
});
app.set("io", io); // accessible in controllers via req.app.get('io')

// ---------- Core middleware ----------
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(mongoSanitize()); // strips $ and . from req.body/query/params (NoSQL injection)
app.use(xss()); // sanitizes user input from malicious HTML/JS
app.use(morgan(process.env.NODE_ENV === "development" ? "dev" : "combined"));
app.use("/api", apiLimiter);
app.use(passport.initialize());

// ---------- Health check ----------
app.get("/api/health", (req, res) => {
  res.json({ success: true, message: "RentSafe AI API is running 🚀" });
});

// ---------- Route mounting (uncomment as each phase is built) ----------
import authRoutes from "./routes/authRoutes.js";
app.use("/api/auth", authRoutes);
import propertyRoutes from "./routes/propertyRoutes.js";
app.use("/api/property", propertyRoutes);
import mapRoutes from "./routes/mapRoutes.js";
app.use("/api/map", mapRoutes);
import aiRoutes from "./routes/aiRoutes.js";
app.use("/api/ai", aiRoutes);
import reviewRoutes from "./routes/reviewRoutes.js";
app.use("/api/review", reviewRoutes);
import bookingRoutes from "./routes/bookingRoutes.js";
app.use("/api/booking", bookingRoutes);
import notificationRoutes from "./routes/notificationRoutes.js";
app.use("/api/notification", notificationRoutes);
import favoriteRoutes from "./routes/favoriteRoutes.js";
app.use("/api/favorite", favoriteRoutes);
import analyticsRoutes from "./routes/analyticsRoutes.js";
app.use("/api/analytics", analyticsRoutes);
import adminRoutes from "./routes/adminRoutes.js";
app.use("/api/admin", adminRoutes);
import aiHistoryRoutes from "./routes/aiHistoryRoutes.js";
app.use("/api/ai-history", aiHistoryRoutes);
// import chatRoutes from "./routes/chatRoutes.js";
// app.use("/api/chat", chatRoutes);
// import reportRoutes from "./routes/reportRoutes.js";
// app.use("/api/report", reportRoutes);
// import userRoutes from "./routes/userRoutes.js";
// app.use("/api/user", userRoutes);

// ---------- Socket.io connection ----------
io.on("connection", (socket) => {
  console.log(`🔌 Socket connected: ${socket.id}`);

  // Phase 6: the frontend emits "join" with the logged-in user's ID right
  // after connecting, so notifications can be targeted to that user's room
  // (see services/notificationService.js) instead of broadcasting to everyone.
  socket.on("join", (userId) => {
    if (userId) {
      socket.join(userId.toString());
      console.log(`🔌 Socket ${socket.id} joined room for user ${userId}`);
    }
  });

  socket.on("disconnect", () => {
    console.log(`🔌 Socket disconnected: ${socket.id}`);
  });
});

// ---------- Error handling (must be last) ----------
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});

const db = require("./config/db");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");

let io;

function initializeSocketServer(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: "*", // restrict later
      methods: ["GET", "POST"],
    },
  });

  /* 🔐 SOCKET AUTH MIDDLEWARE */
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;

      if (!token) {
        return next(new Error("Authentication error: No token"));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      if (!Number.isInteger(decoded.user_id) || decoded.user_id <= 0) {
        return next(new Error("Authentication error: Invalid user"));
      }

      // attach user to socket
      socket.user = {
        id: decoded.user_id,
        email: decoded.email,
      };

      next();
    } catch (err) {
      next(new Error("Authentication error: Invalid token"));
    }
  });

  io.on("connection", (socket) => {
    socket.join(`user_${socket.user.id}`);
    console.log(
      `✅ Socket connected | user=${socket.user.id} | socket=${socket.id}`
    );

    /* JOIN VEHICLE ROOM */
    socket.on("join_vehicle", async (vehicleId) => {
      if (!/^\d+$/.test(String(vehicleId))) return;
      try {
        const { rows } = await db.query("SELECT vehicle_id FROM vehicles WHERE vehicle_id = $1 AND user_id = $2 AND is_deleted = FALSE", [vehicleId, socket.user.id]);
        if (!rows.length) return;
        socket.join(`vehicle_${vehicleId}`);
      } catch (error) {
        console.error("Vehicle subscription failed:", error.message);
        return;
      }
      console.log(
        `🚗 User ${socket.user.id} joined vehicle_${vehicleId}`
      );
    });

    socket.on("leave_vehicle", (vehicleId) => socket.leave(`vehicle_${vehicleId}`));
    socket.on("disconnect", () => {
      console.log(
        `❌ Socket disconnected | user=${socket.user.id} | socket=${socket.id}`
      );
    });
  });

  console.log("🔐 Secure Socket.IO server initialized");
}

function emitLiveUpdate(vehicleId, gpsData) {
  if (!io) return;

  io.to(`vehicle_${vehicleId}`).emit("vehicle_update", {
    vehicle_id: vehicleId,
    ...gpsData,
    timestamp: new Date().toISOString(),
  });
}

function emitUserAlert(userId, alert) {
  io?.to(`user_${userId}`).emit("new_alert", alert);
}

module.exports = {
  emitUserAlert,
  initializeSocketServer,
  emitLiveUpdate,
};

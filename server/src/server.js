const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const http = require("http");
const { Server } = require("socket.io");
const connectDB = require("./config/db");
const groupRoutes = require("./routes/groupRoutes");
const expenseRoutes = require("./routes/expenseRoutes");
const balanceRoutes = require("./routes/balanceRoutes");
const settlementRoutes = require("./routes/settlementRoutes");
const authRoutes = require("./routes/authRoutes");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

const User = require("./models/User");
const Group = require("./models/Group");



dotenv.config();

const app = express();
const server = http.createServer(app);


const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    methods: ["GET", "POST"],
  },
});

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173",
}));

app.use(express.json());
app.use("/api/groups", groupRoutes);
app.use("/api/expenses", expenseRoutes);
app.use("/api/balances", balanceRoutes);
app.use("/api/settlements", settlementRoutes);
app.use("/api/auth", authRoutes);

// Authenticate Socket.IO connections
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;

    if (!token) {
      return next(new Error("Authentication required"));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!mongoose.Types.ObjectId.isValid(decoded.userId)) {
      return next(new Error("Invalid authentication token"));
    }

    const user = await User.findById(decoded.userId);

    if (!user) {
      return next(new Error("User not found"));
    }

    socket.userId = user._id.toString();

    next();
  } catch (error) {
    next(new Error("Invalid or expired token"));
  }
});





app.get("/", (req, res) => {
  res.json({
    message: "SplitSnap API is running 🚀",
  });
});

io.on("connection", (socket) => {
  console.log("Authenticated user connected:", socket.userId);

  socket.on("join_group", async (groupId) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(groupId)) {
        return;
      }

      // Verify user belongs to this group
      const group = await Group.findOne({
        _id: groupId,
        "members.user": socket.userId,
      }).select("_id");

      if (!group) {
        socket.emit("group_error", {
          message: "You are not a member of this group",
        });
        return;
      }

      socket.join(`group:${groupId}`);

      socket.emit("group_joined", {
        groupId,
        message: "Successfully joined group room",
      });

      console.log(`User ${socket.userId} joined group ${groupId}`);
    } catch (error) {
      console.error("Socket group join error:", error);
    }
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

app.set("io", io);


const PORT = process.env.PORT || 5100;

const startServer = async () => {
  await connectDB();

  server.listen(PORT, () => {
    console.log(`SplitSnap server running on port ${PORT}`);
  });
};

startServer();
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");

dotenv.config();

const meetingRoutes = require("./routes/meetingRoutes");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_ORIGIN || "*",
    methods: ["GET", "POST"]
  }
});

io.on("connection", (socket) => {
  socket.on("join-meeting", ({ meetingId, userId, userName }) => {
    socket.join(meetingId);

    // Notify others in the room about the new participant
    socket.to(meetingId).emit("user-joined", {
      socketId: socket.id,
      userId,
      userName
    });
  });

  // Chat
  socket.on("chat-message", ({ meetingId, message }) => {
    io.to(meetingId).emit("chat-message", message);
  });

  // Emoji reactions
  socket.on("emoji-reaction", ({ meetingId, reaction }) => {
    io.to(meetingId).emit("emoji-reaction", reaction);
  });

  socket.on("leave-meeting", ({ meetingId }) => {
    socket.leave(meetingId);
    socket.to(meetingId).emit("user-left", {
      socketId: socket.id,
      userId: null,
      userName: null
    });
  });

  socket.on("disconnect", () => {
    // The client should have already emitted leave-meeting; no-op here
  });
});

// Middleware
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "*", credentials: true }));
app.use(express.json());

// Routes
app.use("/api/meetings", meetingRoutes);

// MongoDB connection
const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://localhost:27017/googlemeet_clone";

mongoose
  .connect(MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
  })
  .then(() => {
    console.log("MongoDB connected");
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err);
  });

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});


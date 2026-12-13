require("dotenv").config();

const http = require("http");
const express = require("express");
const { Server } = require("socket.io");
const authRoutes = require("./src/routes/auth.routes");
const notesRoutes = require("./src/routes/notes.routes");
const { authenticateSocket } = require("./src/middleware/auth");
const { chatEvents } = require("./src/events/chat.events");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: process.env.CLIENT_ORIGIN || "*", methods: ["GET", "POST"] }
});

app.use(express.json({ limit: "20kb" }));
app.get("/", (_req, res) => res.json({
  message: "Secure Connect API is running",
  endpoints: ["/api/auth/signup", "/api/auth/login", "/api/notes"]
}));
app.use("/api/auth", authRoutes);
app.use("/api/notes", notesRoutes);
app.use((req, res) => res.status(404).json({ error: "Route not found" }));
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || "Internal server error" });
});

io.use(authenticateSocket);
io.on("connection", (socket) => {
  const room = "general";
  socket.join(room);
  console.log(`User connected: ${socket.id} (${socket.user.email})`);
  console.log(`${socket.id} joined room ${room}`);
  socket.emit("chat:ready", { room, message: "Connected to Secure Connect chat" });

  socket.on("chat:send", (payload = {}) => {
    const message = String(payload.message || "").trim();
    const targetRoom = String(payload.room || room).trim() || room;
    if (!message || message.length > 1000) {
      socket.emit("chat:error", { error: "Message must contain 1–1000 characters" });
      return;
    }
    chatEvents.emit("message", {
      id: require("crypto").randomUUID(),
      room: targetRoom,
      senderId: socket.user.id,
      sender: socket.user.email,
      message,
      sentAt: new Date().toISOString()
    });
  });

  socket.on("disconnect", (reason) => {
    console.log(`User disconnected: ${socket.id} (${reason})`);
  });
});

chatEvents.on("message", (eventPayload) => {
  const room = eventPayload.room || "general";
  console.log(`[${room}] ${eventPayload.sender}: ${eventPayload.message}`);
  io.to(room).emit("chat:message", eventPayload);
});

const PORT = Number(process.env.PORT || 3000);
server.listen(PORT, () => console.log(`Secure Connect server listening on http://localhost:${PORT}`));
require('dotenv').config();
require('express-async-errors');

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');

const authRoutes    = require('./routes/auth.routes');
const meetingRoutes = require('./routes/meeting.routes');
const taskRoutes    = require('./routes/task.routes');
const chatRoutes    = require('./routes/chat.routes');
const roomRoutes    = require('./routes/room.routes');

const { errorHandler } = require('./middleware/error.middleware');
const { authenticate }  = require('./middleware/auth.middleware');
const { initSignaling } = require('./socket/signaling');

const app    = express();
const server = http.createServer(app); // Socket.io için http server
const PORT   = process.env.PORT || 5000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

// ── Socket.io ─────────────────────────────────────────────────────────────────
const io = new Server(server, {
  cors: {
    origin: FRONTEND_URL,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});
initSignaling(io);

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({ origin: FRONTEND_URL, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// ── Rotalar ───────────────────────────────────────────────────────────────────
app.use('/api/auth',     authRoutes);
app.use('/api/meetings', authenticate, meetingRoutes);
app.use('/api/tasks',    authenticate, taskRoutes);
app.use('/api/chat',     authenticate, chatRoutes);
app.use('/api/rooms',    roomRoutes);

// ── Health ────────────────────────────────────────────────────────────────────
app.get('/health', (req, res) => res.json({ status: 'ok', time: new Date() }));

// ── Hata yakalayıcı ───────────────────────────────────────────────────────────
app.use(errorHandler);

server.listen(PORT, () => {
  console.log(`✅ MeetSage backend çalışıyor → http://localhost:${PORT}`);
});

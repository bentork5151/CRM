'use strict';

// 🔥 FORCE .env LOAD (IMPORTANT FIX)
require('dotenv').config({ path: __dirname + '/.env' });

// 🔍 DEBUG (check env loaded)
console.log("✅ ENV CHECK DB_PASSWORD:", process.env.DB_PASSWORD);

require('express-async-errors');

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { createServer } = require('http');
const { Server } = require('socket.io');
const path = require('path');

const { sequelize } = require('./config/models');
const { errorHandler } = require('./middleware/errors');

const app = express();
const httpServer = createServer(app);

// 🔌 Socket.io setup
const io = new Server(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    methods: ['GET', 'POST']
  },
});

app.set('io', io);

/* ── Security & logging ─────────────────────────────────────── */
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:5173',
    'http://localhost:3000'
  ],
  credentials: true
}));

app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

/* ── Rate limiter ───────────────────────────────────────────── */
app.use('/api/upload', rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { success: false, message: 'Too many uploads, slow down.' }
}));

app.use('/api/campaigns', rateLimit({
  windowMs: 60 * 1000,
  max: 60
}));

/* ── Static files ───────────────────────────────────────────── */
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

/* ── Routes ─────────────────────────────────────────────────── */
app.use('/api/upload', require('./routes/upload'));
app.use('/api/campaigns', require('./routes/campaigns'));
app.use('/api/leads', require('./routes/leads'));
app.use('/api/dashboard', require('./routes/dashboard'));

/* ── Health check ───────────────────────────────────────────── */
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    uptime: process.uptime(),
    env: process.env.NODE_ENV
  });
});

/* ── 404 handler ───────────────────────────────────────────── */
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.path} not found`
  });
});

/* ── Error handler ─────────────────────────────────────────── */
app.use(errorHandler);

/* ── Socket.io events ──────────────────────────────────────── */
io.on('connection', (socket) => {
  console.log(`🔌 Socket connected: ${socket.id}`);

  socket.on('disconnect', () => {
    console.log(`🔌 Socket disconnected: ${socket.id}`);
  });
});

/* ── Server Boot ───────────────────────────────────────────── */
const PORT = process.env.PORT || 5001; // 🔥 default 5001

async function boot() {
  try {
    await sequelize.authenticate();
    console.log('✅ MySQL connected');

    await sequelize.sync({ alter: true });
    console.log('✅ Tables synced');

    httpServer.listen(PORT, () => {
      console.log(`🚀 API → http://localhost:${PORT}/api`);
      console.log(`📡 Socket.io ready`);
    });

  } catch (err) {
    console.error('❌ Boot failed:', err.message);
    process.exit(1);
  }
}

boot();
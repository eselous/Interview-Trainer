const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env'), quiet: true });

if (!process.env.GEMINI_API_KEY || !process.env.GEMINI_API_KEY.trim()) {
  console.error('[CHYBA] Chýba GEMINI_API_KEY.');
  console.error('Skopíruj .env.example ako .env a doplň kľúč (https://aistudio.google.com/apikey).');
  process.exit(1);
}

const express = require('express');
const cookieParser = require('cookie-parser');
const sessionMiddleware = require('./middleware/session');
const interviewRoutes = require('./routes/interview');
const { checkConfig } = require('./services/aiService');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware na parsovanie JSON requestov
app.use(express.json({ limit: '50kb' }));

app.use(cookieParser());
app.use(sessionMiddleware);

// Servírovanie statických súborov (frontend)
app.use(express.static(path.join(__dirname, '../public')));

// Test endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server beží' });
});

app.use('/api', interviewRoutes);

const server = app.listen(PORT, () => {
  console.log(`Server beží na http://localhost:${PORT}`);
  checkConfig();
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`[CHYBA] Port ${PORT} je obsadený. Zmeň PORT v súbore .env (napr. PORT=3001).`);
  } else {
    console.error(err);
  }
  process.exit(1);
});
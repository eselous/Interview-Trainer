const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env'), quiet: true });

if (!process.env.GEMINI_API_KEY || !process.env.GEMINI_API_KEY.trim()) {
  console.error('[ERROR] GEMINI_API_KEY is missing.');
  console.error('Copy .env.example to .env and fill in your key (https://aistudio.google.com/apikey).');
  process.exit(1);
}

const express = require('express');
const cookieParser = require('cookie-parser');
const sessionMiddleware = require('./middleware/session');
const interviewRoutes = require('./routes/interview');
const { checkConfig } = require('./services/aiService');

const app = express();
const PORT = process.env.PORT || 3000;

// Parse JSON request bodies
app.use(express.json({ limit: '50kb' }));

app.use(cookieParser());
app.use(sessionMiddleware);

// Serve static files (frontend)
app.use(express.static(path.join(__dirname, '../public')));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

app.use('/api', interviewRoutes);

const server = app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  checkConfig();
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`[ERROR] Port ${PORT} is already in use. Change PORT in your .env file (e.g. PORT=3001).`);
  } else {
    console.error(err);
  }
  process.exit(1);
});
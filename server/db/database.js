const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, '../../data.sqlite');
const db = new Database(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    position TEXT NOT NULL,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    score INTEGER NOT NULL,
    strengths TEXT,
    improvements TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_attempts_session ON attempts (session_id, id);
`);

const insertStmt = db.prepare(`
  INSERT INTO attempts (session_id, position, question, answer, score, strengths, improvements)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);
const historyStmt = db.prepare(`
  SELECT id, position, question, answer, score, strengths, improvements, created_at
  FROM attempts
  WHERE session_id = ?
  ORDER BY id DESC
  LIMIT ?
`);
const statsStmt = db.prepare(`
  SELECT COUNT(*) as totalAttempts, AVG(score) as avgScore
  FROM attempts
  WHERE session_id = ?
`);
const recentQuestionsStmt = db.prepare(`
  SELECT question FROM attempts
  WHERE session_id = ? AND position = ? COLLATE NOCASE
  ORDER BY id DESC
  LIMIT ?
`);

function saveAttempt({ sessionId, position, question, answer, score, strengths, improvements }) {
  return insertStmt.run(sessionId, position, question, answer, score, strengths, improvements);
}

function getHistory(sessionId, limit = 50) {
  return historyStmt.all(sessionId, limit);
}

function getStats(sessionId) {
  return statsStmt.get(sessionId);
}

function getAttemptsByIds(sessionId, ids) {
  if (ids.length === 0) return [];
  const placeholders = ids.map(() => '?').join(',');
  return db.prepare(`
    SELECT id, position, question, answer, score, strengths, improvements
    FROM attempts
    WHERE session_id = ? AND id IN (${placeholders})
    ORDER BY id ASC
  `).all(sessionId, ...ids);
}

function getRecentQuestions(sessionId, position, limit = 25) {
  return recentQuestionsStmt.all(sessionId, position, limit).map(r => r.question);
}

module.exports = { saveAttempt, getHistory, getStats, getRecentQuestions, getAttemptsByIds };
const express = require('express');
const router = express.Router();
const { generateQuestion, evaluateAnswer, summarizeRound, describeError } = require('../services/aiService');
const { saveAttempt, getHistory, getStats, getRecentQuestions, getAttemptsByIds } = require('../db/database');

const MAX_POSITION_WORDS = 10;
const MAX_POSITION_LENGTH = 120;
const MAX_QUESTION_LENGTH = 1000;
const MAX_ANSWER_LENGTH = 5000;
const QUESTIONS_PER_ROUND = 5;

function isNonEmptyString(value, maxLength) {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= maxLength;
}

function isValidPosition(position) {
  if (!isNonEmptyString(position, MAX_POSITION_LENGTH)) return false;
  return position.trim().split(/\s+/).length <= MAX_POSITION_WORDS;
}

function sendAiError(res, err, fallback) {
  console.error(err);
  const message = describeError(err);
  const status = err.status === 429 || err.status === 503 ? err.status : 500;
  res.status(status).json({ error: message || fallback });
}

router.post('/question', async (req, res) => {
  const { position, level } = req.body || {};

  if (!isValidPosition(position)) {
    return res.status(400).json({ error: `Zadaj pozíciu (max ${MAX_POSITION_WORDS} slov)` });
  }

  const cleanPosition = position.trim();

  try {
    const question = await generateQuestion({
      sessionId: req.sessionId,
      position: cleanPosition,
      level,
      loadPrevious: () => getRecentQuestions(req.sessionId, cleanPosition)
    });
    res.json({ question });
  } catch (err) {
    sendAiError(res, err, 'Nepodarilo sa vygenerovať otázku');
  }
});

router.post('/answer', async (req, res) => {
  const { question, answer, position, level } = req.body || {};

  if (!isValidPosition(position)) {
    return res.status(400).json({ error: `Zadaj pozíciu (max ${MAX_POSITION_WORDS} slov)` });
  }
  if (!isNonEmptyString(question, MAX_QUESTION_LENGTH)) {
    return res.status(400).json({ error: 'Chýba otázka' });
  }
  if (typeof answer !== 'string' || answer.trim().length === 0) {
    return res.status(400).json({ error: 'Odpoveď nesmie byť prázdna' });
  }
  if (answer.length > MAX_ANSWER_LENGTH) {
    return res.status(400).json({ error: `Odpoveď je príliš dlhá (max ${MAX_ANSWER_LENGTH} znakov)` });
  }

  const cleanPosition = position.trim();
  const cleanAnswer = answer.trim();

  try {
    const feedback = await evaluateAnswer({ question, answer: cleanAnswer, position: cleanPosition, level });

    const saved = saveAttempt({
      sessionId: req.sessionId,
      position: cleanPosition,
      question,
      answer: cleanAnswer,
      score: feedback.score,
      strengths: feedback.strengths,
      improvements: feedback.improvements
    });

    res.json({ ...feedback, id: Number(saved.lastInsertRowid) });
  } catch (err) {
    sendAiError(res, err, 'Nepodarilo sa vyhodnotiť odpoveď');
  }
});

router.post('/summary', async (req, res) => {
  const { ids } = req.body || {};

  const validIds = Array.isArray(ids)
    ? [...new Set(ids)].filter(id => Number.isInteger(id) && id > 0)
    : [];
  if (validIds.length === 0 || validIds.length > QUESTIONS_PER_ROUND) {
    return res.status(400).json({ error: `Kolo musí mať 1 až ${QUESTIONS_PER_ROUND} zodpovedaných otázok` });
  }

  // Načítame len pokusy patriace tejto session – klient nemôže podstrčiť cudzie odpovede ani skóre
  const attempts = getAttemptsByIds(req.sessionId, validIds);
  if (attempts.length === 0) {
    return res.status(404).json({ error: 'Odpovede z tohto kola sa nenašli' });
  }

  try {
    const result = await summarizeRound({ position: attempts[0].position, attempts });
    res.json({
      ...result,
      questions: attempts.map(a => ({ question: a.question, score: a.score }))
    });
  } catch (err) {
    sendAiError(res, err, 'Nepodarilo sa vytvoriť celkové vyhodnotenie');
  }
});

router.get('/history', (req, res) => {
  try {
    const history = getHistory(req.sessionId);
    const stats = getStats(req.sessionId);
    res.json({ history, stats });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Nepodarilo sa načítať históriu' });
  }
});

module.exports = router;

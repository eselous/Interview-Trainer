const $ = (id) => document.getElementById(id);

const positionInput = $('position');
const positionError = $('positionError');
const startBtn = $('startBtn');
const questionText = $('questionText');
const progressText = $('progressText');
const answerInput = $('answerInput');
const submitBtn = $('submitBtn');
const skipBtn = $('skipBtn');
const nextBtn = $('nextBtn');
const finishBtn = $('finishBtn');
const historyList = $('historyList');
const statsText = $('statsText');

const views = ['setup', 'historyView', 'interview', 'feedback', 'summaryView'].map($);

const MAX_POSITION_WORDS = 10;
const QUESTIONS_PER_ROUND = 5;

let scoreChartInstance = null;
let currentPosition = null;
let currentQuestion = null;
let roundAttemptIds = [];
let questionRequestId = 0;

function showView(view) {
  views.forEach(v => v.classList.toggle('hidden', v !== view));
}

async function postJson(url, body) {
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  } catch {
    throw new Error('The server is not responding. Is it still running?');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Unknown server error');
  return data;
}

function isValidPosition(text) {
  const trimmed = text.trim();
  if (trimmed.length === 0) return false;
  return trimmed.split(/\s+/).length <= MAX_POSITION_WORDS;
}

function questionNumber() {
  return roundAttemptIds.length + 1;
}

// ---------- Round ----------

function startRound(position) {
  currentPosition = position;
  roundAttemptIds = [];
  showView($('interview'));
  loadQuestion();
}

function leaveRound() {
  if (roundAttemptIds.length > 0 &&
      !confirm('Do you really want to leave the round without an overall evaluation? Your answers will stay in history.')) {
    return;
  }
  currentPosition = null;
  currentQuestion = null;
  roundAttemptIds = [];
  questionRequestId++;
  positionInput.value = '';
  showView($('setup'));
}

function setQuestionLoading(loading) {
  submitBtn.disabled = loading;
  skipBtn.disabled = loading;
  if (loading) {
    questionText.textContent = 'Generating question…';
    currentQuestion = null;
  }
}

async function loadQuestion() {
  const requestId = ++questionRequestId;
  progressText.textContent = `Question ${questionNumber()} of ${QUESTIONS_PER_ROUND}`;
  setQuestionLoading(true);
  answerInput.value = '';

  try {
    const data = await postJson('/api/question', { position: currentPosition });
    // Ignore the response if a newer request was made or the user left the round in the meantime
    if (requestId !== questionRequestId || !currentPosition) return;
    currentQuestion = data.question;
    questionText.textContent = currentQuestion;
    setQuestionLoading(false);
    answerInput.focus();
  } catch (err) {
    if (requestId !== questionRequestId) return;
    questionText.textContent = `⚠️ ${err.message}`;
    skipBtn.disabled = false;
  }
}

async function submitAnswer() {
  const answer = answerInput.value.trim();

  if (!currentQuestion) return;
  if (!answer) {
    alert('Please type an answer first.');
    return;
  }

  const originalText = submitBtn.textContent;
  submitBtn.disabled = true;
  skipBtn.disabled = true;
  submitBtn.textContent = 'Evaluating…';

  try {
    const data = await postJson('/api/answer', {
      question: currentQuestion,
      answer,
      position: currentPosition
    });

    roundAttemptIds.push(data.id);
    showFeedback(data);
  } catch (err) {
    alert(err.message);
  } finally {
    submitBtn.disabled = false;
    skipBtn.disabled = false;
    submitBtn.textContent = originalText;
  }
}

function showFeedback(data) {
  const answered = roundAttemptIds.length;
  const roundDone = answered >= QUESTIONS_PER_ROUND;

  $('feedbackProgress').textContent = `Question ${answered} of ${QUESTIONS_PER_ROUND}`;
  $('scoreValue').textContent = data.score;
  $('strengthsText').textContent = data.strengths;
  $('improvementsText').textContent = data.improvements;

  nextBtn.textContent = roundDone ? 'Overall evaluation' : `Next question (${answered + 1}/${QUESTIONS_PER_ROUND})`;
  finishBtn.classList.toggle('hidden', roundDone);

  showView($('feedback'));
}

// ---------- Overall evaluation ----------

async function loadSummary() {
  showView($('summaryView'));
  $('summaryLoading').classList.remove('hidden');
  $('summaryContent').classList.add('hidden');
  $('summaryError').classList.add('hidden');
  $('summaryRetryBtn').classList.add('hidden');
  $('newRoundBtn').disabled = true;

  try {
    const data = await postJson('/api/summary', { ids: roundAttemptIds });

    $('summaryScore').textContent = data.averageScore.toFixed(1);
    $('summaryText').textContent = data.summary;
    $('summaryStrengths').textContent = data.strengths;
    $('summaryImprovements').textContent = data.improvements;

    const list = $('summaryQuestions');
    list.innerHTML = '';
    data.questions.forEach(q => {
      const li = document.createElement('li');
      const score = document.createElement('strong');
      score.textContent = `${q.score}/10 `;
      li.append(score, q.question);
      list.appendChild(li);
    });

    $('summaryContent').classList.remove('hidden');
  } catch (err) {
    $('summaryError').textContent = `⚠️ ${err.message}`;
    $('summaryError').classList.remove('hidden');
    $('summaryRetryBtn').classList.remove('hidden');
  } finally {
    $('summaryLoading').classList.add('hidden');
    $('newRoundBtn').disabled = false;
  }
}

// ---------- Events ----------

startBtn.addEventListener('click', () => {
  const position = positionInput.value;

  if (!isValidPosition(position)) {
    positionError.textContent = `Enter a position (max ${MAX_POSITION_WORDS} words)`;
    positionError.classList.remove('hidden');
    return;
  }

  positionError.classList.add('hidden');
  startRound(position.trim());
});

positionInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') startBtn.click();
});

$('backBtn').addEventListener('click', leaveRound);
skipBtn.addEventListener('click', loadQuestion);
submitBtn.addEventListener('click', submitAnswer);

nextBtn.addEventListener('click', () => {
  if (roundAttemptIds.length >= QUESTIONS_PER_ROUND) {
    loadSummary();
  } else {
    showView($('interview'));
    loadQuestion();
  }
});

finishBtn.addEventListener('click', loadSummary);
$('summaryRetryBtn').addEventListener('click', loadSummary);
$('newRoundBtn').addEventListener('click', () => startRound(currentPosition));
$('summaryBackBtn').addEventListener('click', () => {
  roundAttemptIds = [];
  leaveRound();
});

$('historyBtn').addEventListener('click', () => {
  showView($('historyView'));
  loadHistory();
});

$('historyBackBtn').addEventListener('click', () => showView($('setup')));

// ---------- History ----------

async function loadHistory() {
  let data;
  try {
    const res = await fetch('/api/history');
    data = await res.json();
    if (!res.ok) throw new Error(data.error);
  } catch {
    alert('Failed to load history');
    return;
  }

  renderStats(data.stats);
  renderChart(data.history);
  renderHistoryList(data.history);
}

function renderStats(stats) {
  const avg = stats.avgScore != null ? stats.avgScore.toFixed(1) : '—';
  statsText.textContent = `Total attempts: ${stats.totalAttempts} | Average score: ${avg}/10`;
}

function renderChart(history) {
  const chronological = [...history].reverse();
  const labels = chronological.map((_, i) => `#${i + 1}`);
  const scores = chronological.map(item => item.score);

  const ctx = document.getElementById('scoreChart');

  if (scoreChartInstance) {
    scoreChartInstance.destroy();
  }

  scoreChartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Score',
        data: scores,
        borderColor: '#2563eb',
        backgroundColor: 'rgba(37, 99, 235, 0.1)',
        tension: 0.2,
        fill: true
      }]
    },
    options: {
      scales: {
        y: { min: 0, max: 10, ticks: { stepSize: 1 } }
      }
    }
  });
}

function renderHistoryList(history) {
  historyList.innerHTML = '';

  if (history.length === 0) {
    historyList.textContent = 'No attempts yet.';
    return;
  }

  history.forEach(item => {
    const entry = document.createElement('div');
    entry.className = 'historyEntry';

    // SQLite stores UTC time without a timezone marker – append 'Z' so it is shown in local time
    const date = new Date(item.created_at.replace(' ', 'T') + 'Z').toLocaleString();

    entry.innerHTML = `
      <div class="historyHeader">
        <strong>${escapeHtml(item.position)}</strong>
        <span class="historyScore">${item.score}/10</span>
      </div>
      <p class="historyQuestion">${escapeHtml(item.question)}</p>
      <p class="historyDate">${date}</p>
    `;

    historyList.appendChild(entry);
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}


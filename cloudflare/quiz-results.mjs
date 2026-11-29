import '../src/lib/manual-quizzes.js';

const USERNAME_RE = /^[a-zA-Z][a-zA-Z0-9_]{4,31}$/;
const MAX_LIST = 2000;
const MSK_OFFSET_MS = 3 * 60 * 60 * 1000;
const OPEN_HOUR = 10;
const CLOSE_HOUR = 23;
// Запас после закрытия: тест, законченный в 22:59, успеет отправиться.
const CLOSE_GRACE_MS = 10 * 60 * 1000;

/* Приём результатов: 10:00–23:00 по Москве (+10 минут запаса после 23:00). */
export function isWithinHours(now = Date.now(), graceMs = CLOSE_GRACE_MS) {
  const hour = new Date(now + MSK_OFFSET_MS).getUTCHours();
  if (hour >= OPEN_HOUR && hour < CLOSE_HOUR) return true;
  const shifted = new Date(now - graceMs + MSK_OFFSET_MS).getUTCHours();
  return shifted >= OPEN_HOUR && shifted < CLOSE_HOUR;
}

const SCHEMA = `CREATE TABLE IF NOT EXISTS quiz_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL,
  username TEXT NOT NULL,
  quiz_slug TEXT NOT NULL,
  quiz_title TEXT NOT NULL,
  correct INTEGER NOT NULL,
  total INTEGER NOT NULL,
  percent INTEGER NOT NULL,
  passed INTEGER NOT NULL,
  started_at TEXT,
  finished_at TEXT,
  duration_sec INTEGER,
  sessions INTEGER,
  details_json TEXT NOT NULL,
  country TEXT,
  city TEXT,
  user_agent TEXT
)`;

let schemaReady = false;

function quizzes() {
  return globalThis.ManualQuizzes || {};
}

function validUsername(value) {
  const text = String(value || '').trim().replace(/^@+/, '');
  return USERNAME_RE.test(text) && !/__/.test(text) && !text.endsWith('_') ? text : '';
}

function toIso(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) return null;
  const date = new Date(number);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

async function ensureSchema(db) {
  if (schemaReady) return;
  await db.prepare(SCHEMA).run();
  schemaReady = true;
}

/* Пересчитываем результат на сервере по эталонным ответам и сохраняем
   снимок вопросов, чтобы история не менялась при правке тестов. */
export function buildResult(body, now = Date.now()) {
  const username = validUsername(body && body.username);
  if (!username) throw new Error('Некорректный юзернейм Telegram');
  const slug = String(body.slug || '');
  const quiz = Object.prototype.hasOwnProperty.call(quizzes(), slug) ? quizzes()[slug] : null;
  if (!quiz) throw new Error('Неизвестный тест');
  const questions = quiz.questions;
  const answers = Array.isArray(body.answers) ? body.answers : [];
  if (answers.length !== questions.length) throw new Error('Ответы не соответствуют тесту');
  const times = Array.isArray(body.answerTimes) ? body.answerTimes : [];
  const startedMs = Number(body.startedAt) || null;

  let previous = startedMs;
  const details = questions.map((question, index) => {
    const chosen = Number.isInteger(answers[index]) && answers[index] >= 0 &&
      answers[index] < question.answers.length ? answers[index] : null;
    const answeredAt = Number(times[index]) || null;
    let seconds = null;
    if (answeredAt && previous && answeredAt >= previous) {
      seconds = Math.round((answeredAt - previous) / 1000);
    }
    if (answeredAt) previous = answeredAt;
    return {
      n: index + 1,
      question: question.text,
      answers: question.answers,
      correctIndex: question.correctIndex,
      chosenIndex: chosen,
      isCorrect: chosen === question.correctIndex,
      seconds
    };
  });

  const correct = details.filter((item) => item.isCorrect).length;
  const total = questions.length;
  const percent = Math.round((correct / total) * 100);
  const finishedMs = Number(body.finishedAt) || now;
  const duration = startedMs && finishedMs >= startedMs ? Math.round((finishedMs - startedMs) / 1000) : null;
  const sessions = Math.min(Math.max(parseInt(body.sessions, 10) || 1, 1), 999);

  return {
    username,
    slug,
    title: quiz.title,
    correct,
    total,
    percent,
    passed: correct / total >= 0.7 ? 1 : 0,
    startedAt: toIso(startedMs),
    finishedAt: toIso(finishedMs),
    duration,
    sessions,
    details
  };
}

function rowToResult(row) {
  let details = [];
  try { details = JSON.parse(row.details_json); } catch { details = []; }
  return {
    id: row.id,
    createdAt: row.created_at,
    username: row.username,
    quizSlug: row.quiz_slug,
    quizTitle: row.quiz_title,
    correct: row.correct,
    total: row.total,
    percent: row.percent,
    passed: !!row.passed,
    startedAt: row.started_at,
    finishedAt: row.finished_at,
    durationSec: row.duration_sec,
    sessions: row.sessions,
    country: row.country,
    city: row.city,
    userAgent: row.user_agent,
    details
  };
}

export async function handleQuizResults(request, env, readJson, json) {
  const db = env.QUIZ_DB;
  if (!db) return json(503, { ok: false, error: 'База результатов (D1 QUIZ_DB) не подключена.' });
  await ensureSchema(db);

  if (request.method === 'POST') {
    if (!isWithinHours()) {
      return json(423, {
        ok: false,
        code: 'outside_hours',
        error: 'Результаты тестов принимаются только с 10:00 до 23:00 по Москве.'
      });
    }
    const body = await readJson(request);
    const result = buildResult(body);
    const cf = request.cf || {};
    const inserted = await db.prepare(
      `INSERT INTO quiz_results (created_at, username, quiz_slug, quiz_title, correct, total, percent,
        passed, started_at, finished_at, duration_sec, sessions, details_json, country, city, user_agent)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16)`
    ).bind(
      new Date().toISOString(), result.username, result.slug, result.title, result.correct,
      result.total, result.percent, result.passed, result.startedAt, result.finishedAt,
      result.duration, result.sessions, JSON.stringify(result.details),
      cf.country ? String(cf.country).slice(0, 8) : null,
      cf.city ? String(cf.city).slice(0, 80) : null,
      String(request.headers.get('User-Agent') || '').slice(0, 400) || null
    ).run();
    return json(200, {
      ok: true,
      id: inserted && inserted.meta ? inserted.meta.last_row_id : null,
      correct: result.correct,
      total: result.total
    });
  }

  if (request.method === 'GET' || request.method === 'HEAD') {
    const { results } = await db.prepare(
      `SELECT * FROM quiz_results ORDER BY created_at DESC, id DESC LIMIT ${MAX_LIST}`
    ).all();
    const quizList = Object.entries(quizzes()).map(([slug, quiz]) => ({
      slug, title: quiz.title, questions: quiz.questions.length
    }));
    return json(200, { ok: true, results: (results || []).map(rowToResult), quizzes: quizList });
  }

  return json(405, { ok: false, error: 'Method Not Allowed' });
}

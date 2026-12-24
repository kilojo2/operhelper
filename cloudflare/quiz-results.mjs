import '../src/lib/manual-quizzes.js';
import '../src/lib/quiz-schedule.js';
import { allowRate, checkAdmin, clientKey, sha256Hex } from './guard.mjs';

const USERNAME_RE = /^[a-zA-Z][a-zA-Z0-9_]{4,31}$/;
const MAX_LIST = 2000;
// Запас после закрытия: тест, законченный в 22:59, успеет отправиться.
const CLOSE_GRACE_MS = 10 * 60 * 1000;
/* Суточные потолки записи (сутки по UTC), чтобы базу нельзя было забить мусором.
   На один адрес — с запасом: вся студия может сидеть за одним IP. Клиент получает
   429, оставляет результат у себя и отправляет его позже. */
export const DAILY_LIMIT_PER_IP = 200;
export const DAILY_LIMIT_TOTAL = 1000;

/* Приём результатов — по общему расписанию src/lib/quiz-schedule.js
   (10:00–23:00 МСК и разовые окна без перерыва) + 10 минут запаса после закрытия. */
export function isWithinHours(now = Date.now(), graceMs = CLOSE_GRACE_MS) {
  const schedule = globalThis.QuizSchedule;
  return schedule.isOpenAt(now) || schedule.isOpenAt(now - graceMs);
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

const QUOTA_SCHEMA = `CREATE TABLE IF NOT EXISTS quiz_quota (
  day TEXT NOT NULL,
  scope TEXT NOT NULL,
  used INTEGER NOT NULL,
  PRIMARY KEY (day, scope)
)`;
const QUOTA_ADD = `INSERT INTO quiz_quota (day, scope, used) VALUES (?1, ?2, 1)
  ON CONFLICT (day, scope) DO UPDATE SET used = used + 1`;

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
  await db.batch([db.prepare(SCHEMA), db.prepare(QUOTA_SCHEMA)]);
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

/* Сколько уже записано сегодня: всего и с этого адреса. */
async function quotaLeft(db, day, ipScope) {
  const { results } = await db.prepare(
    'SELECT scope, used FROM quiz_quota WHERE day = ?1 AND scope IN (\'all\', ?2)'
  ).bind(day, ipScope).all();
  const used = Object.fromEntries((results || []).map((row) => [row.scope, row.used]));
  return (used.all || 0) < DAILY_LIMIT_TOTAL && (used[ipScope] || 0) < DAILY_LIMIT_PER_IP;
}

async function saveResult(request, env, readJson, json) {
  const tooMany = (seconds) => json(429, {
    ok: false, code: 'too_many', error: 'Слишком много результатов подряд. Попробуйте позже.'
  }, { 'Retry-After': String(seconds) });

  if (!isWithinHours()) {
    return json(423, {
      ok: false,
      code: 'outside_hours',
      error: 'Результаты тестов принимаются только с 10:00 до 23:00 по Москве.'
    });
  }
  const client = clientKey(request.headers.get('CF-Connecting-IP'));
  if (!await allowRate(env.QUIZ_LIMITER, client)) return tooMany(60);

  const result = buildResult(await readJson(request)); // ошибки ввода → 400

  const db = env.QUIZ_DB;
  const cf = request.cf || {};
  const now = new Date().toISOString();
  const day = now.slice(0, 10);
  const ipScope = 'ip:' + (await sha256Hex(`${day}|${client}`)).slice(0, 32);
  try {
    await ensureSchema(db);
    if (!await quotaLeft(db, day, ipScope)) return tooMany(3600);
    const [inserted] = await db.batch([
      db.prepare(
        `INSERT INTO quiz_results (created_at, username, quiz_slug, quiz_title, correct, total, percent,
          passed, started_at, finished_at, duration_sec, sessions, details_json, country, city, user_agent)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16)`
      ).bind(
        now, result.username, result.slug, result.title, result.correct,
        result.total, result.percent, result.passed, result.startedAt, result.finishedAt,
        result.duration, result.sessions, JSON.stringify(result.details),
        cf.country ? String(cf.country).slice(0, 8) : null,
        cf.city ? String(cf.city).slice(0, 80) : null,
        String(request.headers.get('User-Agent') || '').slice(0, 400) || null
      ),
      db.prepare(QUOTA_ADD).bind(day, 'all'),
      db.prepare(QUOTA_ADD).bind(day, ipScope),
      db.prepare('DELETE FROM quiz_quota WHERE day < ?1').bind(day)
    ]);
    return json(200, {
      ok: true,
      id: inserted && inserted.meta ? inserted.meta.last_row_id : null,
      correct: result.correct,
      total: result.total
    });
  } catch (error) {
    // Сбой базы — не вина клиента: на 5xx он сохранит результат и повторит отправку.
    console.error('quiz_results: запись не удалась', error);
    return json(503, { ok: false, code: 'db_error', error: 'База результатов временно недоступна.' });
  }
}

async function listResults(request, env, json) {
  const client = clientKey(request.headers.get('CF-Connecting-IP'));
  if (!await allowRate(env.ADMIN_LIMITER, client)) {
    return json(429, { ok: false, code: 'too_many', error: 'Слишком много запросов. Подождите минуту.' },
      { 'Retry-After': '60' });
  }
  const access = await checkAdmin(request, env);
  if (access === 'unconfigured') {
    return json(503, {
      ok: false,
      code: 'password_not_set',
      error: 'Просмотр закрыт: в Cloudflare не задан секрет ADMIN_PASSWORD.'
    });
  }
  if (access !== 'ok') {
    return json(401, { ok: false, code: 'password_required', error: 'Нужен пароль администратора.' });
  }

  const db = env.QUIZ_DB;
  try {
    await ensureSchema(db);
    const { results } = await db.prepare(
      `SELECT * FROM quiz_results ORDER BY created_at DESC, id DESC LIMIT ${MAX_LIST}`
    ).all();
    const quizList = Object.entries(quizzes()).map(([slug, quiz]) => ({
      slug, title: quiz.title, questions: quiz.questions.length
    }));
    return json(200, { ok: true, results: (results || []).map(rowToResult), quizzes: quizList });
  } catch (error) {
    console.error('quiz_results: чтение не удалось', error);
    return json(503, { ok: false, code: 'db_error', error: 'База результатов временно недоступна.' });
  }
}

export async function handleQuizResults(request, env, readJson, json) {
  if (!env.QUIZ_DB) return json(503, { ok: false, error: 'База результатов (D1 QUIZ_DB) не подключена.' });
  if (request.method === 'POST') return saveResult(request, env, readJson, json);
  if (request.method === 'GET' || request.method === 'HEAD') return listResults(request, env, json);
  return json(405, { ok: false, error: 'Method Not Allowed' });
}

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');

const root = path.join(__dirname, '..');
const load = () => import(pathToFileURL(path.join(root, 'cloudflare', 'quiz-results.mjs')).href);

test('server recomputes quiz score from reference answers', async () => {
  const { buildResult } = await load();
  const quiz = globalThis.ManualQuizzes.dictionary;
  const answers = quiz.questions.map((q, i) => (i < 15 ? q.correctIndex : (q.correctIndex + 1) % 4));
  const started = Date.UTC(2026, 10, 29, 10, 0, 0);
  const times = answers.map((_, i) => started + (i + 1) * 10000);
  const result = buildResult({
    username: '@Test_operator', slug: 'dictionary', answers, answerTimes: times,
    startedAt: started, finishedAt: started + 200000, sessions: 2
  });
  assert.equal(result.username, 'Test_operator');
  assert.equal(result.correct, 15);
  assert.equal(result.total, 20);
  assert.equal(result.percent, 75);
  assert.equal(result.passed, 1);
  assert.equal(result.duration, 200);
  assert.equal(result.sessions, 2);
  assert.equal(result.details[0].seconds, 10);
  assert.equal(result.details[19].isCorrect, false);
  assert.equal(result.details[19].question, quiz.questions[19].text);
});

test('server rejects bad usernames, unknown quizzes and wrong answer counts', async () => {
  const { buildResult } = await load();
  const answers = globalThis.ManualQuizzes.dictionary.questions.map(() => 0);
  assert.throws(() => buildResult({ username: 'ab', slug: 'dictionary', answers }), /юзернейм/);
  assert.throws(() => buildResult({ username: 'operator1', slug: 'nope', answers }), /Неизвестный тест/);
  assert.throws(() => buildResult({ username: 'operator1', slug: 'dictionary', answers: [0] }), /Ответы/);
});

test('results page and D1 binding are wired up', () => {
  const config = JSON.parse(fs.readFileSync(path.join(root, 'wrangler.jsonc'), 'utf8'));
  const worker = fs.readFileSync(path.join(root, 'cloudflare', 'worker.mjs'), 'utf8');
  const html = fs.readFileSync(path.join(root, 'src', 'showresults.html'), 'utf8');
  assert.equal(config.d1_databases[0].binding, 'QUIZ_DB');
  assert.match(worker, /\/api\/quiz\/results/);
  assert.match(html, /showresults\.js/);
  assert.ok(fs.existsSync(path.join(root, 'src', 'showresults.js')));
});

test('server accepts results only from 10:00 to 23:10 Moscow time', async () => {
  const { isWithinHours } = await load();
  const msk = (h, m = 0) => Date.UTC(2026, 10, 29, h - 3, m);
  assert.equal(isWithinHours(msk(9, 59)), false);
  assert.equal(isWithinHours(msk(10, 0)), true);
  assert.equal(isWithinHours(msk(22, 59)), true);
  assert.equal(isWithinHours(msk(23, 5)), true);
  assert.equal(isWithinHours(msk(23, 11)), false);
  assert.equal(isWithinHours(Date.UTC(2026, 10, 29, 0, 0)), false); // 03:00 МСК
});

test('server accepts results all night inside the special window', async () => {
  const { isWithinHours } = await load();
  const at = (month, d, h, m = 0) => Date.UTC(2026, month - 1, d, h - 3, m);
  assert.equal(isWithinHours(at(11, 30, 23, 45)), true);
  assert.equal(isWithinHours(at(12, 1, 4, 0)), true);
  assert.equal(isWithinHours(at(12, 1, 23, 5)), true);   // запас после 23:00
  assert.equal(isWithinHours(at(12, 1, 23, 11)), false);
  assert.equal(isWithinHours(at(12, 2, 4, 0)), false);
});

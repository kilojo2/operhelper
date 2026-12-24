/* Защита результатов тестов: пароль на чтение, лимиты записи, сбои базы. */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const { DatabaseSync } = require('node:sqlite');

const root = path.join(__dirname, '..');
const load = (name) => import(pathToFileURL(path.join(root, 'cloudflare', name)).href);
const URL_RESULTS = 'https://example.com/api/quiz/results';
const OPEN_TIME = Date.UTC(2026, 11, 25, 9, 0); // 12:00 МСК

/* Минимальный D1 поверх настоящего SQLite. */
function fakeD1() {
  const sqlite = new DatabaseSync(':memory:');
  const statement = (sql, args = []) => ({
    bind: (...values) => statement(sql, values),
    run: async () => ({ meta: { last_row_id: Number(sqlite.prepare(sql).run(...args).lastInsertRowid) } }),
    all: async () => ({ results: sqlite.prepare(sql).all(...args) })
  });
  return {
    sqlite,
    prepare: (sql) => statement(sql),
    async batch(list) {
      sqlite.exec('BEGIN');
      try {
        const out = [];
        for (const item of list) out.push(await item.run());
        sqlite.exec('COMMIT');
        return out;
      } catch (error) { sqlite.exec('ROLLBACK'); throw error; }
    }
  };
}

const json = (status, body, headers = {}) => new Response(JSON.stringify(body), { status, headers });
const readJson = (request) => request.json();

function submission(username = 'operator1') {
  return { username, slug: 'dictionary', answers: globalThis.ManualQuizzes.dictionary.questions.map(() => 0) };
}
function post(body, ip = '203.0.113.5') {
  return new Request(URL_RESULTS, {
    method: 'POST', body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip }
  });
}
function get(password) {
  const headers = { 'CF-Connecting-IP': '203.0.113.5' };
  if (password !== undefined) headers.Authorization = 'Bearer ' + encodeURIComponent(password);
  return new Request(URL_RESULTS, { headers });
}
/* Свежий модуль на каждый тест: внутри него есть флаг «схема создана». */
let copy = 0;
async function setup(t, env = {}) {
  t.mock.timers.enable({ apis: ['Date'], now: OPEN_TIME });
  const url = pathToFileURL(path.join(root, 'cloudflare', 'quiz-results.mjs')).href;
  const module = await import(`${url}?copy=${++copy}`);
  const db = fakeD1();
  const fullEnv = { QUIZ_DB: db, ADMIN_PASSWORD: 'Секретный пароль 1', ...env };
  return { module, db, env: fullEnv, send: (request) => module.handleQuizResults(request, fullEnv, readJson, json) };
}

test('results are readable only with the admin password', async (t) => {
  const { send } = await setup(t);
  assert.equal((await send(post(submission()))).status, 200);
  for (const request of [get(), get('wrong'), get(''), get('Секретный пароль')]) {
    const response = await send(request);
    assert.equal(response.status, 401);
    assert.doesNotMatch(await response.text(), /operator1/);
  }
  const allowed = await send(get('Секретный пароль 1'));
  assert.equal(allowed.status, 200);
  assert.equal((await allowed.json()).results[0].username, 'operator1');
});

test('without ADMIN_PASSWORD reading is closed but operators can still submit', async (t) => {
  const { send } = await setup(t, { ADMIN_PASSWORD: '  ' });
  assert.equal((await send(post(submission()))).status, 200);
  const response = await send(get('  '));
  assert.equal(response.status, 503);
  assert.equal((await response.json()).code, 'password_not_set');
});

test('per-minute limiters stop floods and password guessing', async (t) => {
  const keys = [];
  const blocked = { limit: async ({ key }) => { keys.push(key); return { success: false }; } };
  const { send, db } = await setup(t, { QUIZ_LIMITER: blocked, ADMIN_LIMITER: blocked });
  assert.equal((await send(post(submission()))).status, 429);
  assert.equal((await send(get('Секретный пароль 1'))).status, 429);
  assert.deepEqual(keys, ['203.0.113.5', '203.0.113.5']);
  assert.equal(db.sqlite.prepare('SELECT COUNT(*) n FROM sqlite_master').get().n, 0, 'база не тронута');
});

test('daily quotas cap writes per address and in total, then reset', async (t) => {
  const { send, module, db } = await setup(t);
  const count = () => db.sqlite.prepare('SELECT COUNT(*) n FROM quiz_results').get().n;
  for (let i = 0; i < module.DAILY_LIMIT_PER_IP; i++) await send(post(submission()));
  assert.equal(count(), module.DAILY_LIMIT_PER_IP);
  const over = await send(post(submission()));
  assert.equal(over.status, 429);
  assert.ok(over.headers.get('Retry-After'));
  assert.equal((await send(post(submission(), '198.51.100.7'))).status, 200, 'другой адрес не страдает');

  db.sqlite.exec(`UPDATE quiz_quota SET used = ${module.DAILY_LIMIT_TOTAL} WHERE scope = 'all'`);
  assert.equal((await send(post(submission(), '198.51.100.8'))).status, 429);

  t.mock.timers.setTime(OPEN_TIME + 24 * 3600 * 1000);
  assert.equal((await send(post(submission()))).status, 200);
  assert.equal(db.sqlite.prepare('SELECT COUNT(DISTINCT day) n FROM quiz_quota').get().n, 1, 'старые сутки удалены');
});

test('database failure is 503 so the client keeps the result and retries', async (t) => {
  t.mock.method(console, 'error', () => {});
  const broken = { prepare: () => ({}), batch: async () => { throw new Error('D1_ERROR: secret detail'); } };
  const { send } = await setup(t, { QUIZ_DB: broken });
  for (const request of [post(submission()), get('Секретный пароль 1')]) {
    const response = await send(request);
    assert.equal(response.status, 503);
    assert.doesNotMatch(await response.text(), /secret detail/);
  }
});

test('IPv6 clients are grouped by /64 and IPv4 stays exact', async () => {
  const { clientKey } = await load('guard.mjs');
  assert.equal(clientKey('2001:db8:1:2:aaaa::1'), clientKey('2001:0db8:0001:0002:bbbb:cccc:dddd:eeee'));
  assert.notEqual(clientKey('2001:db8:1:2::1'), clientKey('2001:db8:1:3::1'));
  assert.equal(clientKey('2001:db8::1'), '2001:db8:0:0::/64');
  assert.equal(clientKey('::ffff:203.0.113.5'), '203.0.113.5');
  assert.equal(clientKey(''), 'unknown');
});

test('request body is cut off at the limit even without Content-Length', async () => {
  const { readTextLimited } = await load('guard.mjs');
  let pulled = 0;
  const endless = new ReadableStream({ pull(c) { pulled++; c.enqueue(new Uint8Array(1024).fill(97)); } });
  const request = new Request(URL_RESULTS, { method: 'POST', body: endless, duplex: 'half' });
  await assert.rejects(readTextLimited(request, 10 * 1024), /Слишком большое/);
  assert.ok(pulled < 20, `прочитано частей: ${pulled}`);
  const small = new Request(URL_RESULTS, { method: 'POST', body: 'привет' });
  assert.equal(await readTextLimited(small, 1024), 'привет');
});

test('limits, password page and deploy guard are wired up', () => {
  const read = (...parts) => fs.readFileSync(path.join(root, ...parts), 'utf8');
  const config = JSON.parse(read('wrangler.jsonc'));
  assert.deepEqual(config.ratelimits.map((item) => item.name), ['QUIZ_LIMITER', 'ADMIN_LIMITER']);
  assert.equal(new Set(config.ratelimits.map((item) => item.namespace_id)).size, 2);
  const worker = read('cloudflare', 'worker.mjs');
  assert.doesNotMatch(worker, /apiKey: body\.apiKey|options\.apiKey/, 'воркер не проверяет чужие ключи');
  assert.doesNotMatch(worker, /ADMIN_PASSWORD/, 'сам сайт остаётся без пароля');
  assert.match(read('src', 'showresults.html'), /id="srLogin"/);
  assert.match(read('src', 'showresults.js'), /sessionStorage/);
});

test('deploy script skips branches that are not production', () => {
  const { spawnSync } = require('node:child_process');
  const env = { ...process.env, WORKERS_CI_BRANCH: 'claude/some-branch' };
  delete env.DEEPSEEK_API_KEY;
  const run = (branch) => spawnSync(process.execPath, [path.join(root, 'tools', 'deploy-cloudflare.cjs')],
    { env: { ...env, WORKERS_CI_BRANCH: branch }, encoding: 'utf8' });
  const skipped = run('claude/some-branch');
  assert.equal(skipped.status, 0);
  assert.match(skipped.stdout, /Deploy skipped/);
  const main = run('main'); // дальше проверки ключа без секретов не идёт
  assert.equal(main.status, 1);
  assert.match(main.stderr, /DEEPSEEK_API_KEY/);
});

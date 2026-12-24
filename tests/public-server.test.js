/* Node-сервер, доступный извне: служебные API под паролем, лимиты не блокируют чужих. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const http = require('node:http');
const net = require('node:net');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const PASSWORD = 'Секретный пароль 1';
const auth = { Authorization: 'Bearer ' + encodeURIComponent(PASSWORD) };

function request(port, method, url, { headers = {}, body, ip } = {}) {
  return new Promise((resolve, reject) => {
    const all = { ...headers };
    if (ip) all['X-Forwarded-For'] = ip;
    if (body !== undefined) all['Content-Type'] = 'application/json';
    const req = http.request({ host: '127.0.0.1', port, method, path: url, headers: all, agent: false }, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => resolve({ status: res.statusCode, body: data }));
    });
    req.on('error', reject);
    req.end(body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body));
  });
}

async function startServer(t, extraEnv = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oh-public-'));
  const configPath = path.join(dir, 'config.json');
  fs.writeFileSync(configPath, JSON.stringify({ apiKey: 'sk-OWNER', profile: { name: 'Sophie' } }));
  const port = await new Promise((resolve) => {
    const probe = net.createServer().listen(0, '127.0.0.1', () => {
      const { port: free } = probe.address();
      probe.close(() => resolve(free));
    });
  });
  const env = { ...process.env, PORT: String(port), HOST: '0.0.0.0', CONFIG_PATH: configPath,
    EXPERIENCE_DB_PATH: path.join(dir, 'exp.db'), TRUST_PROXY: '1', ...extraEnv };
  delete env.DEEPSEEK_API_KEY;
  const child = spawn(process.execPath, ['web/server.js'],
    { cwd: path.join(__dirname, '..'), env, stdio: 'ignore' });
  t.after(async () => {
    const closed = new Promise((resolve) => child.once('close', resolve));
    child.kill();
    await closed;
    fs.rmSync(dir, { recursive: true, force: true });
  });
  for (let i = 0; i < 100; i++) {
    try { await request(port, 'GET', '/'); break; }
    catch { await new Promise((resolve) => setTimeout(resolve, 50)); }
  }
  return { port, config: () => JSON.parse(fs.readFileSync(configPath, 'utf8')) };
}

test('public server protects shared config and experience base', async (t) => {
  const { port, config } = await startServer(t, { ADMIN_PASSWORD: PASSWORD });

  let r = await request(port, 'POST', '/api/config', { body: { apiKey: 'sk-GARBAGE' } });
  assert.equal(r.status, 403);
  r = await request(port, 'POST', '/api/config', { body: { profile: { name: 'Hacked' } } });
  assert.equal(r.status, 200, 'оператор сохраняет настройки у себя в браузере без ошибки');
  assert.deepEqual([config().apiKey, config().profile.name], ['sk-OWNER', 'Sophie']);
  r = await request(port, 'POST', '/api/test-key', { body: { apiKey: 'sk-STOLEN' } });
  assert.equal(r.status, 400);

  const chat = { history: 'user: hey\nmodel: hi there' };
  for (const [method, url, body] of [['POST', '/api/exp/save', chat], ['GET', '/api/exp/stats'],
    ['POST', '/api/exp/examples', chat], ['POST', '/api/exp/clear', {}]]) {
    assert.equal((await request(port, method, url, { body })).status, 401, url);
    assert.equal((await request(port, method, url, { body, headers: { Authorization: 'Bearer nope' } })).status, 401, url);
  }
  assert.equal(JSON.parse((await request(port, 'POST', '/api/exp/save', { body: chat, headers: auth })).body).ok, true);
  assert.equal(JSON.parse((await request(port, 'POST', '/api/exp/clear', { body: {}, headers: auth })).body).deleted, 1);
  r = await request(port, 'POST', '/api/config', { body: { apiKey: 'sk-NEW' }, headers: auth });
  assert.deepEqual([r.status, config().apiKey], [200, 'sk-NEW']);

  r = await request(port, 'GET', '/api/data');
  assert.ok(JSON.parse(r.body).tipMenu.length && JSON.parse(r.body).invitesRaw.length, 'сайт открыт без пароля');
});

test('service API stays closed when the password is not set', async (t) => {
  const { port } = await startServer(t, { ADMIN_PASSWORD: '' });
  assert.equal((await request(port, 'POST', '/api/exp/clear', { body: {} })).status, 401);
  assert.equal((await request(port, 'POST', '/api/exp/clear',
    { body: {}, headers: { Authorization: 'Bearer %20' } })).status, 401);
});

test('external domain behind a local proxy also counts as public', async (t) => {
  const { port } = await startServer(t, { HOST: '127.0.0.1', ALLOWED_HOSTS: 'helper.example.com' });
  assert.equal((await request(port, 'POST', '/api/exp/clear', { body: {} })).status, 401);
});

test('one flooding client does not lock the others out', async (t) => {
  const { port } = await startServer(t);
  const bad = { messages: 'x' }; // до DeepSeek не доходит
  const codes = [];
  for (let i = 0; i < 90; i++) codes.push((await request(port, 'POST', '/api/chat', { body: bad, ip: '9.9.9.9' })).status);
  assert.ok(codes.filter((code) => code === 429).length >= 65, 'сам атакующий ограничен');
  assert.equal((await request(port, 'POST', '/api/chat', { body: bad, ip: '5.5.5.5' })).status, 400);

  for (let k = 0; k < 10100; k += 100) {
    await Promise.all(Array.from({ length: 100 }, (_, i) =>
      request(port, 'GET', '/api/nope', { ip: `10.${(k + i) >> 8}.${(k + i) & 255}.1` })));
  }
  assert.equal((await request(port, 'GET', '/api/config', { ip: '7.7.7.7' })).status, 200);
});

test('malformed requests get 4xx instead of 500', async (t) => {
  const { port } = await startServer(t);
  for (const url of ['/%', '/%00', '/%E0%A4%A']) assert.equal((await request(port, 'GET', url)).status, 404, url);
  for (const url of ['/api/config', '/api/chat', '/api/test-key']) {
    assert.equal((await request(port, 'POST', url, { body: 'null' })).status, 400, url);
  }
});

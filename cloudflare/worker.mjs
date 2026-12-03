import tipMenu from '../data/tipmenu.json';
import goals from '../data/goals.json';
import goalBank from '../data/goal-bank.json';
import invitesRaw from '../data/private-invites.txt';
import { handleQuizResults } from './quiz-results.mjs';

const DEEPSEEK_URL = 'https://api.deepseek.com/chat/completions';
const ALLOWED_METHODS = new Set(['GET', 'HEAD', 'POST', 'OPTIONS']);
const ALLOWED_MODELS = new Set(['deepseek-chat', 'deepseek-reasoner']);
const MAX_BODY = 512 * 1024;
const MAX_CHAT_CHARS = 200 * 1024;
const EXTENSION_ORIGIN = 'chrome-extension://llckaejfpjhhhoehbojjanbckickokgn';

function json(status, body, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders
    }
  });
}

function withCors(response, request) {
  const origin = String(request.headers.get('Origin') || '');
  const ownOrigin = new URL(request.url).origin;
  if (origin !== EXTENSION_ORIGIN && origin !== ownOrigin) return response;
  const headers = new Headers(response.headers);
  headers.set('Access-Control-Allow-Origin', origin);
  headers.set('Access-Control-Allow-Methods', 'GET, HEAD, POST, OPTIONS');
  headers.set('Access-Control-Allow-Headers', 'Content-Type');
  headers.set('Vary', 'Origin');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

async function readJson(request) {
  const type = String(request.headers.get('content-type') || '').split(';')[0].trim();
  if (type !== 'application/json') throw new Error('Expected Content-Type: application/json');
  const raw = await request.text();
  if (raw.length > MAX_BODY) throw new Error('Request body is too large');
  if (!raw) return {};
  try { return JSON.parse(raw); }
  catch { throw new Error('Invalid JSON in the request body'); }
}

async function callDeepSeek(env, options) {
  const key = String(options.apiKey || env.DEEPSEEK_API_KEY || '').trim();
  if (!key) {
    throw new Error('DEEPSEEK_API_KEY is not set in Cloudflare Runtime Variables & Secrets.');
  }
  const model = ALLOWED_MODELS.has(String(options.model || ''))
    ? String(options.model) : 'deepseek-chat';
  const temperature = Number.isFinite(Number(options.temperature))
    ? Math.min(2, Math.max(0, Number(options.temperature))) : 1.3;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 90000);
  let response;
  const requestBody = {
    model,
    temperature,
    stream: false,
    max_tokens: Math.min(4096, Math.max(1, Number(options.maxTokens) || 1800)),
    messages: options.messages
  };
  if (options.responseFormat === 'json_object') {
    requestBody.response_format = { type: 'json_object' };
  }
  try {
    response = await fetch(DEEPSEEK_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`
      },
      body: JSON.stringify(requestBody)
    });
  } catch (error) {
    if (error && error.name === 'AbortError') throw new Error('DeepSeek did not respond within 90 seconds.');
    throw new Error('No connection to api.deepseek.com.');
  } finally {
    clearTimeout(timeout);
  }

  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { /* handled below */ }
  if (!response.ok) {
    const message = data && data.error && data.error.message
      ? data.error.message : `HTTP ${response.status}`;
    throw new Error(`DeepSeek API: ${message}`);
  }
  const content = data && data.choices && data.choices[0] &&
    data.choices[0].message && data.choices[0].message.content;
  if (data && data.choices && data.choices[0] && data.choices[0].finish_reason === 'length') {
    throw new Error('DeepSeek cut the response off at the limit. Please try again.');
  }
  if (!content) throw new Error('DeepSeek returned an empty response.');
  return content;
}

function emptyStats() {
  return {
    total: 0,
    conversion: 0,
    revenue: 0,
    avgMessages: 0,
    topTopics: [],
    weekly: [],
    strategies: []
  };
}

async function handleApi(request, env, pathname) {
  if (request.method === 'GET' && pathname === '/api/config') {
    return json(200, {
      hasKey: !!String(env.DEEPSEEK_API_KEY || '').trim(),
      model: 'deepseek-chat',
      temperature: 1.3,
      profile: {}
    });
  }
  if (request.method === 'POST' && pathname === '/api/config') {
    const body = await readJson(request);
    if (String(body.apiKey || '').trim()) {
      return json(400, {
        ok: false,
        error: 'The API key can’t be saved from the site. Add it as a Cloudflare Runtime Secret.'
      });
    }
    return json(200, { ok: true, hasKey: !!String(env.DEEPSEEK_API_KEY || '').trim() });
  }
  if (request.method === 'POST' && pathname === '/api/test-key') {
    const body = await readJson(request);
    const started = Date.now();
    try {
      await callDeepSeek(env, {
        apiKey: body.apiKey,
        model: body.model,
        maxTokens: 10,
        messages: [{ role: 'user', content: 'Reply with exactly: OK' }]
      });
      return json(200, { ok: true, ms: Date.now() - started });
    } catch (error) {
      return json(200, { ok: false, error: error.message });
    }
  }
  if (request.method === 'GET' && pathname === '/api/data') {
    const categories = (Array.isArray(tipMenu) ? tipMenu : [])
      .filter((category) => category && category.id !== 'goals');
    if (goals && Array.isArray(goals.items)) categories.push(goals);
    return json(200, { invitesRaw, tipMenu: categories, goalBank });
  }
  if (request.method === 'POST' && pathname === '/api/chat') {
    const body = await readJson(request);
    const messages = Array.isArray(body.messages) ? body.messages : null;
    if (!messages || !messages.length || messages.length > 20) {
      return json(400, { ok: false, error: 'messages: a non-empty array of up to 20 messages is expected' });
    }
    let totalChars = 0;
    for (const message of messages) {
      if (!message || typeof message.content !== 'string' ||
          !['system', 'user', 'assistant'].includes(message.role)) {
        return json(400, { ok: false, error: 'messages: invalid message' });
      }
      totalChars += message.content.length;
    }
    if (totalChars > MAX_CHAT_CHARS) {
      return json(413, { ok: false, error: 'The total message text is too large' });
    }
    try {
      const content = await callDeepSeek(env, {
        model: body.model,
        temperature: body.temperature,
        maxTokens: body.maxTokens,
        responseFormat: body.responseFormat,
        messages
      });
      return json(200, { ok: true, content });
    } catch (error) {
      return json(502, { ok: false, error: error.message });
    }
  }

  if (pathname === '/api/quiz/results') {
    return handleQuizResults(request, env, readJson, json);
  }

  // Без KV/D1 база опыта недолговечна. Генерация продолжает работать без неё.
  if (request.method === 'POST' && pathname === '/api/exp/examples') {
    await readJson(request);
    return json(200, { ok: true, count: 0, examplesBlock: '', statsBlock: '', antiBlock: '' });
  }
  if (request.method === 'GET' && pathname === '/api/exp/stats') {
    return json(200, { ok: true, stats: emptyStats() });
  }
  if (request.method === 'POST' && pathname.startsWith('/api/exp/')) {
    await readJson(request);
    return json(200, {
      ok: false,
      error: 'The persistent experience base is not connected to Cloudflare KV/D1 yet.'
    });
  }
  return json(404, { error: 'Unknown API route' });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    if (!ALLOWED_METHODS.has(request.method)) {
      return withCors(json(405, { error: 'Method Not Allowed' }, { Allow: 'GET, HEAD, POST, OPTIONS' }), request);
    }
    if (request.method === 'OPTIONS') return withCors(new Response(null, { status: 204 }), request);

    try {
      return withCors(await handleApi(request, env, url.pathname), request);
    } catch (error) {
      return withCors(json(400, { ok: false, error: error.message || 'Invalid request' }), request);
    }
  }
};

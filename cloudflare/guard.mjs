/* Защита служебных маршрутов воркера: пароль администратора, ключ клиента для
   лимитов и чтение тела с ограничением размера. Сам сайт остаётся открытым —
   пароль нужен только для просмотра результатов тестов. */

const encoder = new TextEncoder();

async function sha256(text) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(text)));
}

export async function sha256Hex(text) {
  return Array.from(await sha256(text), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/* Пароль приходит как Authorization: Bearer <encodeURIComponent(пароль)>:
   заголовки не принимают кириллицу без кодирования. */
function readPassword(request) {
  const match = /^Bearer\s+(\S+)$/i.exec(String(request.headers.get('Authorization') || '').trim());
  if (!match) return '';
  try { return decodeURIComponent(match[1]).trim(); } catch { return ''; }
}

/* 'ok' | 'denied' | 'unconfigured'. Без ADMIN_PASSWORD доступ закрыт, а не открыт. */
export async function checkAdmin(request, env) {
  const expected = String(env.ADMIN_PASSWORD || '').trim();
  if (!expected) return 'unconfigured';
  const provided = readPassword(request);
  if (!provided) return 'denied';
  // Сравниваем хеши целиком, чтобы время ответа не выдавало совпавшие символы.
  const [a, b] = await Promise.all([sha256(provided), sha256(expected)]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0 ? 'ok' : 'denied';
}

/* Одному абоненту IPv6 обычно выдают целую сеть /64, поэтому считаем её одним клиентом. */
export function clientKey(ip) {
  const value = String(ip || '').trim().toLowerCase();
  if (!value) return 'unknown';
  if (!value.includes(':') || value.includes('.')) return value.replace(/^::ffff:/, '');
  const [head, tail] = value.split('::');
  const left = head ? head.split(':') : [];
  const right = tail ? tail.split(':') : [];
  const groups = tail === undefined ? left
    : [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right];
  return groups.slice(0, 4).map((group) => group.replace(/^0+(?=.)/, '')).join(':') + '::/64';
}

/* true — запрос разрешён. Привязки может не быть в локальной разработке. */
export async function allowRate(limiter, key) {
  if (!limiter) return true;
  const { success } = await limiter.limit({ key });
  return success;
}

/* Читаем тело частями и бросаем чтение на лимите, а не после загрузки целиком. */
export async function readTextLimited(request, limit) {
  const tooLarge = () => new Error('Слишком большое тело запроса');
  if (Number(request.headers.get('content-length')) > limit) throw tooLarge();
  if (!request.body) return '';
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel().catch(() => {});
      throw tooLarge();
    }
    text += decoder.decode(value, { stream: true });
  }
}

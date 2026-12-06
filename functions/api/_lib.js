// Общие функции: проверка подписи Telegram, сессионный токен, роли.
const enc = new TextEncoder();

export const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  });

const b64u = (buf) =>
  btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64uToBytes = (s) => {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
};
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

async function hmac(keyBytes, data) {
  const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return crypto.subtle.sign('HMAC', key, typeof data === 'string' ? enc.encode(data) : data);
}
function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

// Проверка initData по правилам Telegram: https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
export async function verifyInitData(initData, botToken, maxAgeSec = 86400) {
  if (!initData || !botToken) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return null;
  params.delete('hash');
  const check = [...params.entries()].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const secret = await hmac(enc.encode('WebAppData'), botToken);
  const calc = hex(await hmac(secret, check));
  if (!safeEqual(calc, hash)) return null;
  const authDate = Number(params.get('auth_date'));
  if (!authDate || Date.now() / 1000 - authDate > maxAgeSec) return null;
  try {
    const user = JSON.parse(params.get('user') || 'null');
    if (!user || !user.id) return null;
    return user;
  } catch {
    return null;
  }
}

const sessionKey = (env) => hmac(enc.encode('lavka-session-v1'), env.BOT_TOKEN);

export async function makeToken(env, uid, days = 30) {
  const payload = b64u(enc.encode(JSON.stringify({ uid: String(uid), exp: Date.now() + days * 864e5 })));
  const sig = b64u(await hmac(await sessionKey(env), payload));
  return `${payload}.${sig}`;
}

export async function readToken(env, request) {
  const h = request.headers.get('Authorization') || '';
  const t = h.startsWith('Bearer ') ? h.slice(7) : '';
  const [payload, sig] = t.split('.');
  if (!payload || !sig) return null;
  const calc = b64u(await hmac(await sessionKey(env), payload));
  if (!safeEqual(calc, sig)) return null;
  try {
    const p = JSON.parse(new TextDecoder().decode(b64uToBytes(payload)));
    if (!p.uid || p.exp < Date.now()) return null;
    return p;
  } catch {
    return null;
  }
}

// Админы задаются ТОЛЬКО на сервере: переменная ADMIN_IDS = "123456789,987654321".
export const isAdmin = (env, uid) =>
  String(env.ADMIN_IDS || '').split(',').map((s) => s.trim()).filter(Boolean).includes(String(uid));

export async function requireUser(env, request) {
  if (!env.BOT_TOKEN || !env.DATA) return { err: json({ error: 'server_not_configured' }, 500) };
  const p = await readToken(env, request);
  if (!p) return { err: json({ error: 'unauthorized' }, 401) };
  return { uid: p.uid, admin: isAdmin(env, p.uid) };
}

export const MAX_BYTES = 900 * 1024;

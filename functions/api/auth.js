import { json, verifyInitData, makeToken, isAdmin } from './_lib.js';

// POST { initData } -> { token, user, role }
export async function onRequestPost({ request, env }) {
  if (!env.BOT_TOKEN || !env.DATA) return json({ error: 'server_not_configured' }, 500);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'bad_request' }, 400); }
  const user = await verifyInitData(String(body.initData || ''), env.BOT_TOKEN);
  if (!user) return json({ error: 'invalid_init_data' }, 401);
  const uid = String(user.id);
  const role = isAdmin(env, uid) ? 'admin' : 'user';
  // Список пользователей для админ-статистики (только id, имя и даты).
  const key = 'meta:' + uid;
  const prev = await env.DATA.get(key, 'json');
  const now = Date.now();
  await env.DATA.put(key, JSON.stringify({
    id: uid,
    name: [user.first_name, user.last_name].filter(Boolean).join(' ').slice(0, 80),
    username: user.username || '',
    first: prev?.first || now,
    last: now
  }));
  return json({
    token: await makeToken(env, uid),
    role,
    user: { id: uid, name: user.first_name || '', username: user.username || '' }
  });
}

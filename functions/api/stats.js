import { json, requireUser } from './_lib.js';

// Только для админа: сколько пользователей и кто заходил последним.
export async function onRequestGet({ request, env }) {
  const a = await requireUser(env, request);
  if (a.err) return a.err;
  if (!a.admin) return json({ error: 'forbidden' }, 403);
  const list = await env.DATA.list({ prefix: 'meta:', limit: 1000 });
  const users = (await Promise.all(list.keys.map((k) => env.DATA.get(k.name, 'json')))).filter(Boolean);
  const day = 864e5, now = Date.now();
  return json({
    total: users.length,
    truncated: !list.list_complete,
    active7: users.filter((u) => now - u.last < 7 * day).length,
    new7: users.filter((u) => now - u.first < 7 * day).length
  });
}

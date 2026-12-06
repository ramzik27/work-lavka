import { json, requireUser, MAX_BYTES } from './_lib.js';

// Личные данные пользователя. Ключ определяется только по токену: чужие данные получить нельзя.
export async function onRequestGet({ request, env }) {
  const a = await requireUser(env, request);
  if (a.err) return a.err;
  const db = await env.DATA.get('db:' + a.uid, 'json');
  return json({ db: db || null, role: a.admin ? 'admin' : 'user' });
}

// PUT { db, base } ; base — updatedAt, который клиент видел на сервере.
export async function onRequestPut({ request, env }) {
  const a = await requireUser(env, request);
  if (a.err) return a.err;
  const text = await request.text();
  if (text.length > MAX_BYTES) return json({ error: 'too_large' }, 413);
  let body;
  try { body = JSON.parse(text); } catch { return json({ error: 'bad_request' }, 400); }
  const db = body && body.db;
  if (
    !db ||
    !Array.isArray(db.shifts) ||
    !db.weekConfigs ||
    typeof db.weekConfigs !== 'object' ||
    Array.isArray(db.weekConfigs)
  ) {
    return json({ error: 'bad_db' }, 400);
  }
  const cur = await env.DATA.get('db:' + a.uid, 'json');
  if (cur && Number(cur.updatedAt) > Number(body.base || 0) && !body.force) {
    return json({ error: 'conflict', db: cur }, 409);
  }
  const clean = { updatedAt: Date.now(), shifts: db.shifts, weekConfigs: db.weekConfigs };
  await env.DATA.put('db:' + a.uid, JSON.stringify(clean));
  return json({ ok: true, updatedAt: clean.updatedAt });
}

export async function onRequestDelete({ request, env }) {
  const a = await requireUser(env, request);
  if (a.err) return a.err;
  await env.DATA.delete('db:' + a.uid);
  return json({ ok: true });
}

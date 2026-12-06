import { json, requireUser, MAX_BYTES } from './_lib.js';

// Общие настройки блока приглашения: читают все, меняет только админ.
const pick = (c = {}) => ({
  enabled: !!c.enabled,
  url: String(c.url || '').slice(0, 500),
  bonus: String(c.bonus || '').slice(0, 12),
  orders: String(c.orders || '').slice(0, 6),
  city: String(c.city || '').slice(0, 40),
  text: String(c.text || '').slice(0, 160),
  pros: String(c.pros || '').slice(0, 400),
  bonusDate: String(c.bonusDate || '').slice(0, 40)
});

export async function onRequestGet({ request, env }) {
  const a = await requireUser(env, request);
  if (a.err) return a.err;
  return json({ ref: await env.DATA.get('cfg:ref', 'json') });
}

export async function onRequestPut({ request, env }) {
  const a = await requireUser(env, request);
  if (a.err) return a.err;
  if (!a.admin) return json({ error: 'forbidden' }, 403);
  const text = await request.text();
  if (text.length > MAX_BYTES) return json({ error: 'too_large' }, 413);
  let body;
  try { body = JSON.parse(text); } catch { return json({ error: 'bad_request' }, 400); }
  const ref = pick(body.ref);
  if (ref.url && !/^https?:\/\//i.test(ref.url)) return json({ error: 'bad_url' }, 400);
  await env.DATA.put('cfg:ref', JSON.stringify(ref));
  return json({ ok: true, ref });
}

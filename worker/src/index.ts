import { parseChoice } from './prefs';

// 구독 우체통. 코드와 선택만 맡아 두고, 알림은 NAS 발송기가 보낸다.

interface Env {
  DB: D1Database;
  SIGNUP_LIMIT: RateLimit;
  REQUEST_LIMIT: RateLimit;
  ALLOWED_ORIGINS: string;
  EXPORT_TOKEN?: string;
  TURNSTILE_SECRET?: string;
}

interface Row {
  topic: string;
  prefs: string;
  star_only: number;
  last_seen_at: number;
  notice_at: number | null;
}

const MAX_SUBS = 150;
const MAX_BODY = 4096;
const DAY = 24 * 60 * 60 * 1000;
const STALE_AFTER = 90 * DAY;
const DELETE_AFTER = 14 * DAY;
const TEST_EVERY = 5 * 60 * 1000;
const TEST_VALID = 10 * 60 * 1000;

class HttpError extends Error {
  constructor(public status: number, public code: string) {
    super(code);
  }
}

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

/** 치우침 없이 고른 무작위 글자 */
function randomText(length: number): string {
  let out = '';
  while (out.length < length) {
    for (const byte of crypto.getRandomValues(new Uint8Array(length))) {
      if (byte < 248 && out.length < length) out += LETTERS[byte % 62];
    }
  }
  return out;
}

async function sha256(text: string): Promise<ArrayBuffer> {
  return crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
}

async function hashKey(key: string): Promise<string> {
  return [...new Uint8Array(await sha256(key))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const newTopic = () => `pogo-${randomText(24)}`;

async function readBody(request: Request): Promise<Record<string, unknown>> {
  const reader = request.body?.getReader();
  const decoder = new TextDecoder();
  let text = '';
  let size = 0;
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY) {
      await reader.cancel();
      throw new HttpError(413, 'too_large');
    }
    text += decoder.decode(value, { stream: true });
  }
  try {
    const body = JSON.parse(text + decoder.decode());
    if (body && typeof body === 'object') return body;
  } catch {
    // 아래에서 거절
  }
  throw new HttpError(400, 'bad_request');
}

async function limit(limiter: RateLimit, request: Request) {
  // IP는 횟수를 셀 때만 쓰고 저장하지 않는다
  const { success } = await limiter.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'none' });
  if (!success) throw new HttpError(429, 'too_many');
}

async function checkHuman(env: Env, token: unknown) {
  if (!env.TURNSTILE_SECRET) throw new HttpError(503, 'signup_closed');
  if (typeof token !== 'string' || !token || token.length > 2048) throw new HttpError(403, 'not_human');
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret: env.TURNSTILE_SECRET, response: token }),
  });
  if (!res.ok) throw new HttpError(503, 'try_later');
  const result = await res.json<{ success?: boolean; hostname?: string }>();
  const hosts = env.ALLOWED_ORIGINS.split(',').map((o) => new URL(o).hostname);
  if (result.success !== true || !hosts.includes(result.hostname ?? '')) throw new HttpError(403, 'not_human');
}

async function signUp(request: Request, env: Env) {
  await limit(env.SIGNUP_LIMIT, request);
  const body = await readBody(request);
  const choice = parseChoice(body);
  if (!choice) throw new HttpError(400, 'bad_request');
  await checkHuman(env, body.turnstileToken);
  const topic = newTopic();
  const editKey = randomText(32);
  const now = Date.now();
  // 세는 것과 넣는 것을 한 문장으로 해야 동시에 신청해도 인원을 넘지 않는다
  const result = await env.DB.prepare(
    `INSERT INTO subs (topic, edit_key_hash, prefs, star_only, created_at, last_seen_at)
     SELECT ?1, ?2, ?3, ?4, ?5, ?5 WHERE (SELECT COUNT(*) FROM subs) < ?6`
  )
    .bind(topic, await hashKey(editKey), JSON.stringify(choice.prefs), Number(choice.starOnly), now, MAX_SUBS)
    .run();
  if (result.meta.changes !== 1) throw new HttpError(409, 'full');
  return json({ topic, editKey }, 201);
}

async function handleSub(request: Request, env: Env, topic: string, action: string) {
  await limit(env.REQUEST_LIMIT, request);
  const hash = await hashKey(request.headers.get('X-Edit-Key') ?? '');
  // 없는 코드와 틀린 열쇠는 같은 답을 준다
  const missing = () => new HttpError(404, 'not_found');
  const now = Date.now();

  switch (action) {
    case 'GET': {
      const row = await env.DB.prepare('SELECT * FROM subs WHERE topic = ? AND edit_key_hash = ?')
        .bind(topic, hash)
        .first<Row>();
      if (!row) throw missing();
      if (row.notice_at !== null || now - row.last_seen_at >= DAY) {
        await env.DB.prepare('UPDATE subs SET last_seen_at = ?, notice_at = NULL WHERE topic = ?').bind(now, topic).run();
      }
      return json({ prefs: JSON.parse(row.prefs), starOnly: row.star_only === 1 });
    }
    case 'PUT': {
      const choice = parseChoice(await readBody(request));
      if (!choice) throw new HttpError(400, 'bad_request');
      const { meta } = await env.DB.prepare(
        'UPDATE subs SET prefs = ?, star_only = ?, last_seen_at = ?, notice_at = NULL WHERE topic = ? AND edit_key_hash = ?'
      )
        .bind(JSON.stringify(choice.prefs), Number(choice.starOnly), now, topic, hash)
        .run();
      if (meta.changes !== 1) throw missing();
      return json({ ok: true });
    }
    case 'DELETE': {
      const { meta } = await env.DB.prepare('DELETE FROM subs WHERE topic = ? AND edit_key_hash = ?').bind(topic, hash).run();
      if (meta.changes !== 1) throw missing();
      return json({ ok: true });
    }
    case 'ROTATE': {
      // 새 열쇠는 앱이 만들어 먼저 저장해 둔다. 응답이 끊겨도 같은 요청을 다시 보내면 새 코드를 알려 준다
      const { newKey } = await readBody(request);
      if (typeof newKey !== 'string' || !/^[A-Za-z0-9]{32}$/.test(newKey)) throw new HttpError(400, 'bad_request');
      const newHash = await hashKey(newKey);
      const prev = await hashKey(`${topic}.${request.headers.get('X-Edit-Key')}`);
      const nextTopic = newTopic();
      const { meta } = await env.DB.prepare(
        `UPDATE subs SET topic = ?, edit_key_hash = ?, prev_hash = ?, last_seen_at = ?, notice_at = NULL
         WHERE topic = ? AND edit_key_hash = ?`
      )
        .bind(nextTopic, newHash, prev, now, topic, hash)
        .run();
      if (meta.changes === 1) return json({ topic: nextTopic });
      const done = await env.DB.prepare('SELECT topic FROM subs WHERE prev_hash = ? AND edit_key_hash = ?')
        .bind(prev, newHash)
        .first<{ topic: string }>();
      if (!done) throw missing();
      return json({ topic: done.topic });
    }
    case 'TEST': {
      const { meta } = await env.DB.prepare(
        `UPDATE subs SET test_at = ?1, test_pending = 1
         WHERE topic = ?2 AND edit_key_hash = ?3 AND (test_at IS NULL OR test_at <= ?4)`
      )
        .bind(now, topic, hash, now - TEST_EVERY)
        .run();
      if (meta.changes === 1) return json({ ok: true });
      const exists = await env.DB.prepare('SELECT 1 FROM subs WHERE topic = ? AND edit_key_hash = ?').bind(topic, hash).first();
      throw exists ? new HttpError(429, 'test_wait') : missing();
    }
    default:
      throw new HttpError(405, 'method');
  }
}

async function checkSender(request: Request, env: Env) {
  if (!env.EXPORT_TOKEN) throw new HttpError(503, 'not_ready');
  const given = await sha256(request.headers.get('Authorization') ?? '');
  const wanted = await sha256(`Bearer ${env.EXPORT_TOKEN}`);
  if (!crypto.subtle.timingSafeEqual(given, wanted)) throw new HttpError(401, 'unauthorized');
}

/** 발송기가 시험 알림 부탁을 가져간다. 한 번 가져가면 사라져 두 번 보내지 않는다 */
async function takeTests(request: Request, env: Env) {
  await limit(env.REQUEST_LIMIT, request);
  if (request.method !== 'POST') throw new HttpError(405, 'method');
  await checkSender(request, env);
  const { results } = await env.DB.prepare(
    'UPDATE subs SET test_pending = 0 WHERE test_pending = 1 RETURNING topic, prefs, star_only, test_at'
  ).all<Row & { test_at: number }>();
  return json({
    subs: results
      .filter((r) => r.test_at > Date.now() - TEST_VALID) // 발송기가 꺼져 있던 동안의 옛 부탁은 버린다
      .map((r) => ({ topic: r.topic, prefs: JSON.parse(r.prefs), starOnly: r.star_only === 1 })),
  });
}

async function exportAll(request: Request, env: Env) {
  await limit(env.REQUEST_LIMIT, request);
  if (request.method !== 'GET') throw new HttpError(405, 'method');
  await checkSender(request, env);

  const now = Date.now();
  const results = await env.DB.batch<Row>([
    env.DB.prepare('DELETE FROM subs WHERE notice_at <= ?').bind(now - DELETE_AFTER),
    env.DB.prepare('UPDATE subs SET notice_at = ? WHERE notice_at IS NULL AND last_seen_at <= ?').bind(now, now - STALE_AFTER),
    env.DB.prepare('SELECT topic, prefs, star_only, notice_at FROM subs ORDER BY created_at, topic'),
  ]);
  return json({
    subs: results[2].results.map((r) => ({
      topic: r.topic,
      prefs: JSON.parse(r.prefs),
      starOnly: r.star_only === 1,
      // 이 시각이 지나면 지워진다. 발송기가 안내 글을 붙인다
      ...(r.notice_at !== null && { deleteAt: r.notice_at + DELETE_AFTER }),
    })),
  });
}

async function route(request: Request, env: Env): Promise<Response> {
  const { pathname } = new URL(request.url);
  if (pathname === '/export') return exportAll(request, env);
  if (pathname === '/tests') return takeTests(request, env);
  if (pathname === '/subs') {
    if (request.method !== 'POST') throw new HttpError(405, 'method');
    return signUp(request, env);
  }
  const match = /^\/subs\/(pogo-[A-Za-z0-9]{24})(?:\/(rotate|test))?$/.exec(pathname);
  if (!match) throw new HttpError(404, 'not_found');
  const action = match[2] ? (request.method === 'POST' ? match[2].toUpperCase() : '') : request.method;
  return handleSub(request, env, match[1], action);
}

export default {
  async fetch(request, env): Promise<Response> {
    const origin = request.headers.get('Origin');
    const isExport = ['/export', '/tests'].includes(new URL(request.url).pathname);
    const allowed = !isExport && origin !== null && env.ALLOWED_ORIGINS.split(',').includes(origin);

    let response: Response;
    if (request.method === 'OPTIONS' && allowed) {
      response = new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE',
          'Access-Control-Allow-Headers': 'Content-Type, X-Edit-Key',
          'Access-Control-Max-Age': '86400',
        },
      });
    } else {
      try {
        response = await route(request, env);
      } catch (e) {
        response = e instanceof HttpError ? json({ error: e.code }, e.status) : json({ error: 'server' }, 500);
      }
    }
    if (!isExport) response.headers.set('Vary', 'Origin');
    if (allowed) response.headers.set('Access-Control-Allow-Origin', origin);
    return response;
  },
} satisfies ExportedHandler<Env>;

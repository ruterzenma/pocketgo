// 우체통을 내 컴퓨터에서 진짜로 켜고(임시 D1) 시험한다. Cloudflare 계정은 필요 없다.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const wrangler = join(root, 'node_modules/.bin/wrangler');
const dir = mkdtempSync(join(tmpdir(), 'pogo-mailbox-'));
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' };
const TOKEN = 'local-test-token';
const SITE = 'https://ruterzenma.github.io';
const DAY = 86400000;
const running = [];

// Cloudflare가 시험용으로 공개한 Turnstile 비밀값 (실제 배포에 쓰지 않는다)
const PASS = '1x0000000000000000000000000000000AA';
const FAIL = '2x0000000000000000000000000000000AA';

const sql = (command) =>
  JSON.parse(execFileSync(wrangler, ['d1', 'execute', 'pocketgo-mailbox', '--local', '--persist-to', dir, '--json', '--command', command], { cwd: root, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }))[0].results;

// 시험용 사람 확인은 항상 example.com에서 통과했다고 답한다
async function start(port, secret, origins = `${SITE},https://example.com`) {
  const file = join(dir, `vars-${port}`);
  writeFileSync(file, `EXPORT_TOKEN=${TOKEN}\n${secret ? `TURNSTILE_SECRET=${secret}\n` : ''}`);
  const child = spawn(wrangler, ['dev', '--ip', '127.0.0.1', '--port', String(port), '--inspector-port', String(port + 100), '--persist-to', port === 18787 ? dir : join(dir, String(port)), '--env-file', file, '--var', `ALLOWED_ORIGINS:${origins}`, '--show-interactive-dev-session=false'], { cwd: root, env, stdio: 'ignore' });
  running.push(child);
  for (let i = 0; i < 100; i++) {
    if (await fetch(`http://127.0.0.1:${port}/`).then(() => true, () => false)) return;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('우체통이 켜지지 않음');
}

let ip = 1;
const base = 'http://127.0.0.1:18787';
async function call(method, path, { body, key, headers, at = base, from } = {}) {
  const res = await fetch(at + path, {
    method,
    headers: { Origin: SITE, 'CF-Connecting-IP': from ?? `10.0.${ip >> 8}.${ip++ & 255}`, ...(key && { 'X-Edit-Key': key }), ...headers },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  return { status: res.status, headers: res.headers, body: await res.json().catch(() => null) };
}
const choice = (over = {}) => ({ prefs: { uses: ['raid'], minTier: 'S', favorites: ['dratini'] }, starOnly: false, turnstileToken: 'x', ...over });
const signUp = async () => (await call('POST', '/subs', { body: choice() })).body;
const exported = async () => (await call('GET', '/export', { headers: { Authorization: `Bearer ${TOKEN}` } })).body.subs;

before(async () => {
  execFileSync(wrangler, ['d1', 'migrations', 'apply', 'pocketgo-mailbox', '--local', '--persist-to', dir], { cwd: root, env, stdio: 'ignore' });
  await Promise.all([start(18787, PASS), start(18788, FAIL), start(18789, ''), start(18791, PASS, SITE)]);
}, { timeout: 60000 });
after(() => {
  for (const c of running) c.kill('SIGTERM');
  setTimeout(() => rmSync(dir, { recursive: true, force: true }), 500);
});

test('신청 → 읽기 → 변경 → 새 코드 → 해지', async () => {
  const made = await call('POST', '/subs', { body: choice() });
  assert.equal(made.status, 201);
  const { topic, editKey } = made.body;
  assert.match(topic, /^pogo-[A-Za-z0-9]{24}$/);
  assert.match(editKey, /^[A-Za-z0-9]{32}$/);
  assert.equal(made.headers.get('Access-Control-Allow-Origin'), SITE);
  assert.equal(made.headers.get('Cache-Control'), 'no-store');

  const saved = sql(`SELECT * FROM subs WHERE topic = '${topic}'`)[0];
  assert.ok(!JSON.stringify(saved).includes(editKey), '열쇠 원본이 저장되면 안 된다');

  assert.equal((await call('PUT', `/subs/${topic}`, { key: editKey, body: choice({ starOnly: true }) })).status, 200);
  const got = await call('GET', `/subs/${topic}`, { key: editKey });
  assert.deepEqual(got.body, { prefs: choice().prefs, starOnly: true });

  const newKey = 'N'.repeat(32);
  assert.equal((await call('POST', `/subs/${topic}/rotate`, { key: editKey, body: { newKey: 'short' } })).status, 400);
  const next = { ...(await call('POST', `/subs/${topic}/rotate`, { key: editKey, body: { newKey } })).body, editKey: newKey };
  // 응답을 못 받아 다시 보내면 같은 새 코드를 준다. 옛 열쇠만 알거나 새 열쇠가 다르면 안 준다
  assert.equal((await call('POST', `/subs/${topic}/rotate`, { key: editKey, body: { newKey } })).body.topic, next.topic);
  assert.equal((await call('POST', `/subs/${topic}/rotate`, { key: editKey, body: { newKey: 'X'.repeat(32) } })).status, 404);
  assert.equal((await call('POST', `/subs/${topic}/rotate`, { key: 'wrong', body: { newKey } })).status, 404);
  assert.notEqual(next.topic, topic);
  assert.equal((await call('GET', `/subs/${topic}`, { key: editKey })).status, 404);
  assert.deepEqual((await call('GET', `/subs/${next.topic}`, { key: next.editKey })).body, got.body);
  assert.deepEqual((await exported()).map((s) => s.topic), [next.topic]);

  assert.equal((await call('DELETE', `/subs/${next.topic}`, { key: next.editKey })).status, 200);
  assert.deepEqual(await exported(), []);
});

test('열쇠가 틀리거나 없으면 아무것도 못 한다', async () => {
  const { topic, editKey } = await signUp();
  for (const key of ['wrong', undefined]) {
    for (const [method, path] of [['GET', ''], ['PUT', ''], ['DELETE', ''], ['POST', '/rotate']]) {
      const r = await call(method, `/subs/${topic}${path}`, { key, body: method === 'PUT' ? choice() : method === 'POST' ? { newKey: 'N'.repeat(32) } : undefined });
      assert.deepEqual([r.status, r.body], [404, { error: 'not_found' }]);
    }
  }
  assert.equal((await call('DELETE', `/subs/${topic}`, { key: editKey })).status, 200);
});

test('목록은 토큰이 있어야만 준다', async () => {
  for (const headers of [{}, { Authorization: 'Bearer wrong' }, { Authorization: TOKEN }]) {
    const r = await call('GET', '/export', { headers });
    assert.equal(r.status, 401);
    assert.equal(r.headers.get('Access-Control-Allow-Origin'), null);
  }
});

test('이상한 선택과 큰 자료는 받지 않는다', async () => {
  const p = choice().prefs;
  const bad = [
    '{깨짐', '[]', '5', {}, { prefs: p }, choice({ prefs: { ...p, uses: ['hack'] } }), choice({ prefs: { ...p, minTier: 'C' } }),
    choice({ prefs: { ...p, favorites: Array(31).fill('a') } }), choice({ prefs: { ...p, favorites: ['<b>'] } }), choice({ starOnly: 'yes' }),
  ];
  for (const body of bad) assert.equal((await call('POST', '/subs', { body })).status, 400, JSON.stringify(body));
  assert.equal((await call('POST', '/subs', { body: choice({ pad: 'a'.repeat(5000) }) })).status, 413);
  assert.deepEqual(await exported(), []);
});

test('사람 확인: 실패하면 거절, 비밀값이 없으면 신청이 닫힌다', async () => {
  assert.equal((await call('POST', '/subs', { body: choice(), at: 'http://127.0.0.1:18788' })).status, 403);
  assert.equal((await call('POST', '/subs', { body: choice({ turnstileToken: undefined }) })).status, 403);
  const closed = await call('POST', '/subs', { body: choice(), at: 'http://127.0.0.1:18789' });
  assert.deepEqual([closed.status, closed.body], [503, { error: 'signup_closed' }]);
});

test('다른 사이트에서 통과한 사람 확인은 받지 않는다', async () => {
  assert.equal((await call('POST', '/subs', { body: choice(), at: 'http://127.0.0.1:18791' })).status, 403);
});

test('다른 사이트에서는 쓸 수 없다', async () => {
  const ask = (origin) => fetch(`${base}/subs`, { method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': 'POST' } });
  const ok = await ask(SITE);
  assert.equal(ok.status, 204);
  assert.match(ok.headers.get('Access-Control-Allow-Headers'), /X-Edit-Key/);
  assert.equal((await ask('https://evil.example')).headers.get('Access-Control-Allow-Origin'), null);
});

test('짧은 시간에 여러 번 신청하면 막는다', async () => {
  const codes = [];
  for (let i = 0; i < 12; i++) codes.push((await call('POST', '/subs', { body: '{}', from: '10.9.9.9' })).status);
  assert.ok(codes.includes(429), codes.join());
});

test('90일 동안 안 열면 안내를 시작하고, 14일 뒤 지운다. 열면 취소된다', async () => {
  const { topic, editKey } = await signUp();
  sql(`UPDATE subs SET last_seen_at = ${Date.now() - 91 * DAY}`);
  const [sub] = await exported();
  assert.ok(Math.abs(sub.deleteAt - Date.now() - 14 * DAY) < 60000);
  assert.equal((await exported())[0].deleteAt, sub.deleteAt, '다시 받아도 날짜가 밀리지 않는다');
  await call('GET', `/subs/${topic}`, { key: editKey });
  assert.equal((await exported())[0].deleteAt, undefined);
  sql(`UPDATE subs SET notice_at = ${Date.now() - 15 * DAY}`);
  assert.deepEqual(await exported(), []);
});

test('동시에 신청해도 150명을 넘지 않는다', async () => {
  sql(`WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 148)
    INSERT INTO subs (topic, edit_key_hash, prefs, star_only, created_at, last_seen_at, notice_at) SELECT 'pogo-' || printf('%024d', i), 'x', '{"uses":[],"minTier":"S","favorites":[]}', 0, 0, ${Date.now()}, NULL FROM n`);
  const codes = (await Promise.all(Array.from({ length: 5 }, () => call('POST', '/subs', { body: choice() })))).map((r) => r.status).sort();
  assert.deepEqual(codes, [201, 201, 409, 409, 409]);
  assert.equal((await exported()).length, 150);
  sql('DELETE FROM subs');
});

test('시험 알림 부탁: 한 번만 가져가고, 5분 안에는 다시 못 한다', async () => {
  const take = async (token = TOKEN) => call('POST', '/tests', { headers: { Authorization: `Bearer ${token}` } });
  const { topic, editKey } = await signUp();
  assert.equal((await call('POST', `/subs/${topic}/test`, { key: 'wrong' })).status, 404);
  assert.equal((await take('wrong')).status, 401);
  assert.deepEqual((await take()).body.subs, []);
  assert.equal((await call('POST', `/subs/${topic}/test`, { key: editKey })).status, 200);
  assert.deepEqual((await call('POST', `/subs/${topic}/test`, { key: editKey })).body, { error: 'test_wait' });
  assert.deepEqual((await take()).body.subs, [{ topic, prefs: choice().prefs, starOnly: false }]);
  assert.deepEqual((await take()).body.subs, []);
  sql(`UPDATE subs SET test_pending = 1, test_at = ${Date.now() - 20 * 60000}`);
  assert.deepEqual((await take()).body.subs, []);
  sql('DELETE FROM subs');
});

test('발송기까지: 신청한 사람에게 실제로 한 통이 간다', async () => {
  const { topic, editKey } = await signUp();
  await call('POST', `/subs/${topic}/test`, { key: editKey });
  const got = [];
  const ntfy = createServer((q, r) => {
    let b = '';
    q.on('data', (c) => (b += c)).on('end', () => { got.push(JSON.parse(b)); r.end('{}'); });
  }).listen(18790);
  let out = '';
  const sender = spawn(process.execPath, [join(root, '../sender/build/sender.mjs')], {
    env: { ...process.env, DATA_DIR: join(dir, 'sender'), NTFY_SERVER: 'http://127.0.0.1:18790', ADMIN_TOPIC: topic, MAILBOX_URL: base, MAILBOX_TOKEN: TOKEN },
  });
  sender.stdout.on('data', (d) => (out += d));
  for (let i = 0; i < 100 && !out.includes('시험 알림 보냄'); i++) await new Promise((r) => setTimeout(r, 200));
  sender.kill('SIGTERM');
  ntfy.close();
  assert.deepEqual(got.map((g) => g.topic), [topic, topic], out);
  assert.match(got[1].title, /^\[시험\]/);
  assert.ok(!out.includes(topic) && !out.includes(TOKEN));
  assert.ok(readFileSync(join(dir, 'sender/state.json'), 'utf8').includes(topic));
});

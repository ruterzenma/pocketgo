import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import raids from './fixtures/raids-2026-12-25.json';
import events from './fixtures/events-2026-12-25.json';
import pokemonDb from '../src/data/pokemonDb.json';
import { ALERT_USES, DEFAULT_ALERT_PREFS, MAX_FAVORITES } from '../src/shared/digest';
import { MAX_FAVORITES as BOX_MAX, parseChoice, USES } from '../worker/src/prefs';
import { fitBody, Sender } from '../sender/src/sender';

const topicOf = (n: number) => `pogo-${String(n).padStart(24, 'a')}`;
const ADMIN = 'pogo-admin';

/** 가짜 시계·인터넷·ntfy로 발송기를 돌린다 */
function setup(o: { subs?: object[]; kst?: string; ranBefore?: boolean; mailbox?: boolean; admin?: string } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'pogo-sender-'));
  writeFileSync(join(dir, 'subscribers.json'), JSON.stringify(o.subs ?? [{ topic: topicOf(1) }]));
  if (o.ranBefore !== false) writeFileSync(join(dir, 'state.json'), JSON.stringify({ date: '2026-12-01' }));
  const w = {
    dir,
    time: 0,
    feedOk: true,
    ntfy: (() => new Response('{}')) as (topic: string) => Response,
    fingerprint: 'same',
    sent: [] as { topic: string; title: string; message: string; click: string }[],
    box: { ok: true, subs: o.subs ?? [{ topic: topicOf(1) }] } as { ok: boolean; subs: unknown },
    tests: [] as object[],
    boxCalls: 0,
    feedCalls: 0,
    slept: [] as number[],
    logs: [] as string[],
    set(kst: string) { w.time = Date.parse(`${kst}:00+09:00`); },
    make: () => new Sender(
      { dataDir: dir, ntfyServer: 'https://ntfy.test', feedBase: 'https://feed.test', siteUrl: 'https://site.test/', adminTopic: o.admin ?? ADMIN, mailboxUrl: o.mailbox ? 'https://box.test' : '', mailboxToken: 'secret-token', rulesFingerprint: 'same' },
      {
        now: () => new Date(w.time),
        sleep: async (ms) => { w.slept.push(ms); },
        log: (m) => { w.logs.push(m); },
        fetch: (async (url: string, init?: RequestInit) => {
          if (url.startsWith('https://feed.test')) {
            w.feedCalls++;
            if (!w.feedOk) throw new Error('끊김');
            return Response.json(url.includes('raids') ? raids : events);
          }
          if (url === 'https://box.test/tests') {
            assert.equal(init!.method, 'POST');
            return Response.json({ subs: w.tests.splice(0) });
          }
          if (url === 'https://box.test/export') {
            w.boxCalls++;
            assert.equal(new Headers(init!.headers).get('Authorization'), 'Bearer secret-token');
            if (!w.box.ok) throw new Error('끊김');
            return Response.json({ subs: w.box.subs });
          }
          if (url.startsWith('https://site.test')) return Response.json({ fingerprint: w.fingerprint });
          const body = JSON.parse(String(init!.body));
          const res = w.ntfy(body.topic);
          if (res.ok) w.sent.push(body);
          return res;
        }) as typeof fetch,
      }
    ),
  };
  w.set(o.kst ?? '2026-12-25T08:00');
  return w;
}

test('8시 전에는 보내지 않고, 8시에 한 번만 보낸다. 다시 켜져도 중복 없음', async () => {
  const w = setup({ kst: '2026-12-25T07:49' });
  await w.make().tick();
  assert.equal(w.feedCalls, 0);
  w.set('2026-12-25T07:50');
  await w.make().tick();
  assert.equal(w.feedCalls, 2);
  assert.equal(w.sent.length, 0);
  w.set('2026-12-25T08:00');
  await w.make().tick();
  await w.make().tick();
  w.set('2026-12-25T09:00');
  await w.make().tick();
  assert.equal(w.sent.length, 1);
  assert.equal(w.feedCalls, 2);
  assert.equal(w.sent[0].title, '12/25(금) 오늘의 포켓몬GO · ⭐ 8');
  assert.equal(w.sent[0].click, 'https://site.test/?tab=calendar');
  w.set('2026-12-26T08:00');
  await w.make().tick();
  assert.equal(w.sent.length, 2);
});

test('낮 12시가 넘어 켜지면 그날은 건너뛴다', async () => {
  const w = setup({ kst: '2026-12-25T12:00' });
  await w.make().tick();
  assert.equal(w.sent.length, 0);
});

test('처음 설치하면 시각과 상관없이 관리자에게만 바로 한 통 보낸다', async () => {
  const w = setup({ kst: '2026-12-25T15:00', ranBefore: false, admin: topicOf(1), subs: [{ topic: topicOf(1) }, { topic: topicOf(2) }] });
  await w.make().tick();
  await w.make().tick();
  assert.deepEqual(w.sent.map((s) => s.topic), [topicOf(1)]);
  w.set('2026-12-26T15:00');
  await w.make().tick();
  assert.equal(w.sent.length, 1);
});

test('사람마다 다른 선택, ⭐ 있는 날만 받기, 잘못된 코드 거르기', async () => {
  const w = setup({ subs: [
    { topic: topicOf(1), prefs: { uses: ['ultra'] } },
    { topic: topicOf(2), prefs: { uses: [] }, starOnly: true },
    { topic: topicOf(3), prefs: { uses: [], favorites: ['cacturne'] }, starOnly: true },
    { topic: topicOf(1) }, { topic: 'someone-else' }, { topic: 5 }, null,
  ] });
  await w.make().tick();
  assert.deepEqual(w.sent.map((s) => s.topic), [topicOf(1), topicOf(3)]);
  assert.match(w.sent[0].title, /⭐ 3$/);
  assert.match(w.sent[1].message, /그림자 선인왕.*찜한 포켓몬/);
});

test('월요일에는 앞으로 7일 요약이 붙는다', async () => {
  const w = setup({ kst: '2026-12-28T08:00' });
  await w.make().tick();
  assert.match(w.sent[0].message, /\[앞으로 7일\]/);
});

test('자료 실패: 10분 간격으로 3번 더, 그 뒤 옛 자료로 보내되 옛 보스 목록은 안 쓴다', async () => {
  const w = setup();
  await w.make().tick(); // 25일 정상
  w.feedOk = false;
  w.sent.length = 0;
  for (const t of ['07:50', '07:55', '08:00', '08:10', '08:19']) { w.set(`2026-12-26T${t}`); await w.make().tick(); }
  assert.equal(w.sent.length, 0);
  w.set('2026-12-26T08:20');
  await w.make().tick();
  const mine = w.sent.filter((s) => s.topic === topicOf(1));
  assert.equal(mine.length, 1);
  assert.match(mine[0].message, /루기아/); // 기간이 적힌 일정에서 온 보스
  assert.doesNotMatch(mine[0].message, /라프라스/); // 날짜 없는 보스 목록에만 있음
  assert.equal(w.sent.filter((s) => s.topic === ADMIN).length, 1);
});

test('자료가 전혀 없으면 관리자에게 한 번만 알린다', async () => {
  const w = setup();
  w.feedOk = false;
  for (const t of ['07:50', '08:00', '08:10', '08:20', '08:21']) { w.set(`2026-12-25T${t}`); await w.make().tick(); }
  assert.deepEqual(w.sent.map((s) => s.topic), [ADMIN]);
});

test('429: 잠깐 막히면 기다렸다 다시, 하루 한도면 그날은 멈춘다', async () => {
  const w = setup({ subs: [{ topic: topicOf(1) }, { topic: topicOf(2) }] });
  let first = true;
  w.ntfy = () => {
    if (first) { first = false; return Response.json({ code: 42901 }, { status: 429, headers: { 'Retry-After': '7' } }); }
    return new Response('{}');
  };
  await w.make().tick();
  assert.equal(w.sent.length, 2);
  assert.deepEqual(w.slept, [7000]);

  const d = setup({ subs: [{ topic: topicOf(1) }, { topic: topicOf(2) }] });
  let calls = 0;
  d.ntfy = () => { calls++; return Response.json({ code: 42908 }, { status: 429 }); };
  await d.make().tick();
  await d.make().tick();
  assert.equal(calls, 1);
});

test('인터넷이 끊기면 5분 뒤 남은 사람에게만 다시 보낸다', async () => {
  const w = setup({ subs: [{ topic: topicOf(1) }, { topic: topicOf(2) }] });
  w.ntfy = (t) => { if (t === topicOf(2)) throw new Error('끊김'); return new Response('{}'); };
  const s = w.make();
  await s.tick();
  w.ntfy = () => new Response('{}');
  w.set('2026-12-25T08:04');
  await s.tick();
  assert.equal(w.sent.length, 1);
  w.set('2026-12-25T08:05');
  await s.tick();
  assert.deepEqual(w.sent.map((x) => x.topic), [topicOf(1), topicOf(2)]);
});

test('50건 뒤에는 천천히 보내고, 기록에 코드 전체를 남기지 않는다', async () => {
  const w = setup({ subs: Array.from({ length: 53 }, (_, i) => ({ topic: topicOf(i) })) });
  w.ntfy = (t) => (t === topicOf(5) ? Response.json({ code: 40001 }, { status: 400 }) : new Response('{}'));
  await w.make().tick();
  assert.equal(w.sent.length, 52);
  assert.deepEqual(w.slept, [6000, 6000]);
  assert.ok(w.logs.length > 0 && !w.logs.join('\n').includes(topicOf(5)));
});

test('사이트와 규칙이 다르면 같은 변경에 대해 한 번만 알린다', async () => {
  const w = setup();
  w.fingerprint = 'new';
  for (const d of ['25', '26', '27']) {
    w.set(`2026-12-${d}T08:00`); await w.make().tick();
    w.set(`2026-12-${d}T08:01`); await w.make().tick();
  }
  assert.equal(w.sent.filter((s) => s.topic === ADMIN).length, 1);
  assert.equal(w.sent.filter((s) => s.topic === topicOf(1)).length, 3);
});

test('긴 글은 줄 단위로 줄인다', () => {
  const long = Array.from({ length: 200 }, (_, i) => `⭐ ${i} 포켓몬 설명이 아주 길어요`).join('\n');
  const out = fitBody(long);
  assert.ok(Buffer.byteLength(out) <= 3800);
  assert.match(out, /앱에서 볼 수 있어요\.$/);
  assert.equal(fitBody('짧음'), '짧음');
});

test('망가진 상태 파일이 있어도 멈추지 않는다', async () => {
  const w = setup();
  writeFileSync(join(w.dir, 'state.json'), '{깨짐');
  await w.make().tick();
  assert.equal(w.sent.length, 1);
  assert.equal(JSON.parse(readFileSync(join(w.dir, 'state.json'), 'utf8')).done.length, 1);
});

test('끄는 신호를 받으면 보내던 한 통만 마치고, 다시 켜지면 나머지만 보낸다', async () => {
  const w = setup({ subs: [{ topic: topicOf(1) }, { topic: topicOf(2) }] });
  const s = w.make();
  w.ntfy = () => { s.stop(); return new Response('{}'); };
  await s.tick();
  assert.equal(w.sent.length, 1);
  w.ntfy = () => new Response('{}');
  await w.make().tick();
  assert.deepEqual(w.sent.map((x) => x.topic), [topicOf(1), topicOf(2)]);
});

test('관리자 알림이 실패하면 5분 뒤 다시 보낸다', async () => {
  const w = setup();
  w.fingerprint = 'new';
  w.ntfy = (t) => { if (t === ADMIN) throw new Error('끊김'); return new Response('{}'); };
  const s = w.make();
  await s.tick();
  await s.tick();
  w.ntfy = () => new Response('{}');
  w.set('2026-12-25T08:06');
  await s.tick();
  await s.tick();
  assert.equal(w.sent.filter((x) => x.topic === ADMIN).length, 1);
});

// ---------- 우체통 ----------

test('우체통: 켤 때 받은 목록이 있어도 아침에 새로 받아, 해지와 신청이 반영된다', async () => {
  const w = setup({ mailbox: true, kst: '2026-12-25T06:00' });
  await w.make().start();
  assert.ok(w.logs.includes('구독 1명 (우체통)'));
  w.box.subs = [{ topic: topicOf(2), starOnly: false, prefs: { uses: ['ultra'], minTier: 'S', favorites: [] } }];
  for (const t of ['07:50', '08:00', '08:01']) { w.set(`2026-12-25T${t}`); await w.make().tick(); }
  assert.deepEqual(w.sent.map((s) => s.topic), [topicOf(2)]);
  assert.equal(w.boxCalls, 2);
  assert.ok(!w.logs.join().includes('secret-token'));
});

test('우체통이 막히면 어제 목록까지만 쓰고, 이틀 지난 목록으로는 보내지 않는다', async () => {
  const w = setup({ mailbox: true });
  await w.make().tick(); // 25일 정상
  w.box.ok = false;
  const day = async (d: number) => {
    w.sent.length = 0;
    for (const t of ['07:50', '08:00', '08:10', '08:20', '08:21']) { w.set(`2026-12-${d}T${t}`); await w.make().tick(); }
    return w.sent.map((s) => s.topic);
  };
  assert.deepEqual(await day(26), [ADMIN, topicOf(1)]);
  assert.deepEqual(await day(27), [ADMIN]);
  w.box = { ok: true, subs: '이상한 모양' };
  assert.deepEqual(await day(28), [ADMIN]);
  w.box.subs = [{ topic: topicOf(1) }];
  assert.deepEqual(await day(29), [topicOf(1)]);
});

test('곧 지워질 구독에는 안내를 붙이고, ⭐만 받는 사람에게는 일주일에 한 번 보낸다', async () => {
  const w = setup({ mailbox: true });
  const at = (days: number) => w.time + days * 86400000;
  w.box.subs = [
    { topic: topicOf(1), deleteAt: at(13) },
    { topic: topicOf(2), prefs: { uses: [] }, starOnly: true, deleteAt: at(13) },
    { topic: topicOf(3), prefs: { uses: [] }, starOnly: true, deleteAt: at(7) },
  ];
  await w.make().tick();
  assert.deepEqual(w.sent.map((s) => s.topic), [topicOf(1), topicOf(3)]);
  assert.match(w.sent[0].message, /^📌 .*13일 뒤/);
});

test('우체통과 앱이 허용하는 선택값이 같다', () => {
  assert.deepEqual(USES, ALERT_USES.map((u) => u.id));
  assert.equal(BOX_MAX, MAX_FAVORITES);
  assert.ok(parseChoice({ prefs: DEFAULT_ALERT_PREFS, starOnly: false }));
  for (const p of (pokemonDb as { id: string }[])) assert.ok(parseChoice({ prefs: { ...DEFAULT_ALERT_PREFS, favorites: [p.id] }, starOnly: true }), p.id);
});

test('새벽에 켜서 받은 목록이 있어도, 아침에 실패하면 다시 받아 본다', async () => {
  const w = setup({ mailbox: true, kst: '2026-12-25T06:00' });
  await w.make().start();
  w.box = { ok: false, subs: [{ topic: topicOf(2) }] };
  w.set('2026-12-25T07:50'); await w.make().tick();
  w.box.ok = true;
  w.set('2026-12-25T08:00'); await w.make().tick();
  assert.deepEqual(w.sent.map((s) => s.topic), [topicOf(2)]);
});

test('시험 알림: 부탁한 사람에게 시각과 상관없이 보내고, 하루 50건에서 멈춘다. 아침 발송에는 영향 없음', async () => {
  const w = setup({ mailbox: true, kst: '2026-12-25T21:00' });
  const s = w.make();
  w.tests = [{ topic: topicOf(7), prefs: { uses: ['ultra'] } }];
  await s.sendTests();
  await s.sendTests();
  assert.deepEqual(w.sent.map((x) => x.topic), [topicOf(7)]);
  assert.match(w.sent[0].title, /^\[시험\] 12\/25.*⭐ 3$/);
  w.tests = Array.from({ length: 60 }, (_, i) => ({ topic: topicOf(100 + i) }));
  await s.sendTests();
  assert.equal(w.sent.length, 50);
  assert.ok(!w.logs.join().includes(topicOf(7)));
  w.sent.length = 0;
  w.set('2026-12-26T08:00');
  await w.make().tick();
  assert.deepEqual(w.sent.map((x) => x.topic), [topicOf(1)]);
});

test('새벽 시험 알림의 자료를 아침 자료로 쓰지 않는다', async () => {
  const w = setup({ mailbox: true, kst: '2026-12-25T01:00' });
  const s = w.make();
  w.tests = [{ topic: topicOf(7) }];
  await s.sendTests();
  assert.equal(w.sent.length, 1);
  w.tests = [{ topic: topicOf(7) }];
  await s.sendTests();
  assert.equal(w.feedCalls, 2); // 같은 날은 다시 받지 않는다
  w.sent.length = 0;
  w.feedOk = false;
  w.set('2026-12-25T07:50');
  await s.tick();
  w.set('2026-12-25T08:00');
  await s.tick();
  assert.equal(w.sent.length, 0); // 옛 자료로 보내지 않고 다시 받아 본다
  w.feedOk = true;
  w.set('2026-12-25T08:10');
  await s.tick();
  assert.deepEqual(w.sent.map((x) => x.topic), [topicOf(1)]);
});

test('시험 알림: ntfy 하루 한도를 넘거나 인터넷이 끊기면 나머지를 보내지 않는다', async () => {
  const w = setup({ mailbox: true });
  const s = w.make();
  let calls = 0;
  const ask = async (res: () => Response) => {
    calls = 0;
    w.ntfy = () => { calls++; return res(); };
    w.tests = [{ topic: topicOf(7) }, { topic: topicOf(8) }];
    await s.sendTests();
    return calls;
  };
  assert.equal(await ask(() => new Response('{}', { status: 500 })), 1);
  assert.equal(await ask(() => Response.json({ code: 42908 }, { status: 429 })), 1);
  assert.equal(await ask(() => new Response('{}')), 0);
  w.set('2026-12-26T08:00');
  assert.equal(await ask(() => new Response('{}')), 2);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import raids from './fixtures/raids-2026-12-25.json';
import events from './fixtures/events-2026-12-25.json';
import { getPokemonById, POKEMON_LIST } from '../src/data';
import {
  AlertPrefs, buildDigest, DEFAULT_ALERT_PREFS, FeedEvent, feedTimeToKst, formatDigest, sanitizePrefs, toKstString,
} from '../src/shared/digest';
import { resolveSpeciesName } from '../src/shared/speciesResolver';

const prefs = (p: Partial<AlertPrefs> = {}): AlertPrefs => ({ ...DEFAULT_ALERT_PREFS, ...p });
const digest = (date: string, p = prefs(), r = raids, e = events as FeedEvent[]) =>
  buildDigest({ date, raids: r, events: e, prefs: p });
const names = (l: { displayName: string }[]) => l.map((a) => a.displayName);

test('12/25 자료: 계획서 예시와 같은 ⭐ 8마리', () => {
  const d = digest('2026-12-25');
  assert.deepEqual(names(d.today.stars).sort(), [
    '그림자 디아루가', '그림자 라프라스', '그림자 롱스톤', '그림자 미뇽', '그림자 오케이징',
    '루기아', '의상 전지충이', '의상 토오',
  ].sort());
  assert.deepEqual(names(d.today.stars).slice(0, 3), ['루기아', '의상 토오', '그림자 미뇽']);
  assert.deepEqual(d.unknownNames, []);
  const { title, body } = formatDigest(d, { includeWeek: true });
  console.log(`\n${title}\n${body}\n`);
  assert.equal(title, '12/25(금) 오늘의 포켓몬GO · ⭐ 8');
  assert.match(body, /그림자 미뇽 \(1성 레이드\) - 진화하면 레이드 S\(망나뇽\) · 슈퍼 S\(신뇽\) · 마스터 S\(망나뇽\)/);
});

test('알림 글에 영어 이름이 나오지 않는다', () => {
  for (let i = 0; i < 60; i++) {
    const date = new Date(Date.UTC(2026, 11, 25 + i)).toISOString().slice(0, 10);
    const { title, body } = formatDigest(digest(date), { includeWeek: true });
    const text = `${title}\n${body}`.replace(/포켓몬GO/g, '').replace(/ (SS|S|A)(?=[ (\n]|$)/gm, '');
    assert.doesNotMatch(text, /[A-Za-z]{2,}/, `${date}\n${text}`);
  }
});

test('공략용 포켓몬은 강조하지 않는다 (12/16 칠색조, 12/30 영물폼)', () => {
  const d = digest('2026-12-30', prefs(), []);
  const all = names([...d.today.stars, ...d.today.others]);
  assert.ok(all.includes('랜드로스 (영물폼)'));
  assert.ok(!all.some((n) => n.includes('맘모꾸리')));
});

test('10일 넘는 그림자 레이드도 빠지지 않는다', () => {
  const d = digest('2026-12-28', prefs(), []);
  assert.ok(names(d.today.stars).includes('그림자 디아루가'));
});

test('보스가 바뀐 날에는 어제 보스 목록을 믿지 않는다', () => {
  const d = digest('2026-12-30');
  const all = names([...d.today.stars, ...d.today.others]);
  assert.ok(!all.includes('루기아'));
  assert.ok(!all.includes('메가얼음귀신'));
  assert.ok(all.includes('메가대여르'));
});

test('맥스배틀은 다이맥스·거다이맥스 등급을 나눠 본다', () => {
  const day = (title: string, type: string) =>
    digest('2027-03-01', prefs({ uses: ['max'] }), [], [
      { name: title, eventType: type, start: '2027-03-01T10:00:00.000', end: '2027-03-01T17:00:00.000' },
    ]).today;
  const dmax = day('Dynamax Gengar during Max Monday', 'max-mondays');
  const gmax = day('Gigantamax Gengar Max Battle Day', 'max-battles');
  assert.equal(dmax.stars.length, 0);
  assert.deepEqual(gmax.stars[0].hits.map((h) => h.tier), ['SS']);
  // 일반 레이드로 나오면 맥스배틀 강조가 없다
  assert.equal(digest('2027-03-01', prefs({ uses: ['max'] }), [{ name: 'Gengar', tier: '3-Star Raids' }], []).today.stars.length, 0);
});

test('용도와 기준을 바꾸면 강조가 달라진다', () => {
  assert.deepEqual(names(digest('2026-12-25', prefs({ uses: ['ultra'] })).today.stars).sort(), ['그림자 라프라스', '그림자 롱스톤', '그림자 오케이징']);
  assert.equal(digest('2026-12-25', prefs({ uses: [] })).today.stars.length, 0);
  assert.ok(digest('2026-12-25', prefs({ minTier: 'A' })).today.stars.length > 8);
});

test('찜한 포켓몬은 진화 전 모습이 나와도 맨 앞에 강조, 의상은 진화형으로 보지 않는다', () => {
  const d = digest('2026-12-25', prefs({ uses: [], favorites: ['cacturne', 'dubwool'] }));
  assert.deepEqual(names(d.today.stars), ['그림자 선인왕']);
});

test('시간대: Z는 한국 시간으로, 없으면 그대로', () => {
  assert.equal(feedTimeToKst('2026-12-22T21:00:00.000Z'), '2026-12-23T06:00');
  assert.equal(feedTimeToKst('2026-12-22T21:00:00.000'), '2026-12-22T21:00');
  assert.equal(feedTimeToKst(null), null);
  assert.equal(toKstString(new Date('2026-12-24T23:00:00Z')).slice(0, 10), '2026-12-25');
});

test('배틀리그는 한국 시간 오전 6시에 바뀐다', () => {
  assert.deepEqual(digest('2026-12-29').leagues, ['마스터리그(메가)', '슈퍼리그 특별컵']);
  assert.deepEqual(digest('2026-12-30').leagues, ['슈퍼리그(메가)', '하이퍼리그(메가)', '마스터리그(메가)']);
});

test('이번 주 목록에는 오늘 이미 하는 것이 없고, 해외 투어도 없다', () => {
  const d = digest('2026-12-25');
  const week = names([...d.week.stars, ...d.week.others]);
  assert.ok(week.includes('다이맥스 잉어킹'));
  assert.ok(week.includes('플러시'));
  assert.ok(!week.includes('루기아'));
  const tour = digest('2027-02-20', prefs(), []);
  assert.ok(![...tour.today.events].some((e) => /투어/.test(e.title)));
  assert.ok(digest('2027-02-27', prefs(), []).today.events.some((e) => /투어/.test(e.title)));
});

test('발표 전 커뮤니티 데이는 이름 없이 이벤트로', () => {
  const d = digest('2027-02-06', prefs(), []);
  assert.ok(d.today.events.some((e) => e.title.startsWith('커뮤니티 데이')));
  assert.deepEqual(d.unknownNames, []);
});

test('이름 찾기: 폼과 지역', () => {
  const id = (n: string) => { const r = resolveSpeciesName(n); return r && `${r.species.id}:${r.form}:${r.exact}`; };
  assert.equal(id('Landorus (Therian Forme)'), 'landorus_therian:normal:true');
  assert.equal(id('Alolan Sandshrew'), 'sandshrew_alolan:normal:true');
  assert.equal(id('Shadow Alolan Vulpix'), 'vulpix_alolan:shadow:true');
  assert.equal(resolveSpeciesName('Mega Charizard X')?.displayName, '메가리자몽X');
  assert.equal(id('Mega Charizard Y'), 'charizard:mega:true');
  assert.equal(id('Mime Jr.')?.split(':')[0], 'mime_jr');
  assert.equal(id("Farfetch'd")?.split(':')[2], 'true');
  assert.equal(id('Flabébé')?.split(':')[2], 'true');
  assert.equal(id('Pikachu (Party Hat)'), 'pikachu:normal:false');
  assert.equal(resolveSpeciesName('Notapokemon'), null);
  // 도감의 모든 영어 이름은 자기 자신으로 찾아져야 한다
  const wrong = POKEMON_LIST.filter((p) => resolveSpeciesName(p.nameEn)?.species.id !== p.id).map((p) => p.nameEn);
  assert.deepEqual(wrong, []);
});

test('저장값이 망가져도 안전하다', () => {
  const known = (i: string) => Boolean(getPokemonById(i));
  assert.deepEqual(sanitizePrefs(null, known), DEFAULT_ALERT_PREFS);
  const s = sanitizePrefs({ uses: ['raid', 'x'], minTier: 'Z', favorites: ['lugia', 'lugia', 'nope', 3] }, known);
  assert.deepEqual(s, { uses: ['raid'], minTier: 'S', favorites: ['lugia'] });
  assert.equal(sanitizePrefs({ favorites: POKEMON_LIST.map((p) => p.id) }, known).favorites.length, 30);
});

test('이름 찾기: 폼이 앞에 오거나 지역과 폼이 같이 온다', () => {
  const id = (n: string) => { const r = resolveSpeciesName(n); return r && `${r.species.id}:${r.exact}`; };
  assert.equal(id('Black Kyurem'), 'kyurem_black:true');
  assert.equal(id('Dusk Mane Necrozma'), 'necrozma_dusk_mane:true');
  assert.equal(id('Origin Forme Dialga'), 'dialga_origin:true');
  assert.equal(id('Crowned Sword Zacian'), 'zacian_crowned_sword:true');
  assert.match(id('Galarian Darmanitan (Standard Mode)') ?? '', /galarian/);
  assert.equal(id('Paldean Tauros (Combat Breed)'), 'tauros_combat:true');
  assert.equal(resolveSpeciesName('Charged Up'), null);
});

test('제목 읽기: 앞뒤 낱말 나눠 갖기, 모르는 이름은 행사로 남기기', () => {
  const day = (name: string, eventType = 'event') =>
    digest('2027-03-01', prefs(), [], [{ name, eventType, start: '2027-03-01T14:00:00.000', end: '2027-03-01T17:00:00.000' }]);
  const all = (n: string, t?: string) => { const d = day(n, t).today; return names([...d.stars, ...d.others]).sort(); };
  assert.deepEqual(all('Mega Latias and Latios Raid Hour'), ['메가라티아스', '메가라티오스']);
  assert.deepEqual(all('Shadow Raikou, Entei, and Suicune Raid Hour'), ['그림자 라이코', '그림자 스이쿤', '그림자 앤테이']);
  assert.ok(all('Tornadus, Thundurus, and Landorus (Therian Formes) Raid Hour').every((n) => n.includes('영물폼')));
  assert.deepEqual(all('Ultra Unlock: Mega Lucario Raid Day'), ['메가루카리오']);
  assert.deepEqual(all('Dynamax Zapdos Max Battles', 'max-battles'), ['다이맥스 썬더']);
  for (const n of ['Charged Up Research Day', 'December 2026 Community Day', 'Notapokemon Raid Hour']) {
    const d = day(n);
    assert.equal(d.today.events.length, 1, n);
    assert.deepEqual(d.unknownNames, []);
  }
});

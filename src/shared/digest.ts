import { getReachableEvolutions } from '../data';
import { PokemonSpecies, TierGrade } from '../types/pokemon';
import { MAX_BATTLE_META } from '../utils/dynamaxMeta';
import { translateEventTheme, translateSpotlightBonus } from '../utils/eventCalendar';
import { AppearanceForm, ResolvedName, resolveSpeciesName } from './speciesResolver';

// 오늘·이번 주 요약과 ⭐ 강조 판정. 앱 화면과 알림 발송기(NAS)가 함께 쓴다.
// 브라우저 전용 기능(localStorage 등)을 여기서 쓰지 않는다.
// 손으로 적은 일정(CURATED_KO_EVENTS)은 공략용 포켓몬이 섞여 있어 판정에 쓰지 않는다.

/** 판정 규칙을 바꾸면 올린다. 앱과 발송기의 규칙이 같은지 비교하는 값 */
export const DIGEST_RULES_VERSION = 1;

export type AlertUse = 'raid' | 'great' | 'ultra' | 'master' | 'max';

export const ALERT_USES: { id: AlertUse; label: string; short: string }[] = [
  { id: 'raid', label: '레이드', short: '레이드' },
  { id: 'great', label: '슈퍼리그', short: '슈퍼' },
  { id: 'ultra', label: '하이퍼리그', short: '하이퍼' },
  { id: 'master', label: '마스터리그', short: '마스터' },
  { id: 'max', label: '맥스배틀', short: '맥스' },
];

export const MAX_FAVORITES = 30;

export interface AlertPrefs {
  uses: AlertUse[];
  minTier: 'S' | 'A';
  favorites: string[];
}

export const DEFAULT_ALERT_PREFS: AlertPrefs = {
  uses: ['raid', 'great', 'ultra', 'master', 'max'],
  minTier: 'S',
  favorites: [],
};

export interface FeedRaid {
  name?: string;
  tier?: string;
}

export interface FeedEvent {
  name?: string;
  eventType?: string;
  start?: string | null;
  end?: string | null;
  extraData?: {
    spotlight?: { name?: string; bonus?: string; list?: { name?: string }[] };
    raidbattles?: { bosses?: { name?: string }[] };
    communityday?: { spawns?: { name?: string }[] };
  } | null;
}

export interface TierHit {
  use: AlertUse;
  tier: TierGrade;
  /** 진화해야 이 등급이 될 때 그 진화형 */
  evolution?: PokemonSpecies;
}

export interface Appearance {
  key: string;
  displayName: string;
  species: PokemonSpecies;
  form: AppearanceForm;
  /** 어디서 나오는지. 예: "5성 레이드", "레이드 아워 18:00~19:00" */
  places: string[];
  /** 낮을수록 먼저 보여 준다 */
  rank: number;
  /** 이번 주 목록에서 쓰는 시작일 */
  date: string;
  hits: TierHit[];
  isFavorite: boolean;
  isStar: boolean;
}

export interface DigestEvent {
  title: string;
  startDate: string;
  endDate: string;
}

export interface DigestDay {
  stars: Appearance[];
  others: Appearance[];
  events: DigestEvent[];
}

export interface Digest {
  date: string;
  today: DigestDay;
  /** 내일부터 6일 뒤까지 새로 시작하는 것 */
  week: DigestDay;
  leagues: string[];
  /** 도감에서 찾지 못한 영어 이름 (화면·알림에 원문을 쓰지 않고 개수만 알린다) */
  unknownNames: string[];
}

const TIER_ORDER: TierGrade[] = ['SS', 'S', 'A', 'B', 'C', 'D'];
const tierRank = (t: TierGrade) => TIER_ORDER.indexOf(t);

// ---------- 날짜 (모두 한국 시간 "YYYY-MM-DDTHH:mm" 문자열로 비교) ----------

export function toKstString(date: Date): string {
  return new Date(date.getTime() + 9 * 3600 * 1000).toISOString().slice(0, 16);
}

/** 피드 시각 → 한국 시각. Z가 붙으면 세계 표준시, 없으면 현지 시각 그대로 */
export function feedTimeToKst(raw?: string | null): string | null {
  if (!raw || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(raw)) return null;
  if (!/(Z|[+-]\d{2}:?\d{2})$/.test(raw)) return raw.slice(0, 16);
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : toKstString(parsed);
}

export function addDays(ymd: string, days: number): string {
  return new Date(Date.parse(`${ymd}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10);
}

// ---------- 등급 판정 ----------

function tierFor(species: PokemonSpecies, use: AlertUse, form: AppearanceForm): TierGrade | undefined {
  switch (use) {
    case 'raid':
      return form === 'shadow' ? species.shadowRaidTier ?? species.raidTier : species.raidTier;
    case 'great':
      return species.greatLeagueTier;
    case 'ultra':
      return species.ultraLeagueTier;
    case 'master':
      return species.masterLeagueTier;
    case 'max': {
      const meta = MAX_BATTLE_META[species.id];
      if (form === 'dynamax') return meta?.dmaxTier;
      if (form === 'gigantamax') return meta?.gmaxTier;
      return undefined;
    }
  }
}

export function findTierHits(resolved: ResolvedName, prefs: AlertPrefs): TierHit[] {
  const { species, form, isCostume, exact } = resolved;
  // 폼을 모르거나 메가인 경우는 맞는 등급 자료가 없다
  if (!exact || form === 'mega') return [];
  const canEvolve = !isCostume && form !== 'gigantamax';
  const line = canEvolve ? getReachableEvolutions(species) : [species];

  const hits: TierHit[] = [];
  for (const { id: use } of ALERT_USES) {
    if (!prefs.uses.includes(use)) continue;
    let best: { sp: PokemonSpecies; tier: TierGrade } | undefined;
    for (const sp of line) {
      const tier = tierFor(sp, use, form);
      if (tier && (!best || tierRank(tier) < tierRank(best.tier))) best = { sp, tier };
    }
    if (best && tierRank(best.tier) <= tierRank(prefs.minTier)) {
      hits.push({ use, tier: best.tier, evolution: best.sp.id === species.id ? undefined : best.sp });
    }
  }
  return hits;
}

function isFavoriteMatch(resolved: ResolvedName, favorites: string[]): boolean {
  if (!resolved.exact || favorites.length === 0) return false;
  const canEvolve =
    !resolved.isCostume && resolved.form !== 'gigantamax' && resolved.form !== 'mega';
  const line = canEvolve ? getReachableEvolutions(resolved.species) : [resolved.species];
  return line.some((sp) => favorites.includes(sp.id));
}

// ---------- 피드 읽기 ----------

const SKIPPED_TYPES = ['season', 'go-pass', 'choose-your-path', 'timed-research', 'research', 'go-battle-league'];
const TITLE_TAIL =
  /\s+(during Max Monday|Max Battles?|Super Mega Raid Day|Raid Day|Raid Hour|Community Day|Spotlight Hour|Hatch Day|Research Day)\b.*$/i;
const NOT_POKEMON =
  /^(january|february|march|april|may|june|july|august|september|october|november|december|super|mega|super mega|special|shadow|unannounced)$/i;

interface RawAppearance {
  name: string;
  forcedForm?: AppearanceForm;
  place: string;
  rank: number;
  /** 제목에서 짐작한 이름이 아니라 포켓몬 목록에 적힌 이름 */
  isListed?: boolean;
}

interface ParsedEvent {
  start: string;
  end: string;
  raidClass?: string;
  appearances: RawAppearance[];
  /** 포켓몬이 없는 행사, 또는 포켓몬 이름을 하나도 못 찾았을 때 대신 보여 줄 행사 */
  event: DigestEvent;
}

function namesFromTitle(title: string): string[] {
  if (!TITLE_TAIL.test(title)) return [];
  const names = title
    .replace(/^\[[^\]]*\]\s*/, '')
    .replace(TITLE_TAIL, '')
    .replace(/^.*:\s+/, '') // "Ultra Unlock: Mega Lucario"처럼 앞에 붙은 행사 이름
    .split(/\s*,\s*(?:and\s+)?|\s+and\s+|\s*&\s*/i)
    .map((s) => s.trim())
    .filter((s) => s && !NOT_POKEMON.test(s));
  // "Mega Latias and Latios", "Tornadus and Landorus (Therian Formes)"는 앞뒤 낱말이 모두에게 걸린다
  const prefix = /^(?:shadow|mega|primal|dynamax|gigantamax)\s/i;
  const lead = prefix.exec(names[0] ?? '')?.[0] ?? '';
  const sharedForm = /\([^)]*formes\)$/i.exec(names[names.length - 1] ?? '')?.[0] ?? '';
  return names.map((n) => {
    const withLead = lead && !prefix.test(n) ? lead + n : n;
    return sharedForm && !/\)$/.test(withLead) ? `${withLead} ${sharedForm}` : withLead;
  });
}

const cleanNames = (list?: { name?: string }[]) =>
  (list ?? []).map((p) => p.name?.trim() ?? '').filter(Boolean);

function timeRange(start: string, end: string): string {
  return start.slice(0, 10) === end.slice(0, 10) ? ` ${start.slice(11)}~${end.slice(11)}` : '';
}

/** 5성·메가·그림자 5성은 일정 피드에도 기간이 있으므로 같은 종류끼리 묶어 비교한다 */
function raidClassOf(tier: string, isShadow: boolean): string | undefined {
  if (/mega/i.test(tier)) return 'mega';
  if (/5-star/i.test(tier)) return isShadow ? 'shadow5' : 'five';
  return undefined;
}

function parseEvent(item: FeedEvent): ParsedEvent | null {
  const start = feedTimeToKst(item.start);
  const end = feedTimeToKst(item.end);
  const title = item.name?.trim();
  const type = (item.eventType ?? '').toLowerCase();
  if (!start || !end || !title || SKIPPED_TYPES.includes(type)) return null;
  // 해외 도시에서만 열리는 현장 행사는 뺀다
  const isFestival = /go\s*tour|go\s*fest|wild\s*area/i.test(title);
  if (isFestival && !/global/i.test(title)) return null;

  const extra = item.extraData ?? undefined;
  const time = timeRange(start, end);
  const base = { start, end };
  const eventOf = (koTitle: string): DigestEvent => ({
    title: `${koTitle}${time}`,
    startDate: start.slice(0, 10),
    endDate: end.slice(0, 10),
  });
  const titleNames = namesFromTitle(title);
  const build = (
    names: string[],
    place: string,
    rank: number,
    forcedForm?: AppearanceForm,
    raidClass?: string
  ): ParsedEvent => ({
    ...base,
    raidClass,
    appearances: names.map((name) => ({
      name,
      forcedForm,
      place,
      rank,
      isListed: names !== titleNames,
    })),
    event: eventOf(place.split(time || ',')[0]),
  });

  if (extra?.raidbattles?.bosses?.length || type === 'raid-battles') {
    const isShadow = /shadow/i.test(title);
    const isMega = /\bmega\b/i.test(title);
    const star = /(\d)-star/i.exec(title)?.[1] ?? '5';
    return build(
      cleanNames(extra?.raidbattles?.bosses),
      isMega ? '메가 레이드' : `${star}성 레이드`,
      1,
      isShadow ? 'shadow' : isMega ? 'mega' : undefined,
      isMega ? 'mega' : isShadow ? 'shadow5' : star === '5' ? 'five' : undefined
    );
  }

  if (/spotlight hour/i.test(title)) {
    const listed = cleanNames(extra?.spotlight?.list);
    const bonus = translateSpotlightBonus(extra?.spotlight?.bonus);
    return build(
      listed.length ? listed : titleNames,
      `스포트라이트 아워${time}${bonus ? `, ${bonus}` : ''}`,
      0
    );
  }
  if (/community day/i.test(title)) {
    const listed = cleanNames(extra?.communityday?.spawns);
    return build(listed.length ? listed : titleNames, `커뮤니티 데이${time}`, 0);
  }
  if (/max monday/i.test(title)) return build(titleNames, `맥스 월요일${time}`, 0, 'dynamax');
  if (/max battle/i.test(title)) {
    return build(titleNames, `맥스배틀${/max battle (day|weekend)/i.test(title) ? ' 데이' : ''}${time}`, 0, /gigantamax/i.test(title) ? 'gigantamax' : 'dynamax');
  }
  if (/raid hour/i.test(title)) return build(titleNames, `레이드 아워${time}`, 0);
  if (/raid day/i.test(title)) {
    return build(titleNames, `레이드 데이${time}`, 0, /super mega/i.test(title) ? 'mega' : undefined);
  }
  if (/hatch day/i.test(title)) return build(titleNames, `알 부화 데이${time}`, 0);
  if (/research day/i.test(title)) return build(titleNames, `리서치 데이${time}`, 0);

  const koTitle = isFestival
    ? /tour/i.test(title)
      ? '포켓몬GO 투어 (글로벌)'
      : /fest/i.test(title)
      ? '포켓몬GO 페스트 (글로벌)'
      : '포켓몬GO 와일드 에리어 (글로벌)'
    : translateEventTheme(title) || '포켓몬GO 스페셜 이벤트';
  return { ...base, appearances: [], event: eventOf(koTitle) };
}

function parseLeagues(title: string): string[] {
  const body = title.split('|')[0];
  const found: string[] = [];
  for (const part of body.split(/\s*,\s*(?:and\s+)?|\s+and\s+/i)) {
    const league = /great league/i.test(part)
      ? '슈퍼리그'
      : /ultra league/i.test(part)
      ? '하이퍼리그'
      : /master league/i.test(part)
      ? '마스터리그'
      : '';
    const label = /\bcup\b/i.test(part)
      ? `${league ? `${league} ` : ''}특별컵`
      : league
      ? `${league}${/mega edition/i.test(part) ? '(메가)' : ''}`
      : '';
    if (label && !found.includes(label)) found.push(label);
  }
  return found;
}

// ---------- 요약 만들기 ----------

class DayCollector {
  private map = new Map<string, Appearance>();
  private eventList: DigestEvent[] = [];

  constructor(private prefs: AlertPrefs, private unknown: Set<string>) {}

  /** 포켓몬을 찾아 넣었으면 true */
  add(raw: RawAppearance, date: string): boolean {
    const resolved = resolveSpeciesName(raw.name, raw.forcedForm);
    if (!resolved) {
      if (raw.isListed) this.unknown.add(raw.name);
      return false;
    }
    const key = resolved.displayName;
    const existing = this.map.get(key);
    if (existing) {
      if (!existing.places.includes(raw.place)) existing.places.push(raw.place);
      existing.rank = Math.min(existing.rank, raw.rank);
      if (date < existing.date) existing.date = date;
      return true;
    }
    const hits = findTierHits(resolved, this.prefs);
    const isFavorite = isFavoriteMatch(resolved, this.prefs.favorites);
    this.map.set(key, {
      key,
      displayName: resolved.displayName,
      species: resolved.species,
      form: resolved.form,
      places: [raw.place],
      rank: raw.rank,
      date,
      hits,
      isFavorite,
      isStar: isFavorite || hits.length > 0,
    });
    return true;
  }

  addEvent(ev: DigestEvent) {
    const same = this.eventList.some((e) => e.title === ev.title && e.startDate === ev.startDate);
    if (!same) this.eventList.push(ev);
  }

  finish(): DigestDay {
    const all = [...this.map.values()];
    const bestTier = (a: Appearance) => Math.min(99, ...a.hits.map((h) => tierRank(h.tier)));
    return {
      stars: all
        .filter((a) => a.isStar)
        .sort(
          (a, b) =>
            Number(b.isFavorite) - Number(a.isFavorite) ||
            bestTier(a) - bestTier(b) ||
            b.hits.length - a.hits.length ||
            a.rank - b.rank
        ),
      others: all
        .filter((a) => !a.isStar)
        .sort((a, b) => a.date.localeCompare(b.date) || a.rank - b.rank),
      events: this.eventList.sort((a, b) => a.startDate.localeCompare(b.startDate)),
    };
  }
}

export function buildDigest(input: {
  /** 한국 날짜 YYYY-MM-DD */
  date: string;
  /** 지금 떠 있는 레이드 보스. 오늘 받은 자료가 아니면 빈 배열을 넣는다 */
  raids: FeedRaid[];
  events: FeedEvent[];
  prefs: AlertPrefs;
}): Digest {
  const { date, raids, events, prefs } = input;
  const unknown = new Set<string>();
  const today = new DayCollector(prefs, unknown);
  const week = new DayCollector(prefs, unknown);
  // 아침 8시 이전에 끝나는 일정은 오늘 일정으로 보지 않는다
  const dayStart = `${date}T08:00`;
  const dayEnd = `${date}T23:59`;
  const weekEnd = `${addDays(date, 6)}T23:59`;

  const activeRaidClasses = new Set<string>();
  const leagues: string[] = [];

  for (const item of events) {
    if (item.eventType === 'go-battle-league') {
      const start = feedTimeToKst(item.start);
      const end = feedTimeToKst(item.end);
      if (start && end && start <= dayStart && end > dayStart) {
        for (const l of parseLeagues(item.name ?? '')) if (!leagues.includes(l)) leagues.push(l);
      }
      continue;
    }
    const parsed = parseEvent(item);
    if (!parsed) continue;
    const isToday = parsed.start <= dayEnd && parsed.end > dayStart;
    const isWeek = !isToday && parsed.start > dayEnd && parsed.start <= weekEnd;
    if (!isToday && !isWeek) continue;
    const target = isToday ? today : week;
    if (isToday && parsed.raidClass && parsed.appearances.length) activeRaidClasses.add(parsed.raidClass);
    const found = parsed.appearances.filter((a) => target.add(a, parsed.start.slice(0, 10)));
    if (found.length === 0) target.addEvent(parsed.event);
  }

  for (const raid of raids) {
    if (!raid.name) continue;
    const tier = raid.tier ?? '';
    const raidClass = raidClassOf(tier, /^shadow\s/i.test(raid.name));
    // 보스가 바뀌는 날에는 보스 목록이 어제 것일 수 있어, 기간이 적힌 일정 쪽을 믿는다
    if (raidClass && activeRaidClasses.has(raidClass)) continue;
    const star = /(\d)-star/i.exec(tier)?.[1];
    today.add(
      {
        name: raid.name,
        place: /mega/i.test(tier) ? '메가 레이드' : star ? `${star}성 레이드` : '레이드',
        rank: raidClass ? 1 : star === '3' ? 2 : 3,
        isListed: true,
      },
      date
    );
  }

  return { date, today: today.finish(), week: week.finish(), leagues, unknownNames: [...unknown] };
}

// ---------- 글로 바꾸기 ----------

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export function shortDate(ymd: string): string {
  const [, m, d] = ymd.split('-').map(Number);
  return `${m}/${d}(${WEEKDAYS[new Date(`${ymd}T00:00:00Z`).getUTCDay()]})`;
}

/** 예: "진화하면 레이드 S(망나뇽) · 슈퍼 S(신뇽)", "마스터 SS" */
export function describeHits(a: Appearance): string {
  const short = (h: TierHit) => ALERT_USES.find((u) => u.id === h.use)!.short;
  const own = a.hits.filter((h) => !h.evolution).map((h) => `${short(h)} ${h.tier}`);
  const evo = a.hits
    .filter((h) => h.evolution)
    .map((h) => `${short(h)} ${h.tier}(${h.evolution!.nameKo})`);
  const parts: string[] = [];
  if (a.isFavorite) parts.push('찜한 포켓몬');
  if (own.length) parts.push(own.join(' · '));
  if (evo.length) parts.push(`진화하면 ${evo.join(' · ')}`);
  return parts.join(' / ');
}

const MAX_STAR_LINES = 5;
const MAX_NAME_LIST = 6;

function joinNames(list: Appearance[], max: number, withDate = false): string {
  const names = list
    .slice(0, max)
    .map((a) => (withDate ? `${shortDate(a.date)} ${a.displayName}` : a.displayName));
  return names.join(', ') + (list.length > max ? ` 외 ${list.length - max}마리` : '');
}

function dayLines(day: DigestDay, withDate: boolean, skipSmallRaids: boolean): string[] {
  const lines = day.stars.slice(0, MAX_STAR_LINES).map((a) => {
    const when = withDate ? `${shortDate(a.date)} ` : '';
    return `⭐ ${when}${a.displayName} (${a.places.join(' / ')}) - ${describeHits(a)}`;
  });
  const rest = day.stars.slice(MAX_STAR_LINES);
  if (rest.length) lines.push(`외 ${rest.length}마리: ${joinNames(rest, MAX_NAME_LIST, withDate)}`);
  const others = skipSmallRaids ? day.others.filter((a) => a.rank <= 1) : day.others;
  if (others.length) lines.push(`그 밖에: ${joinNames(others, MAX_NAME_LIST, withDate)}`);
  if (day.events.length) {
    const list = day.events.map((e) => {
      if (withDate) return `${shortDate(e.startDate)} ${e.title}`;
      return e.endDate > e.startDate ? `${e.title}(~${shortDate(e.endDate)})` : e.title;
    });
    lines.push(`이벤트: ${list.join(', ')}`);
  }
  return lines;
}

export function formatDigest(digest: Digest, options: { includeWeek: boolean }): { title: string; body: string } {
  const starCount = digest.today.stars.length;
  const lines = dayLines(digest.today, false, true);
  if (lines.length === 0) lines.push('오늘은 알려 줄 일정이 없어요.');
  if (digest.leagues.length) lines.push(`배틀리그: ${digest.leagues.join(', ')}`);
  if (options.includeWeek) {
    const weekLines = dayLines(digest.week, true, false);
    if (weekLines.length) lines.push('', '[앞으로 7일]', ...weekLines);
  }
  return {
    title: `${shortDate(digest.date)} 오늘의 포켓몬GO${starCount ? ` · ⭐ ${starCount}` : ''}`,
    body: lines.join('\n'),
  };
}

/** 저장된 값이나 밖에서 들어온 값을 안전한 모양으로 바꾼다 */
export function sanitizePrefs(raw: unknown, isKnownSpecies: (id: string) => boolean): AlertPrefs {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_ALERT_PREFS };
  const r = raw as Partial<Record<keyof AlertPrefs, unknown>>;
  const uses = Array.isArray(r.uses)
    ? ALERT_USES.map((u) => u.id).filter((id) => (r.uses as unknown[]).includes(id))
    : DEFAULT_ALERT_PREFS.uses;
  const favorites = Array.isArray(r.favorites)
    ? [...new Set(r.favorites.filter((f): f is string => typeof f === 'string' && isKnownSpecies(f)))]
    : [];
  return { uses, minTier: r.minTier === 'A' ? 'A' : 'S', favorites: favorites.slice(0, MAX_FAVORITES) };
}

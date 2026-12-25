import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { getPokemonById } from '../../src/data';
import {
  addDays,
  AlertPrefs,
  buildDigest,
  FeedEvent,
  FeedRaid,
  formatDigest,
  sanitizePrefs,
  toKstString,
} from '../../src/shared/digest';

// 매일 아침 요약을 ntfy로 보낸다. 밖으로 나가는 연결만 쓰고, 포트는 열지 않는다.

export interface Subscriber {
  topic: string;
  prefs: AlertPrefs;
  /** true면 ⭐가 있는 날만 받는다 */
  starOnly: boolean;
  /** 오래 열지 않은 구독이 지워지는 시각 */
  deleteAt?: number;
}

export interface SenderConfig {
  dataDir: string;
  ntfyServer: string;
  feedBase: string;
  siteUrl: string;
  adminTopic: string;
  /** 구독 우체통(Cloudflare) 주소. 비어 있으면 subscribers.json을 쓴다 */
  mailboxUrl: string;
  mailboxToken: string;
  rulesFingerprint: string;
}

export interface SenderDeps {
  now: () => Date;
  fetch: typeof fetch;
  sleep: (ms: number) => Promise<void>;
  log: (message: string) => void;
}

interface FeedFile {
  fetchedAt: string;
  raids: FeedRaid[];
  events: FeedEvent[];
}

interface MailboxFile {
  fetchedAt: string;
  subs: unknown[];
}

interface State {
  date: string;
  /** 오늘 처리가 끝난 코드 */
  done: string[];
  feedTries: number;
  lastFeedTry: string | null;
  subsTries?: number;
  lastSubsTry?: string | null;
  /** 오늘 아침 목록을 새로 받았는지 */
  subsFresh?: boolean;
  /** 오늘은 더 보내지 않는다 (한도 초과) */
  stopped: boolean;
  /** 오늘 관리자에게 이미 알린 문제 */
  notices: string[];
  /** 사이트와 규칙을 비교했는지 */
  rulesChecked: boolean;
  /** 이미 알린 사이트 규칙 지문 (매일 되풀이하지 않게) */
  warnedFingerprint: string;
}

type SendResult = 'ok' | 'rejected' | 'retry' | 'stop';

const FETCH_FROM = '07:50';
const SEND_FROM = '08:00';
const SEND_UNTIL = '12:00';
const FEED_RETRY_MS = 10 * 60 * 1000;
const FEED_MAX_TRIES = 4; // 처음 1번 + 다시 3번
const SEND_RETRY_MS = 5 * 60 * 1000;
const FAST_COUNT = 50;
const SLOW_GAP_MS = 6000;
const MAX_TESTS_A_DAY = 50; // 시험 알림이 아침 알림 몫(하루 250건)을 다 쓰지 않게 한다
const MAX_BODY_BYTES = 3800; // ntfy는 4096바이트가 넘으면 글 대신 첨부 파일로 바꾼다
const TIMEOUT_MS = 20000;

export const maskTopic = (topic: string) => `${topic.slice(0, 9)}…`;

/** 줄 단위로 잘라 알림 크기를 넘지 않게 한다 */
export function fitBody(body: string, limit = MAX_BODY_BYTES): string {
  if (Buffer.byteLength(body) <= limit) return body;
  const tail = '\n… 나머지는 앱에서 볼 수 있어요.';
  let out = '';
  for (const line of body.split('\n')) {
    const next = out ? `${out}\n${line}` : line;
    if (Buffer.byteLength(next + tail) > limit) break;
    out = next;
  }
  return out + tail;
}

export class Sender {
  private nextSendAt = 0;
  private nextNoticeAt = 0;
  private stopping = false;
  private tests = { date: '', count: 0 };

  constructor(private config: SenderConfig, private deps: SenderDeps) {
    mkdirSync(config.dataDir, { recursive: true });
  }

  /** 끄라는 신호를 받으면 부른다. 보내던 한 통만 마치고 다음 사람은 시작하지 않는다 */
  stop() {
    this.stopping = true;
  }

  // ---------- 파일 ----------

  private read<T>(name: string): T | null {
    try {
      return JSON.parse(readFileSync(join(this.config.dataDir, name), 'utf8')) as T;
    } catch {
      return null;
    }
  }

  private write(name: string, value: unknown) {
    const path = join(this.config.dataDir, name);
    writeFileSync(`${path}.tmp`, JSON.stringify(value));
    renameSync(`${path}.tmp`, path); // 쓰다가 꺼져도 파일이 반쪽으로 남지 않는다
  }

  private loadState(date: string): { state: State; isFirstRun: boolean } {
    const saved = this.read<State>('state.json');
    if (saved?.date === date) return { state: saved, isFirstRun: false };
    return {
      state: {
        date,
        done: [],
        feedTries: 0,
        lastFeedTry: null,
        stopped: false,
        notices: [],
        rulesChecked: false,
        warnedFingerprint: saved?.warnedFingerprint ?? '',
      },
      isFirstRun: saved === null,
    };
  }

  private saveState(state: State) {
    this.write('state.json', state);
  }

  private parseSubscribers(raw: unknown): Subscriber[] {
    if (!Array.isArray(raw)) return [];
    const seen = new Set<string>();
    const list: Subscriber[] = [];
    for (const item of raw as { topic?: unknown; prefs?: unknown; starOnly?: unknown; deleteAt?: unknown }[]) {
      const topic = item?.topic;
      if (typeof topic !== 'string' || !/^pogo-[A-Za-z0-9]{24}$/.test(topic) || seen.has(topic)) continue;
      seen.add(topic);
      list.push({
        topic,
        prefs: sanitizePrefs(item.prefs, (id) => Boolean(getPokemonById(id))),
        starOnly: item.starOnly === true,
        deleteAt: typeof item.deleteAt === 'number' ? item.deleteAt : undefined,
      });
    }
    return list;
  }

  // ---------- 네트워크 ----------

  private async getJson(url: string): Promise<unknown> {
    const res = await this.deps.fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) throw new Error(`응답 ${res.status}`);
    return res.json();
  }

  private async fetchFeed(file = 'feed.json'): Promise<boolean> {
    try {
      const [raids, events] = await Promise.all([
        this.getJson(`${this.config.feedBase}/raids.min.json`),
        this.getJson(`${this.config.feedBase}/events.min.json`),
      ]);
      if (!Array.isArray(raids) || !Array.isArray(events) || events.length === 0) {
        throw new Error('자료 모양이 다름');
      }
      const feed: FeedFile = { fetchedAt: toKstString(this.deps.now()), raids, events };
      this.write(file, feed);
      return true;
    } catch (e) {
      this.deps.log(`자료 받기 실패: ${e instanceof Error ? e.message : '알 수 없음'}`);
      return false;
    }
  }

  private async callMailbox(method: string, path: string): Promise<unknown[]> {
    const res = await this.deps.fetch(`${this.config.mailboxUrl}${path}`, {
      method,
      headers: { Authorization: `Bearer ${this.config.mailboxToken}` },
      redirect: 'error', // 토큰이 다른 주소로 넘어가지 않게 한다
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`응답 ${res.status}`);
    const body = (await res.json()) as { subs?: unknown } | null;
    if (!Array.isArray(body?.subs)) throw new Error('목록 모양이 다름');
    return body.subs;
  }

  private async fetchMailbox(): Promise<boolean> {
    try {
      const subs = await this.callMailbox('GET', '/export');
      const file: MailboxFile = { fetchedAt: toKstString(this.deps.now()), subs };
      this.write('mailbox.json', file);
      return true;
    } catch (e) {
      this.deps.log(`구독 목록 받기 실패: ${e instanceof Error ? e.message : '알 수 없음'}`);
      return false;
    }
  }

  /** 켜질 때 한 번: 우체통과 연결되는지 보고 인원만 적는다 */
  async start(): Promise<void> {
    if (!this.config.mailboxUrl) {
      this.deps.log(`구독 ${this.parseSubscribers(this.read('subscribers.json')).length}명 (NAS 파일)`);
    } else if (await this.fetchMailbox()) {
      this.deps.log(`구독 ${this.parseSubscribers(this.read<MailboxFile>('mailbox.json')?.subs).length}명 (우체통)`);
    }
  }

  private async publish(topic: string, title: string, message: string): Promise<SendResult> {
    for (let attempt = 0; attempt < 3; attempt++) {
      let res: Response;
      try {
        res = await this.deps.fetch(this.config.ntfyServer, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic,
            title,
            message: fitBody(message),
            click: `${this.config.siteUrl}?tab=calendar`,
          }),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
      } catch {
        return 'retry'; // 인터넷 문제는 다음 차례에 다시
      }
      if (res.ok) return 'ok';
      const info = (await res.json().catch(() => null)) as { code?: number } | null;
      if (res.status === 429) {
        if (info?.code === 42908) return 'stop'; // 하루 한도 초과
        const wait = Number(res.headers.get('Retry-After'));
        await this.deps.sleep(Math.min(300, wait > 0 ? wait : 60) * 1000);
        continue;
      }
      if (res.status >= 500) return 'retry';
      this.deps.log(`${maskTopic(topic)} 거절됨 (${res.status}/${info?.code ?? '-'})`);
      return 'rejected';
    }
    return 'retry';
  }

  /** 하루에 문제마다 한 번 알린다. 실패하면 5분 뒤 다시 시도한다. 알렸으면 true */
  private async notifyAdmin(state: State, kind: string, message: string): Promise<boolean> {
    if (state.notices.includes(kind)) return true;
    const now = this.deps.now().getTime();
    if (now < this.nextNoticeAt) return false;
    this.deps.log(`문제: ${message}`);
    if (this.config.adminTopic) {
      const result = await this.publish(this.config.adminTopic, '포고 알림 발송기 점검', message);
      if (result === 'retry') {
        this.nextNoticeAt = now + SEND_RETRY_MS;
        return false;
      }
    }
    state.notices.push(kind);
    this.saveState(state);
    return true;
  }

  // ---------- 하루 일 ----------

  /** 30초마다 부른다. 할 일이 없으면 바로 끝난다 */
  async tick(): Promise<void> {
    const kst = toKstString(this.deps.now());
    const date = kst.slice(0, 10);
    const time = kst.slice(11);
    const { state, isFirstRun } = this.loadState(date);
    // 처음 설치한 날은 시각과 상관없이 관리자에게만 바로 한 통 보내 연결을 확인한다
    // (기록 파일이 사라져도 새벽에 모두에게 보내는 일이 없게 한다)
    if (isFirstRun) this.deps.log('처음 실행: 관리자에게 확인용으로 오늘 요약을 바로 보냅니다');
    const inWindow = time >= SEND_FROM && time < SEND_UNTIL;
    const isFirstDay = isFirstRun || state.notices.includes('first-run');
    if (isFirstRun) state.notices.push('first-run');
    if (!isFirstDay && (time < FETCH_FROM || time >= SEND_UNTIL)) return;

    const subscribers = await this.subscribersForToday(state);
    this.saveState(state);
    if (subscribers === 'wait') return;
    if (!subscribers) {
      await this.notifyAdmin(state, 'no-subs', '구독 목록을 받지 못해 오늘 알림을 보내지 못했어요.');
      return;
    }
    const pending = state.stopped ? [] : subscribers.filter(
      (s) => !state.done.includes(s.topic) && (!isFirstDay || inWindow || s.topic === this.config.adminTopic)
    );
    if (pending.length === 0) {
      this.saveState(state);
      if (time >= SEND_FROM && subscribers.length > 0) await this.checkRules(state);
      return;
    }

    const feed = await this.feedForToday(state);
    this.saveState(state);
    if (feed === 'wait' || (!isFirstDay && time < SEND_FROM)) return;
    if (!feed) {
      await this.notifyAdmin(state, 'no-feed', '일정 자료를 받지 못해 오늘 알림을 보내지 못했어요.');
      return;
    }
    if (this.deps.now().getTime() < this.nextSendAt) return;
    await this.sendAll(state, pending, feed);
  }

  /** 오늘 보낼 사람들. 다시 받는 중이면 'wait', 쓸 목록이 없으면 null */
  private async subscribersForToday(state: State): Promise<Subscriber[] | 'wait' | null> {
    if (!this.config.mailboxUrl) return this.parseSubscribers(this.read('subscribers.json'));
    const saved = () => this.read<MailboxFile>('mailbox.json');
    const tries = state.subsTries ?? 0;
    const old = saved();
    // 켤 때 받은 목록이 있어도 아침에 한 번은 새로 받는다 (그사이 바뀐 선택과 해지)
    if (state.subsFresh && old) return this.parseSubscribers(old.subs);
    if (tries < FEED_MAX_TRIES) {
      const now = this.deps.now();
      if (state.lastSubsTry && now.getTime() - Date.parse(state.lastSubsTry) < FEED_RETRY_MS) return 'wait';
      state.subsTries = tries + 1;
      state.lastSubsTry = now.toISOString();
      if (await this.fetchMailbox()) {
        state.subsFresh = true;
        return this.parseSubscribers(saved()?.subs);
      }
      if (state.subsTries < FEED_MAX_TRIES) return 'wait';
    }
    // 해지한 사람에게 계속 보내지 않도록 어제 목록까지만 쓴다
    if (!old || old.fetchedAt.slice(0, 10) < addDays(state.date, -1)) return null;
    await this.notifyAdmin(state, 'old-subs', '구독 목록을 새로 받지 못해 마지막 목록으로 보내요.');
    return this.parseSubscribers(old.subs);
  }

  /** 오늘 자료. 다시 받는 중이면 'wait', 쓸 자료가 전혀 없으면 null */
  private async feedForToday(state: State): Promise<FeedFile | 'wait' | null> {
    const saved = this.read<FeedFile>('feed.json');
    const isFresh = (f: FeedFile | null) => f?.fetchedAt.slice(0, 10) === state.date;
    // 새벽에 받은 자료는 보스가 바뀌기 전일 수 있어 아침에 다시 받는다
    if (saved && isFresh(saved) && state.feedTries > 0) return saved;
    if (state.feedTries < FEED_MAX_TRIES) {
      const now = this.deps.now().getTime();
      if (state.lastFeedTry && now - Date.parse(state.lastFeedTry) < FEED_RETRY_MS) return 'wait';
      state.feedTries += 1;
      state.lastFeedTry = this.deps.now().toISOString();
      if (await this.fetchFeed()) return this.read<FeedFile>('feed.json');
      if (state.feedTries < FEED_MAX_TRIES) return 'wait';
    }
    if (!saved) return null;
    await this.notifyAdmin(state, 'old-feed', `새 자료를 받지 못해 ${saved.fetchedAt.slice(0, 10)} 자료로 보내요.`);
    return saved;
  }

  private async sendAll(state: State, pending: Subscriber[], feed: FeedFile) {
    const isTodayFeed = feed.fetchedAt.slice(0, 10) === state.date;
    const isMonday = new Date(`${state.date}T00:00:00Z`).getUTCDay() === 1;
    let sent = 0;
    let quiet = 0;
    for (const sub of pending) {
      if (this.stopping) break;
      const digest = buildDigest({
        date: state.date,
        raids: isTodayFeed ? feed.raids : [], // 날짜가 없는 보스 목록은 오늘 것만 믿는다
        events: feed.events,
        prefs: sub.prefs,
      });
      const hasStar = digest.today.stars.length > 0 || (isMonday && digest.week.stars.length > 0);
      const daysLeft = sub.deleteAt ? Math.ceil((sub.deleteAt - this.deps.now().getTime()) / 86400000) : null;
      // 곧 지워질 구독은 ⭐가 없는 날에도 일주일에 한 번은 알려 준다
      const mustTell = daysLeft !== null && daysLeft % 7 === 0;
      if (sub.starOnly && !hasStar && !mustTell) {
        state.done.push(sub.topic);
        this.saveState(state);
        quiet += 1;
        continue;
      }
      if (sent >= FAST_COUNT) await this.deps.sleep(SLOW_GAP_MS);
      if (this.stopping) break;
      const { title, body } = formatDigest(digest, { includeWeek: isMonday });
      const result = await this.publish(
        sub.topic,
        title,
        daysLeft === null ? body : `📌 계속 받으려면 앱을 한 번 열어 주세요. (${Math.max(1, daysLeft)}일 뒤 자동 해지)\n${body}`
      );
      if (result === 'ok' || result === 'rejected') {
        state.done.push(sub.topic);
        this.saveState(state); // 한 명씩 적어 두어 다시 켜져도 두 번 보내지 않는다
        if (result === 'ok') sent += 1;
        continue;
      }
      if (result === 'stop') {
        state.stopped = true;
        this.saveState(state);
        this.deps.log('ntfy 하루 한도를 넘어 오늘 발송을 멈춥니다');
        break;
      }
      this.deps.log(`${maskTopic(sub.topic)} 보내기 실패, 5분 뒤 다시 시도합니다`);
      this.nextSendAt = this.deps.now().getTime() + SEND_RETRY_MS;
      break; // 인터넷 문제면 나머지도 실패하므로 쉬었다가 다시
    }
    this.deps.log(`${state.date} 보냄 ${sent}, ⭐ 없어서 쉼 ${quiet}, 끝난 사람 ${state.done.length}명`);
  }

  /** 앱에서 누른 '시험 알림 보내기'. ntfy가 웹사이트의 발송을 막아서 발송기가 대신 보낸다 */
  async sendTests(): Promise<void> {
    if (!this.config.mailboxUrl || this.stopping) return;
    let subs: Subscriber[];
    try {
      subs = this.parseSubscribers(await this.callMailbox('POST', '/tests'));
    } catch {
      return; // 30초 뒤 다시 물어본다. 아침 목록이 막히면 그때 관리자에게 알린다
    }
    if (subs.length === 0) return;
    const date = toKstString(this.deps.now()).slice(0, 10);
    if (this.tests.date !== date) this.tests = { date, count: 0 };
    // 새벽에 받은 자료가 아침 자료로 쓰이지 않게 다른 파일에 둔다
    const isToday = (f: FeedFile | null) => f?.fetchedAt.slice(0, 10) === date;
    let feed = this.read<FeedFile>('feed.json');
    if (!isToday(feed)) {
      const testFeed = () => this.read<FeedFile>('test-feed.json');
      if (isToday(testFeed()) || (await this.fetchFeed('test-feed.json'))) feed = testFeed();
    }
    for (const sub of subs) {
      if (this.stopping) return;
      if (this.tests.count >= MAX_TESTS_A_DAY) {
        this.deps.log('오늘 시험 알림을 너무 많이 보내 쉽니다');
        return;
      }
      const digest = buildDigest({
        date,
        raids: feed?.fetchedAt.slice(0, 10) === date ? feed.raids : [],
        events: feed?.events ?? [],
        prefs: sub.prefs,
      });
      const { title, body } = formatDigest(digest, { includeWeek: false });
      const result = await this.publish(
        sub.topic,
        feed ? `[시험] ${title}` : '[시험] 포고 판독기 알림',
        feed ? body : '알림이 잘 도착했어요! 매일 아침 8시에 만나요.'
      );
      this.tests.count += 1;
      this.deps.log(`${maskTopic(sub.topic)} 시험 알림 ${result === 'ok' ? '보냄' : '실패'}`);
      if (result === 'stop') this.tests.count = MAX_TESTS_A_DAY; // ntfy 하루 한도를 넘으면 오늘은 그만
      if (result === 'stop' || result === 'retry') return; // 나머지도 실패하므로 멈춘다. 앱에서 다시 누르면 된다
    }
  }

  /** 사이트의 판정 규칙이 바뀌었는데 NAS가 옛것이면 관리자에게 알린다 */
  private async checkRules(state: State) {
    if (state.rulesChecked) return;
    try {
      const site = (await this.getJson(`${this.config.siteUrl}digest-rules.json`)) as { fingerprint?: string };
      const current = site?.fingerprint;
      if (current && current !== this.config.rulesFingerprint && current !== state.warnedFingerprint) {
        const told = await this.notifyAdmin(
          state,
          'rules',
          '앱의 판정 규칙이 바뀌었어요. NAS 발송기도 다시 배포해 주세요.'
        );
        if (!told) return; // 알리지 못했으면 다음 차례에 다시
        state.warnedFingerprint = current;
      }
    } catch {
      this.deps.log('사이트 규칙 확인을 건너뜀');
    }
    state.rulesChecked = true;
    this.saveState(state);
  }
}

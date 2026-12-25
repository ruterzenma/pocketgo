import { useCallback, useEffect, useRef, useState } from 'react';
import { getPokemonById } from '../data';
import { ALERT_USES, AlertPrefs, Digest, formatDigest, sanitizePrefs } from '../shared/digest';

// 아침 알림 구독. 코드와 선택은 우체통(worker/)에, 수정 열쇠는 이 브라우저에만 둔다.

const MAILBOX_URL: string = import.meta.env.VITE_MAILBOX_URL ?? 'https://pocketgo-mailbox.ruterzenma.workers.dev';
export const TURNSTILE_SITE_KEY: string = import.meta.env.VITE_TURNSTILE_SITE_KEY ?? '0x4AAAAAAHAlT44FBPqKE9R2';
const NTFY_URL: string = import.meta.env.VITE_NTFY_URL ?? 'https://ntfy.sh';

const STORE_KEY = 'pogo_judge_subscription_v1';
const SAVE_DELAY = 700;
const VISIT_EVERY = 20 * 3600 * 1000;

interface StoredSub {
  topic: string;
  editKey: string;
  starOnly: boolean;
  /** 우체통에 마지막으로 저장된 선택 */
  savedSig: string;
  /** 우체통에 마지막으로 다녀온 시각 */
  visitedAt: number;
  /** 새 코드를 받는 중일 때의 새 열쇠. 응답이 끊겨도 이어서 받을 수 있게 먼저 저장한다 */
  pendingKey?: string;
}

export type SyncState = 'saved' | 'saving' | 'error';

class MailboxError extends Error {}

const MESSAGES: Record<string, string> = {
  too_many: '너무 자주 눌렀어요. 1분 뒤에 다시 해 주세요.',
  full: '지금은 자리가 다 찼어요. 나중에 다시 신청해 주세요.',
  signup_closed: '지금은 새 신청을 받지 않아요.',
  not_human: '사람 확인을 통과하지 못했어요. 다시 해 주세요.',
  not_found: '맞는 구독을 찾지 못했어요.',
};

export const errorText = (e: unknown): string =>
  (e instanceof MailboxError && MESSAGES[e.message]) || '연결하지 못했어요. 인터넷을 확인하고 다시 해 주세요.';

const isGone = (e: unknown) => e instanceof MailboxError && e.message === 'not_found';

async function request(url: string, init: RequestInit): Promise<Response> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 15000);
  try {
    return await fetch(url, { ...init, signal: abort.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function callMailbox(method: string, path: string, options: { editKey?: string; body?: unknown } = {}) {
  const res = await request(MAILBOX_URL + path, {
    method,
    headers: {
      ...(options.body !== undefined && { 'Content-Type': 'application/json' }),
      ...(options.editKey && { 'X-Edit-Key': options.editKey }), // 열쇠는 주소에 넣지 않는다
    },
    keepalive: true, // 누르자마자 앱을 닫아도 마저 보낸다
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new MailboxError(String(data?.error ?? res.status));
  return data;
}

const signature = (prefs: AlertPrefs, starOnly: boolean) =>
  JSON.stringify([ALERT_USES.filter((u) => prefs.uses.includes(u.id)).map((u) => u.id), prefs.minTier, prefs.favorites, starOnly]);

/** signature의 반대 */
function fromSignature(sig: string): { prefs: AlertPrefs; starOnly: boolean } | null {
  try {
    const [uses, minTier, favorites, starOnly] = JSON.parse(sig);
    return { prefs: sanitizePrefs({ uses, minTier, favorites }, (x) => Boolean(getPokemonById(x))), starOnly: starOnly === true };
  } catch {
    return null;
  }
}

function randomKey(): string {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  while (out.length < 32) {
    for (const b of crypto.getRandomValues(new Uint8Array(32))) if (b < 248 && out.length < 32) out += letters[b % 62];
  }
  return out;
}

const TOPIC = /^pogo-[A-Za-z0-9]{24}$/;
const EDIT_KEY = /^[A-Za-z0-9]{32}$/;

export const recoveryCode = (sub: { topic: string; editKey: string }) => `${sub.topic}.${sub.editKey}`;

export function parseRecoveryCode(text: string): { topic: string; editKey: string } | null {
  const [topic, editKey, ...rest] = text.replace(/\s/g, '').split('.');
  return rest.length === 0 && TOPIC.test(topic) && EDIT_KEY.test(editKey ?? '') ? { topic, editKey } : null;
}

function readStore(): StoredSub | null {
  try {
    const s = JSON.parse(localStorage.getItem(STORE_KEY) ?? 'null');
    if (!s || !TOPIC.test(s.topic) || !EDIT_KEY.test(s.editKey)) return null;
    return {
      topic: s.topic,
      editKey: s.editKey,
      starOnly: s.starOnly === true,
      savedSig: String(s.savedSig ?? ''),
      visitedAt: Number(s.visitedAt) || 0,
      pendingKey: EDIT_KEY.test(s.pendingKey) ? s.pendingKey : undefined,
    };
  } catch {
    return null;
  }
}

/** 구독 상태. 선택을 바꾸면 잠시 뒤 우체통에도 저장한다 */
export function useSubscription(prefs: AlertPrefs, setPrefs: (next: AlertPrefs) => void, menuOpen: boolean) {
  const [sub, setSub] = useState<StoredSub | null>(readStore);
  const [starOnly, setStarOnlyState] = useState(sub?.starOnly ?? false);
  const [sync, setSync] = useState<SyncState>('saved');
  const [gone, setGone] = useState(false);
  const [resumed, setResumed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const sig = signature(prefs, starOnly);

  const subRef = useRef(sub);
  const sigRef = useRef(sig);
  sigRef.current = sig;
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const store = useCallback((next: StoredSub | null) => {
    subRef.current = next;
    setSub(next);
    try {
      if (next) localStorage.setItem(STORE_KEY, JSON.stringify(next));
      else localStorage.removeItem(STORE_KEY);
    } catch {
      // 저장할 수 없는 브라우저면 이번에 연 동안만 쓴다
    }
  }, []);

  /** 요청이 뒤섞이지 않게 한 줄로 세운다 */
  const enqueue = useCallback(<T,>(job: () => Promise<T>): Promise<T> => {
    const run = queue.current.then(job, job);
    queue.current = run.catch(() => undefined);
    return run;
  }, []);

  const setStarOnly = useCallback(
    (next: boolean) => {
      setStarOnlyState(next);
      // 우체통에 저장하기 전에 앱을 닫아도 고른 것이 남게 한다
      if (subRef.current) store({ ...subRef.current, starOnly: next });
    },
    [store]
  );

  /** 다른 탭에서 바뀐 구독과 선택을 따라간다 */
  const follow = useCallback(() => {
    const next = readStore();
    subRef.current = next;
    setSub(next);
    const choice = next && fromSignature(next.savedSig);
    if (choice) {
      setPrefs(choice.prefs);
      setStarOnlyState(choice.starOnly);
    }
  }, [setPrefs]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORE_KEY && e.key !== null) return;
      const next = readStore();
      const now = subRef.current;
      if (next?.topic !== now?.topic || next?.savedSig !== now?.savedSig) follow();
      else subRef.current = next;
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [follow]);

  const rotateNow = useCallback(
    async (now: StoredSub) => {
      const pendingKey = now.pendingKey ?? randomKey();
      store({ ...now, pendingKey });
      const next = await callMailbox('POST', `/subs/${now.topic}/rotate`, { editKey: now.editKey, body: { newKey: pendingKey } });
      store({ ...now, topic: next.topic, editKey: pendingKey, pendingKey: undefined });
    },
    [store]
  );

  /** 우체통에 지금 코드가 없을 때. 받다 만 새 코드나 다른 탭의 새 코드가 있으면 그것으로 잇는다 */
  const lose = useCallback(
    () =>
      enqueue(async () => {
        const now = subRef.current;
        const saved = readStore();
        if (saved && saved.topic !== now?.topic) {
          follow();
          return;
        }
        if (now?.pendingKey) {
          try {
            await rotateNow(now);
            setResumed(true);
            return;
          } catch (e) {
            if (!isGone(e)) {
              setSync('error');
              return;
            }
          }
        }
        store(null);
        setGone(true);
      }),
    [enqueue, follow, rotateNow, store]
  );

  const adopt = useCallback(
    (id: { topic: string; editKey: string }, data: { prefs: unknown; starOnly: unknown }) => {
      const nextPrefs = sanitizePrefs(data.prefs, (x) => Boolean(getPokemonById(x)));
      const nextStar = data.starOnly === true;
      setPrefs(nextPrefs);
      setStarOnlyState(nextStar);
      store({ topic: id.topic, editKey: id.editKey, starOnly: nextStar, savedSig: signature(nextPrefs, nextStar), visitedAt: Date.now() });
    },
    [setPrefs, store]
  );

  // 선택이 바뀌면 저장
  useEffect(() => {
    if (!sub) return;
    if (sub.savedSig === sig) {
      setSync('saved');
      return;
    }
    setSync('saving');
    const timer = setTimeout(() => {
      enqueue(async () => {
        const now = subRef.current;
        if (!now || now.topic !== sub.topic) return;
        await callMailbox('PUT', `/subs/${now.topic}`, { editKey: now.editKey, body: { prefs, starOnly } });
        store({ ...(subRef.current ?? now), savedSig: sig, visitedAt: Date.now() });
      }).catch((e) => {
        if (isGone(e)) void lose();
        else setSync('error');
      });
    }, SAVE_DELAY);
    return () => clearTimeout(timer);
    // prefs와 starOnly는 sig에 들어 있다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sub?.topic, sub?.savedSig, sig, attempt]);

  // 메뉴를 열 때, 그리고 하루 한 번쯤 앱을 열 때 우체통에 다녀온다 (오래 안 쓴 구독 정리용)
  useEffect(() => {
    const start = subRef.current;
    if (!start || (!menuOpen && Date.now() - start.visitedAt < VISIT_EVERY)) return;
    enqueue(async () => {
      const now = subRef.current;
      if (!now || now.topic !== start.topic) return;
      const data = await callMailbox('GET', `/subs/${now.topic}`, { editKey: now.editKey });
      // 아직 저장하지 않은 선택이 있으면 이 기기의 것을 지킨다
      if (sigRef.current === now.savedSig) adopt(now, data);
      else store({ ...(subRef.current ?? now), visitedAt: Date.now() });
    }).catch((e) => {
      if (isGone(e)) void lose();
    });
  }, [menuOpen, enqueue, adopt, lose, store]);

  const signUp = (turnstileToken: string) =>
    enqueue(async () => {
      if (subRef.current) return;
      const made = await callMailbox('POST', '/subs', { body: { prefs, starOnly, turnstileToken } });
      setGone(false);
      store({ topic: made.topic, editKey: made.editKey, starOnly, savedSig: sig, visitedAt: Date.now() });
    });

  const restore = (id: { topic: string; editKey: string }) =>
    enqueue(async () => {
      const data = await callMailbox('GET', `/subs/${id.topic}`, { editKey: id.editKey });
      setGone(false);
      adopt(id, data);
    });

  const rotate = () =>
    enqueue(async () => {
      if (subRef.current) await rotateNow(subRef.current);
    });

  const unsubscribe = () =>
    enqueue(async () => {
      const now = subRef.current;
      if (!now) return;
      try {
        await callMailbox('DELETE', `/subs/${now.topic}`, { editKey: now.editKey });
      } catch (e) {
        if (!isGone(e)) throw e; // 이미 없으면 해지된 것과 같다
      }
      store(null);
    });

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { sub, starOnly, setStarOnly, sync, gone, resumed, signUp, restore, rotate, unsubscribe, retry };
}

export type Subscription = ReturnType<typeof useSubscription>;

/** 브라우저가 ntfy로 바로 보내는 시험 알림 */
export async function sendTestAlert(topic: string, digest: Digest | null) {
  const today = digest && formatDigest(digest, { includeWeek: false });
  const res = await request(NTFY_URL, {
    method: 'POST',
    body: JSON.stringify({
      topic,
      title: today ? `[시험] ${today.title}` : '[시험] 포고 판독기 알림',
      message: today?.body ?? '알림이 잘 도착했어요! 매일 아침 8시에 만나요.',
      click: `${location.origin}${location.pathname}?tab=calendar`,
    }),
  });
  if (res.status === 429) throw new MailboxError('too_many');
  if (!res.ok) throw new Error(String(res.status));
}

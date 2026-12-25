import { useCallback, useEffect, useMemo, useState } from 'react';
import { getPokemonById } from '../data';
import {
  AlertPrefs,
  buildDigest,
  Digest,
  FeedEvent,
  FeedRaid,
  sanitizePrefs,
  toKstString,
} from '../shared/digest';

// 오늘 요약에 쓰는 피드 받기 + 관심 설정 저장 (브라우저 전용)

const FEED_BASE = 'https://raw.githubusercontent.com/bigfoott/ScrapedDuck/data';
const FEED_CACHE_KEY = 'pogo_judge_digest_feed_v1';
const PREFS_KEY = 'pogo_judge_alert_prefs_v1';
const FEED_MAX_AGE = 3 * 3600 * 1000;

interface FeedCache {
  savedAt: number;
  raids: FeedRaid[];
  events: FeedEvent[];
}

export type FeedStatus = 'loading' | 'ready' | 'stale' | 'error';

const kstDate = (ms: number) => toKstString(new Date(ms)).slice(0, 10);

function readCache(): FeedCache | null {
  try {
    const c = JSON.parse(localStorage.getItem(FEED_CACHE_KEY) ?? 'null');
    return c && Number.isFinite(c.savedAt) && Array.isArray(c.raids) && Array.isArray(c.events) ? c : null;
  } catch {
    return null;
  }
}

async function fetchList<T>(name: string): Promise<T[]> {
  const res = await fetch(`${FEED_BASE}/${name}.min.json`);
  if (!res.ok) throw new Error(`${name} ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data)) throw new Error(`${name} 형식이 다름`);
  return data;
}

export function useAlertPrefs(): [AlertPrefs, (next: AlertPrefs) => void] {
  const [prefs, setPrefs] = useState<AlertPrefs>(() => {
    const known = (id: string) => Boolean(getPokemonById(id));
    try {
      return sanitizePrefs(JSON.parse(localStorage.getItem(PREFS_KEY) ?? 'null'), known);
    } catch {
      return sanitizePrefs(null, known);
    }
  });
  const save = useCallback((next: AlertPrefs) => {
    setPrefs(next);
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    } catch {
      // 저장 공간이 없어도 화면에서는 계속 쓸 수 있다
    }
  }, []);
  return [prefs, save];
}

/** enabled가 true가 되면 피드를 받아 오늘 요약을 만든다 */
export function useTodayDigest(
  prefs: AlertPrefs,
  enabled: boolean
): { digest: Digest | null; status: FeedStatus; reload: () => void } {
  const [feed, setFeed] = useState<FeedCache | null>(null);
  const [status, setStatus] = useState<FeedStatus>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    const cached = readCache();
    const age = cached ? Date.now() - cached.savedAt : Infinity;
    // 날짜가 바뀌면 보스 목록이 어제 것이므로 3시간이 안 됐어도 새로 받는다
    const isToday = cached !== null && kstDate(cached.savedAt) === kstDate(Date.now());
    if (cached && attempt === 0 && isToday && age >= 0 && age < FEED_MAX_AGE) {
      setFeed(cached);
      setStatus('ready');
      return;
    }
    setStatus('loading');
    Promise.all([fetchList<FeedRaid>('raids'), fetchList<FeedEvent>('events')])
      .then(([raids, events]) => {
        const next: FeedCache = { savedAt: Date.now(), raids, events };
        try {
          localStorage.setItem(FEED_CACHE_KEY, JSON.stringify(next));
        } catch {
          // 저장 실패는 무시
        }
        if (alive) {
          setFeed(next);
          setStatus('ready');
        }
      })
      .catch(() => {
        if (!alive) return;
        setFeed(cached);
        setStatus(cached ? 'stale' : 'error');
      });
    return () => {
      alive = false;
    };
  }, [enabled, attempt]);

  const today = kstDate(Date.now());
  const digest = useMemo(() => {
    if (!feed) return null;
    // 보스 목록에는 날짜가 없으므로 오늘 받은 것만 쓴다
    const isTodayFeed = kstDate(feed.savedAt) === today;
    return buildDigest({ date: today, raids: isTodayFeed ? feed.raids : [], events: feed.events, prefs });
  }, [feed, prefs, today]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { digest, status, reload };
}

// 들어온 선택값 검사. 포켓몬 이름이 진짜 있는지는 발송기가 다시 본다.
// 허용값이 앱(src/shared/digest.ts)과 같은지는 tests/sender.test.ts가 확인한다.
export const USES = ['raid', 'great', 'ultra', 'master', 'max'];
export const MAX_FAVORITES = 30;

export interface Choice {
  prefs: { uses: string[]; minTier: 'S' | 'A'; favorites: string[] };
  starOnly: boolean;
}

/** 모양이 조금이라도 다르면 null */
export function parseChoice(raw: unknown): Choice | null {
  if (!raw || typeof raw !== 'object') return null;
  const { prefs, starOnly } = raw as { prefs?: unknown; starOnly?: unknown };
  if (!prefs || typeof prefs !== 'object' || typeof starOnly !== 'boolean') return null;
  const { uses, minTier, favorites } = prefs as Record<string, unknown>;
  if (!Array.isArray(uses) || !uses.every((u) => USES.includes(u))) return null;
  if (minTier !== 'S' && minTier !== 'A') return null;
  if (!Array.isArray(favorites) || favorites.length > MAX_FAVORITES) return null;
  if (!favorites.every((f) => typeof f === 'string' && /^[a-z0-9_-]{1,40}$/.test(f))) return null;
  return {
    prefs: { uses: USES.filter((u) => uses.includes(u)), minTier, favorites: [...new Set(favorites as string[])] },
    starOnly,
  };
}

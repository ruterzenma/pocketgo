import rawDb from './pokemonDb.json';
import { PokemonSpecies, PokemonType } from '../types/pokemon';
import { extractChosung, isChosungOnly, jamoSimilarity } from '../utils/hangul';

export const POKEMON_LIST: PokemonSpecies[] = rawDb as PokemonSpecies[];

const byId = new Map<string, PokemonSpecies>();
const parentsOf = new Map<string, string[]>();

for (const p of POKEMON_LIST) {
  byId.set(p.id, p);
}

for (const p of POKEMON_LIST) {
  for (const childId of p.evolvesTo ?? []) {
    const arr = parentsOf.get(childId) ?? [];
    arr.push(p.id);
    parentsOf.set(childId, arr);
  }
}

interface IndexedEntry {
  species: PokemonSpecies;
  nameKoNoSpace: string;
  chosung: string;
  chosungNoSpace: string;
  nameEnLower: string;
}

const INDEXED: IndexedEntry[] = POKEMON_LIST.map((p) => {
  const nameKoNoSpace = p.nameKo.replace(/\s+/g, '');
  const chosung = extractChosung(p.nameKo);
  return {
    species: p,
    nameKoNoSpace,
    chosung,
    chosungNoSpace: chosung.replace(/\s+/g, ''),
    nameEnLower: p.nameEn.toLowerCase(),
  };
});

export function getPokemonById(id: string): PokemonSpecies | undefined {
  return byId.get(id);
}

export function getReachableEvolutions(species: PokemonSpecies): PokemonSpecies[] {
  const result: PokemonSpecies[] = [species];
  const visited = new Set<string>([species.id]);
  const queue: PokemonSpecies[] = [species];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const nextId of curr.evolvesTo ?? []) {
      if (!visited.has(nextId)) {
        const nextSpec = byId.get(nextId);
        if (nextSpec) {
          visited.add(nextId);
          result.push(nextSpec);
          queue.push(nextSpec);
        }
      }
    }
  }
  return result;
}

export function getConnectedEvolutionLine(species: PokemonSpecies): PokemonSpecies[] {
  // Find root ancestor(s) via parentsOf, then collect all reachable descendants
  let roots: string[] = [species.id];
  const seenUp = new Set<string>([species.id]);
  let changed = true;
  while (changed) {
    changed = false;
    const nextRoots: string[] = [];
    for (const r of roots) {
      const pars = parentsOf.get(r);
      if (pars && pars.length > 0) {
        for (const par of pars) {
          if (!seenUp.has(par)) {
            seenUp.add(par);
            nextRoots.push(par);
            changed = true;
          }
        }
      } else {
        nextRoots.push(r);
      }
    }
    if (nextRoots.length > 0) roots = nextRoots;
  }

  const familySet = new Map<string, PokemonSpecies>();
  for (const rId of roots) {
    const rSpec = byId.get(rId);
    if (rSpec) {
      for (const desc of getReachableEvolutions(rSpec)) {
        familySet.set(desc.id, desc);
      }
    }
  }
  if (!familySet.has(species.id)) {
    familySet.set(species.id, species);
  }
  return Array.from(familySet.values()).sort((a, b) => a.stage - b.stage || a.dex - b.dex);
}

export function searchPokemon(query: string, limit = 20): PokemonSpecies[] {
  const q = query.trim();
  if (!q) {
    // Return popular favorites when search input is empty/focused
    const popularIds = [
      'dragonite',
      'garchomp',
      'metagross',
      'tyranitar',
      'rayquaza',
      'kyogre',
      'groudon',
      'mewtwo',
      'lucario',
      'mamoswine',
      'rhyperior',
      'azumarill',
      'clodsire',
      'swampert',
      'annihilape',
      'eevee',
    ];
    return popularIds.map((id) => byId.get(id)).filter((x): x is PokemonSpecies => Boolean(x));
  }

  // Numeric dex search
  if (/^\d+$/.test(q)) {
    const dexNum = Number(q);
    return POKEMON_LIST.filter((p) => p.dex === dexNum || String(p.dex).startsWith(q)).slice(
      0,
      limit
    );
  }

  const qNoSpace = q.replace(/\s+/g, '');
  const qLower = q.toLowerCase();
  const chosungMode = isChosungOnly(qNoSpace);

  const scored: { species: PokemonSpecies; score: number }[] = [];

  for (const item of INDEXED) {
    let score = 0;
    if (chosungMode) {
      if (item.chosungNoSpace === qNoSpace) score = 100;
      else if (item.chosungNoSpace.startsWith(qNoSpace)) score = 85;
      else if (item.chosungNoSpace.includes(qNoSpace)) score = 65;
    } else {
      if (item.nameKoNoSpace === qNoSpace || item.nameEnLower === qLower) score = 100;
      else if (item.nameKoNoSpace.startsWith(qNoSpace)) score = 90;
      else if (item.nameKoNoSpace.includes(qNoSpace)) score = 75;
      else if (item.nameEnLower.startsWith(qLower)) score = 80;
      else if (item.nameEnLower.includes(qLower)) score = 60;
      else if (qNoSpace.length >= 2) {
        const sim = jamoSimilarity(qNoSpace, item.nameKoNoSpace);
        if (sim >= 0.72) score = Math.round(sim * 55);
      }
    }

    if (score > 0) {
      // Slight tie-breaker boost for non-form standard species and meta species
      if (!item.species.formLabel) score += 2;
      if (item.species.raidTier === 'SS' || item.species.raidTier === 'S') score += 1;
      scored.push({ species: item.species, score });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.species.dex - b.species.dex);
  return scored.slice(0, limit).map((s) => s.species);
}

export function matchPokemonFromOcrCandidates(candidates: string[]): PokemonSpecies | undefined {
  let bestMatch: PokemonSpecies | undefined;
  let bestScore = 0.68; // minimum similarity threshold

  // Ignore common UI words on Pokemon GO screen
  const ignoreWords = new Set([
    '포켓몬', '조사한다', '강화', '진화', '박사', '몸무게', '키', '공격', '방어',
    '별의모래', '사탕', '스페셜', '기술', '노말', '레이드', '정화', '그림자',
    '교환', '선물', '파트너', '즐겨찾기', '잡은', '날과', '장소는', '장소',
    '대한민국', '경기도', '서울특별시', '전체적으로', '능력치를', '분석한', '결과야',
  ]);

  // Pre-extract high-confidence speech bubble pattern: "이 야도란(을)를" / "너의 망나뇽을"
  const prioritized: string[] = [];
  for (const raw of candidates) {
    const speechMatch = raw.match(/(?:이|너의)\s*([가-힣]{1,10})\s*[(\[{]?(?:을|를|은|는|의)/);
    if (speechMatch?.[1]) {
      prioritized.push(speechMatch[1].trim());
    }
  }

  for (const raw of [...prioritized, ...candidates]) {
    const cleaned = raw
      .replace(/CP\s*\d+/gi, '')
      .replace(/HP\s*\d+/gi, '')
      .replace(/[^가-힣a-zA-Z\s]/g, ' ')
      .trim();
    if (!cleaned || cleaned.length < 2) continue;

    const rawTokens = [cleaned, ...cleaned.split(/\s+/).filter((t) => t.length >= 2)];
    const tokens = new Set<string>();
    for (const rt of rawTokens) {
      tokens.add(rt);
      const stripped = rt.replace(/(은|는|이|가|을|를|의|도|로)$/, '');
      if (stripped.length >= 2) tokens.add(stripped);
    }

    for (const token of tokens) {
      if (ignoreWords.has(token)) continue;
      for (const item of INDEXED) {
        // Compare against base Korean name (without parenthetical form) and full name
        const baseName = item.species.nameKo.replace(/\s*\([^)]+\)/g, '').replace(/\s+/g, '');
        const tokenNoSpace = token.replace(/\s+/g, '');

        if (tokenNoSpace === baseName || token.toLowerCase() === item.nameEnLower) {
          if (!item.species.formLabel) return item.species;
          bestMatch = item.species;
          bestScore = 0.99;
          continue;
        }

        const sim = jamoSimilarity(tokenNoSpace, baseName);
        if (sim > bestScore) {
          bestScore = sim;
          bestMatch = item.species;
        }
      }
    }
  }

  return bestMatch;
}

export function getPokemonSpriteUrl(species: PokemonSpecies): string {
  const imgId = species.spriteId ?? species.dex;
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${imgId}.png`;
}

export const TYPE_STYLE_MAP: Record<
  PokemonType,
  { bg: string; text: string; border: string; badgeBg: string }
> = {
  노말: { bg: 'bg-stone-100', text: 'text-stone-700', border: 'border-stone-300', badgeBg: 'bg-stone-500' },
  불꽃: { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-300', badgeBg: 'bg-orange-500' },
  물: { bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-300', badgeBg: 'bg-sky-500' },
  전기: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-300', badgeBg: 'bg-amber-500' },
  풀: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-300', badgeBg: 'bg-emerald-500' },
  얼음: { bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-300', badgeBg: 'bg-cyan-500' },
  격투: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-300', badgeBg: 'bg-red-600' },
  독: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-300', badgeBg: 'bg-purple-600' },
  땅: { bg: 'bg-yellow-50', text: 'text-yellow-800', border: 'border-yellow-400', badgeBg: 'bg-amber-700' },
  비행: { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-300', badgeBg: 'bg-indigo-400' },
  에스퍼: { bg: 'bg-pink-50', text: 'text-pink-700', border: 'border-pink-300', badgeBg: 'bg-pink-500' },
  벌레: { bg: 'bg-lime-50', text: 'text-lime-700', border: 'border-lime-300', badgeBg: 'bg-lime-600' },
  바위: { bg: 'bg-stone-100', text: 'text-amber-900', border: 'border-amber-400', badgeBg: 'bg-yellow-700' },
  고스트: { bg: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-300', badgeBg: 'bg-violet-700' },
  드래곤: { bg: 'bg-indigo-50', text: 'text-indigo-800', border: 'border-indigo-400', badgeBg: 'bg-indigo-600' },
  악: { bg: 'bg-neutral-100', text: 'text-neutral-800', border: 'border-neutral-400', badgeBg: 'bg-neutral-700' },
  강철: { bg: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-300', badgeBg: 'bg-slate-500' },
  페어리: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-300', badgeBg: 'bg-rose-400' },
};

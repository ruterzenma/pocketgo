import {
  EvaluationReport,
  IVSpread,
  LeagueRankResult,
  OverallVerdictLevel,
  PokemonSpecies,
  TierGrade,
} from '../types/pokemon';
import { withTopicParticle } from './hangul';
import { evaluateMaxBattle, MaxFormState } from './dynamaxMeta';

// Official Pokemon GO CP Multipliers for Levels 1.0 to 50.0 (step 0.5 -> index 0..98)
export const CPM_TABLE: { level: number; cpm: number }[] = [
  { level: 1.0, cpm: 0.094 },
  { level: 1.5, cpm: 0.135137432 },
  { level: 2.0, cpm: 0.16639787 },
  { level: 2.5, cpm: 0.192650919 },
  { level: 3.0, cpm: 0.21573247 },
  { level: 3.5, cpm: 0.236572661 },
  { level: 4.0, cpm: 0.25572005 },
  { level: 4.5, cpm: 0.273530381 },
  { level: 5.0, cpm: 0.29024988 },
  { level: 5.5, cpm: 0.306057378 },
  { level: 6.0, cpm: 0.3210876 },
  { level: 6.5, cpm: 0.335445036 },
  { level: 7.0, cpm: 0.34921268 },
  { level: 7.5, cpm: 0.362457751 },
  { level: 8.0, cpm: 0.3752356 },
  { level: 8.5, cpm: 0.387592416 },
  { level: 9.0, cpm: 0.39956728 },
  { level: 9.5, cpm: 0.411193551 },
  { level: 10.0, cpm: 0.4225 },
  { level: 10.5, cpm: 0.432926409 },
  { level: 11.0, cpm: 0.44310755 },
  { level: 11.5, cpm: 0.453059959 },
  { level: 12.0, cpm: 0.4627984 },
  { level: 12.5, cpm: 0.472336093 },
  { level: 13.0, cpm: 0.48168495 },
  { level: 13.5, cpm: 0.4908558 },
  { level: 14.0, cpm: 0.49985844 },
  { level: 14.5, cpm: 0.508701765 },
  { level: 15.0, cpm: 0.51739395 },
  { level: 15.5, cpm: 0.525942511 },
  { level: 16.0, cpm: 0.5343543 },
  { level: 16.5, cpm: 0.542635737 },
  { level: 17.0, cpm: 0.5507927 },
  { level: 17.5, cpm: 0.558830586 },
  { level: 18.0, cpm: 0.5667545 },
  { level: 18.5, cpm: 0.574569133 },
  { level: 19.0, cpm: 0.5822789 },
  { level: 19.5, cpm: 0.589887907 },
  { level: 20.0, cpm: 0.5974 },
  { level: 20.5, cpm: 0.604823665 },
  { level: 21.0, cpm: 0.6121573 },
  { level: 21.5, cpm: 0.619404122 },
  { level: 22.0, cpm: 0.6265671 },
  { level: 22.5, cpm: 0.633649143 },
  { level: 23.0, cpm: 0.64065295 },
  { level: 23.5, cpm: 0.647580967 },
  { level: 24.0, cpm: 0.65443563 },
  { level: 24.5, cpm: 0.661219252 },
  { level: 25.0, cpm: 0.667934 },
  { level: 25.5, cpm: 0.674581896 },
  { level: 26.0, cpm: 0.6811649 },
  { level: 26.5, cpm: 0.687684904 },
  { level: 27.0, cpm: 0.69414365 },
  { level: 27.5, cpm: 0.70054287 },
  { level: 28.0, cpm: 0.7068842 },
  { level: 28.5, cpm: 0.713169109 },
  { level: 29.0, cpm: 0.7193991 },
  { level: 29.5, cpm: 0.725575614 },
  { level: 30.0, cpm: 0.7317 },
  { level: 30.5, cpm: 0.734741009 },
  { level: 31.0, cpm: 0.7377695 },
  { level: 31.5, cpm: 0.740785594 },
  { level: 32.0, cpm: 0.74378943 },
  { level: 32.5, cpm: 0.746781211 },
  { level: 33.0, cpm: 0.74976104 },
  { level: 33.5, cpm: 0.752729087 },
  { level: 34.0, cpm: 0.7556855 },
  { level: 34.5, cpm: 0.758630368 },
  { level: 35.0, cpm: 0.76156384 },
  { level: 35.5, cpm: 0.764486065 },
  { level: 36.0, cpm: 0.76739717 },
  { level: 36.5, cpm: 0.770297266 },
  { level: 37.0, cpm: 0.7731865 },
  { level: 37.5, cpm: 0.776064962 },
  { level: 38.0, cpm: 0.77893275 },
  { level: 38.5, cpm: 0.781790055 },
  { level: 39.0, cpm: 0.784637 },
  { level: 39.5, cpm: 0.787473608 },
  { level: 40.0, cpm: 0.7903 },
  { level: 40.5, cpm: 0.792803968 },
  { level: 41.0, cpm: 0.79530001 },
  { level: 41.5, cpm: 0.797800015 },
  { level: 42.0, cpm: 0.8003 },
  { level: 42.5, cpm: 0.802799995 },
  { level: 43.0, cpm: 0.8053 },
  { level: 43.5, cpm: 0.8078 },
  { level: 44.0, cpm: 0.81029999 },
  { level: 44.5, cpm: 0.812799985 },
  { level: 45.0, cpm: 0.81529999 },
  { level: 45.5, cpm: 0.81779999 },
  { level: 46.0, cpm: 0.82029999 },
  { level: 46.5, cpm: 0.82279999 },
  { level: 47.0, cpm: 0.82529999 },
  { level: 47.5, cpm: 0.82779999 },
  { level: 48.0, cpm: 0.83029999 },
  { level: 48.5, cpm: 0.83279999 },
  { level: 49.0, cpm: 0.83529999 },
  { level: 49.5, cpm: 0.83779999 },
  { level: 50.0, cpm: 0.84029999 },
];

export const TIER_SCORE_MAP: Record<TierGrade, number> = {
  SS: 100,
  S: 88,
  A: 74,
  B: 55,
  C: 30,
  D: 10,
};

export function calculateCP(
  baseAtk: number,
  baseDef: number,
  baseSta: number,
  iv: IVSpread,
  cpm: number
): number {
  const atk = baseAtk + iv.atk;
  const def = baseDef + iv.def;
  const sta = baseSta + iv.sta;
  const cp = Math.floor((atk * Math.sqrt(def) * Math.sqrt(sta) * cpm * cpm) / 10);
  return Math.max(10, cp);
}

export function getStarRating(ivTotal: number): 0 | 1 | 2 | 3 | 4 {
  if (ivTotal === 45) return 4;
  if (ivTotal >= 37) return 3;
  if (ivTotal >= 30) return 2;
  if (ivTotal >= 23) return 1;
  return 0;
}

export function estimateLevelFromCp(
  species: PokemonSpecies,
  iv: IVSpread,
  cp?: number
): number | undefined {
  if (!cp || cp < 10) return undefined;
  let closestLevel = 1.0;
  let minDiff = Infinity;
  for (const row of CPM_TABLE) {
    const calc = calculateCP(species.baseAtk, species.baseDef, species.baseSta, iv, row.cpm);
    const diff = Math.abs(calc - cp);
    if (diff < minDiff) {
      minDiff = diff;
      closestLevel = row.level;
    }
  }
  return minDiff <= 25 ? closestLevel : undefined;
}

interface CachedRankEntry {
  key: number; // (atk << 8) | (def << 4) | sta
  atk: number;
  def: number;
  sta: number;
  statProduct: number;
  bestLevel: number;
  bestCp: number;
}

const pvpRankCache = new Map<string, CachedRankEntry[]>();

function computeLeagueTable(
  species: PokemonSpecies,
  cpCap: number | null
): CachedRankEntry[] {
  const cacheKey = `${species.id}:${cpCap ?? 'master'}`;
  const cached = pvpRankCache.get(cacheKey);
  if (cached) return cached;

  const entries: CachedRankEntry[] = [];
  const { baseAtk, baseDef, baseSta } = species;

  for (let a = 0; a <= 15; a++) {
    for (let d = 0; d <= 15; d++) {
      for (let s = 0; s <= 15; s++) {
        const iv = { atk: a, def: d, sta: s };
        let bestIdx = 0;
        let bestCp = 10;

        if (cpCap === null) {
          bestIdx = CPM_TABLE.length - 1; // Level 50
          bestCp = calculateCP(baseAtk, baseDef, baseSta, iv, CPM_TABLE[bestIdx].cpm);
        } else {
          // Binary search or fast backward scan for max level <= cpCap
          for (let idx = CPM_TABLE.length - 1; idx >= 0; idx--) {
            const cp = calculateCP(baseAtk, baseDef, baseSta, iv, CPM_TABLE[idx].cpm);
            if (cp <= cpCap) {
              bestIdx = idx;
              bestCp = cp;
              break;
            }
          }
        }

        const cpm = CPM_TABLE[bestIdx].cpm;
        const rAtk = (baseAtk + a) * cpm;
        const rDef = (baseDef + d) * cpm;
        const rSta = Math.floor((baseSta + s) * cpm);
        const statProduct = rAtk * rDef * rSta;

        entries.push({
          key: (a << 8) | (d << 4) | s,
          atk: a,
          def: d,
          sta: s,
          statProduct,
          bestLevel: CPM_TABLE[bestIdx].level,
          bestCp,
        });
      }
    }
  }

  entries.sort((x, y) => {
    if (Math.abs(y.statProduct - x.statProduct) > 1e-6) {
      return y.statProduct - x.statProduct;
    }
    if (y.atk !== x.atk) return y.atk - x.atk;
    if (y.bestCp !== x.bestCp) return y.bestCp - x.bestCp;
    return y.sta - x.sta;
  });

  pvpRankCache.set(cacheKey, entries);
  return entries;
}

export function evaluateLeague(
  species: PokemonSpecies,
  iv: IVSpread,
  league: 'great' | 'ultra' | 'master'
): LeagueRankResult {
  const cpCap = league === 'great' ? 1500 : league === 'ultra' ? 2500 : null;
  const leagueNameKo =
    league === 'great'
      ? '슈퍼리그 (CP 1500)'
      : league === 'ultra'
      ? '하이퍼리그 (CP 2500)'
      : '마스터리그 (CP 무제한)';
  const speciesTier =
    league === 'great'
      ? species.greatLeagueTier
      : league === 'ultra'
      ? species.ultraLeagueTier
      : species.masterLeagueTier;

  const table = computeLeagueTable(species, cpCap);
  const targetKey = (iv.atk << 8) | (iv.def << 4) | iv.sta;
  const idx = table.findIndex((e) => e.key === targetKey);
  const rank = idx >= 0 ? idx + 1 : 4096;
  const current = table[idx >= 0 ? idx : table.length - 1];
  const rank1 = table[0];

  const percentile = Number((((4096 - rank) / 4095) * 100).toFixed(1));
  const statProductRatio = Number(
    ((current.statProduct / Math.max(1, rank1.statProduct)) * 100).toFixed(2)
  );

  // Check if species CP even reaches a viable threshold for capped leagues
  const underCapPenalty =
    (league === 'great' && rank1.bestCp < 1320 && speciesTier !== 'S' && speciesTier !== 'A') ||
    (league === 'ultra' && rank1.bestCp < 2200 && speciesTier !== 'S' && speciesTier !== 'A')
      ? 0.4
      : 1;

  // Usability combines species meta strength (65%) + IV rank quality (35%)
  const tierBase = TIER_SCORE_MAP[speciesTier];
  let ivQuality = percentile;
  if (league === 'master') {
    // Master League heavily rewards 15 Atk and near-hundo IVs
    const total = iv.atk + iv.def + iv.sta;
    ivQuality = total >= 44 && iv.atk === 15 ? 100 : total >= 42 && iv.atk >= 14 ? 85 : (total / 45) * 75;
  }

  const usabilityScore = Math.round(
    (tierBase * 0.65 + ivQuality * 0.35) * underCapPenalty
  );

  return {
    league,
    leagueNameKo,
    cpCap,
    rank,
    percentile,
    statProductRatio,
    bestLevel: current.bestLevel,
    bestCp: current.bestCp,
    needsXL: current.bestLevel > 40,
    rank1Iv: { atk: rank1.atk, def: rank1.def, sta: rank1.sta },
    speciesTier,
    usabilityScore,
  };
}

function getEffectiveRaidTier(species: PokemonSpecies, isShadow: boolean): TierGrade {
  if (!isShadow) return species.raidTier;
  if (species.shadowRaidTier) return species.shadowRaidTier;
  // Shadow gives +20% Raid DPS, bumping viable attackers up half/one tier
  if (species.raidTier === 'S') return 'SS';
  if (species.raidTier === 'A') return 'S';
  if (species.raidTier === 'B') return 'A';
  return species.raidTier;
}

export function pickBestTargetInFamily(
  inputSpecies: PokemonSpecies,
  familyMembers: PokemonSpecies[],
  iv: IVSpread,
  isShadow: boolean,
  maxForm: MaxFormState = isShadow ? 'shadow' : 'none'
): PokemonSpecies {
  // Traverse actual evolvesTo graph from inputSpecies so regional branches stay separate
  const byIdLocal = new Map(familyMembers.map((m) => [m.id, m]));
  const candidates: PokemonSpecies[] = [inputSpecies];
  const visited = new Set<string>([inputSpecies.id]);
  const queue: PokemonSpecies[] = [inputSpecies];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const nextId of curr.evolvesTo ?? []) {
      const nextSpec = byIdLocal.get(nextId);
      if (nextSpec && !visited.has(nextId)) {
        visited.add(nextId);
        candidates.push(nextSpec);
        queue.push(nextSpec);
      }
    }
  }

  if (candidates.length <= 1) return inputSpecies;

  let best = inputSpecies;
  let bestScore = -1;

  for (const cand of candidates) {
    const rTier = getEffectiveRaidTier(cand, isShadow);
    const raidScore =
      TIER_SCORE_MAP[rTier] * 0.7 +
      ((iv.atk * 1.5 + iv.def * 0.75 + iv.sta * 0.75) / 45) * 30;

    const gl = evaluateLeague(cand, iv, 'great');
    const ul = evaluateLeague(cand, iv, 'ultra');
    const ml = evaluateLeague(cand, iv, 'master');
    const maxScoreDmax =
      maxForm === 'dynamax' || maxForm === 'gigantamax'
        ? TIER_SCORE_MAP[evaluateMaxBattle(cand, iv, maxForm).effectiveTier]
        : 0;

    const maxScore = Math.max(
      raidScore,
      gl.usabilityScore,
      ul.usabilityScore,
      ml.usabilityScore,
      maxScoreDmax
    );
    // Prefer higher stage on ties
    if (maxScore > bestScore + 1 || (Math.abs(maxScore - bestScore) <= 1 && cand.stage > best.stage)) {
      bestScore = maxScore;
      best = cand;
    }
  }

  return best;
}

export function evaluatePokemon(
  inputSpecies: PokemonSpecies,
  familyMembers: PokemonSpecies[],
  iv: IVSpread,
  isShadow: boolean,
  inputCp?: number,
  overrideTargetSpecies?: PokemonSpecies,
  maxFormOverride?: MaxFormState
): EvaluationReport {
  const maxForm: MaxFormState = maxFormOverride ?? (isShadow ? 'shadow' : 'none');
  const targetSpecies =
    overrideTargetSpecies ??
    pickBestTargetInFamily(inputSpecies, familyMembers, iv, isShadow, maxForm);

  const ivTotal = iv.atk + iv.def + iv.sta;
  const ivPercent = Number(((ivTotal / 45) * 100).toFixed(1));
  const starRating = getStarRating(ivTotal);
  const estimatedLevel = estimateLevelFromCp(inputSpecies, iv, inputCp);

  const effectiveRaidTier = getEffectiveRaidTier(targetSpecies, isShadow);
  // Raid IV score weights Attack heavily (55% Atk, 22.5% Def, 22.5% Sta)
  const raidIvScore = Math.round(
    ((iv.atk * 0.55 + iv.def * 0.225 + iv.sta * 0.225) / 15) * 100
  );

  const isTopRaidSpecies = effectiveRaidTier === 'SS' || effectiveRaidTier === 'S' || effectiveRaidTier === 'A';
  const isBudgetRaidSpecies = effectiveRaidTier === 'B';

  const raidSuitable =
    (isTopRaidSpecies && (isShadow || (ivTotal >= 36 && iv.atk >= 13) || ivTotal >= 40)) ||
    (isBudgetRaidSpecies && ivTotal >= 39 && iv.atk >= 14);

  let raidHeadline = '';
  let raidDetail = '';
  const roleDesc = targetSpecies.raidMoves?.bestTypeRole ?? `${targetSpecies.types.join('/')} 타입 딜러`;

  if (effectiveRaidTier === 'SS' || effectiveRaidTier === 'S') {
    if (isShadow) {
      raidHeadline = `최상위 레이드 핵심 딜러 (${roleDesc})`;
      raidDetail = `그림자 보너스(공격력 +20%) 덕분에 일반 100% 개체보다도 레이드 화력이 훨씬 강력해요! 절대 정화하지 마세요.`;
    } else if (ivTotal >= 43 && iv.atk === 15) {
      raidHeadline = `종결급 레이드 에이스 (${roleDesc})`;
      raidDetail = `공격 15 만점에 개체값 ${ivPercent}%로 레이드 딜러로서 더 바랄 게 없는 완벽한 개체예요!`;
    } else if (ivTotal >= 37 && iv.atk >= 13) {
      raidHeadline = `든든한 1군 레이드 주력 (${roleDesc})`;
      raidDetail = `공격력(${iv.atk})도 준수하고 종족 성능이 최상위권이라 레이드에서 큰 활약을 해줄 거예요.`;
    } else {
      raidHeadline = `포켓몬 성능은 1티어지만 개체치가 살짝 아쉬워요`;
      raidDetail = `${targetSpecies.nameKo} 자체는 훌륭한 ${roleDesc}이지만, 공격(${iv.atk})·총합(${ivPercent}%)이 낮아 더 좋은 개체를 기다리거나 반짝반짝 교환을 추천해요.`;
    }
  } else if (effectiveRaidTier === 'A' || effectiveRaidTier === 'B') {
    if (ivTotal >= 38 && iv.atk >= 14) {
      raidHeadline = `가성비 좋은 레이드 전력 (${roleDesc})`;
      raidDetail = `1티어 전설이 부족할 때 ${roleDesc} 자리에서 충분히 밥값을 해주는 좋은 개체예요.`;
    } else {
      raidHeadline = `임시/보조 레이드용 수준`;
      raidDetail = `초보자 시절 CP가 높다면 잠깐 쓸 수는 있지만, 별의모래를 많이 투자하긴 아쉬워요.`;
    }
  } else {
    raidHeadline = `레이드 비추천 포켓몬`;
    raidDetail = `${withTopicParticle(targetSpecies.nameKo)} 공격 종족값이나 기술 구성이 레이드 딜러로는 적합하지 않아요.`;
  }

  // PvP Evaluation
  const greatLeague = evaluateLeague(targetSpecies, iv, 'great');
  const ultraLeague = evaluateLeague(targetSpecies, iv, 'ultra');
  const masterLeague = evaluateLeague(targetSpecies, iv, 'master');

  const leagues = [greatLeague, ultraLeague, masterLeague];
  const viablePvpLeagues = leagues.filter((l) => {
    const isMeta = l.speciesTier === 'SS' || l.speciesTier === 'S' || l.speciesTier === 'A';
    const isSpicy = l.speciesTier === 'B';
    if (l.league === 'master') {
      return isMeta && ivTotal >= 42 && iv.atk >= 14;
    }
    return (isMeta && l.percentile >= 93) || (isSpicy && l.percentile >= 97.5);
  });

  const sortedByUsability = [...leagues].sort((a, b) => b.usabilityScore - a.usabilityScore);
  const bestPvpLeague = sortedByUsability[0].usabilityScore >= 55 ? sortedByUsability[0] : null;
  const pvpSuitable = viablePvpLeagues.length > 0;

  // Overall Verdict Synthesis
  let verdictLevel: OverallVerdictLevel = 'TRANSFER';
  let verdictBadge = '';
  let verdictRoleTag = '';
  let kidFriendlySummary = '';
  let stardustAdvice = '';

  const evoNote =
    inputSpecies.id !== targetSpecies.id
      ? `(${inputSpecies.nameKo} → ${targetSpecies.nameKo} 진화 기준) `
      : '';

  const bestCappedMetaLeague = [greatLeague, ultraLeague]
    .filter((l) => l.speciesTier === 'SS' || l.speciesTier === 'S' || l.speciesTier === 'A')
    .sort((a, b) => b.percentile - a.percentile)[0];

  const isMasterJackpot =
    (masterLeague.speciesTier === 'SS' || masterLeague.speciesTier === 'S') &&
    ivTotal >= 44 &&
    iv.atk === 15;

  const isRaidJackpot =
    (effectiveRaidTier === 'SS' || effectiveRaidTier === 'S') &&
    ((ivTotal >= 44 && iv.atk === 15) || (isShadow && ivTotal >= 39 && iv.atk >= 14));

  const isPvpJackpot =
    bestCappedMetaLeague !== undefined &&
    (bestCappedMetaLeague.speciesTier === 'SS' || bestCappedMetaLeague.speciesTier === 'S') &&
    bestCappedMetaLeague.rank <= 45;

  const isMaxActive = maxForm === 'dynamax' || maxForm === 'gigantamax';
  const maxEval = evaluateMaxBattle(targetSpecies, iv, maxForm);
  const isMaxJackpot =
    isMaxActive &&
    (maxEval.effectiveTier === 'SS' || maxEval.effectiveTier === 'S') &&
    maxEval.ivFitGood &&
    ivTotal >= 42;
  const isMaxKeepMain =
    isMaxActive &&
    (maxEval.effectiveTier === 'SS' || maxEval.effectiveTier === 'S' || maxEval.effectiveTier === 'A') &&
    maxEval.ivFitGood;

  if (isMaxJackpot) {
    verdictLevel = 'JACKPOT';
    verdictBadge =
      maxForm === 'gigantamax'
        ? '👑 거다이맥스 종결 대박! 무조건 키우세요!'
        : '👑 다이맥스 종결 대박! 무조건 키우세요!';
    verdictRoleTag = `맥스배틀 ${maxEval.effectiveTier}티어 종결 요원`;
    kidFriendlySummary = `${evoNote}${maxEval.headline}! ${maxEval.advice}`;
    stardustAdvice = `맥스 입자(MP)와 사탕을 투자해 [${maxEval.meta?.maxMovePriority ?? '맥스 기술'}] 순서로 강화해 보세요!`;
  } else if (isRaidJackpot || isMasterJackpot) {
    verdictLevel = 'JACKPOT';
    verdictBadge = '👑 SS급 종결 대박! 무조건 키우세요!';
    verdictRoleTag =
      raidSuitable && isMasterJackpot
        ? '레이드 & 마스터리그 겸용 종결 에이스'
        : isMasterJackpot
        ? '마스터리그 종결 에이스'
        : '레이드 1티어 종결 딜러';
    kidFriendlySummary = `${evoNote}축하해요! ${withTopicParticle(targetSpecies.nameKo)} 포켓몬고 최상위권 인기 포켓몬인데, 개체값까지 ${ivPercent}%(공격 ${iv.atk})로 거의 완벽해요! 지금 바로 게임에서 별표(⭐) 즐겨찾기를 눌러 실수로 보내지 않게 잠가두세요!`;
    stardustAdvice = isShadow
      ? '별의모래와 사탕을 아낌없이 투자해도 좋아요! ⚠️ 절대 정화 버튼을 누르지 마세요!'
      : '별의모래와 사탕(사탕XL 포함)을 끝까지 투자해도 후회 없는 평생 파트너예요!';
  } else if (isPvpJackpot && bestCappedMetaLeague) {
    verdictLevel = 'JACKPOT';
    verdictBadge = '👑 배틀리그 종결급! 절대 보내지 마세요!';
    verdictRoleTag = `${bestCappedMetaLeague.leagueNameKo.split(' ')[0]} 최상위 배틀 개체 (#${bestCappedMetaLeague.rank}위)`;
    kidFriendlySummary = `${evoNote}${
      starRating <= 2 ? '게임에서 별 개수가 적다고 속으면 안 돼요! ' : ''
    }공격이 낮고 방어·HP가 높아서 ${bestCappedMetaLeague.leagueNameKo} 4,096가지 조합 중 무려 #${bestCappedMetaLeague.rank}위(상위 ${(100 - bestCappedMetaLeague.percentile + 0.1).toFixed(1)}%)인 숨은 보석이에요!`;
    stardustAdvice = `CP ${bestCappedMetaLeague.cpCap}을 넘기지 않도록 주의하면서 강화하고, 스페셜 기술을 해방해 배틀리그 에이스로 써보세요!`;
  } else if (isMaxKeepMain) {
    verdictLevel = 'KEEP_MAIN';
    verdictBadge =
      maxForm === 'gigantamax'
        ? '🔥 키우세요! 거다이맥스 주력 에이스'
        : '🔥 키우세요! 다이맥스 맥스배틀 주력';
    verdictRoleTag = `맥스배틀 주력 (${maxEval.ivFitLabel})`;
    kidFriendlySummary = `${evoNote}${maxEval.advice}`;
    stardustAdvice = `추천 육성 순서: ${maxEval.meta?.maxMovePriority ?? '다이어택 Lv.3 우선 강화'} · 추천 노말 기술: ${maxEval.meta?.fastMoveTip ?? '0.5초 빠른 기술'}`;
  } else if (raidSuitable && pvpSuitable && bestPvpLeague) {
    verdictLevel = 'KEEP_MAIN';
    verdictBadge = '🔥 키우세요! 레이드·배틀 만능 주력';
    verdictRoleTag = `레이드 & ${bestPvpLeague.leagueNameKo.split(' ')[0]} 겸용`;
    kidFriendlySummary = `${evoNote}${withTopicParticle(targetSpecies.nameKo)} 레이드에서도 세고 ${bestPvpLeague.leagueNameKo}에서도 활약할 수 있는 알짜배기 개체(${ivPercent}%)예요!`;
    stardustAdvice = '별의모래를 투자해 주력 멤버로 키워도 충분히 제 몫을 해냅니다.';
  } else if (raidSuitable) {
    verdictLevel = 'KEEP_MAIN';
    verdictBadge = '🔥 키우세요! 든든한 레이드 주력 딜러';
    verdictRoleTag = `레이드 주력 (${roleDesc})`;
    kidFriendlySummary = `${evoNote}${withTopicParticle(targetSpecies.nameKo)} 훌륭한 ${roleDesc}예요! ${
      isShadow
        ? '그림자 포켓몬이라 개체값이 조금 낮아도 일반 백(100%) 포켓몬보다 공격력이 더 세답니다!'
        : `공격력(${iv.atk})과 개체값(${ivPercent}%)이 좋아서 전설 레이드에서 큰 도움이 돼요!`
    }`;
    stardustAdvice = isShadow
      ? '정화하지 말고 로켓단 이벤트 때 "화풀이" 기술을 지운 뒤 레벨 35~40까지 강화해 보세요!'
      : '레벨 35~40까지 강화하면 레이드에서 아주 든든하게 쓸 수 있어요!';
  } else if (pvpSuitable && viablePvpLeagues[0]) {
    const topL = viablePvpLeagues.sort((a, b) => b.usabilityScore - a.usabilityScore)[0];
    verdictLevel = 'KEEP_MAIN';
    verdictBadge = '🔥 키우세요! 고배틀리그 추천 개체';
    verdictRoleTag = `${topL.leagueNameKo.split(' ')[0]} 실전용 (#${topL.rank}위 / ${topL.percentile}%)`;
    kidFriendlySummary = `${evoNote}${
      starRating <= 2 ? '별 개수는 적지만 배틀용으로 딱 좋은 능력치예요! ' : ''
    }${withTopicParticle(targetSpecies.nameKo)} ${topL.leagueNameKo} 강자인데, 개체 효율도 상위권(#${topL.rank}위)이라 배틀에서 이기기 좋아요!`;
    stardustAdvice = `목표 CP(${topL.bestCp})까지만 딱 맞춰 강화하세요! 너무 강화해서 제한 CP(${topL.cpCap ?? '무제한'})를 넘기면 해당 리그에 못 나가니 주의하세요.`;
  } else if (
    (isTopRaidSpecies && ivTotal >= 32 && iv.atk >= 11) ||
    (isBudgetRaidSpecies && ivTotal >= 36 && iv.atk >= 12) ||
    (bestCappedMetaLeague && bestCappedMetaLeague.percentile >= 85)
  ) {
    verdictLevel = 'KEEP_SUB';
    verdictBadge = '👍 쓸만해요! 가성비·임시 전력 추천';
    verdictRoleTag = isTopRaidSpecies || isBudgetRaidSpecies ? '가성비 레이드 보조' : '배틀 입문·연습용';
    kidFriendlySummary = `${evoNote}${withTopicParticle(targetSpecies.nameKo)} 좋은 포켓몬이지만 개체값이 종결급까지는 아니에요. 당장 쓸 포켓몬이 부족할 때 가볍게 진화시켜 쓰기엔 괜찮아요!`;
    stardustAdvice =
      '잡았을 때 이미 CP가 높다면 별의모래를 많이 쓰지 말고 진화만 시켜서 알뜰하게 활용하세요!';
  } else if (ivTotal >= 43) {
    // High IV (96%~100%) on weak/non-meta species!
    verdictLevel = 'TROPHY';
    verdictBadge = ivTotal === 45 ? '🏆 100%(백) 기념품! 보관만 추천' : '🏆 고개체 기념용! 모래는 아끼세요';
    verdictRoleTag = '수집·트로피용 (실전성 낮음)';
    kidFriendlySummary = `${evoNote}와, 개체값이 ${ivPercent}%로 정말 높네요! 하지만 ${withTopicParticle(targetSpecies.nameKo)} 포켓몬 자체 체급이 약해서 레이드나 배틀에서는 잘 쓰이지 않아요.`;
    stardustAdvice =
      '귀한 별의모래는 아껴두세요! 100%(백) 도감 수집용으로 잠가두거나 기념으로만 갖고 있는 걸 추천해요.';
  } else {
    verdictLevel = 'TRANSFER';
    verdictBadge = '🍬 박사님께 보내세요! (사탕행)';
    verdictRoleTag =
      isTopRaidSpecies || targetSpecies.isLegendaryOrMythical
        ? '개체치 아쉬움 (교환/사탕 추천)'
        : '실전 활용도 낮음 (사탕행)';
    if (targetSpecies.isLegendaryOrMythical || effectiveRaidTier === 'SS' || effectiveRaidTier === 'S') {
      kidFriendlySummary = `${evoNote}${targetSpecies.nameKo} 자체는 엄청 좋은 포켓몬이지만, 이번에 잡은 개체는 능력치(${ivPercent}%)가 아쉬워서 레이드나 배틀 모두 애매해요.`;
      stardustAdvice =
        '바로 박사님께 보내기 아깝다면 친구나 가족과 교환해서 개체값을 다시 뽑아보세요! 아니라면 사탕 2배 이벤트 때 보내서 사탕을 모으세요.';
    } else {
      kidFriendlySummary = `${evoNote}레이드와 배틀리그 어느 쪽에서도 활약하기 어려운 개체예요. 미련 없이 박사님께 보내고 가방 칸과 사탕을 챙기세요!`;
      stardustAdvice = '별의모래 투자 비추천! 사탕을 모아 도감 등록이나 진화 경험치용으로 쓰세요.';
    }
  }

  return {
    inputSpecies,
    targetSpecies,
    familyMembers,
    iv,
    ivTotal,
    ivPercent,
    starRating,
    isShadow,
    maxForm,
    inputCp,
    estimatedLevel,
    effectiveRaidTier,
    raidIvScore,
    raidSuitable,
    raidHeadline,
    raidDetail,
    greatLeague,
    ultraLeague,
    masterLeague,
    bestPvpLeague,
    pvpSuitable,
    verdictLevel,
    verdictBadge,
    verdictRoleTag,
    kidFriendlySummary,
    stardustAdvice,
  };
}

import { MoveInfo, PokemonSpecies, PokemonType } from '../types/pokemon';
import { POKEMON_LIST } from '../data';
import { calculateCP, CPM_TABLE, TIER_SCORE_MAP } from './pogoMath';
import { DefenseProfile, getDefenseProfile } from './typeChart';

export interface CounterRecommendation {
  species: PokemonSpecies;
  score: number;
  multiplier: 2.56 | 1.6;
  effectiveType: PokemonType;
  recommendedFast: MoveInfo;
  recommendedCharged: MoveInfo;
  includeMegaBadge: boolean;
}

export interface RaidBossBriefing {
  boss: PokemonSpecies;
  defense: DefenseProfile;
  cpLv20Min: number; // 10/10/10
  cpLv20Max: number; // 15/15/15 (100% 백!)
  cpLv25Min: number; // 날씨 부스트 10/10/10
  cpLv25Max: number; // 날씨 부스트 15/15/15 (100% 백!)
  recommendedTrainers: string;
  topCounters: CounterRecommendation[];    // 전설·메가 포함 최강 카운터 TOP 8
  budgetCounters: CounterRecommendation[]; // 전설/환상 제외 구하기 쉬운 일반 카운터 TOP 6
}

function getTypeMultiplierAgainstBoss(moveType: PokemonType, defense: DefenseProfile): number {
  if (defense.doubleWeak.includes(moveType)) return 2.56;
  if (defense.weak.includes(moveType)) return 1.6;
  if (defense.doubleResist.includes(moveType)) return 0.39;
  if (defense.resist.includes(moveType)) return 0.625;
  return 1.0;
}

export function buildRaidBossBriefing(boss: PokemonSpecies): RaidBossBriefing {
  const defense = getDefenseProfile(boss.types);

  const cpm20 = CPM_TABLE.find((r) => r.level === 20)?.cpm ?? 0.5974;
  const cpm25 = CPM_TABLE.find((r) => r.level === 25)?.cpm ?? 0.667934;

  const floorIv = { atk: 10, def: 10, sta: 10 };
  const hundoIv = { atk: 15, def: 15, sta: 15 };

  const cpLv20Min = calculateCP(boss.baseAtk, boss.baseDef, boss.baseSta, floorIv, cpm20);
  const cpLv20Max = calculateCP(boss.baseAtk, boss.baseDef, boss.baseSta, hundoIv, cpm20);
  const cpLv25Min = calculateCP(boss.baseAtk, boss.baseDef, boss.baseSta, floorIv, cpm25);
  const cpLv25Max = calculateCP(boss.baseAtk, boss.baseDef, boss.baseSta, hundoIv, cpm25);

  const recommendedTrainers =
    defense.doubleWeak.length > 0
      ? '2~3명 공략 가능 (2.56배 이중약점 보유!)'
      : boss.baseDef >= 230
      ? '4~6명 이상 안전 권장 (방어력이 높은 보스)'
      : '3~5명 권장';

  const allCandidates: CounterRecommendation[] = [];

  for (const cand of POKEMON_LIST) {
    // Only consider viable evolved/final raid attackers
    if (cand.raidTier === 'D' || cand.baseAtk < 205) continue;
    if (!cand.raidMoves) continue;

    const { fast, charged, altCharged } = cand.raidMoves;

    // Evaluate primary charged move vs altCharged move against THIS specific boss!
    const mPrimary = getTypeMultiplierAgainstBoss(charged.type, defense);
    const mAlt = altCharged ? getTypeMultiplierAgainstBoss(altCharged.type, defense) : 0;

    const chosenCharged = mAlt > mPrimary && altCharged ? altCharged : charged;
    const bestChargedMult = Math.max(mPrimary, mAlt);

    if (bestChargedMult < 1.5) continue; // Must hit boss weakness (1.6x or 2.56x)!

    const fastMult = getTypeMultiplierAgainstBoss(fast.type, defense);
    const stabBonus = cand.types.includes(chosenCharged.type) ? 1.2 : 1.0;
    const fastSynergy = fastMult >= 1.5 ? 1.12 : fastMult < 1.0 ? 0.92 : 1.0;
    const megaBoost = cand.hasMega ? 1.14 : 1.0;

    const tierWeight = TIER_SCORE_MAP[cand.raidTier];
    const bulkFactor = Math.pow(cand.baseDef * cand.baseSta, 0.18);

    const score =
      bestChargedMult *
      stabBonus *
      fastSynergy *
      megaBoost *
      (cand.baseAtk * 0.7 + tierWeight * 1.4) *
      bulkFactor;

    allCandidates.push({
      species: cand,
      score,
      multiplier: bestChargedMult >= 2.4 ? 2.56 : 1.6,
      effectiveType: chosenCharged.type,
      recommendedFast: fast,
      recommendedCharged: chosenCharged,
      includeMegaBadge: Boolean(cand.hasMega),
    });
  }

  allCandidates.sort((a, b) => b.score - a.score);

  const topCounters = allCandidates.slice(0, 8);
  const budgetCounters = allCandidates
    .filter((c) => !c.species.isLegendaryOrMythical)
    .slice(0, 6);

  return {
    boss,
    defense,
    cpLv20Min,
    cpLv20Max,
    cpLv25Min,
    cpLv25Max,
    recommendedTrainers,
    topCounters,
    budgetCounters,
  };
}

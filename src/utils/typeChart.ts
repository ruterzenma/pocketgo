import { PokemonType } from '../types/pokemon';

export const ALL_TYPES: PokemonType[] = [
  '노말',
  '불꽃',
  '물',
  '전기',
  '풀',
  '얼음',
  '격투',
  '독',
  '땅',
  '비행',
  '에스퍼',
  '벌레',
  '바위',
  '고스트',
  '드래곤',
  '악',
  '강철',
  '페어리',
];

export const TYPE_EMOJI: Record<PokemonType, string> = {
  노말: '⚪',
  불꽃: '🔥',
  물: '💧',
  전기: '⚡',
  풀: '🌿',
  얼음: '❄️',
  격투: '🥊',
  독: '☠️',
  땅: '⛰️',
  비행: '🪽',
  에스퍼: '🔮',
  벌레: '🐛',
  바위: '🪨',
  고스트: '👻',
  드래곤: '🐉',
  악: '🌑',
  강철: '⚙️',
  페어리: '🧚',
};

// Attacking Type -> Defending Type -> Multiplier in Pokemon GO (1.6 = super effective, 0.625 = resist, 0.390625 = immunity)
const SE = 1.6;
const NVE = 0.625;
const IMM = 0.390625;

const OFFENSE_CHART: Record<PokemonType, Partial<Record<PokemonType, number>>> = {
  노말: { 바위: NVE, 강철: NVE, 고스트: IMM },
  불꽃: { 풀: SE, 얼음: SE, 벌레: SE, 강철: SE, 불꽃: NVE, 물: NVE, 바위: NVE, 드래곤: NVE },
  물: { 불꽃: SE, 땅: SE, 바위: SE, 물: NVE, 풀: NVE, 드래곤: NVE },
  전기: { 물: SE, 비행: SE, 전기: NVE, 풀: NVE, 드래곤: NVE, 땅: IMM },
  풀: {
    물: SE,
    땅: SE,
    바위: SE,
    불꽃: NVE,
    풀: NVE,
    독: NVE,
    비행: NVE,
    벌레: NVE,
    드래곤: NVE,
    강철: NVE,
  },
  얼음: { 풀: SE, 땅: SE, 비행: SE, 드래곤: SE, 불꽃: NVE, 물: NVE, 얼음: NVE, 강철: NVE },
  격투: {
    노말: SE,
    얼음: SE,
    바위: SE,
    악: SE,
    강철: SE,
    독: NVE,
    비행: NVE,
    에스퍼: NVE,
    벌레: NVE,
    페어리: NVE,
    고스트: IMM,
  },
  독: { 풀: SE, 페어리: SE, 독: NVE, 땅: NVE, 바위: NVE, 고스트: NVE, 강철: IMM },
  땅: { 불꽃: SE, 전기: SE, 독: SE, 바위: SE, 강철: SE, 풀: NVE, 벌레: NVE, 비행: IMM },
  비행: { 풀: SE, 격투: SE, 벌레: SE, 전기: NVE, 바위: NVE, 강철: NVE },
  에스퍼: { 격투: SE, 독: SE, 에스퍼: NVE, 강철: NVE, 악: IMM },
  벌레: {
    풀: SE,
    에스퍼: SE,
    악: SE,
    불꽃: NVE,
    격투: NVE,
    독: NVE,
    비행: NVE,
    고스트: NVE,
    강철: NVE,
    페어리: NVE,
  },
  바위: { 불꽃: SE, 얼음: SE, 비행: SE, 벌레: SE, 격투: NVE, 땅: NVE, 강철: NVE },
  고스트: { 에스퍼: SE, 고스트: SE, 악: NVE, 노말: IMM },
  드래곤: { 드래곤: SE, 강철: NVE, 페어리: IMM },
  악: { 에스퍼: SE, 고스트: SE, 격투: NVE, 악: NVE, 페어리: NVE },
  강철: { 얼음: SE, 바위: SE, 페어리: SE, 불꽃: NVE, 물: NVE, 전기: NVE, 강철: NVE },
  페어리: { 격투: SE, 드래곤: SE, 악: SE, 불꽃: NVE, 독: NVE, 강철: NVE },
};

export interface DefenseProfile {
  doubleWeak: PokemonType[];   // 2.56x (이중 약점!)
  weak: PokemonType[];         // 1.6x (단일 약점)
  resist: PokemonType[];       // 0.625x (반감)
  doubleResist: PokemonType[]; // <= 0.391x (이중 반감 / 무효)
}

export function getDefenseProfile(defenderTypes: PokemonType[]): DefenseProfile {
  const doubleWeak: PokemonType[] = [];
  const weak: PokemonType[] = [];
  const resist: PokemonType[] = [];
  const doubleResist: PokemonType[] = [];

  for (const atkType of ALL_TYPES) {
    let mult = 1.0;
    for (const defType of defenderTypes) {
      const m = OFFENSE_CHART[atkType][defType] ?? 1.0;
      mult *= m;
    }
    if (mult >= 2.4) doubleWeak.push(atkType);
    else if (mult >= 1.4) weak.push(atkType);
    else if (mult <= 0.45) doubleResist.push(atkType);
    else if (mult <= 0.7) resist.push(atkType);
  }

  return { doubleWeak, weak, resist, doubleResist };
}

export function getStrongAgainst(atkType: PokemonType): PokemonType[] {
  const row = OFFENSE_CHART[atkType];
  return ALL_TYPES.filter((defType) => (row[defType] ?? 1.0) > 1.2);
}

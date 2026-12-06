import { IVSpread, PokemonSpecies, TierGrade } from '../types/pokemon';

export type MaxFormState = 'none' | 'shadow' | 'dynamax' | 'gigantamax';

export type MaxBattleRole = 'ATTACKER' | 'TANK' | 'HYBRID';

export interface MaxSpeciesMeta {
  dmaxTier: TierGrade;
  gmaxTier?: TierGrade;
  hasGigantamax: boolean;
  gmaxMoveNameKo?: string; // 전용 거다이맥스 기술명
  role: MaxBattleRole;
  fastMoveTip: string;     // 0.5초 빠른 차징 노말 기술 추천!
  maxMovePriority: string; // 다이어택 vs 다이월/다이리커버리 강화 순서
  kidNote: string;
}

// Curated Max Battle (다이맥스 / 거다이맥스) Meta Dictionary
// Keyed by final/main evolution speciesId (also applies when judging pre-evolutions!)
export const MAX_BATTLE_META: Record<string, MaxSpeciesMeta> = {
  blissey: {
    dmaxTier: 'SS',
    hasGigantamax: false,
    role: 'TANK',
    fastMoveTip: '막치기 (0.5초 초고속 게이지 충전 필수!)',
    maxMovePriority: '다이리커버리(체력 회복) Lv.3 ➔ 다이월(실드)',
    kidNote: '일반 레이드에선 안 쓰이지만, 다이맥스 맥스배틀에서는 전 포켓몬 압도적 1위 불사신 탱커·힐러예요! 방어·HP가 높으면 무조건 키우세요!',
  },
  chansey: {
    dmaxTier: 'S',
    hasGigantamax: false,
    role: 'TANK',
    fastMoveTip: '막치기 (0.5초 게이지 충전!)',
    maxMovePriority: '해피너스로 진화 후 다이리커버리 최우선 강화',
    kidNote: '해피너스로 진화시키면 맥스배틀 최고의 0티어 탱커·힐러가 돼요!',
  },
  zacian_crowned_sword: {
    dmaxTier: 'SS',
    hasGigantamax: false,
    role: 'ATTACKER',
    fastMoveTip: '메탈클로 (빠른 게이지 충전 + 거수참 폭딜)',
    maxMovePriority: '거수참(전용 어택) Lv.3 최우선 강화!',
    kidNote: '다이맥스 마크 없이도 맥스배틀에 참가 가능한 강철 최강 0티어 어태커예요!',
  },
  zamazenta_crowned_shield: {
    dmaxTier: 'SS',
    hasGigantamax: false,
    role: 'TANK',
    fastMoveTip: '메탈클로 (빠른 충전 + 최강 강철 방어력)',
    maxMovePriority: '다이월(실드) Lv.3 ➔ 거수탄 강화',
    kidNote: '해피너스와 함께 맥스배틀 최고의 0티어 방패 탱커예요!',
  },
  rillaboom: {
    dmaxTier: 'A',
    gmaxTier: 'SS',
    hasGigantamax: true,
    gmaxMoveNameKo: '거다이난타 (풀 최강 전용기)',
    role: 'ATTACKER',
    fastMoveTip: '할퀴기(0.5초 충전) 또는 잎날가르기(자속)',
    maxMovePriority: '거다이난타 / 다이어택 Lv.3 최우선 강화!',
    kidNote: '거다이맥스 고릴타는 풀 타입 맥스배틀 압도적 1위 딜러예요! 일반 다이맥스라면 거다이맥스를 잡을 때까지 사탕을 아껴두는 것도 좋아요.',
  },
  cinderace: {
    dmaxTier: 'A',
    gmaxTier: 'SS',
    hasGigantamax: true,
    gmaxMoveNameKo: '거다이화염볼 (불꽃 최강 전용기)',
    role: 'ATTACKER',
    fastMoveTip: '몸통박치기(0.5초 충전) 또는 회오리불꽃',
    maxMovePriority: '거다이화염볼 / 다이어택 Lv.3 최우선!',
    kidNote: '거다이맥스 에이스번은 불꽃 타입 최강의 맥스배틀 메인 딜러예요!',
  },
  inteleon: {
    dmaxTier: 'A',
    gmaxTier: 'SS',
    hasGigantamax: true,
    gmaxMoveNameKo: '거다이저격 (물 최강 전용기)',
    role: 'ATTACKER',
    fastMoveTip: '물대포 (0.5초 초고속 충전 + 물 타입 다이맥스 변환!)',
    maxMovePriority: '거다이저격 / 다이어택 Lv.3 최우선!',
    kidNote: '높은 공격력과 0.5초 물대포 덕분에 물 타입 맥스배틀 최고 화력 딜러예요!',
  },
  charizard: {
    dmaxTier: 'A',
    gmaxTier: 'S',
    hasGigantamax: true,
    gmaxMoveNameKo: '거다이옥염 (불꽃 전용기)',
    role: 'ATTACKER',
    fastMoveTip: '용의숨결*(0.5초 충전) 또는 회오리불꽃',
    maxMovePriority: '거다이옥염 / 다이어택 Lv.3 최우선!',
    kidNote: '거다이맥스 리자몽은 불꽃 딜러로도 강력하고 메가진화까지 겸용할 수 있어 가성비 최고예요!',
  },
  venusaur: {
    dmaxTier: 'B',
    gmaxTier: 'S',
    hasGigantamax: true,
    gmaxMoveNameKo: '거다이편달 (풀 전용기)',
    role: 'HYBRID',
    fastMoveTip: '덩굴채찍 (0.5초 초고속 충전!)',
    maxMovePriority: '다이어택 Lv.3 ➔ 다이월',
    kidNote: '0.5초 덩굴채찍으로 에너지를 빠르게 모으는 든든한 풀 공방 일체형이에요!',
  },
  blastoise: {
    dmaxTier: 'A',
    gmaxTier: 'S',
    hasGigantamax: true,
    gmaxMoveNameKo: '거다이포격 (물 전용기)',
    role: 'TANK',
    fastMoveTip: '물대포 또는 물기 (0.5초 초고속 충전!)',
    maxMovePriority: '다이월(실드) ➔ 거다이포격',
    kidNote: '단단한 방어력과 0.5초 물대포 덕분에 맥스배틀 물 타입 최고급 탱커로 활약해요!',
  },
  gengar: {
    dmaxTier: 'A',
    gmaxTier: 'SS',
    hasGigantamax: true,
    gmaxMoveNameKo: '거다이환영 (고스트 최강 전용기)',
    role: 'ATTACKER',
    fastMoveTip: '섀도클로 또는 핥기*(0.5초 충전)',
    maxMovePriority: '거다이환영 / 다이어택 Lv.3 최우선!',
    kidNote: '엄청난 공격 종족값과 격투 3중 반감을 가진 고스트 최강 맥스배틀 어태커예요!',
  },
  machamp: {
    dmaxTier: 'A',
    gmaxTier: 'SS',
    hasGigantamax: true,
    gmaxMoveNameKo: '거다이회심격 (격투 최강 전용기)',
    role: 'ATTACKER',
    fastMoveTip: '카운터 (격투 다이너클 변환 필수!)',
    maxMovePriority: '거다이회심격 / 다이너클 Lv.3 최우선!',
    kidNote: '해피너스·잠만보·라프라스 등 노말/얼음 맥스배틀 보스를 부수는 격투 핵심 딜러예요!',
  },
  toxtricity: {
    dmaxTier: 'A',
    gmaxTier: 'SS',
    hasGigantamax: true,
    gmaxMoveNameKo: '거다이감전 (전기 최강 전용기)',
    role: 'ATTACKER',
    fastMoveTip: '스파크 (전기 다이썬더 변환)',
    maxMovePriority: '거다이감전 Lv.3 최우선!',
    kidNote: '물·비행 거다이맥스 보스를 잡을 때 필수인 전기 1티어 맥스배틀 딜러예요!',
  },
  kingler: {
    dmaxTier: 'B',
    gmaxTier: 'S',
    hasGigantamax: true,
    gmaxMoveNameKo: '거다이포말 (물 고화력 전용기)',
    role: 'ATTACKER',
    fastMoveTip: '머드숏(0.5초 충전) 또는 거품',
    maxMovePriority: '거다이포말 Lv.3 최우선!',
    kidNote: '공격 종족값이 매우 높아 거다이맥스 시 물 타입 최상위 폭딜을 넣어요!',
  },
  lapras: {
    dmaxTier: 'B',
    gmaxTier: 'S',
    hasGigantamax: true,
    gmaxMoveNameKo: '거다이선율 (얼음 전용기)',
    role: 'HYBRID',
    fastMoveTip: '물대포(0.5초 탱커용) / 거다이맥스는 노말 상관없이 얼음 고정!',
    maxMovePriority: '거다이선율 Lv.3 및 다이월',
    kidNote: '거다이맥스 라프라스는 노말 기술에 상관없이 얼음 거다이선율을 쓸 수 있어 드래곤·비행 공략에 아주 귀해요!',
  },
  snorlax: {
    dmaxTier: 'A',
    gmaxTier: 'S',
    hasGigantamax: true,
    gmaxMoveNameKo: '거다이재생 (노말 전용기)',
    role: 'TANK',
    fastMoveTip: '핥기 (0.5초 초고속 게이지 충전! 고스트 보스 상대로 맹활약)',
    maxMovePriority: '다이월 / 다이리커버리 우선 강화',
    kidNote: '고스트 기술을 이중 반감하며 0.5초 핥기로 게이지를 채우는 훌륭한 탱커예요!',
  },
  metagross: {
    dmaxTier: 'SS',
    hasGigantamax: false,
    role: 'HYBRID',
    fastMoveTip: '불릿펀치(강철 딜러) / 사념의박치기(에스퍼 딜러) / 연속자르기(0.5초 충전)',
    maxMovePriority: '다이어택 Lv.3 & 다이월 병행!',
    kidNote: '거다이맥스가 없는 종족이라 일반 다이맥스 메타그로스를 끝까지 키워도 절대 손해 보지 않는 강철·에스퍼 만능 에이스예요!',
  },
  excadrill: {
    dmaxTier: 'SS',
    hasGigantamax: false,
    role: 'HYBRID',
    fastMoveTip: '머드숏(0.5초 초고속 충전 + 땅 다이어스!) / 메탈클로(강철)',
    maxMovePriority: '다이어스 Lv.3 & 다이월 병행!',
    kidNote: '전기 3중 반감 + 독 2중 반감 + 0.5초 머드숏까지 갖춘 맥스배틀 최고의 국밥 효자 포켓몬이에요! 사탕 아끼지 말고 키우세요!',
  },
  hydreigon: {
    dmaxTier: 'S',
    hasGigantamax: false,
    role: 'ATTACKER',
    fastMoveTip: '물기(0.5초 충전 + 악 다이아크!) / 용의숨결(0.5초 충전 + 드래곤!)',
    maxMovePriority: '다이어택 Lv.3 최우선!',
    kidNote: '모노두 맥스 월요일로 파밍 가능! 0.5초 물기·용의숨결을 모두 가진 최상급 악·드래곤 다이맥스 딜러예요!',
  },
  gyarados: {
    dmaxTier: 'A',
    hasGigantamax: false,
    role: 'HYBRID',
    fastMoveTip: '용의숨결(0.5초 충전) 또는 폭포오르기(물 타점)',
    maxMovePriority: '다이어택 Lv.3',
    kidNote: '땅 타입 기술을 반감하면서 안정적으로 에너지를 모으는 든든한 다이맥스 요원이에요!',
  },
  sandslash_alolan: {
    dmaxTier: 'B',
    hasGigantamax: false,
    role: 'TANK',
    fastMoveTip: '눈싸라기 / 메탈클로',
    maxMovePriority: '다이월(실드) 우선',
    kidNote: '강철·얼음 복합 방어 상성으로 드래곤·얼음·비행 공격을 잘 버티는 가성비 탱커예요!',
  },
  zapdos: {
    dmaxTier: 'S',
    hasGigantamax: false,
    role: 'ATTACKER',
    fastMoveTip: '전기쇼크* (전기 다이썬더)',
    maxMovePriority: '다이어택 Lv.3 최우선',
    kidNote: '전설 다이맥스 전기 딜러로 비행 상성까지 겸비해 생존력이 뛰어나요!',
  },
  moltres: {
    dmaxTier: 'S',
    hasGigantamax: false,
    role: 'ATTACKER',
    fastMoveTip: '날개치기(비행 다이제트) / 회오리불꽃(불꽃)',
    maxMovePriority: '다이어택 Lv.3 최우선',
    kidNote: '비행과 불꽃 양쪽으로 활약 가능한 전설 다이맥스 어태커예요!',
  },
  articuno: {
    dmaxTier: 'A',
    hasGigantamax: false,
    role: 'HYBRID',
    fastMoveTip: '얼음뭉치 / 얼음숨결',
    maxMovePriority: '다이어택 Lv.3',
    kidNote: '드래곤·비행 맥스배틀에서 활용하기 좋은 전설 얼음 다이맥스 포켓몬이에요!',
  },
  raikou: {
    dmaxTier: 'S',
    hasGigantamax: false,
    role: 'ATTACKER',
    fastMoveTip: '전기쇼크 (빠른 충전 + 전기 타점)',
    maxMovePriority: '다이어택 Lv.3 최우선',
    kidNote: '단일 전기 약점(땅뿐)으로 안정적인 딜을 넣는 전설 전기 어태커예요!',
  },
  entei: {
    dmaxTier: 'S',
    hasGigantamax: false,
    role: 'ATTACKER',
    fastMoveTip: '불꽃엄니 / 회오리불꽃',
    maxMovePriority: '다이어택 Lv.3 최우선',
    kidNote: '높은 체력과 화력을 겸비한 전설 불꽃 다이맥스 딜러예요!',
  },
  urshifu_single_strike: {
    dmaxTier: 'S',
    gmaxTier: 'SS',
    hasGigantamax: true,
    gmaxMoveNameKo: '거다이일격',
    role: 'ATTACKER',
    fastMoveTip: '카운터 / 기습',
    maxMovePriority: '다이어택 Lv.3 최우선!',
    kidNote: '악·격투 양면에서 강력한 화력을 발휘하는 다크호스 딜러예요!',
  },
  urshifu_rapid_strike: {
    dmaxTier: 'S',
    gmaxTier: 'SS',
    hasGigantamax: true,
    gmaxMoveNameKo: '거다이연격',
    role: 'ATTACKER',
    fastMoveTip: '카운터 / 폭포오르기',
    maxMovePriority: '다이어택 Lv.3 최우선!',
    kidNote: '물·격투 양면에서 최상급 타점을 자랑하는 딜러예요!',
  },
  glaceon: {
    dmaxTier: 'A',
    hasGigantamax: false,
    role: 'ATTACKER',
    fastMoveTip: '얼음숨결 (얼음 다이아이스)',
    maxMovePriority: '다이어택 Lv.3 최우선',
    kidNote: '다이맥스 이브이에서 진화시켜 드래곤 보스용 얼음 딜러로 아주 유용하게 쓸 수 있어요!',
  },
  sylveon: {
    dmaxTier: 'A',
    hasGigantamax: false,
    role: 'HYBRID',
    fastMoveTip: '애교부리기 (페어리 다이페어리)',
    maxMovePriority: '다이어택 Lv.3',
    kidNote: '다이맥스 이브이 진화체 중 드래곤·악·격투 보스 상대로 든든해요!',
  },
  cryogonal: {
    dmaxTier: 'B',
    hasGigantamax: false,
    role: 'ATTACKER',
    fastMoveTip: '얼음숨결',
    maxMovePriority: '다이어택 Lv.2~3 가성비 투자',
    kidNote: '얼음 타입 다이맥스 딜러가 부족할 때 가성비로 쓰기 좋은 포켓몬이에요!',
  },
};

export interface MaxBattleEvaluation {
  eligible: boolean;
  meta?: MaxSpeciesMeta;
  effectiveTier: TierGrade;
  ivFitLabel: string;
  ivFitGood: boolean;
  headline: string;
  advice: string;
}

export function evaluateMaxBattle(
  targetSpecies: PokemonSpecies,
  iv: IVSpread,
  maxForm: MaxFormState
): MaxBattleEvaluation {
  const meta = MAX_BATTLE_META[targetSpecies.id];
  const ivTotal = iv.atk + iv.def + iv.sta;

  if (!meta && maxForm !== 'dynamax' && maxForm !== 'gigantamax') {
    return {
      eligible: false,
      effectiveTier: 'D',
      ivFitLabel: '맥스배틀 미해당',
      ivFitGood: false,
      headline: '현재 주요 다이맥스 로테이션 대상이 아니에요',
      advice: '일반 포켓몬은 파워스팟 맥스배틀에 참가할 수 없어요. 맥스배틀로 잡은 다이맥스 개체만 참가 가능합니다!',
    };
  }

  const isGmax = maxForm === 'gigantamax';
  const effectiveTier: TierGrade = meta
    ? isGmax && meta.gmaxTier
      ? meta.gmaxTier
      : meta.dmaxTier
    : 'B';

  const role = meta?.role ?? (targetSpecies.baseAtk >= targetSpecies.baseDef ? 'ATTACKER' : 'TANK');

  let ivFitGood = false;
  let ivFitLabel = '';

  if (role === 'TANK') {
    // Tanks prioritize DEF & STA!
    ivFitGood = iv.def >= 13 && iv.sta >= 13 && ivTotal >= 36;
    ivFitLabel =
      iv.def === 15 && iv.sta === 15
        ? '방어·HP 만점! 종결급 탱커 개체'
        : ivFitGood
        ? `방어(${iv.def})·HP(${iv.sta}) 우수 탱커 개체`
        : `탱커는 공격보다 방어(${iv.def})·HP(${iv.sta})가 높은 개체를 추천해요`;
  } else if (role === 'ATTACKER') {
    // Attackers strictly prioritize ATK 15!
    ivFitGood = iv.atk >= 14 && ivTotal >= 37;
    ivFitLabel =
      iv.atk === 15 && ivTotal >= 41
        ? '공격 15 만점! 종결급 맥스 딜러'
        : iv.atk === 15
        ? '공격 15 확보! 실전 딜러 합격'
        : ivFitGood
        ? `공격 ${iv.atk} 준수한 맥스 딜러`
        : `맥스배틀 어태커는 공격 15 개체를 우선 추천해요 (현재 공격 ${iv.atk})`;
  } else {
    // HYBRID (e.g. Metagross, Excadrill)
    ivFitGood = ivTotal >= 38 && (iv.atk >= 14 || (iv.def >= 14 && iv.sta >= 14));
    ivFitLabel =
      ivTotal >= 43
        ? '공·방 밸런스 완벽! 만능 맥스 에이스'
        : ivFitGood
        ? '딜러·탱커 겸용 실전 합격 개체'
        : '공격 15 또는 방어·HP 고개체를 노려보세요';
  }

  const roleKo =
    role === 'TANK' ? '탱커·힐러' : role === 'ATTACKER' ? '메인 어태커(딜러)' : '딜탱 만능형';

  const formPrefix =
    maxForm === 'gigantamax'
      ? '거다이맥스 확정! '
      : maxForm === 'dynamax'
      ? '다이맥스 개체! '
      : '다이맥스/거다이맥스 개체일 경우: ';

  const gmaxCaution =
    maxForm === 'dynamax' && meta?.hasGigantamax
      ? ` (참고: ${targetSpecies.nameKo}은 전용기 위력이 훨씬 센 '거다이맥스' 폼이 따로 있으니 사탕XL은 거다이맥스용으로 아껴두세요!)`
      : '';

  return {
    eligible: true,
    meta,
    effectiveTier,
    ivFitLabel,
    ivFitGood,
    headline: `${formPrefix}맥스배틀 ${effectiveTier}티어 ${roleKo}`,
    advice: (meta?.kidNote ?? '파워스팟 맥스배틀에서 활약할 수 있는 포켓몬이에요!') + gmaxCaution,
  };
}

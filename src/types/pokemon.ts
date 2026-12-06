export type PokemonType =
  | '노말'
  | '불꽃'
  | '물'
  | '전기'
  | '풀'
  | '얼음'
  | '격투'
  | '독'
  | '땅'
  | '비행'
  | '에스퍼'
  | '벌레'
  | '바위'
  | '고스트'
  | '드래곤'
  | '악'
  | '강철'
  | '페어리';

export type TierGrade = 'SS' | 'S' | 'A' | 'B' | 'C' | 'D';

export interface MoveInfo {
  name: string;
  type: PokemonType;
  isLegacy?: boolean; // 대단한 기술머신 (레거시/커뮤니티데이 전용기) 여부
}

export interface RaidMoveset {
  fast: MoveInfo;
  charged: MoveInfo;
  altCharged?: MoveInfo; // 레거시가 없을 때 대체 추천 기술
  bestTypeRole?: string; // 예: "땅 타입 1티어 딜러", "드래곤/비행 최강 딜러"
}

export interface PvpMoveset {
  fast: MoveInfo;
  charged1: MoveInfo;
  charged2?: MoveInfo;
}

export interface PokemonSpecies {
  id: string;          // 고유 키 (예: "149", "149-shadow", "445", "194-paldea")
  dex: number;         // 전국도감 번호
  spriteId?: number;   // 리전폼·합체폼·오리진폼 등 폼별 고유 일러스트 ID (예: 10155, 10156)
  nameKo: string;      // 한글 이름 (예: "망나뇽", "팔데아 우파")
  nameEn: string;      // 영문 이름 (예: "Dragonite", "Paldean Wooper")
  formLabel?: string;  // 폼 라벨 (예: "알로라", "가라르", "히스이", "팔데아", "오리진폼", "영물폼")
  types: PokemonType[];
  baseAtk: number;
  baseDef: number;
  baseSta: number;
  familyId: string;    // 진화 계열 ID (예: "dratini")
  stage: number;       // 진화 단계 (1: 기본, 2: 1진화, 3: 최종진화)
  evolvesTo?: string[]; // 다음 진화체 id 배열 (없으면 최종 진화체)
  hasMega?: boolean;   // 메가진화/원시회귀 존재 여부
  megaNameKo?: string; // 예: "메가한카리아스", "원시가이오가"
  isLegendaryOrMythical?: boolean;

  // 메타 티어 정보
  raidTier: TierGrade;
  shadowRaidTier?: TierGrade; // 그림자일 때 레이드 티어 상승 시
  greatLeagueTier: TierGrade; // 슈퍼리그 (CP 1500)
  ultraLeagueTier: TierGrade; // 하이퍼리그 (CP 2500)
  masterLeagueTier: TierGrade; // 마스터리그 (무제한)

  // 추천 졸업스킬
  raidMoves?: RaidMoveset;
  pvpMoves?: PvpMoveset;

  // 한줄 핵심 코멘트 (아이 눈높이 설명 보조)
  summaryTip?: string;
}

export interface IVSpread {
  atk: number; // 0 ~ 15
  def: number; // 0 ~ 15
  sta: number; // 0 ~ 15
}

export interface LeagueRankResult {
  league: 'great' | 'ultra' | 'master';
  leagueNameKo: string;
  cpCap: number | null;
  rank: number;            // 1 ~ 4096
  percentile: number;      // 0 ~ 100 (상위 퍼센트, 예: 99.5 -> 상위 0.5% / 개체 효율)
  statProductRatio: number; // 1위 개체 대비 스탯곱 비율 (%)
  bestLevel: number;       // 제한 CP 이내 최대 레벨 (예: 28.5, 50)
  bestCp: number;          // 해당 레벨에서의 CP
  needsXL: boolean;        // 레벨 40 초과 (사탕XL 필요) 여부
  rank1Iv: IVSpread;       // 이 포켓몬의 해당 리그 1위 개체치 참고용
  speciesTier: TierGrade;  // 해당 리그에서의 종족 자체 티어
  usabilityScore: number;  // 종족 티어 + 개체 순위를 합산한 실전 추천 점수 (0~100)
}

export type OverallVerdictLevel =
  | 'JACKPOT'   // SS급 종결! 무조건 잠금 & 평생 육성
  | 'KEEP_MAIN' // 키우세요! 훌륭한 주력 실전용
  | 'KEEP_SUB'  // 쓸만해요! 가성비/진화 후 활용 추천
  | 'TROPHY'    // 수집·기념용! 개체값은 높지만 실전성 낮음 (모래 아끼기)
  | 'TRANSFER'; // 박사님께 보내기 (사탕행/교환용)

export interface EvaluationReport {
  inputSpecies: PokemonSpecies;     // 사용자가 입력한 포켓몬 (예: 미뇽)
  targetSpecies: PokemonSpecies;    // 실제 평가 기준 포켓몬 (예: 망나뇽 - 가장 활약도가 높은 진화체 또는 선택된 진화체)
  familyMembers: PokemonSpecies[];  // 전체 진화 계열 목록
  iv: IVSpread;
  ivTotal: number;                  // 0 ~ 45
  ivPercent: number;                // 0 ~ 100 (예: 97.8)
  starRating: 0 | 1 | 2 | 3 | 4;    // 포켓몬고 게임 내 별 개수 (4성은 백/100%)
  isShadow: boolean;
  maxForm: 'none' | 'shadow' | 'dynamax' | 'gigantamax';
  inputCp?: number;
  estimatedLevel?: number;          // CP 입력 시 추정 현재 레벨

  // 레이드 평가
  effectiveRaidTier: TierGrade;
  raidIvScore: number;              // 레이드에서의 개체 적합도 (공격 가중치 반영)
  raidSuitable: boolean;
  raidHeadline: string;
  raidDetail: string;

  // 배틀(PvP) 3대 리그 평가
  greatLeague: LeagueRankResult;
  ultraLeague: LeagueRankResult;
  masterLeague: LeagueRankResult;
  bestPvpLeague: LeagueRankResult | null;
  pvpSuitable: boolean;

  // 최종 한눈 판정
  verdictLevel: OverallVerdictLevel;
  verdictBadge: string;             // 예: "👑 SS급 종결! 무조건 키우세요"
  verdictRoleTag: string;           // 예: "레이드 & 마스터리그 겸용 에이스" / "슈퍼리그 특화 배틀용" / "실전성 낮음 (사탕행)"
  kidFriendlySummary: string;       // 아들이 한눈에 읽고 이해하는 친절한 설명
  stardustAdvice: string;           // 별의모래 & 사탕 투자 가이드
}

export interface HistoryEntry {
  id: string;
  timestamp: number;
  speciesId: string;
  targetSpeciesId: string;
  iv: IVSpread;
  isShadow: boolean;
  maxForm?: 'none' | 'shadow' | 'dynamax' | 'gigantamax';
  inputCp?: number;
  verdictLevel: OverallVerdictLevel;
  verdictBadge: string;
  verdictRoleTag: string;
}

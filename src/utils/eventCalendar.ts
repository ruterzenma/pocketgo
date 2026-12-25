import { POKEMON_LIST } from '../data';

export type PogoEventCategory =
  | 'community' // 🌟 커뮤니티 데이 · 고 투어 · 고 페스트 대형 축제
  | 'dynamax'   // 🌀 다이맥스 · 맥스 월요일 · 맥스배틀
  | 'raid'      // ⚔️ 전설·메가 레이드 · 레이드 아워
  | 'spotlight' // 🔦 목요 스포트라이트 아워
  | 'special'   // 🎉 시즌 · 스페셜 이벤트
  | 'custom';   // 📌 내 약속 · 메모

export interface PogoCalendarEvent {
  id: string;
  title: string;
  category: PogoEventCategory;
  startDate: string; // 'YYYY-MM-DD'
  endDate: string;   // 'YYYY-MM-DD'
  timeLabel?: string;
  summary: string;
  kidTip?: string;
  featuredPokemonIds?: string[];
  externalLink?: string;
  isCustom?: boolean;
}

export const EVENT_CATEGORY_META: Record<
  PogoEventCategory,
  { label: string; badgeCls: string; pillCls: string; dotCls: string }
> = {
  community: {
    label: '🌟 커뮤데이·투어',
    badgeCls: 'bg-amber-500 text-white',
    pillCls: 'bg-amber-100 text-amber-900 border-amber-300',
    dotCls: 'bg-amber-500',
  },
  dynamax: {
    label: '🌀 다이맥스·맥스배틀',
    badgeCls: 'bg-rose-600 text-white',
    pillCls: 'bg-rose-100 text-rose-900 border-rose-300',
    dotCls: 'bg-rose-600',
  },
  raid: {
    label: '⚔️ 레이드·보스',
    badgeCls: 'bg-indigo-600 text-white',
    pillCls: 'bg-indigo-100 text-indigo-900 border-indigo-300',
    dotCls: 'bg-indigo-600',
  },
  spotlight: {
    label: '🔦 목요 스포트라이트',
    badgeCls: 'bg-teal-600 text-white',
    pillCls: 'bg-teal-100 text-teal-900 border-teal-300',
    dotCls: 'bg-teal-500',
  },
  special: {
    label: '🎉 스페셜 이벤트',
    badgeCls: 'bg-violet-600 text-white',
    pillCls: 'bg-violet-100 text-violet-900 border-violet-300',
    dotCls: 'bg-violet-500',
  },
  custom: {
    label: '📌 내 포고 약속',
    badgeCls: 'bg-emerald-600 text-white',
    pillCls: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    dotCls: 'bg-emerald-500',
  },
};

// 100% 한국판 기준 공식 일정 (2026년 12월 전체 + 2027년 1~2월 알로라 투어 시즌 포함)
export const CURATED_KO_EVENTS: PogoCalendarEvent[] = [
  // === 2026년 12월 ===
  {
    id: 'ko-2026-12-02-raid',
    title: '전설 레이드 아워: 레지드래고',
    category: 'raid',
    startDate: '2026-12-02',
    endDate: '2026-12-02',
    timeLabel: '18:00 ~ 19:00',
    summary: '전국 체육관에서 5성 전설 레지드래고 레이드가 1시간 동안 일제히 열립니다.',
    featuredPokemonIds: ['regidrago'],
  },
  {
    id: 'ko-2026-12-03-spot-wimpod',
    title: '스포트라이트 아워: 꼬시레 (박사행 사탕 2배)',
    category: 'spotlight',
    startDate: '2026-12-03',
    endDate: '2026-12-03',
    timeLabel: '목요일 18:00 ~ 19:00',
    summary: '꼬시레 야생 대량발생 및 박사님께 포켓몬을 보낼 때 사탕 2배 보너스!',
    kidTip: '400사탕 진화 포켓몬인 갑주무사를 만들 수 있게 파인열매로 꼬시레를 많이 잡아두세요!',
    featuredPokemonIds: ['wimpod', 'golisopod'],
  },
  {
    id: 'ko-2026-12-05-shadow-dialga-1',
    title: '주말 그림자 5성: 그림자 디아루가',
    category: 'raid',
    startDate: '2026-12-05',
    endDate: '2026-12-06',
    timeLabel: '주말 종일',
    summary: '12월 주말 체육관에 강력한 강철·드래곤 딜러 그림자 디아루가가 등장합니다!',
    kidTip: '드래곤·강철 최상위 전력이에요! 잡으면 절대 정화하지 마세요!',
    featuredPokemonIds: ['dialga'],
  },
  {
    id: 'ko-2026-12-07-max-deino',
    title: '맥스 월요일: 다이맥스 모노두',
    category: 'dynamax',
    startDate: '2026-12-07',
    endDate: '2026-12-07',
    timeLabel: '18:00 ~ 19:00 집중 (파워스팟 등장)',
    summary: '파워스팟 맥스배틀에 다이맥스 모노두가 집중 등장합니다!',
    kidTip: '삼삼드래로 진화시키면 악·드래곤 S급 다이맥스 어태커로 활약해요! 꼭 맥스 입자로 잡아두세요.',
    featuredPokemonIds: ['deino', 'hydreigon'],
  },
  {
    id: 'ko-2026-12-08-champions',
    title: '포켓몬 챔피언스 콜라보 주간',
    category: 'special',
    startDate: '2026-12-08',
    endDate: '2026-12-14',
    timeLabel: '이벤트 주간',
    summary: '배틀 테마 포켓몬 야생 등장 증가 및 특별 필드 리서치·보너스가 진행됩니다.',
    featuredPokemonIds: ['machamp', 'dragonite', 'gardevoir'],
  },
  {
    id: 'ko-2026-12-09-raid',
    title: '수요 전설 레이드 아워 & 메가팬텀 레이드',
    category: 'raid',
    startDate: '2026-12-09',
    endDate: '2026-12-09',
    timeLabel: '18:00 ~ 19:00 (메가레이드 상시)',
    summary: '수요일 저녁 6시 5성 전설 레이드 아워 및 고스트 1티어 메가팬텀 레이드가 진행됩니다.',
    kidTip: '메가팬텀은 고스트 레이드 최강 메가진화 포켓몬이니 메가 에너지를 꼭 모아두세요!',
    featuredPokemonIds: ['gengar'],
  },
  {
    id: 'ko-2026-12-10-spot-starly',
    title: '스포트라이트 아워: 찌르꼬 (포획 모래 2배!)',
    category: 'spotlight',
    startDate: '2026-12-10',
    endDate: '2026-12-10',
    timeLabel: '목요일 18:00 ~ 19:00',
    summary: '찌르꼬 야생 대량발생 및 포켓몬 포획 시 별의모래 2배 보너스!',
    kidTip: '별의조각을 켜고 잡으면 별의모래를 엄청나게 모을 수 있는 황금 시간이에요!',
    featuredPokemonIds: ['starly', 'staraptor'],
  },
  {
    id: 'ko-2026-12-11-minior',
    title: '메테노 별똥별 이벤트',
    category: 'special',
    startDate: '2026-12-11',
    endDate: '2026-12-16',
    timeLabel: '이벤트 기간',
    summary: '별똥별 포켓몬 메테노 등장 및 별의모래 보너스 찬스 이벤트입니다.',
    featuredPokemonIds: ['minior_core'],
  },
  {
    id: 'ko-2026-12-12-commday',
    title: '🌟 2026 연말 총결산 커뮤니티 데이',
    category: 'community',
    startDate: '2026-12-12',
    endDate: '2026-12-13',
    timeLabel: '양일 14:00~17:00 (레거시 진화: 토 09시~일 21시)',
    summary:
      '올해 커뮤니티 데이 포켓몬 총출동! 토요일(흥나숭·염버니·알로라 식스테일·팽도리 등), 일요일(울머기·딥상어동·모노두·드니차·자망칼 등) 대량발생 및 색이 다른 포켓몬 확률 대폭 상승!',
    kidTip:
      '가장 중요한 주말! 미리 모아둔 고개체 스타팅·600족 포켓몬을 주말(토 09시~일 21시) 안에 진화시키면 대단한 기술머신 없이 레거시 졸업스킬을 배울 수 있어요!',
    featuredPokemonIds: ['grookey', 'scorbunny', 'sobble', 'gible', 'deino', 'baxcalibur'],
  },
  {
    id: 'ko-2026-12-14-max-eevee',
    title: '맥스 월요일: 다이맥스 이브이',
    category: 'dynamax',
    startDate: '2026-12-14',
    endDate: '2026-12-14',
    timeLabel: '18:00 ~ 19:00 집중',
    summary: '파워스팟에 다이맥스 이브이가 집중 등장합니다.',
    kidTip: '글레이시아(얼음 딜러)나 님피아(페어리 딜러)로 진화시켜 다양한 속성 맥스배틀 요원으로 쓰기 좋아요!',
    featuredPokemonIds: ['eevee', 'glaceon', 'sylveon'],
  },
  {
    id: 'ko-2026-12-16-raid-hooh',
    title: '전설 레이드 아워: 칠색조',
    category: 'raid',
    startDate: '2026-12-16',
    endDate: '2026-12-16',
    timeLabel: '18:00 ~ 19:00',
    summary: '마스터리그 최상위 패왕 칠색조가 전국 체육관에 일제히 등장합니다!',
    kidTip: '바위 타입(2.56배 이중 약점!) 거대코뿌리·마기라스·테라키온을 꺼내면 쉽게 이길 수 있어요!',
    featuredPokemonIds: ['ho_oh', 'rhyperior', 'tyranitar'],
  },
  {
    id: 'ko-2026-12-17-spot-bergmite',
    title: '스포트라이트 아워: 꽁어름 (진화 경험치 2배)',
    category: 'spotlight',
    startDate: '2026-12-17',
    endDate: '2026-12-17',
    timeLabel: '목요일 18:00 ~ 19:00',
    summary: '꽁어름 야생 대량발생 및 포켓몬 진화 시 경험치(XP) 2배 보너스!',
    featuredPokemonIds: ['bergmite', 'avalugg'],
  },
  {
    id: 'ko-2026-12-19-raidday',
    title: '스페셜 레이드 데이 & 주말 그림자 디아루가',
    category: 'raid',
    startDate: '2026-12-19',
    endDate: '2026-12-20',
    timeLabel: '토 14:00 ~ 17:00 집중',
    summary: '체육관 포토디스크에서 무료 레이드패스를 추가로 받고 특별 보스를 공략하는 날입니다.',
    featuredPokemonIds: ['dialga'],
  },
  {
    id: 'ko-2026-12-21-max-sandshrew',
    title: '맥스 월요일: 다이맥스 알로라 모래두지',
    category: 'dynamax',
    startDate: '2026-12-21',
    endDate: '2026-12-21',
    timeLabel: '18:00 ~ 19:00 집중',
    summary: '파워스팟 맥스배틀에 다이맥스 알로라 모래두지가 집중 등장합니다.',
    featuredPokemonIds: ['sandshrew_alolan', 'sandslash_alolan'],
  },
  {
    id: 'ko-2026-12-22-winter',
    title: '❄️ 윈터 홀리데이 겨울 이벤트',
    category: 'special',
    startDate: '2026-12-22',
    endDate: '2026-12-28',
    timeLabel: '연말 홀리데이 주간',
    summary: '겨울 의상 포켓몬과 얼음 타입 포켓몬(꾸꾸리·우르·터벅고래 등)이 대량 등장합니다!',
    kidTip: '레이드 국밥 얼음 딜러인 맘모꾸리용 꾸꾸리 사탕을 듬뿍 모아두세요!',
    featuredPokemonIds: ['swinub', 'mamoswine'],
  },
  {
    id: 'ko-2026-12-23-raid-lugia',
    title: '전설 레이드 아워: 루기아',
    category: 'raid',
    startDate: '2026-12-23',
    endDate: '2026-12-23',
    timeLabel: '18:00 ~ 19:00',
    summary: '마스터리그 전통의 강자 루기아 전설 레이드 아워입니다!',
    kidTip: '악·고스트·전기·얼음·바위 약점을 노려 마기라스·제크로무·네크로즈마로 공략하세요!',
    featuredPokemonIds: ['lugia'],
  },
  {
    id: 'ko-2026-12-24-spot-delibird',
    title: '스포트라이트 아워: 딜리버드 (포획 경험치 2배)',
    category: 'spotlight',
    startDate: '2026-12-24',
    endDate: '2026-12-24',
    timeLabel: '목요일 18:00 ~ 19:00',
    summary: '크리스마스 이브 딜리버드 대량발생! 딜리버드는 기본 별의모래를 마리당 500씩 주는 보물 포켓몬이에요!',
    kidTip: '딜리버드는 잡기만 해도 별의모래를 일반 포켓몬의 5배(500)씩 줘요! 무조건 많이 잡으세요!',
    featuredPokemonIds: ['delibird'],
  },
  {
    id: 'ko-2026-12-26-hatchday',
    title: '🥚 스페셜 알 부화 데이',
    category: 'special',
    startDate: '2026-12-26',
    endDate: '2026-12-26',
    timeLabel: '14:00 ~ 17:00',
    summary: '2km 알에서 주인공 포켓몬 부화 확률 및 색이 다른(이로치) 확률이 대폭 상승합니다!',
  },
  {
    id: 'ko-2026-12-28-max-magikarp',
    title: '맥스 월요일: 다이맥스 잉어킹',
    category: 'dynamax',
    startDate: '2026-12-28',
    endDate: '2026-12-28',
    timeLabel: '18:00 ~ 19:00 집중',
    summary: '파워스팟에 다이맥스 잉어킹이 집중 등장합니다!',
    kidTip: '메가진화와 맥스배틀을 모두 뛸 수 있는 다이맥스 갸라도스를 장만할 절호의 기회예요!',
    featuredPokemonIds: ['magikarp', 'gyarados'],
  },
  {
    id: 'ko-2026-12-30-raid-therian',
    title: '전설 레이드 아워: 영물폼 랜드로스·볼트로스·토네로스',
    category: 'raid',
    startDate: '2026-12-30',
    endDate: '2026-12-30',
    timeLabel: '18:00 ~ 19:00',
    summary: '땅 1티어 영물폼 랜드로스 등 영물폼 3인방 레이드 아워입니다!',
    kidTip: '영물폼 랜드로스는 얼음 2.56배 이중 약점! 맘모꾸리만 있어도 아주 쉽게 잡을 수 있는 필수 전설이에요!',
    featuredPokemonIds: ['landorus_therian', 'mamoswine'],
  },
  {
    id: 'ko-2026-12-31-spot-plusle-minun',
    title: '스포트라이트 아워: 플러시 & 마이농 (포획 사탕 2배)',
    category: 'spotlight',
    startDate: '2026-12-31',
    endDate: '2026-12-31',
    timeLabel: '목요일 18:00 ~ 19:00',
    summary: '연말 마지막 날 플러시와 마이농이 함께 대량발생하며 포획 사탕 2배 보너스가 적용됩니다.',
    featuredPokemonIds: ['plusle', 'minun'],
  },

  // === 2027년 1월 공식 발표 일정 ===
  {
    id: 'ko-2027-01-02-commday-classic',
    title: '🌟 1월 복각 커뮤니티 데이 (클래식)',
    category: 'community',
    startDate: '2027-01-02',
    endDate: '2027-01-02',
    timeLabel: '토요일 14:00 ~ 17:00',
    summary: '인기 포켓몬이 다시 돌아오는 새해 첫 복각 커뮤니티 데이입니다.',
  },
  {
    id: 'ko-2027-01-09-megaraidday',
    title: '슈퍼 메가 레이드 데이',
    category: 'raid',
    startDate: '2027-01-09',
    endDate: '2027-01-09',
    timeLabel: '토요일 14:00 ~ 17:00',
    summary: '무료 레이드패스 추가 지급 및 강력한 메가진화 보스가 집중 등장하는 레이드 데이입니다.',
  },
  {
    id: 'ko-2027-01-16-commday',
    title: '🌟 1월 커뮤니티 데이',
    category: 'community',
    startDate: '2027-01-16',
    endDate: '2027-01-16',
    timeLabel: '토요일 14:00 ~ 17:00',
    summary: '1월의 주인공 포켓몬 대량발생 및 진화 시 특별 레거시 기술 습득 이벤트입니다.',
  },
  {
    id: 'ko-2027-01-23-maxbattleday',
    title: '스페셜 맥스배틀 데이',
    category: 'dynamax',
    startDate: '2027-01-23',
    endDate: '2027-01-23',
    timeLabel: '토요일 14:00 ~ 17:00',
    summary: '파워스팟 맥스 입자 수집 한도 증가 및 거다이맥스·전설 맥스배틀 보스 집중 등장 이벤트입니다!',
  },
  {
    id: 'ko-2027-01-30-megaraidday2',
    title: '슈퍼 메가 레이드 데이',
    category: 'raid',
    startDate: '2027-01-30',
    endDate: '2027-01-30',
    timeLabel: '토요일 14:00 ~ 17:00',
    summary: '무료 레이드패스 추가 지급 및 메가진화 에너지 대량 수급 찬스!',
  },

  // === 2027년 2월 (포켓몬GO 투어: 알로라지방 시즌!) ===
  {
    id: 'ko-2027-02-06-commday',
    title: '🌟 2월 커뮤니티 데이',
    category: 'community',
    startDate: '2027-02-06',
    endDate: '2027-02-06',
    timeLabel: '토요일 14:00 ~ 17:00',
    summary: '2월 주인공 포켓몬 대량발생 및 색이 다른 포켓몬 등장 확률 대폭 상승!',
  },
  {
    id: 'ko-2027-02-13-raidday',
    title: '스페셜 레이드 데이',
    category: 'raid',
    startDate: '2027-02-13',
    endDate: '2027-02-13',
    timeLabel: '토요일 14:00 ~ 17:00',
    summary: '알로라 투어를 앞두고 진행되는 특별 레이드 데이 이벤트입니다.',
  },
  {
    id: 'ko-2027-02-19-gotour-live',
    title: '🌴 포켓몬GO 투어: 알로라지방 (가오슝·LA 현장)',
    category: 'special',
    startDate: '2027-02-19',
    endDate: '2027-02-21',
    timeLabel: '금~일 현장 사전 개최',
    summary: '대만 가오슝 및 미국 LA에서 오프라인 현장 투어가 먼저 열리며, 다음 주말 전 세계 글로벌 투어가 시작됩니다!',
  },
  {
    id: 'ko-2027-02-27-gotour-alola-global',
    title: '🌴 포켓몬GO 투어: 알로라지방 (글로벌 대축제!)',
    category: 'community',
    startDate: '2027-02-27',
    endDate: '2027-02-28',
    timeLabel: '토·일 양일 10:00 ~ 18:00 (전 세계 무료 참여)',
    summary:
      '연중 최대 글로벌 축제 중 하나인 알로라 투어! 인공포켓몬 타입:널 & 실버디 최초 등장, 알로라 전설·수호신 레이드 총출동, 색이 다른 큐아링(10km 알) 및 베베놈 최초 해금!',
    kidTip:
      '놓치면 안 되는 상반기 최고 축제예요! 레이드패스와 하이퍼볼·파인열매를 미리 넉넉히 모아두세요!',
    featuredPokemonIds: ['type_null', 'tapu_koko', 'tapu_lele', 'tapu_bulu', 'tapu_fini', 'necrozma_dusk_mane', 'necrozma_dawn_wings'],
  },
];

const LIVE_KO_CACHE_KEY = 'pogo_judge_live_ko_events_v4';
const CUSTOM_EVENTS_KEY = 'pogo_judge_custom_events_v1';

// Build English -> Korean Pokemon Name Lookup from our 1,133 species DB
const EN_TO_KO_SPECIES = (() => {
  const entries: { enLower: string; ko: string; id: string }[] = [];
  for (const sp of POKEMON_LIST) {
    const cleanEn = sp.nameEn.replace(/\s*\([^)]+\)\s*/g, '').trim();
    if (cleanEn.length >= 3 && !sp.formLabel) {
      entries.push({ enLower: cleanEn.toLowerCase(), ko: sp.nameKo, id: sp.id });
    }
  }
  entries.sort((a, b) => b.enLower.length - a.enLower.length);
  return entries;
})();

function findAllKoreanSpeciesInEnglishTitle(rawTitle: string): { ko: string; id: string }[] {
  const lower = rawTitle.toLowerCase();
  const found: { ko: string; id: string; pos: number }[] = [];
  const usedIds = new Set<string>();

  for (const item of EN_TO_KO_SPECIES) {
    const escaped = item.enLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const reg = new RegExp(`\\b${escaped}\\b`, 'i');
    const m = reg.exec(lower);
    if (m && !usedIds.has(item.id)) {
      usedIds.add(item.id);
      found.push({ ko: item.ko, id: item.id, pos: m.index });
    }
  }

  found.sort((a, b) => a.pos - b.pos);
  return found.slice(0, 3).map(({ ko, id }) => ({ ko, id }));
}

function translateRegionInTour(rawName: string): string {
  if (/alola/i.test(rawName)) return '알로라지방';
  if (/kalos/i.test(rawName)) return '칼로스지방';
  if (/unova/i.test(rawName)) return '하나지방';
  if (/sinnoh/i.test(rawName)) return '신오지방';
  if (/hoenn/i.test(rawName)) return '호연지방';
  if (/johto/i.test(rawName)) return '성도지방';
  if (/kanto/i.test(rawName)) return '관동지방';
  if (/galar/i.test(rawName)) return '가라르지방';
  if (/paldea/i.test(rawName)) return '팔데아지방';
  return '';
}

// 실시간 피드(ScrapedDuck)의 상세 데이터 중 앱에서 쓰는 부분
interface ScrapedExtraData {
  spotlight?: { name?: string; bonus?: string; list?: { name?: string }[] };
  raidbattles?: { bosses?: { name?: string }[] };
  communityday?: { spawns?: { name?: string }[] };
}

// 달력에 넣지 않는 피드 일정 종류 (시즌·배틀리그·패스·리서치처럼 길거나 아이에게 의미 없는 것)
const SKIPPED_EVENT_TYPES = [
  'season',
  'go-battle-league',
  'go-pass',
  'choose-your-path',
  'timed-research',
  'research',
];

function collectExtraPokemonNames(extra?: ScrapedExtraData): string {
  if (!extra) return '';
  const names: string[] = [];
  if (extra.spotlight?.list) names.push(...extra.spotlight.list.map((p) => p.name || ''));
  else if (extra.spotlight?.name) names.push(extra.spotlight.name);
  if (extra.raidbattles?.bosses) names.push(...extra.raidbattles.bosses.map((p) => p.name || ''));
  if (extra.communityday?.spawns) names.push(...extra.communityday.spawns.map((p) => p.name || ''));
  return names.filter(Boolean).join(', ');
}

// 스포트라이트 아워 보너스 영문 → 한글
export function translateSpotlightBonus(bonus?: string): string {
  if (!bonus) return '';
  const b = bonus.toLowerCase();
  const what = /transfer/.test(b)
    ? '박사행 사탕'
    : /evolution/.test(b) && /xp/.test(b)
    ? '진화 경험치'
    : /evolution/.test(b)
    ? '진화 별의모래'
    : /stardust/.test(b)
    ? '포획 별의모래'
    : /candy/.test(b)
    ? '포획 사탕'
    : /xp/.test(b)
    ? '포획 경험치'
    : '';
  return what ? `${what} 2배` : '';
}

// 자주 나오는 이벤트 이름의 주제 낱말 → 한글 제목 (모르면 빈 문자열)
export function translateEventTheme(rawName: string): string {
  const rules: [RegExp, string][] = [
    [/lunar new year/i, '🧧 설날 이벤트'],
    [/new year/i, '🎆 새해 이벤트'],
    [/holiday|christmas|winter/i, '🎄 겨울 홀리데이 이벤트'],
    [/halloween/i, '🎃 할로윈 이벤트'],
    [/valentine|love/i, '💝 발렌타인 이벤트'],
    [/anniversary/i, '🎂 포켓몬GO 주년 이벤트'],
    [/spring/i, '🌸 봄 이벤트'],
    [/summer/i, '☀️ 여름 이벤트'],
    [/tropical|paradise/i, '🏝️ 트로피컬 이벤트'],
    [/showers|meteor|geminid/i, '🌠 별똥별 이벤트'],
    [/champions/i, '🏆 포켓몬 챔피언스 이벤트'],
    [/fashion/i, '👗 패션 위크 이벤트'],
    [/safari/i, '🌿 사파리 존 이벤트'],
  ];
  for (const [re, ko] of rules) if (re.test(rawName)) return ko;
  return '';
}

function translateScrapedEventToKorean(item: {
  eventID?: string;
  name?: string;
  eventType?: string;
  start?: string;
  end?: string;
  link?: string;
  extraData?: ScrapedExtraData;
}): PogoCalendarEvent | null {
  if (!item.name || !item.start || !item.end) return null;
  const startDate = String(item.start).slice(0, 10);
  const endDate = String(item.end).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
    return null;
  }

  const daySpan =
    (new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 3600 * 24);
  const rawType = (item.eventType || '').toLowerCase();
  const rawName = item.name.trim();

  const isMajorFestival = /go\s*tour|go\s*fest|wild\s*area/i.test(rawName);
  if (!isMajorFestival && (daySpan > 10 || SKIPPED_EVENT_TYPES.some((t) => rawType.includes(t)))) {
    return null;
  }
  if (/unannounced/i.test(rawName)) {
    return null;
  }

  // 제목에 포켓몬 이름이 없으면(예: "December Community Day 2026") 상세 데이터의 포켓몬 목록에서 찾는다
  let matchedList = findAllKoreanSpeciesInEnglishTitle(rawName);
  if (matchedList.length === 0) {
    const extraNames = collectExtraPokemonNames(item.extraData);
    if (extraNames) matchedList = findAllKoreanSpeciesInEnglishTitle(extraNames);
  }
  const spotlightBonusKo = translateSpotlightBonus(item.extraData?.spotlight?.bonus);
  const isAlolan = /alolan/i.test(rawName);
  const isGalarian = /galarian/i.test(rawName);
  const isHisuian = /hisuian/i.test(rawName);
  const isPaldean = /paldean/i.test(rawName);
  const regionPrefix = isAlolan
    ? '알로라 '
    : isGalarian
    ? '가라르 '
    : isHisuian
    ? '히스이 '
    : isPaldean
    ? '팔데아 '
    : '';
  const pokeKoJoined =
    matchedList.length > 0
      ? matchedList.map((m, idx) => (idx === 0 ? `${regionPrefix}${m.ko}` : m.ko)).join(' & ')
      : '';

  let koTitle = '';
  let koSummary = '';
  let category: PogoEventCategory = 'special';

  if (/go\s*tour/i.test(rawName)) {
    const regKo = translateRegionInTour(rawName);
    const isGlobal = /global/i.test(rawName);
    category = isGlobal ? 'community' : 'special';
    koTitle = `🌴 포켓몬GO 투어${regKo ? `: ${regKo}` : ''}${isGlobal ? ' (글로벌)' : ''}`;
    koSummary = isGlobal
      ? `${regKo || '신규 지방'} 포켓몬 대거 등장 및 전설 레이드·색이 다른 포켓몬 대축제!`
      : `포켓몬GO 투어 ${regKo} 현장 이벤트입니다.`;
  } else if (/go\s*fest/i.test(rawName)) {
    const isGlobal = /global/i.test(rawName);
    category = isGlobal ? 'community' : 'special';
    koTitle = `🎊 포켓몬GO 페스트${isGlobal ? ' (글로벌)' : ''}`;
    koSummary = '일 년 중 가장 큰 포켓몬GO 글로벌 여름 대축제입니다!';
  } else if (/wild\s*area/i.test(rawName)) {
    category = 'community';
    koTitle = '⚡ 포켓몬GO 와일드 에리어';
    koSummary = '강력한 고레벨 포켓몬과 특별 레이드가 펼쳐지는 대형 이벤트입니다!';
  } else if (/community day classic/i.test(rawName)) {
    category = 'community';
    koTitle = pokeKoJoined ? `🌟 복각 커뮤니티 데이: ${pokeKoJoined}` : '🌟 복각 커뮤니티 데이 (클래식)';
    koSummary = `${pokeKoJoined || '인기 포켓몬'} 야생 대량발생 및 진화 시 레거시 특별 기술 습득 찬스!`;
  } else if (/community day/i.test(rawName)) {
    category = 'community';
    koTitle = pokeKoJoined ? `🌟 커뮤니티 데이: ${pokeKoJoined}` : '🌟 포켓몬GO 커뮤니티 데이';
    koSummary = pokeKoJoined
      ? `${pokeKoJoined} 대량발생 및 색이 다른 포켓몬 등장 확률 상승 이벤트입니다.`
      : '이달의 커뮤니티 데이 대량발생 이벤트입니다.';
  } else if (/spotlight hour/i.test(rawName) && pokeKoJoined) {
    category = 'spotlight';
    koTitle = `스포트라이트 아워: ${pokeKoJoined}`;
    koSummary = `목요일 저녁 6시~7시 ${pokeKoJoined} 대량발생 및 ${spotlightBonusKo || '스페셜 보너스 2배'}!`;
  } else if (/max monday/i.test(rawName) && pokeKoJoined) {
    category = 'dynamax';
    koTitle = `맥스 월요일: 다이맥스 ${pokeKoJoined}`;
    koSummary = `파워스팟 맥스배틀에 다이맥스 ${pokeKoJoined} 집중 등장!`;
  } else if (/gigantamax/i.test(rawName) && pokeKoJoined) {
    category = 'dynamax';
    koTitle = `거다이맥스 맥스배틀: 거다이맥스 ${pokeKoJoined}`;
    koSummary = `파워스팟에서 거다이맥스 ${pokeKoJoined} 배틀이 진행됩니다!`;
  } else if ((/dynamax/i.test(rawName) || rawType.includes('max')) && pokeKoJoined) {
    category = 'dynamax';
    koTitle = `다이맥스 맥스배틀: ${pokeKoJoined}`;
    koSummary = `파워스팟 맥스배틀에 다이맥스 ${pokeKoJoined} 등장!`;
  } else if (/max battle day/i.test(rawName)) {
    category = 'dynamax';
    koTitle = pokeKoJoined ? `스페셜 맥스배틀 데이: ${pokeKoJoined}` : '스페셜 맥스배틀 데이';
    koSummary = '파워스팟 맥스 입자 한도 증가 및 특별 맥스배틀 보스가 집중 등장합니다.';
  } else if (/raid hour/i.test(rawName) && pokeKoJoined) {
    category = 'raid';
    koTitle = `전설 레이드 아워: ${pokeKoJoined}`;
    koSummary = `수요일 저녁 6시~7시 전국 체육관에 ${pokeKoJoined} 일제 등장!`;
  } else if (/mega\s+/i.test(rawName) && pokeKoJoined) {
    category = 'raid';
    koTitle = `메가 레이드: 메가${pokeKoJoined}`;
    koSummary = `체육관 메가 레이드에 메가${pokeKoJoined} 보스가 등장합니다.`;
  } else if (/shadow/i.test(rawName) && /raid/i.test(rawName) && pokeKoJoined) {
    category = 'raid';
    koTitle = `그림자 레이드: 그림자 ${pokeKoJoined}`;
    koSummary = `체육관 그림자 레이드에 그림자 ${pokeKoJoined} 보스가 등장합니다.`;
  } else if (/raid day/i.test(rawName)) {
    category = 'raid';
    koTitle = pokeKoJoined ? `스페셜 레이드 데이: ${pokeKoJoined}` : '스페셜 레이드 데이';
    koSummary = '무료 레이드패스 추가 지급 및 레이드 보스 집중 등장 이벤트입니다.';
  } else if ((/5-star/i.test(rawName) || /raids/i.test(rawName)) && pokeKoJoined) {
    category = 'raid';
    koTitle = `5성 전설 레이드: ${pokeKoJoined}`;
    koSummary = `전설 레이드 보스로 ${pokeKoJoined} 등장 기간입니다.`;
  } else if (/research day/i.test(rawName)) {
    category = 'special';
    koTitle = pokeKoJoined ? `리서치 데이: ${pokeKoJoined}` : '필드 리서치 데이';
    koSummary = '포켓스톱 한정 필드 리서치에서 고개체·이로치 확률이 대폭 상승합니다.';
  } else if (/hatch day/i.test(rawName)) {
    category = 'special';
    koTitle = pokeKoJoined ? `🥚 알 부화 데이: ${pokeKoJoined}` : '🥚 스페셜 알 부화 데이';
    koSummary = '2km 알 부화 확률 및 색이 다른 포켓몬 부화 확률 상승 이벤트입니다.';
  } else if (rawType === 'event' || rawType.includes('hatch') || rawType.includes('research-day')) {
    // 이름을 모르는 일반 이벤트도 버리지 않고 한글 일반 문구로 보여준다 (영문 원문은 노출하지 않음)
    category = 'special';
    const themeKo = translateEventTheme(rawName);
    koTitle = themeKo
      ? `${themeKo}${pokeKoJoined ? `: ${pokeKoJoined}` : ''}`
      : pokeKoJoined
      ? `🎉 스페셜 이벤트: ${pokeKoJoined}`
      : '🎉 포켓몬GO 스페셜 이벤트';
    koSummary = pokeKoJoined
      ? `${pokeKoJoined} 등장 증가 및 이벤트 보너스 기간입니다. 자세한 내용은 아래 링크에서 확인하세요.`
      : '기간 한정 이벤트가 진행됩니다. 자세한 내용은 아래 링크에서 확인하세요.';
  } else {
    return null;
  }

  return {
    id: `live-ko-${item.eventID || startDate}-${category}`,
    title: koTitle,
    category,
    startDate,
    endDate,
    timeLabel: String(item.start).includes('T')
      ? `${String(item.start).slice(11, 16)} 시작`
      : undefined,
    summary: koSummary,
    featuredPokemonIds: matchedList.length > 0 ? matchedList.map((m) => m.id) : undefined,
    externalLink: item.link,
  };
}

export function formatYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isDateInRange(ymd: string, startYmd: string, endYmd: string): boolean {
  return ymd >= startYmd && ymd <= endYmd;
}

/**
 * 손으로 적은 일정(curated)과 실시간 피드 일정(live)을 합친다.
 * - 실시간 피드에 있는 일정이 기본이다. 손으로 적은 일정은 피드가 끊겼거나 피드에 없는 날을 채우는 예비용이다.
 * - 같은 일정(종류·시작일이 같고, 종료일도 같거나 피드 쪽에 포켓몬 정보가 없음)이면:
 *   · 포켓몬이 겹치거나 피드 쪽 포켓몬을 모르면 → 손으로 다듬은 한글 설명이 더 자세하므로 curated를 쓴다.
 *   · 포켓몬이 다르면 → curated가 낡은 정보이므로 피드 일정으로 바꾼다 (아이 팁은 엉뚱해질 수 있어 옮기지 않음).
 * - 피드끼리 제목이 같고 날짜가 겹치는 중복(예: 투어 도시별·울트라 나이트 행사)은 하나로 합친다.
 * - 투어·페스트는 이미 손으로 적은 같은 축제가 날짜가 겹치게 있으면 피드 쪽을 뺀다.
 */
export function mergeCuratedWithLive(
  curated: PogoCalendarEvent[],
  live: PogoCalendarEvent[]
): PogoCalendarEvent[] {
  const overlaps = (a: PogoCalendarEvent, b: PogoCalendarEvent) =>
    a.startDate <= b.endDate && b.startDate <= a.endDate;
  const festivalKey = (title: string) =>
    /포켓몬GO 투어/.test(title) ? 'tour' : /포켓몬GO 페스트/.test(title) ? 'fest' : '';

  const liveUnique: PogoCalendarEvent[] = [];
  for (const lv of live) {
    const twin = liveUnique.find((u) => u.title === lv.title && overlaps(u, lv));
    if (twin) {
      // 같은 행사가 여러 줄로 나뉜 경우 기간을 넓혀 하나로 합친다
      if (lv.startDate < twin.startDate) twin.startDate = lv.startDate;
      if (lv.endDate > twin.endDate) twin.endDate = lv.endDate;
      continue;
    }
    const fk = festivalKey(lv.title);
    if (fk && curated.some((c) => festivalKey(c.title) === fk && overlaps(c, lv))) continue;
    liveUnique.push({ ...lv });
  }

  const result: PogoCalendarEvent[] = [];
  const usedLive = new Set<PogoCalendarEvent>();
  for (const cur of curated) {
    const same = liveUnique.find(
      (lv) =>
        !usedLive.has(lv) &&
        lv.category === cur.category &&
        lv.startDate === cur.startDate &&
        (lv.endDate === cur.endDate || !lv.featuredPokemonIds?.length)
    );
    if (!same) {
      result.push(cur);
      continue;
    }
    usedLive.add(same);
    const livePoke = same.featuredPokemonIds ?? [];
    const curPoke = cur.featuredPokemonIds ?? [];
    const pokemonAgree = livePoke.length === 0 || livePoke.some((id) => curPoke.includes(id));
    result.push(pokemonAgree ? cur : same);
  }

  for (const lv of liveUnique) {
    if (!usedLive.has(lv)) result.push(lv);
  }
  return result;
}

export function buildMonthEvents(
  year: number,
  monthZeroBased: number,
  liveKoEvents: PogoCalendarEvent[],
  customEvents: PogoCalendarEvent[]
): PogoCalendarEvent[] {
  const merged = mergeCuratedWithLive(CURATED_KO_EVENTS, liveKoEvents);

  merged.push(...customEvents);

  const daysInMonth = new Date(year, monthZeroBased + 1, 0).getDate();
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(year, monthZeroBased, d);
    const ymd = formatYmd(dt);
    const dow = dt.getDay(); // 1=Mon, 3=Wed, 4=Thu (Spotlight Hour moved to Thursday!)

    if (dow === 1) {
      const hasMax = merged.some(
        (e) => e.category === 'dynamax' && isDateInRange(ymd, e.startDate, e.endDate)
      );
      if (!hasMax) {
        merged.push({
          id: `routine-max-${ymd}`,
          title: '맥스 월요일 (이달의 다이맥스 추후 공개)',
          category: 'dynamax',
          startDate: ymd,
          endDate: ymd,
          timeLabel: '월요일 18:00 ~ 19:00',
          summary: '매주 월요일 저녁 6시! 주변 파워스팟에 이달의 다이맥스 포켓몬이 집중 등장합니다.',
        });
      }
    } else if (dow === 3) {
      const hasRaid = merged.some(
        (e) => e.category === 'raid' && e.startDate === ymd && e.endDate === ymd
      );
      if (!hasRaid) {
        merged.push({
          id: `routine-raid-${ymd}`,
          title: '수요 전설 레이드 아워 (보스 추후 공개)',
          category: 'raid',
          startDate: ymd,
          endDate: ymd,
          timeLabel: '수요일 18:00 ~ 19:00',
          summary: '매주 수요일 저녁 6시! 체육관마다 5성 전설 레이드 알이 동시에 부화합니다.',
        });
      }
    } else if (dow === 4) {
      const hasSpot = merged.some(
        (e) => e.category === 'spotlight' && isDateInRange(ymd, e.startDate, e.endDate)
      );
      if (!hasSpot) {
        merged.push({
          id: `routine-spot-${ymd}`,
          title: '목요 스포트라이트 아워 (대상 추후 공개)',
          category: 'spotlight',
          startDate: ymd,
          endDate: ymd,
          timeLabel: '목요일 18:00 ~ 19:00',
          summary:
            '매주 목요일 저녁 6시! 주인공 포켓몬 대량발생 및 별의모래·경험치·사탕 2배 보너스 시간입니다. (대상 포켓몬은 전월 말 공지 시 자동 반영됩니다.)',
        });
      }
    }
  }

  return merged;
}

export function loadCustomEvents(): PogoCalendarEvent[] {
  try {
    const raw = localStorage.getItem(CUSTOM_EVENTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveCustomEvents(list: PogoCalendarEvent[]): void {
  try {
    localStorage.setItem(CUSTOM_EVENTS_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export async function fetchLiveScrapedDuckEvents(forceRefresh = false): Promise<PogoCalendarEvent[]> {
  try {
    localStorage.removeItem('pogo_judge_live_events_v1');
    localStorage.removeItem('pogo_judge_live_ko_events_v2');
    localStorage.removeItem('pogo_judge_live_ko_events_v3');

    if (!forceRefresh) {
      const cachedRaw = localStorage.getItem(LIVE_KO_CACHE_KEY);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw);
        if (Date.now() - cached.savedAt < 6 * 3600 * 1000 && Array.isArray(cached.items)) {
          return cached.items;
        }
      }
    }

    const res = await fetch(
      'https://raw.githubusercontent.com/bigfoott/ScrapedDuck/data/events.min.json'
    );
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data)) return [];

    const mapped: PogoCalendarEvent[] = [];
    for (const item of data) {
      const koEvent = translateScrapedEventToKorean(item);
      if (koEvent) {
        mapped.push(koEvent);
      }
    }

    localStorage.setItem(
      LIVE_KO_CACHE_KEY,
      JSON.stringify({ savedAt: Date.now(), items: mapped })
    );
    return mapped;
  } catch {
    return [];
  }
}

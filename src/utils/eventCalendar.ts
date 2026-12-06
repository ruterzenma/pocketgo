import { POKEMON_LIST } from '../data';

export type PogoEventCategory =
  | 'community' // 🌟 커뮤니티 데이
  | 'dynamax'   // 🌀 다이맥스 · 맥스 월요일 · 맥스배틀
  | 'raid'      // ⚔️ 전설·메가 레이드 · 레이드 아워
  | 'spotlight' // 🔦 스포트라이트 아워
  | 'special'   // 🎉 스페셜 이벤트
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
    label: '🌟 커뮤니티데이',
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
    label: '🔦 스포트라이트',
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

// 100% 한국판 기준 핵심 공식 일정 데이터
export const CURATED_KO_EVENTS: PogoCalendarEvent[] = [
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
];

// Clean out legacy English v1 cache and use Korean-translated v2 cache
const LIVE_KO_CACHE_KEY = 'pogo_judge_live_ko_events_v2';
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
  // Longer names first so "Mr. Mime" / "Tapu Koko" match before shorter substrings
  entries.sort((a, b) => b.enLower.length - a.enLower.length);
  return entries;
})();

function findKoreanSpeciesInEnglishTitle(rawTitle: string): { ko: string; id: string } | undefined {
  const lower = rawTitle.toLowerCase();
  for (const item of EN_TO_KO_SPECIES) {
    const escaped = item.enLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const reg = new RegExp(`\\b${escaped}\\b`, 'i');
    if (reg.test(lower)) {
      return { ko: item.ko, id: item.id };
    }
  }
  return undefined;
}

/**
 * Converts a live English ScrapedDuck event into 100% natural Korean!
 * Returns null for season-long background banners, GBL league rotations, or untranslatable English titles
 * so ZERO raw English strings clutter the Korean calendar.
 */
function translateScrapedEventToKorean(item: {
  eventID?: string;
  name?: string;
  eventType?: string;
  start?: string;
  end?: string;
  link?: string;
}): PogoCalendarEvent | null {
  if (!item.name || !item.start || !item.end) return null;
  const startDate = String(item.start).slice(0, 10);
  const endDate = String(item.end).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
    return null;
  }

  // Skip long multi-week season banners & GBL rotation spam that clutter every day cell
  const daySpan =
    (new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 3600 * 24);
  const rawType = (item.eventType || '').toLowerCase();
  if (daySpan > 10 || rawType.includes('season') || rawType.includes('go-battle-league')) {
    return null;
  }

  const rawName = item.name.trim();
  if (/unannounced/i.test(rawName)) {
    return null; // Already covered by our Korean standing weekly routines!
  }

  const matchedPoke = findKoreanSpeciesInEnglishTitle(rawName);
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
  const pokeKo = matchedPoke ? `${regionPrefix}${matchedPoke.ko}` : '';

  let koTitle = '';
  let koSummary = '';
  let category: PogoEventCategory = 'special';

  if (/community day classic/i.test(rawName) && pokeKo) {
    category = 'community';
    koTitle = `🌟 복각 커뮤니티 데이: ${pokeKo}`;
    koSummary = `${pokeKo} 야생 대량발생 및 진화 시 레거시 특별 기술 습득 찬스!`;
  } else if (/community day/i.test(rawName)) {
    category = 'community';
    koTitle = pokeKo ? `🌟 커뮤니티 데이: ${pokeKo}` : '🌟 포켓몬GO 커뮤니티 데이';
    koSummary = pokeKo
      ? `${pokeKo} 대량발생 및 색이 다른 포켓몬 등장 확률 상승 이벤트입니다.`
      : '이달의 커뮤니티 데이 대량발생 이벤트입니다.';
  } else if (/spotlight hour/i.test(rawName) && pokeKo) {
    category = 'spotlight';
    koTitle = `스포트라이트 아워: ${pokeKo}`;
    koSummary = `화요일 저녁 6시~7시 ${pokeKo} 대량발생 및 스페셜 보너스 2배!`;
  } else if (/max monday/i.test(rawName) && pokeKo) {
    category = 'dynamax';
    koTitle = `맥스 월요일: 다이맥스 ${pokeKo}`;
    koSummary = `파워스팟 맥스배틀에 다이맥스 ${pokeKo} 집중 등장!`;
  } else if (/gigantamax/i.test(rawName) && pokeKo) {
    category = 'dynamax';
    koTitle = `거다이맥스 맥스배틀: 거다이맥스 ${pokeKo}`;
    koSummary = `파워스팟에서 거다이맥스 ${pokeKo} 배틀이 진행됩니다!`;
  } else if ((/dynamax/i.test(rawName) || rawType.includes('max')) && pokeKo) {
    category = 'dynamax';
    koTitle = `다이맥스 맥스배틀: ${pokeKo}`;
    koSummary = `파워스팟 맥스배틀에 다이맥스 ${pokeKo} 등장!`;
  } else if (/raid hour/i.test(rawName) && pokeKo) {
    category = 'raid';
    koTitle = `전설 레이드 아워: ${pokeKo}`;
    koSummary = `수요일 저녁 6시~7시 전국 체육관에 ${pokeKo} 일제 등장!`;
  } else if (/mega\s+/i.test(rawName) && pokeKo) {
    category = 'raid';
    koTitle = `메가 레이드: 메가${pokeKo}`;
    koSummary = `체육관 메가 레이드에 메가${pokeKo} 보스가 등장합니다.`;
  } else if (/shadow/i.test(rawName) && /raid/i.test(rawName) && pokeKo) {
    category = 'raid';
    koTitle = `그림자 레이드: 그림자 ${pokeKo}`;
    koSummary = `체육관 그림자 레이드에 그림자 ${pokeKo} 보스가 등장합니다.`;
  } else if (/raid day/i.test(rawName)) {
    category = 'raid';
    koTitle = pokeKo ? `스페셜 레이드 데이: ${pokeKo}` : '스페셜 레이드 데이';
    koSummary = '무료 레이드패스 추가 지급 및 레이드 보스 집중 등장 이벤트입니다.';
  } else if ((/5-star/i.test(rawName) || /raids/i.test(rawName)) && pokeKo) {
    category = 'raid';
    koTitle = `5성 전설 레이드: ${pokeKo}`;
    koSummary = `전설 레이드 보스로 ${pokeKo}가 등장하는 기간입니다.`;
  } else if (/research day/i.test(rawName)) {
    category = 'special';
    koTitle = pokeKo ? `리서치 데이: ${pokeKo}` : '필드 리서치 데이';
    koSummary = '포켓스톱 한정 필드 리서치에서 고개체·이로치 확률이 대폭 상승합니다.';
  } else if (/hatch day/i.test(rawName)) {
    category = 'special';
    koTitle = pokeKo ? `🥚 알 부화 데이: ${pokeKo}` : '🥚 스페셜 알 부화 데이';
    koSummary = '2km 알 부화 확률 및 색이 다른 포켓몬 부화 확률 상승 이벤트입니다.';
  } else {
    // Reject untranslated generic English event titles so the calendar stays 100% clean Korean!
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
    featuredPokemonIds: matchedPoke ? [matchedPoke.id] : undefined,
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

export function buildMonthEvents(
  year: number,
  monthZeroBased: number,
  liveKoEvents: PogoCalendarEvent[],
  customEvents: PogoCalendarEvent[]
): PogoCalendarEvent[] {
  const merged: PogoCalendarEvent[] = [...CURATED_KO_EVENTS];

  // Add Korean-translated live events only if not duplicating curated date + category
  for (const lv of liveKoEvents) {
    const isDup = merged.some(
      (m) => m.category === lv.category && m.startDate === lv.startDate
    );
    if (!isDup) merged.push(lv);
  }

  merged.push(...customEvents);

  const daysInMonth = new Date(year, monthZeroBased + 1, 0).getDate();
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(year, monthZeroBased, d);
    const ymd = formatYmd(dt);
    const dow = dt.getDay();

    if (dow === 1) {
      const hasMax = merged.some(
        (e) => e.category === 'dynamax' && isDateInRange(ymd, e.startDate, e.endDate)
      );
      if (!hasMax) {
        merged.push({
          id: `routine-max-${ymd}`,
          title: '맥스 월요일 (다이맥스 아워)',
          category: 'dynamax',
          startDate: ymd,
          endDate: ymd,
          timeLabel: '18:00 ~ 19:00',
          summary: '매주 월요일 저녁 6시! 주변 파워스팟에 이달의 다이맥스 포켓몬이 일제히 등장합니다.',
        });
      }
    } else if (dow === 2) {
      const hasSpot = merged.some(
        (e) => e.category === 'spotlight' && isDateInRange(ymd, e.startDate, e.endDate)
      );
      if (!hasSpot) {
        merged.push({
          id: `routine-spot-${ymd}`,
          title: '화요 스포트라이트 아워',
          category: 'spotlight',
          startDate: ymd,
          endDate: ymd,
          timeLabel: '18:00 ~ 19:00',
          summary:
            '매주 화요일 저녁 6시! 주인공 포켓몬 대량발생 및 별의모래·경험치·사탕 2배 보너스 시간입니다.',
          kidTip: '박사님께 보낼 포켓몬을 모아뒀다가 사탕 2배 스포트라이트 화요일에 한꺼번에 보내면 사탕이 2배!',
        });
      }
    } else if (dow === 3) {
      const hasRaid = merged.some(
        (e) => e.category === 'raid' && e.startDate === ymd && e.endDate === ymd
      );
      if (!hasRaid) {
        merged.push({
          id: `routine-raid-${ymd}`,
          title: '수요 전설 레이드 아워',
          category: 'raid',
          startDate: ymd,
          endDate: ymd,
          timeLabel: '18:00 ~ 19:00',
          summary: '매주 수요일 저녁 6시! 체육관마다 5성 전설 레이드 알이 동시에 부화해 사람이 많이 모입니다.',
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
    // Purge old v1 English cache if present
    localStorage.removeItem('pogo_judge_live_events_v1');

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

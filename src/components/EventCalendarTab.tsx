import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { PokemonSpecies } from '../types/pokemon';
import { getPokemonById } from '../data';
import { MaxFormState } from '../utils/dynamaxMeta';
import {
  buildMonthEvents,
  EVENT_CATEGORY_META,
  fetchLiveScrapedDuckEvents,
  formatYmd,
  isDateInRange,
  loadCustomEvents,
  PogoCalendarEvent,
  PogoEventCategory,
  saveCustomEvents,
} from '../utils/eventCalendar';
import { Digest } from '../shared/digest';
import { StarRow } from './AlertModal';
import { PokemonAvatar } from './PokemonAvatar';

interface EventCalendarTabProps {
  digest: Digest | null;
  onOpenAlerts: () => void;
  onOpenPokemonInJudge: (species: PokemonSpecies, mode: MaxFormState) => void;
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export const EventCalendarTab: React.FC<EventCalendarTabProps> = ({
  digest,
  onOpenAlerts,
  onOpenPokemonInJudge,
}) => {
  const today = useMemo(() => new Date(), []);
  const todayYmd = useMemo(() => formatYmd(today), [today]);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth()); // 0..11
  const [selectedDate, setSelectedDate] = useState<string>(todayYmd);
  const [categoryFilter, setCategoryFilter] = useState<'all' | PogoEventCategory>('all');

  const [liveEvents, setLiveEvents] = useState<PogoCalendarEvent[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [customEvents, setCustomEvents] = useState<PogoCalendarEvent[]>(() => loadCustomEvents());

  const [addingCustom, setAddingCustom] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customTime, setCustomTime] = useState('14:00 ~ 17:00');
  const [customMemo, setCustomMemo] = useState('');

  useEffect(() => {
    let mounted = true;
    fetchLiveScrapedDuckEvents(false).then((items) => {
      if (mounted && items.length > 0) setLiveEvents(items);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const handleManualSync = async () => {
    setSyncing(true);
    const items = await fetchLiveScrapedDuckEvents(true);
    if (items.length > 0) setLiveEvents(items);
    setSyncing(false);
  };

  const handleAddCustomEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    const nextItem: PogoCalendarEvent = {
      id: `custom-${Date.now()}`,
      title: customTitle.trim(),
      category: 'custom',
      startDate: selectedDate,
      endDate: selectedDate,
      timeLabel: customTime.trim() || undefined,
      summary: customMemo.trim() || '가족 포켓몬GO 일정 메모',
      isCustom: true,
    };
    const updated = [...customEvents, nextItem];
    setCustomEvents(updated);
    saveCustomEvents(updated);
    setCustomTitle('');
    setCustomMemo('');
    setAddingCustom(false);
  };

  const handleDeleteCustom = (id: string) => {
    const updated = customEvents.filter((c) => c.id !== id);
    setCustomEvents(updated);
    saveCustomEvents(updated);
  };

  const monthEvents = useMemo(() => {
    const all = buildMonthEvents(viewYear, viewMonth, liveEvents, customEvents);
    if (categoryFilter === 'all') return all;
    return all.filter((ev) => ev.category === categoryFilter);
  }, [viewYear, viewMonth, liveEvents, customEvents, categoryFilter]);

  // Build calendar cells for current viewYear / viewMonth
  const calendarCells = useMemo(() => {
    const firstDayDow = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: { ymd: string | null; dayNum: number | null; dow: number }[] = [];

    for (let i = 0; i < firstDayDow; i++) {
      cells.push({ ymd: null, dayNum: null, dow: i });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(viewYear, viewMonth, d);
      cells.push({ ymd: formatYmd(dt), dayNum: d, dow: dt.getDay() });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ ymd: null, dayNum: null, dow: cells.length % 7 });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const selectedDayEvents = useMemo(() => {
    const priorityOrder: Record<PogoEventCategory, number> = {
      custom: 0,
      community: 1,
      dynamax: 2,
      raid: 3,
      spotlight: 4,
      special: 5,
    };
    return monthEvents
      .filter((ev) => isDateInRange(selectedDate, ev.startDate, ev.endDate))
      .sort((a, b) => priorityOrder[a.category] - priorityOrder[b.category]);
  }, [monthEvents, selectedDate]);

  // Upcoming major highlights from today onwards
  const upcomingHighlights = useMemo(() => {
    return monthEvents
      .filter(
        (ev) =>
          ev.endDate >= todayYmd &&
          (ev.category === 'community' ||
            (ev.category === 'dynamax' && !ev.id.startsWith('routine-')) ||
            (ev.category === 'raid' && !ev.id.startsWith('routine-')) ||
            ev.category === 'custom')
      )
      .sort((a, b) => a.startDate.localeCompare(b.startDate))
      .slice(0, 4);
  }, [monthEvents, todayYmd]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    setSelectedDate(todayYmd);
  };

  return (
    <div className="space-y-5">
      {/* 1. HEADER & UPCOMING D-DAY BANNER */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-indigo-600" />
              포켓몬GO 이벤트 달력 &amp; 주간 루틴
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              커뮤니티 데이 · 맥스 월요일(다이맥스) · 전설 레이드 아워 일정을 달력으로 한눈에 확인하고 가족 약속도 적어두세요!
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleManualSync}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin text-indigo-600' : ''}`} />
              <span>최신 한글 일정 새로고침</span>
            </button>
            <button
              type="button"
              onClick={() => setAddingCustom(true)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>내 약속 추가</span>
            </button>
          </div>
        </div>

        {/* Upcoming Major Events Strip */}
        {upcomingHighlights.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
            {upcomingHighlights.map((ev) => {
              const catMeta = EVENT_CATEGORY_META[ev.category];
              const isOngoing = isDateInRange(todayYmd, ev.startDate, ev.endDate);
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => {
                    const [yy, mm] = ev.startDate.split('-').map(Number);
                    setViewYear(yy);
                    setViewMonth(mm - 1);
                    setSelectedDate(ev.startDate >= todayYmd ? ev.startDate : todayYmd);
                  }}
                  className="text-left rounded-xl bg-slate-50 hover:bg-indigo-50/60 border border-slate-200/90 hover:border-indigo-300 p-3 transition cursor-pointer space-y-1"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${catMeta.badgeCls}`}>
                      {catMeta.label}
                    </span>
                    <span
                      className={`text-[10px] font-black px-1.5 py-0.5 rounded ${
                        isOngoing
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-indigo-100 text-indigo-700'
                      }`}
                    >
                      {isOngoing ? '오늘 진행중!' : ev.startDate.slice(5).replace('-', '/')}
                    </span>
                  </div>
                  <div className="font-extrabold text-xs text-slate-900 truncate">{ev.title}</div>
                  {ev.timeLabel && (
                    <div className="text-[11px] text-slate-400 truncate">{ev.timeLabel}</div>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Category Filter Pills */}
        <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-3 py-1 rounded-full text-xs font-extrabold transition cursor-pointer ${
              categoryFilter === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            전체 보기
          </button>
          {(Object.keys(EVENT_CATEGORY_META) as PogoEventCategory[]).map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1 rounded-full text-xs font-extrabold transition cursor-pointer ${
                  active
                    ? EVENT_CATEGORY_META[cat].badgeCls
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {EVENT_CATEGORY_META[cat].label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. CALENDAR GRID + SELECTED DAY DETAIL */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Monthly Calendar Grid (8 cols) */}
        <div className="lg:col-span-8 rounded-3xl bg-white border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4">
          {/* Month Navigator */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goPrevMonth}
                className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <h3 className="text-lg sm:text-xl font-black text-slate-900 min-w-[120px] text-center">
                {viewYear}년 {viewMonth + 1}월
              </h3>
              <button
                type="button"
                onClick={goNextMonth}
                className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={goToday}
              className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-extrabold transition cursor-pointer"
            >
              오늘 ({today.getMonth() + 1}/{today.getDate()})
            </button>
          </div>

          {/* Weekday Header */}
          <div className="grid grid-cols-7 gap-1 text-center border-b border-slate-100 pb-2">
            {WEEKDAYS.map((wd, idx) => (
              <div
                key={wd}
                className={`text-xs font-extrabold ${
                  idx === 0 ? 'text-rose-500' : idx === 6 ? 'text-sky-600' : 'text-slate-500'
                }`}
              >
                {wd}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {calendarCells.map((cell, idx) => {
              if (!cell.ymd || !cell.dayNum) {
                return (
                  <div
                    key={`empty-${idx}`}
                    className="min-h-[76px] sm:min-h-[96px] rounded-xl bg-slate-50/40"
                  />
                );
              }

              const isToday = cell.ymd === todayYmd;
              const isSelected = cell.ymd === selectedDate;
              const dayEvents = monthEvents.filter((ev) =>
                isDateInRange(cell.ymd!, ev.startDate, ev.endDate)
              );

              return (
                <button
                  key={cell.ymd}
                  type="button"
                  onClick={() => setSelectedDate(cell.ymd!)}
                  className={`min-h-[76px] sm:min-h-[96px] rounded-xl p-1.5 text-left flex flex-col justify-between border transition cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-50/70 border-indigo-500 ring-2 ring-indigo-500/25'
                      : isToday
                      ? 'bg-amber-50/50 border-amber-300'
                      : 'bg-white border-slate-200/70 hover:border-indigo-300 hover:bg-slate-50/60'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between w-full">
                    <span
                      className={`text-xs font-black w-6 h-6 shrink-0 rounded-full flex items-center justify-center ${
                        isToday
                          ? 'bg-indigo-600 text-white'
                          : cell.dow === 0
                          ? 'text-rose-500'
                          : cell.dow === 6
                          ? 'text-sky-600'
                          : 'text-slate-700'
                      }`}
                    >
                      {cell.dayNum}
                    </span>
                    {digest?.date === cell.ymd && digest.today.stars.length > 0 && (
                      <span className="text-[10px] font-black text-amber-700">
                        ⭐{digest.today.stars.length}
                      </span>
                    )}
                    {dayEvents.length > 3 && (
                      <span className="text-[10px] font-bold text-slate-400">
                        +{dayEvents.length - 3}
                      </span>
                    )}
                  </div>

                  {/* Event Badges inside Cell */}
                  <div className="space-y-0.5 w-full mt-1 overflow-hidden">
                    {dayEvents.slice(0, 3).map((ev) => {
                      const cMeta = EVENT_CATEGORY_META[ev.category];
                      return (
                        <div
                          key={`${cell.ymd}-${ev.id}`}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold truncate border ${cMeta.pillCls}`}
                        >
                          {ev.title.replace(/^🌟\s*|^❄️\s*|^🥚\s*/, '')}
                        </div>
                      );
                    })}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Date Detail Panel (4 cols) */}
        <div className="lg:col-span-4 rounded-3xl bg-white border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4 lg:sticky lg:top-20">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <span className="text-xs font-bold text-indigo-600">선택한 날짜 일정</span>
              <h3 className="text-lg font-black text-slate-900">{selectedDate}</h3>
            </div>
            <button
              type="button"
              onClick={() => setAddingCustom((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-extrabold transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              약속 추가
            </button>
          </div>

          {/* Inline Custom Event Form */}
          {addingCustom && (
            <form
              onSubmit={handleAddCustomEvent}
              className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-3.5 space-y-2.5"
            >
              <div className="text-xs font-extrabold text-emerald-900">
                📌 {selectedDate} 내 포고 약속 추가
              </div>
              <input
                type="text"
                required
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="예: 아빠랑 오후 2시 커뮤데이 산책!"
                className="w-full px-3 py-2 rounded-xl bg-white border border-emerald-200 text-xs font-bold outline-none focus:border-emerald-500"
              />
              <input
                type="text"
                value={customTime}
                onChange={(e) => setCustomTime(e.target.value)}
                placeholder="시간 (예: 14:00 ~ 17:00)"
                className="w-full px-3 py-2 rounded-xl bg-white border border-emerald-200 text-xs outline-none focus:border-emerald-500"
              />
              <input
                type="text"
                value={customMemo}
                onChange={(e) => setCustomMemo(e.target.value)}
                placeholder="메모 (예: 하이퍼볼 100개 미리 모으기)"
                className="w-full px-3 py-2 rounded-xl bg-white border border-emerald-200 text-xs outline-none focus:border-emerald-500"
              />
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setAddingCustom(false)}
                  className="px-3 py-1.5 rounded-lg bg-white text-slate-600 text-xs font-bold"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-extrabold"
                >
                  등록하기
                </button>
              </div>
            </form>
          )}

          {/* 오늘 나오는 관심 포켓몬 */}
          {digest?.date === selectedDate && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-amber-800">
                  오늘 나오는 관심 포켓몬 {digest.today.stars.length}마리
                </span>
                <button
                  type="button"
                  onClick={onOpenAlerts}
                  className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
                >
                  고르기
                </button>
              </div>
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {digest.today.stars.map((a) => (
                  <StarRow key={a.key} item={a} onOpen={onOpenPokemonInJudge} />
                ))}
              </div>
            </div>
          )}

          {/* Event Cards on Selected Date */}
          {selectedDayEvents.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              이 날짜에 등록된 특별 일정이 없어요. 위 &lsquo;약속 추가&rsquo; 버튼으로 가족 포고 일정을 적어보세요!
            </div>
          ) : (
            <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
              {selectedDayEvents.map((ev) => {
                const cMeta = EVENT_CATEGORY_META[ev.category];
                return (
                  <div
                    key={ev.id}
                    className="rounded-2xl bg-slate-50 border border-slate-200/90 p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${cMeta.badgeCls}`}>
                        {cMeta.label}
                      </span>
                      {ev.isCustom && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCustom(ev.id)}
                          className="text-slate-400 hover:text-rose-600 p-1"
                          title="약속 삭제"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="font-black text-sm text-slate-900">{ev.title}</div>

                    {ev.timeLabel && (
                      <div className="flex items-center gap-1 text-xs font-bold text-indigo-600">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{ev.timeLabel}</span>
                      </div>
                    )}

                    <p className="text-xs text-slate-600 leading-relaxed">{ev.summary}</p>

                    {ev.kidTip && (
                      <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-900 font-semibold flex items-start gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                        <span>{ev.kidTip}</span>
                      </div>
                    )}

                    {/* Featured Pokemon Quick Jump */}
                    {ev.featuredPokemonIds && ev.featuredPokemonIds.length > 0 && (
                      <div className="pt-1.5 border-t border-slate-200/70 space-y-1.5">
                        <span className="text-[11px] font-bold text-slate-500">
                          🎯 주요 등장 포켓몬 (클릭 시 판독기 이동):
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {ev.featuredPokemonIds.map((pid) => {
                            const sp = getPokemonById(pid);
                            if (!sp) return null;
                            const targetMode: MaxFormState =
                              ev.category === 'dynamax'
                                ? 'dynamax'
                                : ev.title.includes('그림자')
                                ? 'shadow'
                                : 'none';
                            return (
                              <button
                                key={pid}
                                type="button"
                                onClick={() => onOpenPokemonInJudge(sp, targetMode)}
                                className="inline-flex items-center gap-1.5 px-2 py-1 rounded-xl bg-white hover:bg-indigo-50 border border-slate-200 text-xs font-bold text-slate-800 transition cursor-pointer"
                              >
                                <PokemonAvatar
                                  species={sp}
                                  size="sm"
                                  isShadow={targetMode === 'shadow'}
                                  maxForm={targetMode}
                                />
                                <span>{sp.nameKo}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {ev.externalLink && (
                      <a
                        href={ev.externalLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:underline pt-1"
                      >
                        <span>상세 정보 보기</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CloudSun,
  Crown,
  Flame,
  Search,
  Shield,
  Sparkles,
  Swords,
  Target,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { PokemonSpecies } from '../types/pokemon';
import { getPokemonById, searchPokemon, TYPE_STYLE_MAP } from '../data';
import { buildRaidBossBriefing, CounterRecommendation } from '../utils/raidCounterEngine';
import { TYPE_EMOJI } from '../utils/typeChart';
import { PokemonAvatar } from './PokemonAvatar';

interface RaidCounterTabProps {
  onOpenInJudge: (species: PokemonSpecies, defaultCp?: number) => void;
}

const POPULAR_BOSS_IDS = [
  'rayquaza',
  'mewtwo',
  'kyogre',
  'groudon',
  'dialga_origin',
  'palkia_origin',
  'giratina_origin',
  'lugia',
  'ho_oh',
  'reshiram',
  'zekrom',
  'heatran',
  'landorus_therian',
  'zacian_crowned_sword',
  'yveltal',
  'xerneas',
  'tyranitar',
  'gyarados',
];

const CounterCard: React.FC<{
  item: CounterRecommendation;
  rank: number;
  onSelect: (sp: PokemonSpecies) => void;
}> = ({ item, rank, onSelect }) => {
  const { species, multiplier, recommendedFast, recommendedCharged, includeMegaBadge } = item;

  return (
    <button
      type="button"
      onClick={() => onSelect(species)}
      className="group text-left rounded-2xl bg-white border border-slate-200 hover:border-indigo-400 hover:shadow-md p-3.5 transition flex items-start gap-3 cursor-pointer"
    >
      <div className="relative">
        <PokemonAvatar species={species} size="md" />
        <span
          className={`absolute -top-1.5 -left-1.5 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black shadow-xs ${
            rank === 1
              ? 'bg-amber-500 text-white'
              : rank <= 3
              ? 'bg-indigo-600 text-white'
              : 'bg-slate-700 text-white'
          }`}
        >
          {rank}
        </span>
      </div>

      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-center justify-between gap-1">
          <div className="flex items-center gap-1 min-w-0">
            <span className="font-extrabold text-sm text-slate-900 truncate group-hover:text-indigo-700">
              {species.nameKo}
            </span>
            {includeMegaBadge && (
              <span className="px-1.5 py-0.2 rounded bg-fuchsia-100 text-fuchsia-700 text-[10px] font-extrabold shrink-0">
                메가추천
              </span>
            )}
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
              multiplier === 2.56
                ? 'bg-rose-600 text-white'
                : 'bg-amber-100 text-amber-800 border border-amber-300'
            }`}
          >
            {multiplier}배 타점!
          </span>
        </div>

        {/* Recommended Moves for THIS Boss */}
        <div className="space-y-1 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold text-slate-400 w-9 shrink-0">노말</span>
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${TYPE_STYLE_MAP[recommendedFast.type].badgeBg}`}
            />
            <span className="font-bold text-slate-700 truncate">
              {recommendedFast.name}
              {recommendedFast.isLegacy ? '*' : ''}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold text-slate-400 w-9 shrink-0">스페셜</span>
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${TYPE_STYLE_MAP[recommendedCharged.type].badgeBg}`}
            />
            <span className="font-extrabold text-indigo-700 truncate">
              {recommendedCharged.name}
              {recommendedCharged.isLegacy ? '*' : ''}
            </span>
          </div>
        </div>
      </div>
    </button>
  );
};

export const RaidCounterTab: React.FC<RaidCounterTabProps> = ({ onOpenInJudge }) => {
  const defaultBoss = getPokemonById('rayquaza')!;
  const [boss, setBoss] = useState<PokemonSpecies>(defaultBoss);
  const [query, setQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  const searchResults = searchPokemon(query, 18);
  const briefing = useMemo(() => buildRaidBossBriefing(boss), [boss]);

  return (
    <div className="space-y-5">
      {/* 1. BOSS SELECTOR CARD */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-xs space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Swords className="w-5 h-5 text-rose-600" />
              레이드 보스 공략 &amp; 추천 카운터 도우미
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              체육관에 뜬 레이드 보스를 고르면 <strong>약점 · 100%(백) 포획 CP · 꺼내야 할 카운터 포켓몬</strong>을 바로 알려줘요!
            </p>
          </div>
        </div>

        {/* Search Input */}
        <div ref={searchRef} className="relative max-w-xl">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
          <input
            type="text"
            value={query}
            onFocus={() => setDropdownOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setDropdownOpen(true);
            }}
            placeholder={`레이드 보스 검색 (현재: ${boss.nameKo} — 한글·초성 예: ㄹㅋㅈ, ㅁㅊ)`}
            className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-indigo-500 outline-none text-sm font-medium text-slate-800"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {dropdownOpen && query.trim().length > 0 && (
            <div className="absolute z-30 mt-1.5 w-full max-h-64 overflow-y-auto rounded-xl bg-white border border-slate-200 shadow-xl divide-y divide-slate-100">
              {searchResults.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => {
                    setBoss(sp);
                    setQuery('');
                    setDropdownOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 hover:bg-indigo-50/70 text-left transition cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <PokemonAvatar species={sp} size="sm" />
                    <span className="font-bold text-sm text-slate-800">{sp.nameKo}</span>
                    <span className="text-xs text-slate-400">#{sp.dex}</span>
                  </div>
                  <div className="flex gap-1">
                    {sp.types.map((t) => (
                      <span
                        key={t}
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold text-white ${TYPE_STYLE_MAP[t].badgeBg}`}
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Popular Raid Boss Quick Pills */}
        <div className="flex items-center gap-1.5 flex-wrap pt-1">
          <span className="text-[11px] font-bold text-slate-400 mr-1">인기 전설·메가 보스:</span>
          {POPULAR_BOSS_IDS.map((id) => {
            const sp = getPokemonById(id);
            if (!sp) return null;
            const active = boss.id === sp.id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setBoss(sp);
                  setDropdownOpen(false);
                }}
                className={`px-2.5 py-1 rounded-full text-xs font-bold transition cursor-pointer border ${
                  active
                    ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {sp.nameKo}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. BOSS BRIEFING HERO BANNER (약점 + 100% 백 CP 치트키!) */}
      <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-5 sm:p-6 shadow-lg space-y-5">
        <div className="flex flex-col md:flex-row items-center md:items-start justify-between gap-5">
          {/* Left: Boss Identity & Weaknesses */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left">
            <PokemonAvatar species={boss} size="lg" />
            <div className="space-y-2.5">
              <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                <h3 className="text-2xl sm:text-3xl font-black tracking-tight">{boss.nameKo}</h3>
                {boss.types.map((t) => (
                  <span
                    key={t}
                    className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold text-white ${TYPE_STYLE_MAP[t].badgeBg}`}
                  >
                    {TYPE_EMOJI[t]} {t}
                  </span>
                ))}
              </div>

              {/* Weakness Callout */}
              <div className="space-y-1.5">
                {briefing.defense.doubleWeak.length > 0 && (
                  <div className="flex items-center justify-center sm:justify-start gap-1.5 flex-wrap">
                    <span className="inline-flex items-center gap-1 text-xs font-black text-rose-300">
                      <Flame className="w-4 h-4 fill-rose-400 text-rose-400" />
                      2.56배 이중 약점 (최우선 공략!):
                    </span>
                    {briefing.defense.doubleWeak.map((t) => (
                      <span
                        key={t}
                        className={`px-3 py-1 rounded-full text-xs font-black text-white ring-2 ring-rose-400 shadow ${TYPE_STYLE_MAP[t].badgeBg}`}
                      >
                        {TYPE_EMOJI[t]} {t}
                      </span>
                    ))}
                  </div>
                )}

                {briefing.defense.weak.length > 0 && (
                  <div className="flex items-center justify-center sm:justify-start gap-1.5 flex-wrap">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-300">
                      <Zap className="w-3.5 h-3.5 fill-amber-300" />
                      1.6배 약점 속성:
                    </span>
                    {briefing.defense.weak.map((t) => (
                      <span
                        key={t}
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold text-white ${TYPE_STYLE_MAP[t].badgeBg}`}
                      >
                        {TYPE_EMOJI[t]} {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-center sm:justify-start gap-3 pt-1 text-xs text-slate-300 flex-wrap">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Users className="w-3.5 h-3.5 text-sky-400" />
                  권장 인원: {briefing.recommendedTrainers}
                </span>
                {briefing.defense.doubleResist.length + briefing.defense.resist.length > 0 && (
                  <span className="inline-flex items-center gap-1 text-slate-400">
                    <Shield className="w-3.5 h-3.5" />
                    피할 속성:{' '}
                    {[...briefing.defense.doubleResist, ...briefing.defense.resist]
                      .slice(0, 5)
                      .join(', ')}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right: 100% Hundo Catch CP Cheat-Sheet Card */}
          <div className="w-full md:w-auto md:min-w-[270px] rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-amber-300 flex items-center gap-1">
                <Target className="w-4 h-4" /> 포획 화면 100%(백) CP 치트키!
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-slate-900/70 border border-white/10 p-2.5">
                <div className="text-[11px] text-slate-400 font-semibold">일반 (Lv.20)</div>
                <div className="text-lg font-black text-white tabular-nums mt-0.5">
                  CP {briefing.cpLv20Max}
                </div>
                <div className="text-[10px] text-slate-400">
                  최소 {briefing.cpLv20Min} ~ {briefing.cpLv20Max}
                </div>
              </div>

              <div className="rounded-xl bg-slate-900/70 border border-amber-400/30 p-2.5">
                <div className="text-[11px] text-amber-300 font-bold flex items-center gap-1">
                  <CloudSun className="w-3.5 h-3.5" /> 날씨부스트 (Lv.25)
                </div>
                <div className="text-lg font-black text-amber-300 tabular-nums mt-0.5">
                  CP {briefing.cpLv25Max}
                </div>
                <div className="text-[10px] text-slate-400">
                  최소 {briefing.cpLv25Min} ~ {briefing.cpLv25Max}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onOpenInJudge(boss, briefing.cpLv20Max)}
              className="w-full py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-extrabold flex items-center justify-center gap-1 transition cursor-pointer"
            >
              <span>방금 잡은 {boss.nameKo} 개체 판독하기</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 3. TOP COUNTERS (전설·메가 포함 최강 1군) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-black text-slate-900 flex items-center gap-1.5">
            <Crown className="w-5 h-5 text-amber-500" />
            {boss.nameKo} 공략 최강 1군 카운터 TOP {briefing.topCounters.length}
          </h3>
          <span className="text-xs text-slate-400">포켓몬을 클릭하면 판독기로 이동해요</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {briefing.topCounters.map((item, idx) => (
            <CounterCard
              key={item.species.id}
              item={item}
              rank={idx + 1}
              onSelect={(sp) => onOpenInJudge(sp)}
            />
          ))}
        </div>
      </div>

      {/* 4. KIDS / BUDGET COUNTERS (전설 없어도 구하기 쉬운 추천 포켓몬!) */}
      <div className="space-y-3 pt-1">
        <div>
          <h3 className="text-base font-black text-slate-900 flex items-center gap-1.5">
            <Sparkles className="w-5 h-5 text-emerald-600" />
            전설이 없어도 OK! 구하기 쉬운 알짜 일반 카운터 추천
          </h3>
          <p className="text-xs text-slate-500">
            전설 포켓몬이 아직 부족한 아드님 가방에서도 쉽게 찾아 꺼낼 수 있는 일반 포켓몬들이에요!
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {briefing.budgetCounters.map((item, idx) => (
            <CounterCard
              key={`budget-${item.species.id}`}
              item={item}
              rank={idx + 1}
              onSelect={(sp) => onOpenInJudge(sp)}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

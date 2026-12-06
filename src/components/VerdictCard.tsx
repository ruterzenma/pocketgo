import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronRight,
  Coins,
  Orbit,
  Shield,
  Sparkles,
  Star,
  Swords,
  Zap,
} from 'lucide-react';
import {
  EvaluationReport,
  LeagueRankResult,
  MoveInfo,
  OverallVerdictLevel,
  PokemonSpecies,
  PokemonType,
  TierGrade,
} from '../types/pokemon';
import { TYPE_STYLE_MAP } from '../data';
import { evaluateMaxBattle, MaxFormState } from '../utils/dynamaxMeta';
import { getDefenseProfile, TYPE_EMOJI } from '../utils/typeChart';
import { PokemonAvatar } from './PokemonAvatar';
import { PowerUpCostCard } from './PowerUpCostCard';

interface VerdictCardProps {
  report: EvaluationReport;
  overrideTargetId: string | null;
  onSelectTargetSpecies: (id: string | null) => void;
  onOpenTypeChart: (types: PokemonType[]) => void;
  onChangeMaxForm: (next: MaxFormState) => void;
}

const VERDICT_THEME: Record<
  OverallVerdictLevel,
  {
    wrapperBg: string;
    border: string;
    pillBg: string;
    pillText: string;
    accentText: string;
  }
> = {
  JACKPOT: {
    wrapperBg: 'bg-gradient-to-br from-amber-50 via-yellow-50/80 to-emerald-50',
    border: 'border-amber-300 ring-2 ring-amber-300/40',
    pillBg: 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm',
    pillText: 'text-amber-950',
    accentText: 'text-amber-800',
  },
  KEEP_MAIN: {
    wrapperBg: 'bg-gradient-to-br from-emerald-50 via-teal-50/60 to-white',
    border: 'border-emerald-300',
    pillBg: 'bg-emerald-600 text-white shadow-xs',
    pillText: 'text-emerald-950',
    accentText: 'text-emerald-800',
  },
  KEEP_SUB: {
    wrapperBg: 'bg-gradient-to-br from-sky-50 via-indigo-50/40 to-white',
    border: 'border-sky-300',
    pillBg: 'bg-sky-600 text-white',
    pillText: 'text-sky-950',
    accentText: 'text-sky-800',
  },
  TROPHY: {
    wrapperBg: 'bg-gradient-to-br from-fuchsia-50 via-rose-50/50 to-white',
    border: 'border-fuchsia-300',
    pillBg: 'bg-fuchsia-600 text-white',
    pillText: 'text-fuchsia-950',
    accentText: 'text-fuchsia-800',
  },
  TRANSFER: {
    wrapperBg: 'bg-gradient-to-br from-slate-100 via-slate-50 to-white',
    border: 'border-slate-300',
    pillBg: 'bg-slate-600 text-white',
    pillText: 'text-slate-900',
    accentText: 'text-slate-700',
  },
};

const TIER_BADGE_STYLE: Record<TierGrade, { label: string; cls: string }> = {
  SS: { label: 'SS (0티어 패왕)', cls: 'bg-gradient-to-r from-amber-500 to-rose-500 text-white' },
  S: { label: 'S (1티어 주력)', cls: 'bg-emerald-600 text-white' },
  A: { label: 'A (1.5티어 우수)', cls: 'bg-sky-600 text-white' },
  B: { label: 'B (2티어 가성비)', cls: 'bg-indigo-500 text-white' },
  C: { label: 'C (비주류)', cls: 'bg-slate-400 text-white' },
  D: { label: 'D (실전 부적합)', cls: 'bg-slate-300 text-slate-700' },
};

const MoveBadge: React.FC<{ move: MoveInfo; roleLabel: string }> = ({ move, roleLabel }) => {
  const tStyle = TYPE_STYLE_MAP[move.type] || TYPE_STYLE_MAP['노말'];
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2">
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-[11px] font-bold text-slate-400 shrink-0">{roleLabel}</span>
        <span className="font-extrabold text-sm text-slate-800 truncate">{move.name}</span>
        {move.isLegacy && (
          <span
            title="대단한 기술머신 또는 커뮤니티데이 이벤트로만 배울 수 있는 특별한 기술이에요!"
            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300 text-[10px] font-extrabold shrink-0"
          >
            <Zap className="w-2.5 h-2.5 fill-amber-500 text-amber-600" />
            레거시
          </span>
        )}
      </div>
      <span
        className={`px-2 py-0.5 rounded-full text-[11px] font-bold text-white shrink-0 ${tStyle.badgeBg}`}
      >
        {move.type}
      </span>
    </div>
  );
};

const LeagueColumn: React.FC<{ data: LeagueRankResult; isBest: boolean }> = ({ data, isBest }) => {
  const isMetaSpecies =
    data.speciesTier === 'SS' || data.speciesTier === 'S' || data.speciesTier === 'A';
  const isGoodRank =
    data.league === 'master' ? data.rank <= 25 : data.percentile >= 94;
  const recommended = isMetaSpecies && isGoodRank;

  return (
    <div
      className={`relative rounded-2xl p-3.5 border transition flex flex-col justify-between ${
        recommended
          ? 'bg-indigo-50/60 border-indigo-400 ring-2 ring-indigo-400/30 shadow-xs'
          : isBest
          ? 'bg-white border-slate-300'
          : 'bg-slate-50/70 border-slate-200/80'
      }`}
    >
      {recommended && (
        <span className="absolute -top-2.5 right-3 px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-extrabold shadow-xs">
          ★ 배틀 추천!
        </span>
      )}

      <div>
        <div className="text-xs font-extrabold text-slate-700">{data.leagueNameKo}</div>

        {/* Species Meta Tier in this League */}
        <div className="mt-2 flex items-center justify-between gap-1">
          <span className="text-[11px] text-slate-500 font-medium">포켓몬 티어</span>
          <span
            className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
              TIER_BADGE_STYLE[data.speciesTier].cls
            }`}
          >
            {data.speciesTier}등급
          </span>
        </div>

        {/* IV Rank in this League */}
        <div className="mt-2.5 pt-2.5 border-t border-slate-200/70">
          <div className="flex items-baseline justify-between">
            <span className="text-[11px] text-slate-500 font-medium">내 개체 순위</span>
            <span
              className={`text-base font-black tabular-nums ${
                data.rank <= 50
                  ? 'text-indigo-700'
                  : data.rank <= 300
                  ? 'text-emerald-700'
                  : 'text-slate-700'
              }`}
            >
              #{data.rank.toLocaleString()}위
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px] mt-0.5">
            <span className="text-slate-400">개체 효율</span>
            <span className="font-bold text-slate-600">상위 {(100 - data.percentile + 0.1).toFixed(1)}% ({data.statProductRatio}%)</span>
          </div>
        </div>
      </div>

      <div className="mt-3 pt-2 border-t border-slate-200/60 space-y-1 text-[11px] text-slate-500">
        <div className="flex items-center justify-between">
          <span>목표 CP (Lv.{data.bestLevel})</span>
          <span className="font-bold text-slate-700">
            CP {data.bestCp}
            {data.needsXL && (
              <span className="ml-1 px-1 py-0.2 rounded bg-amber-100 text-amber-800 text-[9px] font-extrabold">
                XL필요
              </span>
            )}
          </span>
        </div>
        <div className="flex items-center justify-between text-[10px] text-slate-400">
          <span>1위 개체치 참고</span>
          <span className="font-semibold">
            {data.rank1Iv.atk}/{data.rank1Iv.def}/{data.rank1Iv.sta}
          </span>
        </div>
      </div>
    </div>
  );
};

export const VerdictCard: React.FC<VerdictCardProps> = ({
  report,
  overrideTargetId,
  onSelectTargetSpecies,
  onOpenTypeChart,
  onChangeMaxForm,
}) => {
  const {
    inputSpecies,
    targetSpecies,
    familyMembers,
    iv,
    ivPercent,
    starRating,
    isShadow,
    maxForm,
    estimatedLevel,
    effectiveRaidTier,
    raidSuitable,
    raidHeadline,
    raidDetail,
    greatLeague,
    ultraLeague,
    masterLeague,
    bestPvpLeague,
    verdictLevel,
    verdictBadge,
    verdictRoleTag,
    kidFriendlySummary,
    stardustAdvice,
  } = report;

  const theme = VERDICT_THEME[verdictLevel];
  const isHundo = starRating === 4;
  const defenseProfile = getDefenseProfile(targetSpecies.types);
  const maxEval = evaluateMaxBattle(targetSpecies, iv, maxForm);

  return (
    <div className="space-y-4">
      {/* Evolution Family Switcher (if Pokemon has evolutions) */}
      {familyMembers.length > 1 && (
        <div className="rounded-2xl bg-white border border-slate-200 p-3 shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-bold text-slate-600 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
              진화 단계별 성적 보기
              {overrideTargetId === null && inputSpecies.id !== targetSpecies.id && (
                <span className="text-[11px] font-semibold text-indigo-600">
                  (자동으로 가장 쓸모 있는 진화체를 골랐어요!)
                </span>
              )}
            </span>
            {overrideTargetId !== null && (
              <button
                type="button"
                onClick={() => onSelectTargetSpecies(null)}
                className="text-[11px] font-bold text-indigo-600 hover:underline"
              >
                자동 추천으로 복귀
              </button>
            )}
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {familyMembers.map((member: PokemonSpecies, idx: number) => {
              const isCurrent = member.id === targetSpecies.id;
              return (
                <React.Fragment key={member.id}>
                  {idx > 0 && member.stage > familyMembers[idx - 1].stage && (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectTargetSpecies(member.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      isCurrent
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span>{member.nameKo}</span>
                    {member.id === inputSpecies.id && (
                      <span
                        className={`text-[10px] px-1 rounded ${
                          isCurrent ? 'bg-indigo-500 text-indigo-100' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        잡은 포켓몬
                      </span>
                    )}
                  </button>
                </React.Fragment>
              );
            })}
          </div>
        </div>
      )}

      {/* 1. HERO OVERALL VERDICT CARD */}
      <div className={`rounded-3xl border p-5 sm:p-6 shadow-sm transition-all ${theme.wrapperBg} ${theme.border}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <span className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm sm:text-base font-black ${theme.pillBg}`}>
            {verdictBadge}
          </span>
          <span className="px-3 py-1 rounded-full bg-white/90 border border-slate-200/80 text-xs font-extrabold text-slate-700 shadow-2xs">
            용도 판정: {verdictRoleTag}
          </span>
        </div>

        {/* Main Identity Row */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-5">
          <PokemonAvatar species={targetSpecies} isShadow={isShadow} maxForm={maxForm} size="lg" />

          <div className="flex-1 text-center sm:text-left space-y-2.5 min-w-0">
            <div>
              {inputSpecies.id !== targetSpecies.id && (
                <div className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 bg-indigo-100/80 px-2.5 py-0.5 rounded-full mb-1">
                  <span>{inputSpecies.nameKo}</span>
                  <ArrowRight className="w-3 h-3" />
                  <span>{targetSpecies.nameKo} 진화 시 기준</span>
                </div>
              )}

              <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {isShadow
                    ? `그림자 ${targetSpecies.nameKo}`
                    : maxForm === 'gigantamax'
                    ? `거다이맥스 ${targetSpecies.nameKo}`
                    : maxForm === 'dynamax'
                    ? `다이맥스 ${targetSpecies.nameKo}`
                    : targetSpecies.nameKo}
                </h2>
                {targetSpecies.hasMega && !isShadow && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-fuchsia-600 to-indigo-600 text-white text-xs font-extrabold shadow-xs">
                    <Sparkles className="w-3 h-3" />
                    {targetSpecies.megaNameKo || '메가진화'} 가능
                  </span>
                )}
              </div>

              {/* Types + IV Pill + Estimated Level */}
              <div className="flex items-center justify-center sm:justify-start gap-1.5 flex-wrap mt-1.5">
                {targetSpecies.types.map((t) => (
                  <span
                    key={t}
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold text-white ${TYPE_STYLE_MAP[t].badgeBg}`}
                  >
                    {t}
                  </span>
                ))}
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold border ${
                    isHundo
                      ? 'bg-rose-100 border-rose-300 text-rose-700'
                      : 'bg-white/90 border-slate-200 text-slate-800'
                  }`}
                >
                  <Star
                    className={`w-3.5 h-3.5 ${
                      isHundo ? 'fill-rose-500 text-rose-500' : 'fill-amber-400 text-amber-500'
                    }`}
                  />
                  개체치 {iv.atk}/{iv.def}/{iv.sta} ({ivPercent}%)
                </span>
                {estimatedLevel && (
                  <span className="px-2.5 py-0.5 rounded-full bg-white/90 border border-slate-200 text-xs font-bold text-slate-600">
                    현재 약 Lv.{estimatedLevel}
                  </span>
                )}
              </div>
            </div>

            {/* Kid-Friendly Direct Explanation */}
            <p className={`text-sm sm:text-base font-bold leading-relaxed ${theme.pillText}`}>
              {kidFriendlySummary}
            </p>

            {/* Defensive Weaknesses Quick Row */}
            <div className="flex items-center justify-center sm:justify-start gap-1.5 flex-wrap pt-0.5">
              <span className="text-xs font-extrabold text-slate-600">주의할 약점:</span>
              {defenseProfile.doubleWeak.map((wt) => (
                <button
                  key={wt}
                  type="button"
                  onClick={() => onOpenTypeChart(targetSpecies.types)}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-black text-white ring-2 ring-rose-400 cursor-pointer ${TYPE_STYLE_MAP[wt].badgeBg}`}
                >
                  {TYPE_EMOJI[wt]} {wt} 2.56배!
                </button>
              ))}
              {defenseProfile.weak.map((wt) => (
                <button
                  key={wt}
                  type="button"
                  onClick={() => onOpenTypeChart(targetSpecies.types)}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold text-white opacity-95 hover:opacity-100 cursor-pointer ${TYPE_STYLE_MAP[wt].badgeBg}`}
                >
                  {TYPE_EMOJI[wt]} {wt}
                </button>
              ))}
            </div>

            {/* Stardust & Shadow Advice Box */}
            <div className="rounded-2xl bg-white/85 border border-slate-200/80 p-3 text-left flex items-start gap-2.5">
              {isShadow && (effectiveRaidTier === 'SS' || effectiveRaidTier === 'S') ? (
                <AlertTriangle className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
              ) : (
                <Coins className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              )}
              <div className="text-xs sm:text-sm text-slate-700">
                <span className="font-extrabold text-slate-900 mr-1">별의모래 · 육성 팁:</span>
                <span className="font-medium">{stardustAdvice}</span>
                {targetSpecies.summaryTip && (
                  <p className="mt-1 text-xs text-indigo-700 font-semibold">
                    💡 {targetSpecies.summaryTip}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. RAID vs BATTLE SUITABILITY BREAKDOWN */}
      <div className="grid grid-cols-1 gap-4">
        {/* Raid Card */}
        <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center">
                <Swords className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">레이드 · 체육관 판정</h3>
                <p className="text-[11px] text-slate-400">전설 레이드 보스 공략 및 체육관 공격 성능</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`px-2.5 py-1 rounded-lg text-xs font-extrabold ${
                  TIER_BADGE_STYLE[effectiveRaidTier].cls
                }`}
              >
                레이드 {TIER_BADGE_STYLE[effectiveRaidTier].label}
              </span>
              {raidSuitable ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-extrabold">
                  <CheckCircle2 className="w-3.5 h-3.5" /> 레이드 추천!
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-500 text-xs font-bold">
                  레이드 주력 아님
                </span>
              )}
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5">
            <div className="font-extrabold text-sm text-slate-800">{raidHeadline}</div>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">{raidDetail}</p>
          </div>
        </div>

        {/* Dynamax / Gigantamax Max Battle Card */}
        {maxEval.eligible && !isShadow && (
          <div className="rounded-2xl bg-gradient-to-br from-rose-50/70 via-white to-fuchsia-50/50 border border-rose-200 p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-rose-600 to-fuchsia-600 text-white flex items-center justify-center shadow-xs">
                  <Orbit className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-1.5">
                    다이맥스 · 거다이맥스 (맥스배틀) 판정
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    파워스팟 맥스배틀 전용 역할(어태커/탱커) 및 맥스 기술 육성 가이드
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`px-2.5 py-1 rounded-lg text-xs font-extrabold ${
                    TIER_BADGE_STYLE[maxEval.effectiveTier].cls
                  }`}
                >
                  맥스배틀 {maxEval.effectiveTier}티어
                </span>
                {maxForm === 'none' && (
                  <button
                    type="button"
                    onClick={() =>
                      onChangeMaxForm(maxEval.meta?.hasGigantamax ? 'gigantamax' : 'dynamax')
                    }
                    className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold transition cursor-pointer"
                  >
                    {maxEval.meta?.hasGigantamax ? '거다이맥스로 보기' : '다이맥스로 보기'}
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-xl bg-white/90 border border-rose-200/70 p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="font-extrabold text-sm text-rose-900">{maxEval.headline}</span>
                <span
                  className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                    maxEval.ivFitGood
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {maxEval.ivFitLabel}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{maxEval.advice}</p>

              {maxEval.meta && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-rose-100 text-xs">
                  <div className="rounded-lg bg-rose-50/60 px-3 py-2">
                    <div className="text-[11px] font-bold text-rose-700">⚡ 추천 노말 기술 (게이지 충전)</div>
                    <div className="font-extrabold text-slate-800 mt-0.5">{maxEval.meta.fastMoveTip}</div>
                  </div>
                  <div className="rounded-lg bg-fuchsia-50/60 px-3 py-2">
                    <div className="text-[11px] font-bold text-fuchsia-700">🌀 맥스 기술 강화 우선순위</div>
                    <div className="font-extrabold text-slate-800 mt-0.5">
                      {maxEval.meta.maxMovePriority}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* PvP GO Battle League Card */}
        <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-xs space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
                <Shield className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">GO배틀리그 (PvP) 판정</h3>
                <p className="text-[11px] text-slate-400">
                  4,096가지 개체 조합 중 리그별 순위와 포켓몬 자체 배틀 등급
                </p>
              </div>
            </div>

            {bestPvpLeague ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-100 text-indigo-800 text-xs font-extrabold">
                <Award className="w-3.5 h-3.5" /> 주력 무대: {bestPvpLeague.leagueNameKo.split(' ')[0]}
              </span>
            ) : (
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-500 text-xs font-bold">
                배틀리그 비주류 포켓몬
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <LeagueColumn
              data={greatLeague}
              isBest={bestPvpLeague?.league === 'great'}
            />
            <LeagueColumn
              data={ultraLeague}
              isBest={bestPvpLeague?.league === 'ultra'}
            />
            <LeagueColumn
              data={masterLeague}
              isBest={bestPvpLeague?.league === 'master'}
            />
          </div>
        </div>
      </div>

      {/* 3. GRADUATION MOVESETS (추천 졸업스킬 요약) */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-xs space-y-3.5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
              <Zap className="w-4 h-4 fill-amber-500" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                {targetSpecies.nameKo} 추천 졸업스킬 요약
              </h3>
              <p className="text-[11px] text-slate-400">
                레이드용과 배틀용 기술이 다를 수 있어요! <span className="text-amber-700 font-semibold">&lsquo;레거시&rsquo;</span> 표시는 대단한 기술머신이 필요해요.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Raid Moveset */}
          <div className="rounded-xl border border-rose-100 bg-rose-50/30 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-rose-700 flex items-center gap-1">
                <Swords className="w-3.5 h-3.5" /> 레이드 · 체육관 졸업스킬
              </span>
              {targetSpecies.raidMoves?.bestTypeRole && (
                <span className="text-[11px] font-semibold text-slate-500">
                  {targetSpecies.raidMoves.bestTypeRole}
                </span>
              )}
            </div>
            {targetSpecies.raidMoves ? (
              <div className="space-y-1.5">
                <MoveBadge move={targetSpecies.raidMoves.fast} roleLabel="노말" />
                <MoveBadge move={targetSpecies.raidMoves.charged} roleLabel="스페셜" />
                {targetSpecies.raidMoves.altCharged && (
                  <MoveBadge move={targetSpecies.raidMoves.altCharged} roleLabel="대체" />
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-400 py-2">레이드 추천 기술 데이터가 없어요.</p>
            )}
          </div>

          {/* PvP Moveset */}
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/30 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-indigo-700 flex items-center gap-1">
                <Shield className="w-3.5 h-3.5" /> GO배틀리그 졸업스킬
              </span>
              <span className="text-[11px] font-semibold text-slate-500">해방(스페셜 2개) 기준</span>
            </div>
            {targetSpecies.pvpMoves ? (
              <div className="space-y-1.5">
                <MoveBadge move={targetSpecies.pvpMoves.fast} roleLabel="노말" />
                <MoveBadge move={targetSpecies.pvpMoves.charged1} roleLabel="스페셜 1" />
                {targetSpecies.pvpMoves.charged2 && (
                  <MoveBadge move={targetSpecies.pvpMoves.charged2} roleLabel="스페셜 2" />
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-400 py-2">배틀 추천 기술 데이터가 없어요.</p>
            )}
          </div>
        </div>
      </div>
      {/* 4. POWER-UP COST CALCULATOR (별의모래 · 사탕 · 사탕XL 자동 계산기) */}
      <PowerUpCostCard report={report} />
    </div>
  );
};

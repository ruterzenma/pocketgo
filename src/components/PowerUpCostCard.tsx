import React, { useEffect, useState } from 'react';
import { Coins, Sparkles } from 'lucide-react';
import { EvaluationReport } from '../types/pokemon';
import { calculateCP, CPM_TABLE } from '../utils/pogoMath';
import { calculatePowerUpCost } from '../utils/powerUpCost';

interface PowerUpCostCardProps {
  report: EvaluationReport;
}

const QUICK_START_LEVELS = [
  { lvl: 15, label: 'Lv.15 (리서치)' },
  { lvl: 20, label: 'Lv.20 (레이드·알)' },
  { lvl: 25, label: 'Lv.25 (날씨부스트)' },
  { lvl: 30, label: 'Lv.30 (야생 고레벨)' },
  { lvl: 35, label: 'Lv.35 (날씨 최대)' },
];

export const PowerUpCostCard: React.FC<PowerUpCostCardProps> = ({ report }) => {
  const { targetSpecies, iv, isShadow, estimatedLevel, greatLeague, ultraLeague } = report;
  const [fromLevel, setFromLevel] = useState<number>(estimatedLevel ?? 20);

  useEffect(() => {
    if (estimatedLevel) {
      setFromLevel(estimatedLevel);
    }
  }, [estimatedLevel]);

  const cpm40 = CPM_TABLE.find((r) => r.level === 40)?.cpm ?? 0.7903;
  const cpm50 = CPM_TABLE.find((r) => r.level === 50)?.cpm ?? 0.84029999;

  const cpAt40 = calculateCP(
    targetSpecies.baseAtk,
    targetSpecies.baseDef,
    targetSpecies.baseSta,
    iv,
    cpm40
  );
  const cpAt50 = calculateCP(
    targetSpecies.baseAtk,
    targetSpecies.baseDef,
    targetSpecies.baseSta,
    iv,
    cpm50
  );

  const targets = [
    {
      key: 'gl',
      title: '슈퍼리그 맞춤',
      sub: `CP ${greatLeague.bestCp} (Lv.${greatLeague.bestLevel})`,
      toLevel: greatLeague.bestLevel,
      exceeded: fromLevel > greatLeague.bestLevel,
      highlight:
        greatLeague.speciesTier === 'SS' ||
        greatLeague.speciesTier === 'S' ||
        greatLeague.speciesTier === 'A',
    },
    {
      key: 'ul',
      title: '하이퍼리그 맞춤',
      sub: `CP ${ultraLeague.bestCp} (Lv.${ultraLeague.bestLevel})`,
      toLevel: ultraLeague.bestLevel,
      exceeded: fromLevel > ultraLeague.bestLevel,
      highlight:
        ultraLeague.speciesTier === 'SS' ||
        ultraLeague.speciesTier === 'S' ||
        ultraLeague.speciesTier === 'A',
    },
    {
      key: 'lv40',
      title: '레이드 실전 (Lv.40)',
      sub: `CP ${cpAt40} (일반사탕 최대)`,
      toLevel: 40,
      exceeded: fromLevel > 40,
      highlight:
        report.effectiveRaidTier === 'SS' ||
        report.effectiveRaidTier === 'S' ||
        report.effectiveRaidTier === 'A',
    },
    {
      key: 'lv50',
      title: '최종 풀강 (Lv.50)',
      sub: `CP ${cpAt50} (마스터·종결)`,
      toLevel: 50,
      exceeded: false,
      highlight:
        report.masterLeague.speciesTier === 'SS' || report.masterLeague.speciesTier === 'S',
    },
  ];

  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-xs space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
            <Coins className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-1.5">
              강화 비용 자동 계산기
              {isShadow && (
                <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-extrabold">
                  그림자 ×1.2배 적용됨
                </span>
              )}
            </h3>
            <p className="text-[11px] text-slate-400">
              {estimatedLevel
                ? `입력된 CP로 추정한 현재 레벨(Lv.${estimatedLevel}) 기준 필요 별의모래·사탕이에요!`
                : '시작 레벨을 고르면 목표 구간까지 필요한 별의모래와 사탕 개수를 알려줘요!'}
            </p>
          </div>
        </div>

        {/* Starting Level Selector */}
        <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1">
          <span className="text-[11px] font-bold text-slate-500">현재 레벨</span>
          <select
            value={fromLevel}
            onChange={(e) => setFromLevel(Number(e.target.value))}
            className="text-xs font-extrabold text-indigo-700 bg-transparent outline-none cursor-pointer"
          >
            {CPM_TABLE.map((row) => (
              <option key={row.level} value={row.level}>
                Lv.{row.level}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Quick Start Level Chips */}
      <div className="flex items-center gap-1.5 flex-wrap">
        {QUICK_START_LEVELS.map((q) => (
          <button
            key={q.lvl}
            type="button"
            onClick={() => setFromLevel(q.lvl)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer border ${
              fromLevel === q.lvl
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            {q.label}
          </button>
        ))}
      </div>

      {/* 4 Target Cost Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
        {targets.map((t) => {
          const cost = calculatePowerUpCost(fromLevel, t.toLevel, isShadow);
          return (
            <div
              key={t.key}
              className={`rounded-xl p-3 border flex flex-col justify-between space-y-2 ${
                t.highlight && !t.exceeded
                  ? 'bg-amber-50/40 border-amber-300'
                  : 'bg-slate-50/70 border-slate-200/80'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-extrabold text-slate-800">{t.title}</span>
                  {t.highlight && !t.exceeded && (
                    <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  )}
                </div>
                <div className="text-[11px] font-semibold text-slate-500 mt-0.5">{t.sub}</div>
              </div>

              {t.exceeded ? (
                <div className="text-[11px] font-bold text-rose-500 pt-1 border-t border-slate-200/60">
                  현재 레벨이 이미 초과했어요
                </div>
              ) : cost.stardust === 0 ? (
                <div className="text-[11px] font-bold text-emerald-600 pt-1 border-t border-slate-200/60">
                  추가 강화 필요 없음!
                </div>
              ) : (
                <div className="pt-1.5 border-t border-slate-200/60 space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 text-[11px]">별의모래</span>
                    <span className="font-black text-slate-900 tabular-nums">
                      {cost.stardust.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 text-[11px]">일반 사탕</span>
                    <span className="font-extrabold text-indigo-700 tabular-nums">
                      {cost.candy.toLocaleString()}개
                    </span>
                  </div>
                  {cost.candyXL > 0 && (
                    <div className="flex items-center justify-between">
                      <span className="text-amber-700 text-[11px] font-bold">사탕 XL</span>
                      <span className="font-extrabold text-amber-700 tabular-nums">
                        {cost.candyXL.toLocaleString()}개
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

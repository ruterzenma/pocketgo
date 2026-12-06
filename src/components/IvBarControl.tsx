import React from 'react';
import { Minus, Plus, Star } from 'lucide-react';
import { IVSpread } from '../types/pokemon';
import { getStarRating } from '../utils/pogoMath';

interface IvBarControlProps {
  iv: IVSpread;
  onChange: (next: IVSpread) => void;
}

interface SingleBarProps {
  label: string;
  value: number;
  isHundo: boolean;
  onChange: (val: number) => void;
}

const SingleAppraisalBar: React.FC<SingleBarProps> = ({ label, value, onChange }) => {
  const isMaxBar = value === 15;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className={`text-sm font-bold ${isMaxBar ? 'text-rose-600' : 'text-slate-700'}`}>
          {label}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChange(0)}
            className={`px-1.5 py-0.5 text-[11px] font-bold rounded transition ${
              value === 0
                ? 'bg-slate-700 text-white'
                : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
            }`}
          >
            0
          </button>
          <span
            className={`min-w-[2.5rem] text-right text-base font-extrabold tabular-nums ${
              isMaxBar ? 'text-rose-500' : 'text-slate-800'
            }`}
          >
            {value}
            <span className="text-xs font-medium text-slate-400">/15</span>
          </span>
          <button
            type="button"
            onClick={() => onChange(15)}
            className={`px-1.5 py-0.5 text-[11px] font-bold rounded transition ${
              isMaxBar
                ? 'bg-rose-500 text-white'
                : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
            }`}
          >
            최대
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label={`${label} 1 감소`}
          onClick={() => onChange(Math.max(0, value - 1))}
          className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 active:scale-95 flex items-center justify-center text-slate-600 transition shrink-0"
        >
          <Minus className="w-4 h-4" />
        </button>

        {/* 15 clickable steps grouped visually into 3 segments of 5 just like Pokemon GO */}
        <div className="flex-1 grid grid-cols-3 gap-1.5 bg-slate-100/80 p-1 rounded-xl border border-slate-200/80">
          {[0, 1, 2].map((segIdx) => (
            <div
              key={segIdx}
              className="grid grid-cols-5 h-5 rounded-md overflow-hidden bg-slate-200/90"
            >
              {[1, 2, 3, 4, 5].map((offset) => {
                const stepVal = segIdx * 5 + offset;
                const filled = value >= stepVal;
                return (
                  <button
                    key={stepVal}
                    type="button"
                    title={`${label} ${stepVal}`}
                    onClick={() => onChange(stepVal === value && stepVal === 1 ? 0 : stepVal)}
                    className={`h-full transition-colors border-r last:border-r-0 border-white/25 cursor-pointer ${
                      filled
                        ? isMaxBar
                          ? 'bg-rose-400 hover:bg-rose-500'
                          : 'bg-amber-500 hover:bg-amber-600'
                        : 'bg-transparent hover:bg-amber-200/60'
                    }`}
                  />
                );
              })}
            </div>
          ))}
        </div>

        <button
          type="button"
          aria-label={`${label} 1 증가`}
          onClick={() => onChange(Math.min(15, value + 1))}
          className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 active:scale-95 flex items-center justify-center text-slate-600 transition shrink-0"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export const IvBarControl: React.FC<IvBarControlProps> = ({ iv, onChange }) => {
  const total = iv.atk + iv.def + iv.sta;
  const pct = ((total / 45) * 100).toFixed(1);
  const stars = getStarRating(total);
  const isHundo = total === 45;

  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs space-y-4">
      {/* Header with Pokemon GO style Star Seal + Quick Presets */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          {/* Appraisal Star Badge */}
          <div
            className={`inline-flex items-center gap-0.5 px-2.5 py-1 rounded-full border text-xs font-extrabold ${
              isHundo
                ? 'bg-rose-50 border-rose-300 text-rose-600'
                : stars === 3
                ? 'bg-amber-50 border-amber-300 text-amber-700'
                : 'bg-slate-100 border-slate-200 text-slate-600'
            }`}
          >
            {[1, 2, 3].map((idx) => {
              const lit = stars >= idx;
              return (
                <Star
                  key={idx}
                  className={`w-3.5 h-3.5 ${
                    lit
                      ? isHundo
                        ? 'fill-rose-500 text-rose-500'
                        : 'fill-amber-400 text-amber-500'
                      : 'text-slate-300'
                  }`}
                />
              );
            })}
            <span className="ml-1">{isHundo ? '4★ 백(100%)' : `${stars}성 (${pct}%)`}</span>
          </div>
          <span className="text-xs text-slate-400 font-medium">합계 {total}/45</span>
        </div>

        {/* One-click presets */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => onChange({ atk: 15, def: 15, sta: 15 })}
            className="px-2 py-1 rounded-lg text-xs font-semibold bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 transition"
          >
            100% 백(15/15/15)
          </button>
          <button
            type="button"
            onClick={() => onChange({ atk: 15, def: 13, sta: 14 })}
            className="px-2 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 transition"
          >
            레이드 3성(15/13/14)
          </button>
          <button
            type="button"
            onClick={() => onChange({ atk: 0, def: 15, sta: 15 })}
            className="px-2 py-1 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition"
          >
            배틀형(0/15/15)
          </button>
        </div>
      </div>

      <div className="space-y-3.5">
        <SingleAppraisalBar
          label="공격"
          value={iv.atk}
          isHundo={isHundo}
          onChange={(atk) => onChange({ ...iv, atk })}
        />
        <SingleAppraisalBar
          label="방어"
          value={iv.def}
          isHundo={isHundo}
          onChange={(def) => onChange({ ...iv, def })}
        />
        <SingleAppraisalBar
          label="HP"
          value={iv.sta}
          isHundo={isHundo}
          onChange={(sta) => onChange({ ...iv, sta })}
        />
      </div>

      <p className="text-[11px] text-slate-400 text-center pt-0.5">
        💡 게임 &lsquo;포켓몬을 조사한다&rsquo; 화면과 똑같이 5칸씩 3마디로 나뉘어 있어요. 막대를 터치해 맞춰보세요!
      </p>
    </div>
  );
};

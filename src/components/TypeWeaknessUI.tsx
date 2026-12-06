import React, { useEffect, useState } from 'react';
import { Flame, Grid2x2, RotateCcw, Shield, Swords, X, Zap } from 'lucide-react';
import { PokemonType } from '../types/pokemon';
import { TYPE_STYLE_MAP } from '../data';
import { ALL_TYPES, getDefenseProfile, getStrongAgainst, TYPE_EMOJI } from '../utils/typeChart';

interface TypeTickerBarProps {
  onOpenModal: (initialType?: PokemonType) => void;
}

export const TypeTickerBar: React.FC<TypeTickerBarProps> = ({ onOpenModal }) => {
  const renderItems = (prefixKey: string) =>
    ALL_TYPES.map((t) => {
      const prof = getDefenseProfile([t]);
      return (
        <button
          key={`${prefixKey}-${t}`}
          type="button"
          onClick={() => onOpenModal(t)}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800/90 hover:bg-slate-700 border border-slate-700/80 text-xs transition cursor-pointer mx-1.5 shrink-0"
        >
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold text-white ${TYPE_STYLE_MAP[t].badgeBg}`}
          >
            {TYPE_EMOJI[t]} {t}
          </span>
          <span className="text-slate-400 text-[11px] font-medium">약점 ➔</span>
          <span className="font-bold text-amber-300 text-xs">
            {prof.weak.join(' · ')}
          </span>
        </button>
      );
    });

  return (
    <div className="bg-slate-900 text-white border-b border-slate-800 relative overflow-hidden">
      <div className="max-w-7xl mx-auto flex items-center">
        {/* Left Pinned Label */}
        <button
          type="button"
          onClick={() => onOpenModal()}
          className="z-10 bg-slate-900 pr-3 pl-4 py-2 flex items-center gap-1.5 text-xs font-extrabold text-amber-400 border-r border-slate-800 shrink-0 hover:text-amber-300 cursor-pointer"
        >
          <Zap className="w-3.5 h-3.5 fill-amber-400" />
          <span className="hidden sm:inline">속성별 약점 전광판</span>
          <span className="sm:hidden">약점표</span>
        </button>

        {/* Scrolling Marquee */}
        <div className="flex-1 overflow-hidden py-1.5 relative">
          <div className="animate-pogo-ticker items-center">
            {renderItems('a')}
            {renderItems('b')}
          </div>
        </div>

        {/* Right Pinned Open Table Button */}
        <button
          type="button"
          onClick={() => onOpenModal()}
          className="z-10 bg-indigo-600 hover:bg-indigo-500 px-3 sm:px-3.5 py-2 text-xs font-extrabold text-white shrink-0 flex items-center gap-1 transition cursor-pointer shadow-[-8px_0_16px_rgba(15,23,42,0.85)]"
        >
          <Grid2x2 className="w-3.5 h-3.5" />
          <span>한눈에 보기</span>
        </button>
      </div>
    </div>
  );
};

interface TypeChartModalProps {
  open: boolean;
  initialTypes?: PokemonType[];
  onClose: () => void;
}

export const TypeChartModal: React.FC<TypeChartModalProps> = ({
  open,
  initialTypes,
  onClose,
}) => {
  const [selectedTypes, setSelectedTypes] = useState<PokemonType[]>(
    initialTypes && initialTypes.length > 0 ? initialTypes.slice(0, 2) : ['드래곤', '비행']
  );

  useEffect(() => {
    if (open && initialTypes && initialTypes.length > 0) {
      setSelectedTypes(initialTypes.slice(0, 2));
    }
  }, [open, initialTypes]);

  if (!open) return null;

  const toggleType = (t: PokemonType) => {
    setSelectedTypes((prev) => {
      if (prev.includes(t)) {
        return prev.length > 1 ? prev.filter((x) => x !== t) : prev;
      }
      if (prev.length >= 2) {
        return [prev[1], t];
      }
      return [...prev, t];
    });
  };

  const comboProfile = getDefenseProfile(selectedTypes);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white rounded-3xl max-w-5xl w-full p-4 sm:p-6 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-2xl bg-indigo-600 text-white flex items-center justify-center">
              <Zap className="w-5 h-5 fill-amber-300 text-amber-300" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-black text-slate-900">
                레이드 · 배틀 속성 약점 한눈에 보기
              </h3>
              <p className="text-xs text-slate-500">
                상대 보스의 속성을 최대 2개 눌러 이중 약점(2.56배)을 확인하거나 아래 전체 표를 참고하세요!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Interactive Dual-Type Weakness Calculator */}
        <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-extrabold text-slate-800 flex items-center gap-1.5">
              <Swords className="w-4 h-4 text-rose-600" />
              상대 포켓몬 속성 선택 (1~2개 복합 속성 조합 가능):
            </span>
            <button
              type="button"
              onClick={() => setSelectedTypes([selectedTypes[0]])}
              className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-indigo-600 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> 단일 속성으로 초기화
            </button>
          </div>

          {/* 18 Type Selector Buttons */}
          <div className="flex flex-wrap gap-1.5">
            {ALL_TYPES.map((t) => {
              const active = selectedTypes.includes(t);
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => toggleType(t)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer border ${
                    active
                      ? `${TYPE_STYLE_MAP[t].badgeBg} text-white border-transparent ring-2 ring-offset-1 ring-indigo-500 shadow-xs scale-105`
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {TYPE_EMOJI[t]} {t}
                </button>
              );
            })}
          </div>

          {/* Result Breakdown for Selected Type(s) */}
          <div className="rounded-2xl bg-white border border-slate-200 p-3.5 sm:p-4 space-y-2.5">
            <div className="flex items-center gap-2 flex-wrap pb-2 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-500">선택된 상대 속성:</span>
              {selectedTypes.map((t) => (
                <span
                  key={t}
                  className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold text-white ${TYPE_STYLE_MAP[t].badgeBg}`}
                >
                  {TYPE_EMOJI[t]} {t}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Double Weakness (2.56x) */}
              <div className="rounded-xl bg-rose-50/80 border border-rose-200 p-3 space-y-1.5">
                <div className="text-xs font-black text-rose-700 flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 fill-rose-500" /> 이중 약점 (2.56배 초강력!)
                </div>
                {comboProfile.doubleWeak.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {comboProfile.doubleWeak.map((t) => (
                      <span
                        key={t}
                        className={`px-2.5 py-1 rounded-full text-xs font-black text-white shadow-xs ${TYPE_STYLE_MAP[t].badgeBg}`}
                      >
                        {TYPE_EMOJI[t]} {t}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">이중 약점 없음 (단일 약점을 노리세요!)</p>
                )}
              </div>

              {/* Single Weakness (1.6x) */}
              <div className="rounded-xl bg-amber-50/80 border border-amber-200 p-3 space-y-1.5">
                <div className="text-xs font-black text-amber-800 flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5 fill-amber-500" /> 약점 (1.6배 추천 공격!)
                </div>
                {comboProfile.weak.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {comboProfile.weak.map((t) => (
                      <span
                        key={t}
                        className={`px-2.5 py-1 rounded-full text-xs font-bold text-white ${TYPE_STYLE_MAP[t].badgeBg}`}
                      >
                        {TYPE_EMOJI[t]} {t}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">단일 약점 없음</p>
                )}
              </div>

              {/* Resistances (Avoid!) */}
              <div className="rounded-xl bg-slate-100/80 border border-slate-200 p-3 space-y-1.5">
                <div className="text-xs font-black text-slate-600 flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5" /> 반감 · 저항 (피해야 할 공격)
                </div>
                {comboProfile.doubleResist.length + comboProfile.resist.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {comboProfile.doubleResist.map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-slate-700 text-white"
                      >
                        {t} (0.39배)
                      </span>
                    ))}
                    {comboProfile.resist.map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white border border-slate-300 text-slate-600"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">반감 타입 없음</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* All 18 Types Quick Cheat-Sheet Grid */}
        <div className="space-y-2.5">
          <h4 className="text-sm font-black text-slate-800">
            📋 18개 속성 전체 약점 · 강점 한눈 치트시트
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {ALL_TYPES.map((t) => {
              const def = getDefenseProfile([t]);
              const strong = getStrongAgainst(t);
              return (
                <div
                  key={t}
                  onClick={() => setSelectedTypes([t])}
                  className="rounded-2xl border border-slate-200 hover:border-indigo-300 bg-white p-3 space-y-2 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold text-white ${TYPE_STYLE_MAP[t].badgeBg}`}
                    >
                      {TYPE_EMOJI[t]} {t} 타입 보스
                    </span>
                    <span className="text-[10px] text-slate-400 font-semibold">클릭해 선택</span>
                  </div>

                  <div className="space-y-1 text-xs">
                    <div className="flex items-start gap-1.5">
                      <span className="font-extrabold text-rose-600 shrink-0 w-14">찔리는 약점</span>
                      <div className="flex flex-wrap gap-1">
                        {def.weak.map((w) => (
                          <span
                            key={w}
                            className={`px-1.5 py-0.2 rounded text-[11px] font-bold text-white ${TYPE_STYLE_MAP[w].badgeBg}`}
                          >
                            {w}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-start gap-1.5 pt-0.5">
                      <span className="font-bold text-emerald-700 shrink-0 w-14">공격 강점</span>
                      <span className="text-[11px] text-slate-600 font-medium">
                        {strong.length > 0 ? strong.join(', ') : '없음 (노말은 약점 못 찌름)'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

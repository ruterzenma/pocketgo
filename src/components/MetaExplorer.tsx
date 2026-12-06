import React, { useMemo, useState } from 'react';
import { Crown, Shield, Sparkles, Swords } from 'lucide-react';
import { PokemonSpecies, PokemonType } from '../types/pokemon';
import { POKEMON_LIST, TYPE_STYLE_MAP } from '../data';
import { PokemonAvatar } from './PokemonAvatar';

interface MetaExplorerProps {
  onPickSpecies: (species: PokemonSpecies, presetMode: 'raid' | 'pvp') => void;
}

const RAID_TYPE_FILTERS: ('전체' | PokemonType)[] = [
  '전체',
  '드래곤',
  '땅',
  '물',
  '불꽃',
  '전기',
  '얼음',
  '격투',
  '바위',
  '강철',
  '고스트',
  '악',
  '에스퍼',
  '페어리',
  '풀',
  '비행',
  '독',
  '벌레',
];

export const MetaExplorer: React.FC<MetaExplorerProps> = ({ onPickSpecies }) => {
  const [category, setCategory] = useState<'raid' | 'great' | 'ultra' | 'master'>('raid');
  const [typeFilter, setTypeFilter] = useState<'전체' | PokemonType>('전체');

  const items = useMemo(() => {
    const rankScore = { SS: 0, S: 1, A: 2, B: 3, C: 4, D: 5 };
    return POKEMON_LIST.filter((p) => {
      const t =
        category === 'raid'
          ? p.raidTier
          : category === 'great'
          ? p.greatLeagueTier
          : category === 'ultra'
          ? p.ultraLeagueTier
          : p.masterLeagueTier;
      if (t !== 'SS' && t !== 'S' && !(category === 'raid' && typeFilter !== '전체' && t === 'A')) {
        return false;
      }
      if (typeFilter !== '전체' && !p.types.includes(typeFilter)) {
        return false;
      }
      return true;
    }).sort((a, b) => {
      const ta =
        category === 'raid'
          ? a.raidTier
          : category === 'great'
          ? a.greatLeagueTier
          : category === 'ultra'
          ? a.ultraLeagueTier
          : a.masterLeagueTier;
      const tb =
        category === 'raid'
          ? b.raidTier
          : category === 'great'
          ? b.greatLeagueTier
          : category === 'ultra'
          ? b.ultraLeagueTier
          : b.masterLeagueTier;
      return rankScore[ta] - rankScore[tb] || b.baseAtk - a.baseAtk;
    });
  }, [category, typeFilter]);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Crown className="w-5 h-5 text-amber-500" />
              실전 0~1티어 핵심 포켓몬 도감
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              야생이나 레이드에서 만나면 꼭 잡아야 할 알짜 포켓몬들이에요! 클릭하면 바로 개체 판독기로 이동해요.
            </p>
          </div>

          {/* Mode Tabs */}
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
            {[
              { key: 'raid', label: '레이드 1티어', icon: Swords },
              { key: 'great', label: '슈퍼리그', icon: Shield },
              { key: 'ultra', label: '하이퍼리그', icon: Shield },
              { key: 'master', label: '마스터리그', icon: Sparkles },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = category === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setCategory(tab.key as typeof category)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                    active
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Type Filter Pills */}
        <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-slate-100">
          {RAID_TYPE_FILTERS.map((t) => {
            const active = typeFilter === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-2.5 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                  active
                    ? t === '전체'
                      ? 'bg-slate-900 text-white'
                      : `${TYPE_STYLE_MAP[t].badgeBg} text-white shadow-xs`
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {t}
              </button>
            );
          })}
        </div>
      </div>

      {/* Grid of Top Meta Pokemon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {items.map((sp) => {
          const tier =
            category === 'raid'
              ? sp.raidTier
              : category === 'great'
              ? sp.greatLeagueTier
              : category === 'ultra'
              ? sp.ultraLeagueTier
              : sp.masterLeagueTier;
          const movesText =
            category === 'raid'
              ? sp.raidMoves
                ? `${sp.raidMoves.fast.name} + ${sp.raidMoves.charged.name}${
                    sp.raidMoves.charged.isLegacy ? '*' : ''
                  }`
                : ''
              : sp.pvpMoves
              ? `${sp.pvpMoves.fast.name} / ${sp.pvpMoves.charged1.name}`
              : '';

          return (
            <button
              key={sp.id}
              type="button"
              onClick={() =>
                onPickSpecies(sp, category === 'great' || category === 'ultra' ? 'pvp' : 'raid')
              }
              className="group text-left rounded-2xl bg-white border border-slate-200 hover:border-indigo-400 hover:shadow-md p-3.5 transition flex items-center gap-3 cursor-pointer"
            >
              <PokemonAvatar species={sp} size="md" />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-extrabold text-sm text-slate-900 truncate group-hover:text-indigo-700">
                    {sp.nameKo}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-black shrink-0 ${
                      tier === 'SS'
                        ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-white'
                        : tier === 'S'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-sky-600 text-white'
                    }`}
                  >
                    {tier}티어
                  </span>
                </div>
                <div className="flex items-center gap-1 flex-wrap">
                  {sp.types.map((t) => (
                    <span
                      key={t}
                      className={`px-1.5 py-0.2 rounded text-[10px] font-bold text-white ${TYPE_STYLE_MAP[t].badgeBg}`}
                    >
                      {t}
                    </span>
                  ))}
                </div>
                {movesText && (
                  <div className="text-[11px] text-slate-500 font-medium truncate">
                    ⚡ {movesText}
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

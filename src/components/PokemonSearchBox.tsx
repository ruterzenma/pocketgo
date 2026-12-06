import React, { useEffect, useRef, useState } from 'react';
import { Flame, Orbit, Search, Sparkles, X } from 'lucide-react';
import { PokemonSpecies } from '../types/pokemon';
import { getPokemonById, searchPokemon, TYPE_STYLE_MAP } from '../data';
import { MaxFormState } from '../utils/dynamaxMeta';
import { PokemonAvatar } from './PokemonAvatar';

interface PokemonSearchBoxProps {
  selected: PokemonSpecies;
  onSelect: (species: PokemonSpecies) => void;
  maxForm: MaxFormState;
  onMaxFormChange: (next: MaxFormState) => void;
  inputCp: string;
  onInputCpChange: (val: string) => void;
}

const QUICK_PICKS = [
  { id: 'dratini', label: '미뇽' },
  { id: 'beldum', label: '메탕' },
  { id: 'gible', label: '딥상어동' },
  { id: 'larvitar', label: '애버라스' },
  { id: 'marill', label: '마릴' },
  { id: 'wooper_paldean', label: '팔데아 우파' },
  { id: 'mankey', label: '망키' },
  { id: 'eevee', label: '이브이' },
  { id: 'chansey', label: '럭키(다이맥스)' },
  { id: 'drilbur', label: '두더류(다이맥스)' },
  { id: 'grookey', label: '흥나숭' },
  { id: 'rayquaza', label: '레쿠쟈' },
];

export const PokemonSearchBox: React.FC<PokemonSearchBoxProps> = ({
  selected,
  onSelect,
  maxForm,
  onMaxFormChange,
  inputCp,
  onInputCpChange,
}) => {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const results = searchPokemon(query, 24);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleChoose = (sp: PokemonSpecies) => {
    onSelect(sp);
    setQuery('');
    setIsOpen(false);
  };

  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs space-y-3.5">
      <div className="flex items-center justify-between">
        <label className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
          <Search className="w-4 h-4 text-indigo-600" />
          포켓몬 선택 (한글 · 초성 · 도감번호)
        </label>
        <span className="text-[11px] font-medium text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
          초성 검색 예: ㅁㄴㄴ, ㅎㅋㄹ
        </span>
      </div>

      {/* Search Input & Dropdown */}
      <div ref={containerRef} className="relative">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
          <input
            type="text"
            value={query}
            onFocus={() => {
              setIsOpen(true);
              setHighlightIdx(0);
            }}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
              setHighlightIdx(0);
            }}
            onKeyDown={(e) => {
              if (!isOpen) return;
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setHighlightIdx((prev) => Math.min(results.length - 1, prev + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setHighlightIdx((prev) => Math.max(0, prev - 1));
              } else if (e.key === 'Enter' && results[highlightIdx]) {
                e.preventDefault();
                handleChoose(results[highlightIdx]);
              } else if (e.key === 'Escape') {
                setIsOpen(false);
              }
            }}
            placeholder={`현재 선택: ${selected.nameKo} (#${selected.dex}) — 다른 포켓몬 검색...`}
            className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none text-sm font-medium text-slate-800 placeholder:text-slate-400 transition"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setHighlightIdx(0);
              }}
              className="absolute right-3 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {isOpen && (
          <div className="absolute z-30 mt-1.5 w-full max-h-72 overflow-y-auto rounded-xl bg-white border border-slate-200 shadow-xl divide-y divide-slate-100">
            {results.length === 0 ? (
              <div className="p-4 text-center text-sm text-slate-500">
                일치하는 포켓몬이 없어요. 이름이나 초성(예: ㅁㅌㄱㄹㅅ)을 확인해 주세요!
              </div>
            ) : (
              results.map((sp, idx) => (
                <button
                  key={sp.id}
                  type="button"
                  onMouseEnter={() => setHighlightIdx(idx)}
                  onClick={() => handleChoose(sp)}
                  className={`w-full flex items-center justify-between px-3 py-2 text-left transition ${
                    idx === highlightIdx ? 'bg-indigo-50/80' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PokemonAvatar species={sp} size="sm" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-sm text-slate-800 truncate">
                          {sp.nameKo}
                        </span>
                        <span className="text-[11px] text-slate-400 font-medium">#{sp.dex}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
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
              ))
            )}
          </div>
        )}
      </div>

      {/* Quick Pick Chips */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-0.5 mr-0.5">
          <Sparkles className="w-3 h-3" /> 자주 찾는 포켓몬:
        </span>
        {QUICK_PICKS.map((qp) => {
          const sp = getPokemonById(qp.id);
          if (!sp) return null;
          const active = selected.id === sp.id;
          return (
            <button
              key={qp.id}
              type="button"
              onClick={() => handleChoose(sp)}
              className={`px-2.5 py-1 rounded-full text-xs font-semibold transition border ${
                active
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {qp.label}
            </button>
          );
        })}
      </div>

      {/* Selected Summary Strip + Form State Selector + Optional CP */}
      <div className="pt-2.5 border-t border-slate-100 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <PokemonAvatar
              species={selected}
              isShadow={maxForm === 'shadow'}
              maxForm={maxForm}
              size="md"
            />
            <div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-base font-extrabold text-slate-900">{selected.nameKo}</span>
                <span className="text-xs font-semibold text-slate-400">#{selected.dex}</span>
              </div>
              <div className="flex items-center gap-1 mt-1">
                {selected.types.map((t) => (
                  <span
                    key={t}
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold text-white ${TYPE_STYLE_MAP[t].badgeBg}`}
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Optional CP Input */}
          <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 focus-within:bg-white focus-within:border-indigo-500 ml-auto">
            <span className="text-xs font-extrabold text-slate-400 mr-1.5">CP</span>
            <input
              type="number"
              inputMode="numeric"
              min={10}
              max={6500}
              value={inputCp}
              onChange={(e) => onInputCpChange(e.target.value)}
              placeholder="선택"
              className="w-16 text-sm font-bold text-slate-800 bg-transparent outline-none placeholder:font-normal placeholder:text-slate-400"
            />
          </div>
        </div>

        {/* 4-Way Special State Selector: 일반 / 그림자 / 다이맥스 / 거다이맥스 */}
        <div className="grid grid-cols-4 gap-1.5 bg-slate-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => onMaxFormChange('none')}
            className={`py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
              maxForm === 'none'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            일반
          </button>
          <button
            type="button"
            onClick={() => onMaxFormChange('shadow')}
            className={`inline-flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
              maxForm === 'shadow'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-purple-700'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            그림자
          </button>
          <button
            type="button"
            onClick={() => onMaxFormChange('dynamax')}
            className={`inline-flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
              maxForm === 'dynamax'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-rose-700'
            }`}
          >
            <Orbit className="w-3.5 h-3.5" />
            다이맥스
          </button>
          <button
            type="button"
            onClick={() => onMaxFormChange('gigantamax')}
            className={`inline-flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
              maxForm === 'gigantamax'
                ? 'bg-gradient-to-r from-rose-600 to-fuchsia-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-fuchsia-700'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            거다이맥스
          </button>
        </div>
      </div>
    </div>
  );
};

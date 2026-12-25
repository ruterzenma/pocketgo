import React, { useEffect, useRef, useState } from 'react';
import { Bell, RefreshCw, Search, Star, X } from 'lucide-react';
import { getPokemonById, searchPokemon } from '../data';
import {
  ALERT_USES,
  AlertPrefs,
  AlertUse,
  Appearance,
  describeHits,
  Digest,
  DigestDay,
  MAX_FAVORITES,
  shortDate,
} from '../shared/digest';
import { PokemonSpecies } from '../types/pokemon';
import { MaxFormState } from '../utils/dynamaxMeta';
import { FeedStatus } from '../utils/pogoFeed';
import { Subscription } from '../utils/subscription';
import { SubscribeSection } from './SubscribeSection';
import { PokemonAvatar } from './PokemonAvatar';

export function appearanceMode(a: Appearance): MaxFormState {
  return a.form === 'shadow' || a.form === 'dynamax' || a.form === 'gigantamax' ? a.form : 'none';
}

type OpenInJudge = (species: PokemonSpecies, mode: MaxFormState) => void;

export const StarRow: React.FC<{ item: Appearance; showDate?: boolean; onOpen: OpenInJudge }> = ({
  item,
  showDate,
  onOpen,
}) => (
  <button
    type="button"
    onClick={() => onOpen(item.species, appearanceMode(item))}
    className="w-full flex items-center gap-2.5 text-left rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 p-2.5 transition cursor-pointer"
  >
    <PokemonAvatar
      species={item.species}
      size="sm"
      isShadow={item.form === 'shadow'}
      maxForm={appearanceMode(item)}
    />
    <span className="min-w-0">
      <span className="block text-sm font-black text-slate-900">
        ⭐ {item.displayName}
        {showDate && <span className="ml-1.5 text-xs font-bold text-indigo-600">{shortDate(item.date)}</span>}
      </span>
      <span className="block text-xs font-bold text-amber-800">{describeHits(item)}</span>
      <span className="block text-[11px] text-slate-500">{item.places.join(' / ')}</span>
    </span>
  </button>
);

const DayView: React.FC<{ day: DigestDay; showDate?: boolean; onOpen: OpenInJudge }> = ({
  day,
  showDate,
  onOpen,
}) => (
  <div className="space-y-2">
    {day.stars.length === 0 && (
      <p className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-500">
        고른 용도에 맞는 포켓몬이 없어요.
      </p>
    )}
    {day.stars.map((a) => (
      <StarRow key={a.key} item={a} showDate={showDate} onOpen={onOpen} />
    ))}
    {day.others.length > 0 && (
      <p className="text-xs text-slate-600 leading-relaxed">
        <strong>그 밖에:</strong>{' '}
        {day.others.map((a) => (showDate ? `${shortDate(a.date)} ${a.displayName}` : a.displayName)).join(', ')}
      </p>
    )}
    {day.events.length > 0 && (
      <p className="text-xs text-slate-600 leading-relaxed">
        <strong>이벤트:</strong>{' '}
        {day.events
          .map((e) =>
            showDate
              ? `${shortDate(e.startDate)} ${e.title}`
              : e.endDate > e.startDate
              ? `${e.title} (~${shortDate(e.endDate)})`
              : e.title
          )
          .join(', ')}
      </p>
    )}
  </div>
);

interface AlertModalProps {
  open: boolean;
  prefs: AlertPrefs;
  onPrefsChange: (next: AlertPrefs) => void;
  subscription: Subscription;
  digest: Digest | null;
  status: FeedStatus;
  onReload: () => void;
  onOpenPokemon: OpenInJudge;
  onClose: () => void;
}

export const AlertModal: React.FC<AlertModalProps> = ({
  open,
  prefs,
  onPrefsChange,
  subscription,
  digest,
  status,
  onReload,
  onOpenPokemon,
  onClose,
}) => {
  const [range, setRange] = useState<'today' | 'week'>('today');
  const [query, setQuery] = useState('');
  const subscribeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const toggleUse = (use: AlertUse) =>
    onPrefsChange({
      ...prefs,
      uses: prefs.uses.includes(use) ? prefs.uses.filter((u) => u !== use) : [...prefs.uses, use],
    });
  const isFull = prefs.favorites.length >= MAX_FAVORITES;
  const addFavorite = (id: string) => {
    if (!isFull && !prefs.favorites.includes(id)) {
      onPrefsChange({ ...prefs, favorites: [...prefs.favorites, id] });
    }
    setQuery('');
  };
  const results = query.trim()
    ? searchPokemon(query, 12).filter((sp) => !prefs.favorites.includes(sp.id))
    : [];

  const chip = (active: boolean) =>
    `px-3 py-1.5 rounded-full text-xs font-extrabold border transition cursor-pointer ${
      active
        ? 'bg-indigo-600 text-white border-indigo-600'
        : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
    }`;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="alert-modal-title"
        className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 id="alert-modal-title" className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Bell className="w-5 h-5 text-amber-500" />
              오늘의 포켓몬 알림
            </h3>
            <p className="text-xs text-slate-500">쓸 곳과 원하는 포켓몬을 고르면 나오는 날 ⭐로 알려 줘요.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => subscribeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          className="w-full rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-3 py-2 text-left text-xs font-extrabold text-indigo-700 cursor-pointer"
        >
          {subscription.sub ? '✅ 폰 알림 구독 중 · 코드 보기와 해지 ↓' : '📱 매일 아침 폰으로 받기 ↓'}
        </button>

        <section className="space-y-2">
          <h4 className="text-sm font-extrabold text-slate-800">1. 어디에 쓸 포켓몬을 찾나요?</h4>
          <div className="flex flex-wrap gap-1.5">
            {ALERT_USES.map((u) => (
              <button
                key={u.id}
                type="button"
                aria-pressed={prefs.uses.includes(u.id)}
                onClick={() => toggleUse(u.id)}
                className={chip(prefs.uses.includes(u.id))}
              >
                {prefs.uses.includes(u.id) ? '✓ ' : ''}
                {u.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-xs font-bold text-slate-500">강조 기준</span>
            {(['S', 'A'] as const).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={prefs.minTier === t}
                onClick={() => onPrefsChange({ ...prefs, minTier: t })}
                className={chip(prefs.minTier === t)}
              >
                {t === 'S' ? 'S등급 이상' : 'A등급 이상 (더 많이)'}
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-2">
          <h4 className="text-sm font-extrabold text-slate-800">
            2. 꼭 잡고 싶은 포켓몬 ({prefs.favorites.length}/{MAX_FAVORITES})
          </h4>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
            <input
              type="text"
              value={query}
              disabled={isFull}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing && results[0]) {
                  e.preventDefault();
                  addFavorite(results[0].id);
                }
              }}
              aria-label="찜할 포켓몬 검색"
              placeholder={isFull ? '30마리를 모두 골랐어요' : '이름이나 초성 (예: ㅁㅁㄲㄹ)'}
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-indigo-500 outline-none text-sm text-slate-800"
            />
          </div>
          {query.trim() && (
            <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
              {results.length === 0 ? (
                <p className="p-3 text-xs text-slate-500">찾는 포켓몬이 없거나 이미 골랐어요.</p>
              ) : (
                results.map((sp) => (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => addFavorite(sp.id)}
                    className="w-full flex items-center gap-2 px-3 py-1.5 text-left hover:bg-indigo-50 cursor-pointer"
                  >
                    <PokemonAvatar species={sp} size="sm" />
                    <span className="text-sm font-bold text-slate-800">{sp.nameKo}</span>
                  </button>
                ))
              )}
            </div>
          )}
          {prefs.favorites.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {prefs.favorites.map((id) => {
                const sp = getPokemonById(id);
                if (!sp) return null;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-label={`${sp.nameKo} 찜 빼기`}
                    onClick={() =>
                      onPrefsChange({ ...prefs, favorites: prefs.favorites.filter((f) => f !== id) })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold cursor-pointer"
                  >
                    <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                    {sp.nameKo}
                    <X className="w-3 h-3" />
                  </button>
                );
              })}
            </div>
          )}
          <p className="text-[11px] text-slate-500">진화 전 모습이 나와도 알려 줘요. 등급과 상관없이 맨 위에 보여요.</p>
        </section>

        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-extrabold text-slate-800">3. 요약 미리 보기</h4>
            <button
              type="button"
              onClick={onReload}
              disabled={status === 'loading'}
              className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-indigo-600 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${status === 'loading' ? 'animate-spin' : ''}`} />
              새로고침
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl">
            {(['today', 'week'] as const).map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={range === r}
                onClick={() => setRange(r)}
                className={`py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                  range === r ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500'
                }`}
              >
                {r === 'today'
                  ? `오늘${digest ? ` ${shortDate(digest.date)} ⭐${digest.today.stars.length}` : ''}`
                  : `앞으로 7일${digest ? ` ⭐${digest.week.stars.length}` : ''}`}
              </button>
            ))}
          </div>
          {status === 'stale' && (
            <p className="text-xs font-bold text-rose-600">새 자료를 받지 못해 전에 받은 자료로 보여 줘요.</p>
          )}
          {digest ? (
            <>
              <DayView
                day={range === 'today' ? digest.today : digest.week}
                showDate={range === 'week'}
                onOpen={onOpenPokemon}
              />
              {range === 'today' && digest.leagues.length > 0 && (
                <p className="text-xs text-slate-600">
                  <strong>배틀리그:</strong> {digest.leagues.join(', ')}
                </p>
              )}
              {digest.unknownNames.length > 0 && (
                <p className="text-[11px] text-slate-500">
                  아직 도감에 없는 포켓몬 {digest.unknownNames.length}마리는 빠져 있어요.
                </p>
              )}
            </>
          ) : (
            <p className="text-xs text-slate-500">
              {status === 'error' ? '자료를 받지 못했어요. 인터넷을 확인하고 새로고침해 주세요.' : '불러오는 중...'}
            </p>
          )}
        </section>

        <div ref={subscribeRef}>
          <SubscribeSection subscription={subscription} digest={digest} />
        </div>

        <div className="border-t border-slate-100 pt-3 space-y-1 text-[11px] text-slate-500 leading-relaxed">
          <p>평소 야생 포켓몬과 일부 이벤트의 등장 목록은 자료에 없어서 알려 줄 수 없어요.</p>
          <p>
            자료 출처:{' '}
            <a href="https://leekduck.com" target="_blank" rel="noreferrer" className="underline">
              LeekDuck.com
            </a>{' '}
            (
            <a href="https://github.com/bigfoott/ScrapedDuck" target="_blank" rel="noreferrer" className="underline">
              ScrapedDuck
            </a>
            )
          </p>
        </div>
      </div>
    </div>
  );
};

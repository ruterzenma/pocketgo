import React, { useState } from 'react';
import { Flame, Orbit } from 'lucide-react';
import { PokemonSpecies } from '../types/pokemon';
import { getPokemonSpriteUrl, TYPE_STYLE_MAP } from '../data';
import { MaxFormState } from '../utils/dynamaxMeta';

interface PokemonAvatarProps {
  species: PokemonSpecies;
  isShadow?: boolean;
  maxForm?: MaxFormState;
  size?: 'sm' | 'md' | 'lg';
}

export const PokemonAvatar: React.FC<PokemonAvatarProps> = ({
  species,
  isShadow = false,
  maxForm = 'none',
  size = 'md',
}) => {
  const [imgError, setImgError] = useState(false);
  const primaryType = species.types[0] || '노말';
  const style = TYPE_STYLE_MAP[primaryType];
  const isDmax = maxForm === 'dynamax' || maxForm === 'gigantamax';

  const dims =
    size === 'sm'
      ? 'w-11 h-11 text-xs'
      : size === 'lg'
      ? 'w-28 h-28 sm:w-32 sm:h-32 text-xl'
      : 'w-16 h-16 text-sm';

  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-2xl ${style.bg} border ${style.border} shrink-0 select-none ${dims} ${
        isShadow
          ? 'ring-2 ring-purple-500/70 shadow-lg shadow-purple-500/20'
          : isDmax
          ? 'ring-2 ring-pink-500/80 shadow-lg shadow-rose-500/25'
          : ''
      }`}
    >
      {!imgError ? (
        <img
          key={species.dex}
          src={getPokemonSpriteUrl(species)}
          alt={species.nameKo}
          loading="lazy"
          onError={() => setImgError(true)}
          className={`w-[86%] h-[86%] object-contain drop-shadow-sm transition-transform ${
            isShadow
              ? 'drop-shadow-[0_0_8px_rgba(168,85,247,0.65)]'
              : isDmax
              ? 'drop-shadow-[0_0_10px_rgba(244,63,94,0.6)]'
              : ''
          }`}
        />
      ) : (
        <span className={`font-extrabold ${style.text}`}>#{species.dex}</span>
      )}

      {isShadow && (
        <span
          title="그림자 포켓몬"
          className="absolute -top-1.5 -right-1.5 inline-flex items-center gap-0.5 rounded-full bg-purple-600 px-1.5 py-0.5 text-[10px] font-bold text-white shadow"
        >
          <Flame className="w-3 h-3 fill-purple-200 text-purple-100" />
          {size === 'lg' && <span>그림자</span>}
        </span>
      )}

      {isDmax && !isShadow && (
        <span
          title={maxForm === 'gigantamax' ? '거다이맥스 포켓몬' : '다이맥스 포켓몬'}
          className="absolute -top-1.5 -right-1.5 inline-flex items-center gap-0.5 rounded-full bg-gradient-to-r from-rose-600 to-fuchsia-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white shadow"
        >
          <Orbit className="w-3 h-3 text-pink-100" />
          {size === 'lg' && <span>{maxForm === 'gigantamax' ? '거다이맥스' : '다이맥스'}</span>}
        </span>
      )}
    </div>
  );
};

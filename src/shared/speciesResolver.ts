import { POKEMON_LIST } from '../data';
import { PokemonSpecies } from '../types/pokemon';

// 피드의 영어 이름("Shadow Dratini", "Landorus (Therian Forme)")을 도감 포켓몬으로 바꾼다.

export type AppearanceForm = 'normal' | 'shadow' | 'mega' | 'dynamax' | 'gigantamax';

export interface ResolvedName {
  species: PokemonSpecies;
  form: AppearanceForm;
  isCostume: boolean;
  /** 폼까지 정확히 찾았는지. false면 이름만 알 수 있고 등급은 믿을 수 없다 */
  exact: boolean;
  displayName: string;
}

const REGION_WORDS = ['alolan', 'galarian', 'hisuian', 'paldean'];

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/♀/g, ' female')
    .replace(/♂/g, ' male')
    .replace(/[^a-z0-9% ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeForm(text: string): string {
  return normalize(text)
    .replace(/\b(formes?|forms?|style|cloak|mode|size|breed)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitForm(name: string): { base: string; form: string } {
  const m = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(name);
  return m ? { base: normalize(m[1]), form: normalizeForm(m[2]) } : { base: normalize(name), form: '' };
}

const byFullName = new Map<string, PokemonSpecies>(); // "base|form"
const byBase = new Map<string, PokemonSpecies[]>();

for (const sp of POKEMON_LIST) {
  const { base, form } = splitForm(sp.nameEn);
  byFullName.set(`${base}|${form}`, sp);
  // "Mime (Jr)"처럼 괄호가 이름의 일부인 경우도 찾을 수 있게 붙여 쓴 이름도 넣는다
  if (form && !REGION_WORDS.includes(form)) {
    const joined = `${base} ${form}|`;
    if (!byFullName.has(joined)) byFullName.set(joined, sp);
  }
  byBase.set(base, [...(byBase.get(base) ?? []), sp]);
}

function stripFormKo(nameKo: string): string {
  return nameKo.replace(/\s*\([^)]*\)\s*$/, '');
}

/** 이름·폼을 도감 이름과 정확히 맞춰 본다. 지역·폼이 이름 앞에 오는 표기도 찾는다 */
function findExact(base: string, form: string): PokemonSpecies | undefined {
  const words = base.split(' ');
  if (REGION_WORDS.includes(words[0]) && words.length > 1) {
    const region = words[0];
    const rest = words.slice(1).join(' ');
    // 지역+폼 → 지역 → 폼 순서. 폼을 먼저 보면 가라르 불비달마가 일반 불비달마로 잡힌다
    const tries = form ? [`${region} ${form}`, `${form} ${region}`, region, form] : [region];
    for (const t of tries) {
      const hit = byFullName.get(`${rest}|${t}`);
      if (hit) return hit;
    }
    return undefined;
  }
  const direct = byFullName.get(`${base}|${form}`);
  if (direct || form) return direct;
  // "Black Kyurem", "Origin Forme Dialga"처럼 폼이 앞에 붙은 이름
  for (let i = 1; i < words.length; i++) {
    const lead = normalizeForm(words.slice(0, i).join(' '));
    const hit = lead && byFullName.get(`${words.slice(i).join(' ')}|${lead}`);
    if (hit) return hit;
  }
  return undefined;
}

export function resolveSpeciesName(raw: string, forcedForm?: AppearanceForm): ResolvedName | null {
  let name = raw.trim();
  const isCostume = /\swearing\s/i.test(name);
  name = name.replace(/\s+wearing\s.*$/i, '');

  let form: AppearanceForm = forcedForm ?? 'normal';
  let megaPrefix = '메가';
  const prefix = /^(shadow|mega|primal|dynamax|gigantamax)\s+/i.exec(name);
  if (prefix) {
    const word = prefix[1].toLowerCase();
    if (word === 'primal') megaPrefix = '원시';
    form = word === 'primal' ? 'mega' : (word as AppearanceForm);
    name = name.slice(prefix[0].length);
  }
  let megaSuffix = '';
  if (form === 'mega') {
    const xy = /\s+([XYZ])$/i.exec(name);
    if (xy) {
      megaSuffix = xy[1].toUpperCase();
      name = name.slice(0, xy.index);
    }
  }

  let { base, form: speciesForm } = splitForm(name);
  let species = findExact(base, speciesForm);
  const firstWord = base.split(' ')[0];
  if (!species && REGION_WORDS.includes(firstWord)) {
    base = base.slice(firstWord.length + 1);
    speciesForm = speciesForm || firstWord;
  }

  let exact = Boolean(species);
  if (!species) {
    const candidates = byBase.get(base);
    if (!candidates) return null;
    const plain = candidates.filter((c) => !c.formLabel);
    // 폼을 말하지 않았고 기본 모습이 하나뿐일 때만 정확하다고 본다
    if (!speciesForm && (plain.length === 1 || candidates.length === 1)) {
      species = plain[0] ?? candidates[0];
      exact = true;
    } else {
      species = plain[0] ?? candidates[0];
    }
  }

  const nameKo = exact ? species.nameKo : stripFormKo(species.nameKo);
  const label =
    form === 'shadow'
      ? `그림자 ${nameKo}`
      : form === 'mega'
      ? `${megaPrefix}${nameKo}${megaSuffix}`
      : form === 'dynamax'
      ? `다이맥스 ${nameKo}`
      : form === 'gigantamax'
      ? `거다이맥스 ${nameKo}`
      : nameKo;

  return { species, form, isCostume, exact, displayName: isCostume ? `의상 ${label}` : label };
}

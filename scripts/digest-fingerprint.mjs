// 요약·강조 판정에 쓰는 파일들의 지문. 앱(사이트)과 NAS 발송기의 규칙이 같은지 비교하는 데 쓴다.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const FILES = [
  'src/shared/digest.ts',
  'src/shared/speciesResolver.ts',
  'src/data/pokemonDb.json',
  'src/utils/dynamaxMeta.ts',
  'src/utils/eventCalendar.ts',
];

export function digestFingerprint() {
  const hash = createHash('sha256');
  for (const f of FILES) hash.update(readFileSync(new URL(`../${f}`, import.meta.url)));
  return hash.digest('hex').slice(0, 16);
}

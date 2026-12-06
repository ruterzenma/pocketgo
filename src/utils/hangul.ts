const CHOSUNG = [
  'ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ',
  'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ',
];

const JUNGSUNG = [
  'ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅙ',
  'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ',
];

const JONGSUNG = [
  '', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ',
  'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ',
  'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ',
];

export function extractChosung(text: string): string {
  let result = '';
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i) - 0xac00;
    if (code >= 0 && code <= 11171) {
      const cho = Math.floor(code / 588);
      result += CHOSUNG[cho];
    } else {
      result += text[i];
    }
  }
  return result;
}

export function decomposeHangul(text: string): string {
  let result = '';
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i) - 0xac00;
    if (code >= 0 && code <= 11171) {
      const cho = Math.floor(code / 588);
      const jung = Math.floor((code % 588) / 28);
      const jong = code % 28;
      result += CHOSUNG[cho] + JUNGSUNG[jung] + JONGSUNG[jong];
    } else {
      result += text[i].toLowerCase();
    }
  }
  return result;
}

export function isChosungOnly(text: string): boolean {
  const trimmed = text.replace(/\s+/g, '');
  if (!trimmed) return false;
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (!CHOSUNG.includes(ch)) return false;
  }
  return true;
}

export function jamoSimilarity(a: string, b: string): number {
  const s1 = decomposeHangul(a.replace(/\s+/g, ''));
  const s2 = decomposeHangul(b.replace(/\s+/g, ''));
  if (s1 === s2) return 1;
  if (!s1.length || !s2.length) return 0;

  const dp: number[][] = Array.from({ length: s1.length + 1 }, () =>
    new Array(s2.length + 1).fill(0)
  );
  for (let i = 0; i <= s1.length; i++) dp[i][0] = i;
  for (let j = 0; j <= s2.length; j++) dp[0][j] = j;

  for (let i = 1; i <= s1.length; i++) {
    for (let j = 1; j <= s2.length; j++) {
      const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  const dist = dp[s1.length][s2.length];
  return 1 - dist / Math.max(s1.length, s2.length);
}

export function withTopicParticle(word: string): string {
  const clean = word.replace(/\s*\([^)]+\)\s*$/, '').trim();
  if (!clean) return word;
  const lastCode = clean.charCodeAt(clean.length - 1) - 0xac00;
  if (lastCode >= 0 && lastCode <= 11171) {
    const hasJong = lastCode % 28 !== 0;
    return `${word}${hasJong ? '은' : '는'}`;
  }
  return `${word}는`;
}


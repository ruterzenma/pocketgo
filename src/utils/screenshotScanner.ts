import { createWorker, OEM, Worker } from 'tesseract.js';
import { IVSpread, PokemonSpecies } from '../types/pokemon';
import { matchPokemonFromOcrCandidates, POKEMON_LIST } from '../data';
import { MaxFormState } from './dynamaxMeta';
import { calculateCP, CPM_TABLE } from './pogoMath';

export interface ScanResult {
  iv?: IVSpread;
  ivConfidence: 'high' | 'medium' | 'low';
  cp?: number;
  isShadow?: boolean;
  maxForm?: MaxFormState;
  matchedSpecies?: PokemonSpecies;
  cpCandidates: PokemonSpecies[];
  barsPreviewUrl?: string;
  method: 'gemini' | 'local';
  statusNote: string;
  elapsedMs?: number;
}

let sharedWorkerPromise: Promise<Worker> | null = null;

export function preloadScannerEngine(): void {
  if (sharedWorkerPromise || typeof window === 'undefined') return;
  sharedWorkerPromise = createWorker('kor', OEM.LSTM_ONLY).catch((err) => {
    sharedWorkerPromise = null;
    throw err;
  });
}

async function getSharedOcrWorker(): Promise<Worker> {
  if (!sharedWorkerPromise) {
    sharedWorkerPromise = createWorker('kor', OEM.LSTM_ONLY).catch((err) => {
      sharedWorkerPromise = null;
      throw err;
    });
  }
  return sharedWorkerPromise;
}

interface BarBand {
  centerY: number;
  minY: number;
  maxY: number;
  leftX: number;
  rightX: number;
}

function isPureCardWhite(r: number, g: number, b: number): boolean {
  return r >= 242 && g >= 242 && b >= 242;
}

function isDividerOrWhite(r: number, g: number, b: number): boolean {
  // Pure white card or 2px segment divider (allowing warm JPEG chroma subsampling next to orange/pink bars)
  return r >= 232 && g >= 214 && b >= 204;
}

function isBarBodyPixel(r: number, g: number, b: number): boolean {
  // Inside the pure-white appraisal card, EVERY pixel of a stat bar — whether orange filled,
  // coral-pink filled (15), gray unfilled track, OR the 2px orange-to-gray anti-aliased boundary —
  // is darker than pure white (min <= 238) and bright enough not to be dark text!
  if (r >= 242 && g >= 242 && b >= 242) return false;
  const minC = Math.min(r, g, b);
  const maxC = Math.max(r, g, b);
  return minC <= 238 && maxC >= 185 && r + g + b >= 300;
}

export function detectIvBarsFromCanvas(img: HTMLImageElement): {
  iv?: IVSpread;
  confidence: 'high' | 'medium' | 'low';
  isShadowHint: boolean;
  isDynamaxSkyHint: boolean;
  barsPreviewUrl?: string;
} {
  const natW = Math.max(1, img.naturalWidth || img.width);
  const natH = Math.max(1, img.naturalHeight || img.height);
  const targetW = Math.min(600, natW);
  const scale = targetW / natW;
  const targetH = Math.round(natH * scale);

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { confidence: 'low', isShadowHint: false, isDynamaxSkyHint: false };

  ctx.drawImage(img, 0, 0, targetW, targetH);
  const { data } = ctx.getImageData(0, 0, targetW, targetH);

  const pxAt = (x: number, y: number): [number, number, number] => {
    const cx = Math.min(targetW - 1, Math.max(0, x));
    const cy = Math.min(targetH - 1, Math.max(0, y));
    const idx = (cy * targetW + cx) * 4;
    return [data[idx], data[idx + 1], data[idx + 2]];
  };

  // Detect purple shadow flame aura in upper-middle Pokemon area
  let shadowPurplePixels = 0;
  const sYStart = Math.floor(targetH * 0.18);
  const sYEnd = Math.floor(targetH * 0.45);
  const sXStart = Math.floor(targetW * 0.22);
  const sXEnd = Math.floor(targetW * 0.78);
  for (let y = sYStart; y < sYEnd; y += 3) {
    for (let x = sXStart; x < sXEnd; x += 3) {
      const [r, g, b] = pxAt(x, y);
      if (b >= 150 && r >= 115 && g <= 85 && b - g >= 75 && r - g >= 45) {
        shadowPurplePixels++;
      }
    }
  }
  const isShadowHint = shadowPurplePixels >= Math.max(45, (targetW / 600) * 75);

  // Detect crimson-magenta Dynamax Power Spot background aura in top sky (y: 2% ~ 20%)
  let dmaxCrimsonPixels = 0;
  for (let y = Math.floor(targetH * 0.02); y < Math.floor(targetH * 0.2); y += 4) {
    for (let x = Math.floor(targetW * 0.08); x < Math.floor(targetW * 0.92); x += 4) {
      const [r, g, b] = pxAt(x, y);
      // Distinct deep magenta/crimson Dynamax sky: high R, low G, medium-high B
      if (r >= 155 && g <= 65 && b >= 85 && b <= 185 && r - g >= 100) {
        dmaxCrimsonPixels++;
      }
    }
  }
  const isDynamaxSkyHint = !isShadowHint && dmaxCrimsonPixels >= Math.max(60, (targetW / 600) * 95);

  // Appraisal card is always in the lower half (y: 52% ~ 93%), below the green HP bar
  const scanYMin = Math.floor(targetH * 0.52);
  const scanYMax = Math.floor(targetH * 0.93);
  const scanXMin = Math.floor(targetW * 0.04);
  const scanXMax = Math.floor(targetW * 0.84);
  const maxDividerGap = Math.max(6, Math.round(targetW * 0.026));
  const whitePadOffset = Math.max(5, Math.round(targetW * 0.016));

  interface RowCandidate {
    y: number;
    leftX: number;
    rightX: number;
  }

  const rowCandidates: RowCandidate[] = [];

  const checkCandidateSpan = (
    y: number,
    runStart: number,
    lastBarX: number,
    bodyCnt: number
  ): RowCandidate | null => {
    const span = lastBarX - runStart;
    if (span < targetW * 0.22 || span > targetW * 0.66) return null;
    if (bodyCnt < span * 0.8) return null;

    // Immediately left and right of the bar must be pure white appraisal card background
    const [lr, lg, lb] = pxAt(runStart - whitePadOffset, y);
    const [rr, rg, rb] = pxAt(lastBarX + whitePadOffset, y);
    if (!isPureCardWhite(lr, lg, lb) || !isPureCardWhite(rr, rg, rb)) return null;

    return { y, leftX: runStart, rightX: lastBarX };
  };

  for (let y = scanYMin; y <= scanYMax; y++) {
    let bestRun: RowCandidate | null = null;
    let inRun = false;
    let runStart = 0;
    let lastBarX = 0;
    let gap = 0;
    let bodyCnt = 0;

    for (let x = scanXMin; x <= scanXMax; x++) {
      const [r, g, b] = pxAt(x, y);
      if (isBarBodyPixel(r, g, b)) {
        if (!inRun) {
          inRun = true;
          runStart = x;
          bodyCnt = 0;
        }
        lastBarX = x;
        gap = 0;
        bodyCnt++;
      } else if (inRun && isDividerOrWhite(r, g, b) && gap <= maxDividerGap) {
        gap++;
      } else if (inRun) {
        const cand = checkCandidateSpan(y, runStart, lastBarX, bodyCnt);
        if (cand && (!bestRun || cand.rightX - cand.leftX > bestRun.rightX - bestRun.leftX)) {
          bestRun = cand;
        }
        inRun = false;
      }
    }

    if (inRun) {
      const cand = checkCandidateSpan(y, runStart, lastBarX, bodyCnt);
      if (cand && (!bestRun || cand.rightX - cand.leftX > bestRun.rightX - bestRun.leftX)) {
        bestRun = cand;
      }
    }

    if (bestRun) {
      rowCandidates.push(bestRun);
    }
  }

  // Group adjacent y rows into horizontal bar bands
  const bands: BarBand[] = [];
  let i = 0;
  while (i < rowCandidates.length) {
    let j = i;
    while (
      j + 1 < rowCandidates.length &&
      rowCandidates[j + 1].y - rowCandidates[j].y <= 3 &&
      Math.abs(rowCandidates[j + 1].leftX - rowCandidates[i].leftX) <= 14
    ) {
      j++;
    }
    const slice = rowCandidates.slice(i, j + 1);
    const minBarH = Math.max(3, Math.round(targetH * 0.004));
    const maxBarH = Math.max(24, Math.round(targetH * 0.028));

    if (slice.length >= minBarH && slice.length <= maxBarH) {
      const midSlice = slice.slice(
        Math.floor(slice.length * 0.2),
        Math.max(Math.floor(slice.length * 0.2) + 1, Math.ceil(slice.length * 0.8))
      );
      const sortedLeft = [...midSlice].map((r) => r.leftX).sort((a, b) => a - b);
      const sortedRight = [...midSlice].map((r) => r.rightX).sort((a, b) => a - b);
      const mIdx = Math.floor(midSlice.length / 2);

      bands.push({
        centerY: (slice[0].y + slice[slice.length - 1].y) / 2,
        minY: slice[0].y,
        maxY: slice[slice.length - 1].y,
        leftX: sortedLeft[mIdx],
        rightX: sortedRight[mIdx],
      });
    }
    i = j + 1;
  }

  // Find best aligned triplet (Attack, Defense, HP)
  let bestTriplet: [BarBand, BarBand, BarBand] | null = null;
  let bestTripletScore = -1;

  for (let a = 0; a < bands.length; a++) {
    for (let b = a + 1; b < bands.length; b++) {
      for (let c = b + 1; c < bands.length; c++) {
        const b1 = bands[a];
        const b2 = bands[b];
        const b3 = bands[c];

        const leftDiff = Math.max(
          Math.abs(b1.leftX - b2.leftX),
          Math.abs(b2.leftX - b3.leftX),
          Math.abs(b1.leftX - b3.leftX)
        );
        const rightDiff = Math.max(
          Math.abs(b1.rightX - b2.rightX),
          Math.abs(b2.rightX - b3.rightX),
          Math.abs(b1.rightX - b3.rightX)
        );
        if (leftDiff > 12 || rightDiff > 12) continue;

        const dy1 = b2.centerY - b1.centerY;
        const dy2 = b3.centerY - b2.centerY;
        if (dy1 < targetH * 0.02 || dy1 > targetH * 0.14) continue;
        if (Math.abs(dy1 - dy2) > Math.max(8, dy1 * 0.22)) continue;

        const symmetryScore = 1000 - (leftDiff + rightDiff) * 8 - Math.abs(dy1 - dy2) * 10;
        if (symmetryScore > bestTripletScore) {
          bestTripletScore = symmetryScore;
          bestTriplet = [b1, b2, b3];
        }
      }
    }
  }

  if (!bestTriplet) {
    return { confidence: 'low', isShadowHint, isDynamaxSkyHint };
  }

  const [atkBand, defBand, staBand] = bestTriplet;
  const sharedLeftX = [atkBand.leftX, defBand.leftX, staBand.leftX].sort((a, b) => a - b)[1];
  const sharedRightX = [atkBand.rightX, defBand.rightX, staBand.rightX].sort((a, b) => a - b)[1];
  const barW = Math.max(15, sharedRightX - sharedLeftX);
  const divPad = barW * 0.015;

  const segments: [number, number][] = [
    [sharedLeftX, sharedLeftX + barW / 3 - divPad],
    [sharedLeftX + barW / 3 + divPad, sharedLeftX + (2 * barW) / 3 - divPad],
    [sharedLeftX + (2 * barW) / 3 + divPad, sharedRightX],
  ];

  // Measure each bar independently: in Pokemon GO, ANY individual stat equal to 15 turns coral-pink!
  const measureBarDiscrete = (band: BarBand): number => {
    const cy = Math.round(band.centerY);
    let ivVal = 0;
    let barPinkVotes = 0;

    for (let sIdx = 0; sIdx < 3; sIdx++) {
      const [segL, segR] = segments[sIdx];
      for (let k = 0; k < 5; k++) {
        const sx = Math.round(segL + ((k + 0.5) / 5) * (segR - segL));
        let sumR = 0;
        let sumG = 0;
        let sumB = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const [r, g, b] = pxAt(sx + dx, cy + dy);
            sumR += r;
            sumG += g;
            sumB += b;
          }
        }
        const avgR = sumR / 9;
        const avgG = sumG / 9;
        const avgB = sumB / 9;
        const chroma = avgR - Math.min(avgG, avgB);

        // Orange (~165 chroma) and Coral-Pink (~65..105 chroma) vs Unfilled Gray (~0..8 chroma)
        if (chroma >= 35) {
          ivVal = sIdx * 5 + k + 1;
          if (avgR >= 190 && avgB >= 100 && avgR - avgG >= 45 && Math.abs(avgG - avgB) <= 36) {
            barPinkVotes++;
          }
        }
      }
    }

    // Individual bar coral-pink means this specific stat is 15/15
    if (barPinkVotes >= 10) {
      return 15;
    }
    return ivVal;
  };

  const iv: IVSpread = {
    atk: measureBarDiscrete(atkBand),
    def: measureBarDiscrete(defBand),
    sta: measureBarDiscrete(staBand),
  };

  // Create visual verification crop of the 3 bars
  const padX = Math.round(targetW * 0.035);
  const padY = Math.round(targetH * 0.018);
  const cropX = Math.max(0, sharedLeftX - padX);
  const cropY = Math.max(0, atkBand.minY - padY);
  const cropW = Math.min(targetW - cropX, sharedRightX - cropX + padX);
  const cropH = Math.min(targetH - cropY, staBand.maxY - cropY + padY);

  const previewCanvas = document.createElement('canvas');
  previewCanvas.width = cropW;
  previewCanvas.height = cropH;
  const pCtx = previewCanvas.getContext('2d');
  let barsPreviewUrl: string | undefined;
  if (pCtx && cropW > 20 && cropH > 20) {
    pCtx.drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
    barsPreviewUrl = previewCanvas.toDataURL('image/png');
  }

  return {
    iv,
    confidence: 'high',
    isShadowHint,
    isDynamaxSkyHint,
    barsPreviewUrl,
  };
}

export function findSpeciesMatchingCpAndIv(cp: number, iv: IVSpread): PokemonSpecies[] {
  if (!cp || cp < 10) return [];
  const matches: PokemonSpecies[] = [];

  for (const sp of POKEMON_LIST) {
    let matched = false;
    for (let i = 0; i < CPM_TABLE.length; i++) {
      const c = calculateCP(sp.baseAtk, sp.baseDef, sp.baseSta, iv, CPM_TABLE[i].cpm);
      if (c === cp) {
        matched = true;
        break;
      }
      if (c > cp) break;
    }
    if (matched) matches.push(sp);
  }

  const tierOrder = { SS: 0, S: 1, A: 2, B: 3, C: 4, D: 5 };
  matches.sort((a, b) => {
    const bestA = Math.min(
      tierOrder[a.raidTier],
      tierOrder[a.greatLeagueTier],
      tierOrder[a.ultraLeagueTier],
      tierOrder[a.masterLeagueTier]
    );
    const bestB = Math.min(
      tierOrder[b.raidTier],
      tierOrder[b.greatLeagueTier],
      tierOrder[b.ultraLeagueTier],
      tierOrder[b.masterLeagueTier]
    );
    return bestA - bestB || a.dex - b.dex;
  });

  return matches.slice(0, 12);
}

/**
 * Builds ONE smooth anti-aliased grayscale composite canvas stacking:
 * 1) Top CP text (y: 4.4% ~ 9.1%, strictly above the white semicircle arc at 9.7%)
 * 2) Center Pokemon name (y: 39.0% ~ 45.2%, smooth contrast stretch removing faint gray pencil icon)
 * 3) Bottom leader speech line 1 (y: 90.0% ~ 94.6%, strictly line 1 "이 <포켓몬>(을)를...")
 */
function buildFastCompositeOcrCanvas(img: HTMLImageElement): HTMLCanvasElement {
  const srcW = Math.max(1, img.naturalWidth || img.width);
  const srcH = Math.max(1, img.naturalHeight || img.height);

  const outW = 520;
  const bandH = 68;
  const gapH = 14;
  const outH = bandH * 3 + gapH * 4;

  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const ctx = out.getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, outW, outH);

  const drawContrastStrip = (
    sxRatio: number,
    syRatio: number,
    swRatio: number,
    shRatio: number,
    destY: number,
    mode: 'whiteOnDark' | 'darkOnLight'
  ) => {
    const tmp = document.createElement('canvas');
    tmp.width = outW;
    tmp.height = bandH;
    const tCtx = tmp.getContext('2d', { willReadFrequently: true })!;
    tCtx.imageSmoothingEnabled = true;
    tCtx.imageSmoothingQuality = 'high';
    tCtx.fillStyle = '#ffffff';
    tCtx.fillRect(0, 0, outW, bandH);

    const sx = Math.floor(srcW * sxRatio);
    const sy = Math.floor(srcH * syRatio);
    const sw = Math.floor(srcW * swRatio);
    const sh = Math.floor(srcH * shRatio);

    const scale = Math.min((outW - 28) / Math.max(1, sw), (bandH - 10) / Math.max(1, sh));
    const dw = Math.round(sw * scale);
    const dh = Math.round(sh * scale);
    const dx = Math.round((outW - dw) / 2);
    const dy = Math.round((bandH - dh) / 2);

    tCtx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
    const imgData = tCtx.getImageData(0, 0, outW, bandH);
    const d = imgData.data;

    for (let i = 0; i < d.length; i += 4) {
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      let outGray = 255;

      if (mode === 'whiteOnDark') {
        // Map bright white CP text (minC 195..245) smoothly to dark ink (255..0)
        const minC = Math.min(r, g, b);
        if (minC >= 242) outGray = 0;
        else if (minC <= 195) outGray = 255;
        else outGray = Math.round(((242 - minC) / (242 - 195)) * 255);
      } else {
        // Smooth grayscale stretch: lum <= 105 -> black(0), lum >= 180 -> white(255, erases pencil icon!)
        const lum = (r + g + b) / 3;
        if (lum <= 105) outGray = 0;
        else if (lum >= 180) outGray = 255;
        else outGray = Math.round(((lum - 105) / (180 - 105)) * 255);
      }

      d[i] = outGray;
      d[i + 1] = outGray;
      d[i + 2] = outGray;
    }

    ctx.putImageData(imgData, 0, destY);
  };

  // Strip 1: Top CP text (strictly above white CP semicircle arc)
  drawContrastStrip(0.24, 0.044, 0.52, 0.047, gapH, 'whiteOnDark');

  // Strip 2: Center Pokemon Name ("야도란", "타격귀")
  drawContrastStrip(0.22, 0.39, 0.56, 0.062, gapH * 2 + bandH, 'darkOnLight');

  // Strip 3: Bottom Speech Bubble Line 1 ("이 타격귀(을)를 잡은 날과 장소는...")
  drawContrastStrip(0.04, 0.9, 0.84, 0.046, gapH * 3 + bandH * 2, 'darkOnLight');

  return out;
}

async function scanWithGeminiVision(
  dataUrl: string,
  apiKey: string
): Promise<Partial<ScanResult> | null> {
  const base64 = dataUrl.split(',')[1];
  if (!base64) return null;
  const mimeMatch = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,/);
  const mimeType = mimeMatch ? mimeMatch[1] : 'image/png';

  const prompt = `이 이미지는 포켓몬GO(Pokemon GO)의 포켓몬 정보 또는 '포켓몬을 조사한다' 화면입니다.
다음 JSON 형식으로만 정확히 응답해 주세요:
{
  "pokemonNameKo": "한국어 포켓몬 이름 (예: 야도란, 타격귀, 망나뇽)",
  "pokemonNameEn": "영어 포켓몬 이름 (예: Slowbro, Sawk)",
  "cp": 숫자 또는 null,
  "atk": 0~15 사이 정수 또는 null,
  "def": 0~15 사이 정수 또는 null,
  "sta": 0~15 사이 정수 또는 null,
  "isShadow": true 또는 false
}`;

  const resp = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      apiKey
    )}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mimeType, data: base64 } },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.1,
        },
      }),
    }
  );

  if (!resp.ok) return null;
  const json = await resp.json();
  const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) return null;

  const parsed = JSON.parse(rawText);
  const candidates = [parsed.pokemonNameKo, parsed.pokemonNameEn].filter(Boolean);
  const matchedSpecies = matchPokemonFromOcrCandidates(candidates);

  const hasIv =
    typeof parsed.atk === 'number' &&
    typeof parsed.def === 'number' &&
    typeof parsed.sta === 'number';

  return {
    matchedSpecies,
    cp: typeof parsed.cp === 'number' ? parsed.cp : undefined,
    iv: hasIv
      ? {
          atk: Math.min(15, Math.max(0, Math.round(parsed.atk))),
          def: Math.min(15, Math.max(0, Math.round(parsed.def))),
          sta: Math.min(15, Math.max(0, Math.round(parsed.sta))),
        }
      : undefined,
    isShadow: Boolean(parsed.isShadow),
  };
}

export async function analyzePokemonScreenshot(
  fileOrDataUrl: File | string,
  geminiApiKey?: string,
  onProgress?: (msg: string) => void,
  onInstantBarDetected?: (partial: { iv: IVSpread; isShadow: boolean; maxForm?: MaxFormState }) => void
): Promise<ScanResult> {
  const t0 = performance.now();

  const dataUrl =
    typeof fileOrDataUrl === 'string'
      ? fileOrDataUrl
      : await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = reject;
          reader.readAsDataURL(fileOrDataUrl);
        });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = dataUrl;
  });

  // STAGE 1: Instant synchronous Canvas IV bar analysis (<15ms)
  const barAnalysis = detectIvBarsFromCanvas(img);
  const initialMaxForm: MaxFormState = barAnalysis.isShadowHint
    ? 'shadow'
    : barAnalysis.isDynamaxSkyHint
    ? 'dynamax'
    : 'none';
  if (barAnalysis.iv) {
    onInstantBarDetected?.({
      iv: barAnalysis.iv,
      isShadow: barAnalysis.isShadowHint,
      maxForm: initialMaxForm,
    });
  }

  if (geminiApiKey && geminiApiKey.trim().length > 10) {
    try {
      onProgress?.('AI 비전으로 포켓몬 이름 인식 중...');
      const aiRes = await scanWithGeminiVision(dataUrl, geminiApiKey.trim());
      if (aiRes) {
        const finalIv = barAnalysis.confidence === 'high' && barAnalysis.iv ? barAnalysis.iv : aiRes.iv;
        const cpCands =
          !aiRes.matchedSpecies && aiRes.cp && finalIv
            ? findSpeciesMatchingCpAndIv(aiRes.cp, finalIv)
            : [];
        const elapsedMs = Math.round(performance.now() - t0);
        return {
          iv: finalIv,
          ivConfidence: barAnalysis.confidence === 'high' ? 'high' : aiRes.iv ? 'medium' : 'low',
          cp: aiRes.cp,
          isShadow: aiRes.isShadow ?? barAnalysis.isShadowHint,
          matchedSpecies: aiRes.matchedSpecies,
          cpCandidates: cpCands,
          barsPreviewUrl: barAnalysis.barsPreviewUrl,
          method: 'gemini',
          elapsedMs,
          statusNote: aiRes.matchedSpecies
            ? `스캔 완료 (${(elapsedMs / 1000).toFixed(1)}초): ${aiRes.matchedSpecies.nameKo}`
            : '개체치 분석 완료! 포켓몬 이름을 확인해 주세요.',
        };
      }
    } catch {
      // Fall back to local engine
    }
  }

  // STAGE 2: Single-pass smooth grayscale OCR on compact 3-strip composite
  let detectedCp: number | undefined;
  let matchedSpecies: PokemonSpecies | undefined;
  let ocrShadow = false;
  let ocrMaxForm: MaxFormState | undefined;

  try {
    onProgress?.(
      barAnalysis.iv
        ? `개체치(${barAnalysis.iv.atk}/${barAnalysis.iv.def}/${barAnalysis.iv.sta}) 완료! 이름·CP 읽는 중...`
        : '포켓몬 이름 및 CP 읽는 중...'
    );
    const worker = await getSharedOcrWorker();
    const compositeCanvas = buildFastCompositeOcrCanvas(img);
    const ocrRes = await worker.recognize(compositeCanvas);
    const rawText = ocrRes.data.text || '';

    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length >= 1);

    // Extract CP from top line (ignoring date strings like 2026-12-)
    for (const line of lines.slice(0, 2)) {
      if (line.includes('202') && line.includes('-')) continue;
      const digitsOnly = line.replace(/[^0-9]/g, ' ').trim().split(/\s+/);
      for (const tok of digitsOnly) {
        const num = Number(tok);
        if (num >= 10 && num <= 6500) {
          detectedCp = num;
          break;
        }
      }
      if (detectedCp) break;
    }

    if (rawText.includes('거다이맥스')) {
      ocrMaxForm = 'gigantamax';
    } else if (rawText.includes('다이맥스')) {
      ocrMaxForm = 'dynamax';
    } else if (rawText.includes('그림자') || rawText.includes('화풀이')) {
      ocrShadow = true;
    }

    matchedSpecies = matchPokemonFromOcrCandidates(lines);
  } catch {
    // Graceful fallback if offline
  }

  const cpCandidates =
    detectedCp && barAnalysis.iv ? findSpeciesMatchingCpAndIv(detectedCp, barAnalysis.iv) : [];

  // Cross-verify: if OCR failed OR OCR picked a species that CANNOT mathematically have this CP+IV,
  // while cpCandidates is non-empty, check if one of cpCandidates is close or unique!
  if (!matchedSpecies && cpCandidates.length === 1) {
    matchedSpecies = cpCandidates[0];
  } else if (
    matchedSpecies &&
    detectedCp &&
    barAnalysis.iv &&
    cpCandidates.length > 0 &&
    !cpCandidates.some((c) => c.dex === matchedSpecies!.dex)
  ) {
    // OCR misread a character AND exact CP+IV narrows down valid species:
    if (cpCandidates.length === 1) {
      matchedSpecies = cpCandidates[0];
    }
  }

  const elapsedMs = Math.round(performance.now() - t0);
  const secStr = `${(elapsedMs / 1000).toFixed(2)}초`;

  const notes: string[] = [];
  if (barAnalysis.iv) {
    notes.push(`개체치 ${barAnalysis.iv.atk}/${barAnalysis.iv.def}/${barAnalysis.iv.sta}`);
  }
  if (matchedSpecies) {
    notes.push(`${matchedSpecies.nameKo}`);
  }
  if (detectedCp) {
    notes.push(`CP ${detectedCp}`);
  }

  const statusNote =
    notes.length > 0
      ? `스캔 성공 (${secStr}) — ${notes.join(' · ')}`
      : `'포켓몬을 조사한다' 막대가 보이는 캡처를 올리거나 아래에서 직접 선택해 주세요`;

  const finalShadow = ocrShadow || barAnalysis.isShadowHint;
  const finalMaxForm: MaxFormState = finalShadow
    ? 'shadow'
    : ocrMaxForm ?? (barAnalysis.isDynamaxSkyHint ? 'dynamax' : 'none');

  return {
    iv: barAnalysis.iv,
    ivConfidence: barAnalysis.confidence,
    cp: detectedCp,
    isShadow: finalShadow,
    maxForm: finalMaxForm,
    matchedSpecies,
    cpCandidates: matchedSpecies ? [] : cpCandidates,
    barsPreviewUrl: barAnalysis.barsPreviewUrl,
    method: 'local',
    elapsedMs,
    statusNote,
  };
}

export function generateSampleAppraisalScreenshot(preset: 'raid' | 'pvp' | 'trophy'): string {
  const c = document.createElement('canvas');
  c.width = 480;
  c.height = 1024;
  const ctx = c.getContext('2d')!;

  const cfg =
    preset === 'raid'
      ? { name: '망나뇽', cp: 3792, atk: 15, def: 14, sta: 15, sky1: '#1e3a8a', sky2: '#3b82f6' }
      : preset === 'pvp'
      ? { name: '마릴리', cp: 1499, atk: 0, def: 15, sta: 15, sky1: '#0369a1', sky2: '#38bdf8' }
      : { name: '야도란', cp: 1163, atk: 15, def: 15, sta: 15, sky1: '#0e7490', sky2: '#0284c7' };

  const grad = ctx.createLinearGradient(0, 0, 0, 500);
  grad.addColorStop(0, cfg.sky1);
  grad.addColorStop(1, cfg.sky2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 480, 1024);

  // Top CP text (y ~ 7%)
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 38px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`CP ${cfg.cp}`, 240, 74);

  // White Pokemon info card lower half
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(0, 345, 480, 679, 28);
  ctx.fill();

  // Pokemon Korean Name at y ~ 42.5%
  ctx.fillStyle = '#475569';
  ctx.font = 'bold 32px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(cfg.name, 240, 438);

  // Soft background behind leader
  ctx.fillStyle = '#fce7f3';
  ctx.fillRect(0, 490, 480, 415);

  // White Appraisal Stamp Overlay Card
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(32, 715, 212, 185, 10);
  ctx.fill();

  // Draw 3 IV bars (Attack, Defense, HP) with 5|5|5 segments (per-bar pink when val === 15!)
  const labels = ['공격', '방어', 'HP'];
  const vals = [cfg.atk, cfg.def, cfg.sta];
  const barLeft = 54;
  const barWidth = 164;
  const barHeight = 9;
  const startY = 782;
  const gapY = 44;

  vals.forEach((val, idx) => {
    const y = startY + idx * gapY;
    ctx.fillStyle = '#b91c1c';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(labels[idx], barLeft, y - 8);

    ctx.fillStyle = '#dcdcdc';
    ctx.fillRect(barLeft, y, barWidth, barHeight);

    if (val > 0) {
      ctx.fillStyle = val === 15 ? '#e17e83' : '#ef921c';
      ctx.fillRect(barLeft, y, Math.round((val / 15) * barWidth), barHeight);
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(barLeft + Math.round(barWidth / 3) - 1, y, 2, barHeight);
    ctx.fillRect(barLeft + Math.round((barWidth * 2) / 3) - 1, y, 2, barHeight);
  });

  // Leader speech bubble at bottom (y ~ 89%..98%)
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(10, 905, 460, 110);
  ctx.fillStyle = '#334155';
  ctx.font = '18px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`이 ${cfg.name}(을)를 잡은 날과 장소는 2026-12-`, 32, 938);

  return c.toDataURL('image/png');
}

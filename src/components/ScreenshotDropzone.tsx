import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, ImagePlus, Loader2, Sparkles, Wand2 } from 'lucide-react';
import { IVSpread, PokemonSpecies } from '../types/pokemon';
import { MaxFormState } from '../utils/dynamaxMeta';
import {
  analyzePokemonScreenshot,
  generateSampleAppraisalScreenshot,
  preloadScannerEngine,
  ScanResult,
} from '../utils/screenshotScanner';

interface ScreenshotDropzoneProps {
  geminiApiKey?: string;
  onScanApply: (payload: {
    species?: PokemonSpecies;
    iv?: IVSpread;
    cp?: number;
    isShadow?: boolean;
    maxForm?: MaxFormState;
  }) => void;
  onOpenAiSettings: () => void;
}

export const ScreenshotDropzone: React.FC<ScreenshotDropzoneProps> = ({
  geminiApiKey,
  onScanApply,
  onOpenAiSettings,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [progressMsg, setProgressMsg] = useState('');
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<ScanResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Pre-warm OCR worker in background so first scan has zero cold-start delay
  useEffect(() => {
    const timer = window.setTimeout(() => {
      preloadScannerEngine();
    }, 300);
    return () => window.clearTimeout(timer);
  }, []);

  const runScan = useCallback(
    async (source: File | string) => {
      setScanning(true);
      setProgressMsg('개체치 막대 즉시 스캔 중...');
      if (typeof source === 'string') {
        setThumbUrl(source);
      } else {
        const objUrl = URL.createObjectURL(source);
        setThumbUrl(objUrl);
      }

      try {
        const res = await analyzePokemonScreenshot(
          source,
          geminiApiKey,
          (msg) => setProgressMsg(msg),
          (instant) => {
            // Apply 15/15/15 or partial IVs in ~15ms before OCR finishes!
            onScanApply({
              iv: instant.iv,
              isShadow: instant.isShadow,
              maxForm: instant.maxForm,
            });
          }
        );
        setLastResult(res);
        onScanApply({
          species: res.matchedSpecies,
          iv: res.iv,
          cp: res.cp,
          isShadow: res.isShadow,
          maxForm: res.maxForm,
        });
      } finally {
        setScanning(false);
        setProgressMsg('');
      }
    },
    [geminiApiKey, onScanApply]
  );

  // Global clipboard paste support (Ctrl+V / Cmd+V)
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) {
            e.preventDefault();
            runScan(file);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [runScan]);

  const handleSample = (preset: 'raid' | 'pvp' | 'trophy') => {
    const sampleUrl = generateSampleAppraisalScreenshot(preset);
    runScan(sampleUrl);
  };

  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Camera className="w-4 h-4 text-indigo-600" />
          <h2 className="text-sm font-bold text-slate-800">
            스크린샷 자동 인식 <span className="text-xs font-medium text-slate-400">(조사하기 화면)</span>
          </h2>
        </div>
        <button
          type="button"
          onClick={onOpenAiSettings}
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
            geminiApiKey
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-indigo-50 hover:text-indigo-600'
          }`}
        >
          <Wand2 className="w-3 h-3" />
          {geminiApiKey ? 'AI 비전 켜짐' : 'AI 인식 설정(선택)'}
        </button>
      </div>

      {/* Drop Area */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file && file.type.startsWith('image/')) {
            runScan(file);
          }
        }}
        onClick={() => !scanning && fileInputRef.current?.click()}
        className={`relative rounded-xl border-2 border-dashed p-3.5 transition cursor-pointer text-center ${
          isDragging
            ? 'border-indigo-500 bg-indigo-50/70'
            : 'border-slate-200 bg-slate-50/60 hover:bg-indigo-50/40 hover:border-indigo-300'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) runScan(file);
            e.target.value = '';
          }}
        />

        {scanning ? (
          <div className="py-3 flex flex-col items-center justify-center gap-2">
            <Loader2 className="w-6 h-6 text-indigo-600 animate-spin" />
            <p className="text-xs font-bold text-indigo-700">{progressMsg || '분석 중...'}</p>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-3 py-1">
            {thumbUrl ? (
              <img
                src={thumbUrl}
                alt="업로드된 스크린샷"
                className="w-12 h-16 object-cover rounded-lg border border-slate-200 shadow-xs shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                <ImagePlus className="w-5 h-5" />
              </div>
            )}
            <div className="text-left">
              <p className="text-xs sm:text-sm font-bold text-slate-700">
                게임 &lsquo;포켓몬을 조사한다&rsquo; 캡처 사진을 올리거나 붙여넣기(Ctrl+V)
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                공격·방어·HP 막대그래프와 CP, 이름을 자동으로 읽어 아래 입력칸에 채워줘요!
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Scan Result Verification Box */}
      {lastResult && !scanning && (
        <div className="rounded-xl bg-indigo-50/70 border border-indigo-100 p-3 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-1.5 text-xs font-semibold text-indigo-900">
              <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <span>{lastResult.statusNote}</span>
            </div>
          </div>

          {lastResult.barsPreviewUrl && (
            <div className="flex items-center gap-2.5 bg-white rounded-lg p-2 border border-indigo-100">
              <img
                src={lastResult.barsPreviewUrl}
                alt="인식된 개체치 막대"
                className="h-12 w-auto rounded object-contain border border-slate-100"
              />
              {lastResult.iv && (
                <div className="text-xs text-slate-600">
                  <div className="font-bold text-slate-800">
                    인식된 막대: {lastResult.iv.atk} / {lastResult.iv.def} / {lastResult.iv.sta}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    혹시 1칸 정도 차이가 나면 아래 막대에서 터치해 수정할 수 있어요.
                  </div>
                </div>
              )}
            </div>
          )}

          {lastResult.cpCandidates.length > 0 && !lastResult.matchedSpecies && (
            <div className="pt-1 space-y-1">
              <p className="text-[11px] font-bold text-indigo-700">
                🎯 CP {lastResult.cp} + 개체치와 정확히 일치하는 포켓몬 후보 (클릭해 선택):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {lastResult.cpCandidates.map((cand) => (
                  <button
                    key={cand.id}
                    type="button"
                    onClick={() => onScanApply({ species: cand })}
                    className="px-2.5 py-1 rounded-full bg-white hover:bg-indigo-600 hover:text-white text-indigo-700 border border-indigo-200 text-xs font-bold transition shadow-2xs"
                  >
                    {cand.nameKo}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 1-Click Demo Screenshots */}
      <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
        <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-0.5">
          <Sparkles className="w-3 h-3" /> 예시 캡처로 바로 체험:
        </span>
        <button
          type="button"
          onClick={() => handleSample('raid')}
          className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-600 transition"
        >
          🐉 망나뇽(레이드용)
        </button>
        <button
          type="button"
          onClick={() => handleSample('pvp')}
          className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-600 transition"
        >
          💧 마릴리(배틀 0/15/15)
        </button>
        <button
          type="button"
          onClick={() => handleSample('trophy')}
          className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-600 transition"
        >
          🏆 야도란(100% 백)
        </button>
      </div>
    </div>
  );
};

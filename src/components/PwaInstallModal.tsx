import React, { useEffect, useState } from 'react';
import { Download, MonitorSmartphone, PlusSquare, Share, Smartphone, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      Boolean((window.navigator as any).standalone)
    );
  });

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const installedHandler = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', installedHandler);
    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('appinstalled', installedHandler);
    };
  }, []);

  const triggerNativeInstall = async (): Promise<boolean> => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    canNativePrompt: Boolean(deferredPrompt),
    isInstalled,
    triggerNativeInstall,
  };
}

interface PwaInstallModalProps {
  open: boolean;
  canNativePrompt: boolean;
  onTriggerNative: () => void;
  onClose: () => void;
}

export const PwaInstallModal: React.FC<PwaInstallModalProps> = ({
  open,
  canNativePrompt,
  onTriggerNative,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <img
              src={`${import.meta.env.BASE_URL}icon.svg`}
              alt="포고 판독기 앱 아이콘"
              className="w-10 h-10 rounded-2xl shadow-xs"
            />
            <div>
              <h3 className="text-lg font-black text-slate-900">홈화면 앱으로 설치하기</h3>
              <p className="text-xs text-slate-500">주소창 없는 전체화면 앱처럼 1초 만에 켜보세요!</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {canNativePrompt && (
          <div className="rounded-2xl bg-indigo-50 border border-indigo-200 p-4 space-y-2.5">
            <div className="text-sm font-extrabold text-indigo-950 flex items-center gap-1.5">
              <Download className="w-4 h-4 text-indigo-600" />
              원클릭 바로 설치 가능!
            </div>
            <p className="text-xs text-indigo-800 leading-relaxed">
              현재 브라우저에서 아래 버튼만 누르면 바탕화면·홈화면에 <strong>포고 판독기 앱</strong>이 즉시 설치됩니다.
            </p>
            <button
              type="button"
              onClick={() => {
                onTriggerNative();
                onClose();
              }}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm shadow-xs transition cursor-pointer"
            >
              지금 바로 앱 설치하기
            </button>
          </div>
        )}

        <div className="space-y-3 text-xs sm:text-sm text-slate-700">
          {/* iPad / iPhone Safari Guide */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2">
            <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
              <Smartphone className="w-4 h-4 text-rose-500" />
              아이패드 · 아이폰 (Safari 브라우저)
            </div>
            <p className="text-[11px] sm:text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 leading-relaxed">
              카카오톡·크롬 등 <strong>다른 앱에서 열었다면</strong> 먼저 공유(또는 ⋯) 버튼 →{' '}
              <strong>Safari로 열기</strong>를 누른 뒤 아래 순서를 따라 주세요.
            </p>
            <ol className="space-y-1.5 text-xs text-slate-600 list-decimal list-inside leading-relaxed">
              <li>
                Safari 주소창 옆(또는 하단)의{' '}
                <span className="inline-flex items-center gap-0.5 font-extrabold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
                  <Share className="w-3 h-3" /> 공유 버튼
                </span>
                을 누릅니다.
              </li>
              <li>
                메뉴에서{' '}
                <span className="inline-flex items-center gap-0.5 font-extrabold text-slate-900 bg-white border border-slate-200 px-1.5 py-0.5 rounded">
                  <PlusSquare className="w-3 h-3" /> 홈 화면에 추가
                </span>
                를 누른 뒤 <strong>추가</strong>를 터치하면 끝!
              </li>
            </ol>
          </div>

          {/* Android / PC Chrome Guide */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2">
            <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
              <MonitorSmartphone className="w-4 h-4 text-emerald-600" />
              갤럭시 태블릿 · 안드로이드 · PC 크롬
            </div>
            <ol className="space-y-1.5 text-xs text-slate-600 list-decimal list-inside leading-relaxed">
              <li>브라우저 우측 상단 메뉴(⋮) 또는 주소창 오른쪽 설치 아이콘을 누릅니다.</li>
              <li>
                <strong>앱 설치</strong> 또는 <strong>홈 화면에 추가</strong>를 선택하면 앱 아이콘이 생성됩니다.
              </li>
            </ol>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm transition cursor-pointer"
        >
          확인했어요
        </button>
      </div>
    </div>
  );
};

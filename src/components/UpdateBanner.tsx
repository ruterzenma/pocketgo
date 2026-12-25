import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';

const CHECK_EVERY = 60 * 1000;
const ENTRY = /assets\/index-[\w-]+\.js/;

/** 켜 둔 앱은 스스로 새로 읽지 않으므로, 다시 볼 때 사이트의 앱 파일 이름이 바뀌었는지 확인한다 */
export const UpdateBanner: React.FC = () => {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const current = document.querySelector<HTMLScriptElement>('script[type="module"][src]')?.src.match(ENTRY)?.[0];
    if (!current) return; // 개발 화면
    let last = 0;
    const check = async () => {
      if (document.visibilityState !== 'visible' || Date.now() - last < CHECK_EVERY) return;
      last = Date.now();
      try {
        const res = await fetch(import.meta.env.BASE_URL, { cache: 'no-store' });
        const latest = res.ok ? (await res.text()).match(ENTRY)?.[0] : undefined;
        if (latest) setReady(latest !== current);
      } catch {
        // 인터넷이 끊겼으면 다음에 다시 본다
      }
    };
    void check();
    document.addEventListener('visibilitychange', check);
    window.addEventListener('pageshow', check);
    const timer = setInterval(check, 10 * CHECK_EVERY);
    return () => {
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('pageshow', check);
      clearInterval(timer);
    };
  }, []);

  if (!ready) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-0 z-[60] flex justify-center px-4 pointer-events-none"
      style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}
    >
      <div className="pointer-events-auto flex items-center gap-3 rounded-2xl bg-slate-900 text-white shadow-xl pl-4 pr-2 py-2">
        <span className="text-sm font-bold">새 버전이 나왔어요</span>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 px-3 py-2 text-sm font-bold cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          새로고침
        </button>
      </div>
    </div>
  );
};

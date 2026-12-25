import React, { useEffect, useRef } from 'react';
import { TURNSTILE_SITE_KEY } from '../utils/subscription';

interface TurnstileApi {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
}

const SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let loading: Promise<TurnstileApi> | null = null;

/** 구독할 때만 불러온다 */
function loadTurnstile(): Promise<TurnstileApi> {
  loading ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SRC;
    script.async = true;
    const timer = setTimeout(() => reject(new Error('turnstile')), 15000);
    script.onload = () => {
      clearTimeout(timer);
      const api = (window as unknown as { turnstile?: TurnstileApi }).turnstile;
      if (api) resolve(api);
      else reject(new Error('turnstile'));
    };
    script.onerror = () => reject(new Error('turnstile'));
    document.head.appendChild(script);
  }).catch((e) => {
    loading = null; // 다음에 다시 불러올 수 있게
    throw e;
  });
  return loading;
}

/** Cloudflare 사람 확인. 통과하면 onToken을 한 번 부른다 */
export const TurnstileBox: React.FC<{ onToken: (token: string) => void; onError: () => void }> = ({
  onToken,
  onError,
}) => {
  const box = useRef<HTMLDivElement>(null);
  const handlers = useRef({ onToken, onError });
  handlers.current = { onToken, onError };

  useEffect(() => {
    let id: string | null = null;
    let api: TurnstileApi | null = null;
    let alive = true;
    loadTurnstile()
      .then((t) => {
        if (!alive || !box.current) return;
        api = t;
        id = t.render(box.current, {
          sitekey: TURNSTILE_SITE_KEY,
          language: 'ko',
          size: 'flexible',
          theme: 'light',
          callback: (token: string) => alive && handlers.current.onToken(token),
          'timeout-callback': () => alive && handlers.current.onError(),
          'error-callback': () => {
            if (alive) handlers.current.onError();
            return true;
          },
        });
      })
      .catch(() => alive && handlers.current.onError());
    return () => {
      alive = false;
      if (api && id !== null) api.remove(id);
    };
  }, []);

  return <div ref={box} className="min-h-[65px]" />;
};

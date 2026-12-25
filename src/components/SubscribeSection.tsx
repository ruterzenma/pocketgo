import React, { useEffect, useRef, useState } from 'react';
import { BellRing, Check, Copy, ExternalLink, Send } from 'lucide-react';
import { Digest } from '../shared/digest';
import { errorText, parseRecoveryCode, recoveryCode, sendTestAlert, Subscription } from '../utils/subscription';
import { TurnstileBox } from './TurnstileBox';

const ANDROID_APP = 'https://play.google.com/store/apps/details?id=io.heckel.ntfy';
const IPHONE_APP = 'https://apps.apple.com/app/ntfy/id1625396347';

type Phone = 'android' | 'iphone';

function detectPhone(): Phone {
  return /android/i.test(navigator.userAgent) ? 'android' : 'iphone';
}

const mainButton =
  'w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-extrabold py-2.5 transition cursor-pointer';
const subButton =
  'inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-700 text-xs font-extrabold px-3 py-2 transition cursor-pointer';
const linkButton = 'text-xs font-bold text-slate-500 hover:text-indigo-600 underline cursor-pointer';

const CopyRow: React.FC<{ label: string; value: string; secret?: boolean }> = ({ label, value, secret }) => {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  const [shown, setShown] = useState(!secret);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (shown && document.activeElement === input.current) input.current?.select();
  }, [shown]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setFailed(false);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setFailed(true);
    }
  };
  return (
    <div className="space-y-1">
      <div className="flex gap-1.5">
        <input
          ref={input}
          readOnly
          value={shown ? value : '눌러서 보기'}
          aria-label={label}
          onFocus={(e) => {
            setShown(true);
            e.target.select();
          }}
          onBlur={() => secret && setShown(false)}
          className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-800"
        />
        <button type="button" onClick={copy} className={`${subButton} shrink-0`}>
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? '복사됨' : `${label} 복사`}
        </button>
      </div>
      {failed && <p className="text-[11px] text-rose-600">자동 복사가 안 돼요. 왼쪽 칸을 눌러 나온 글자를 직접 복사해 주세요.</p>}
    </div>
  );
};

export const SubscribeSection: React.FC<{ subscription: Subscription; digest: Digest | null }> = ({
  subscription: s,
  digest,
}) => {
  const [phone, setPhone] = useState<Phone>(detectPhone);
  const [step, setStep] = useState<'none' | 'human' | 'restore' | 'rotate' | 'leave'>('none');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string; nearTest?: boolean } | null>(null);

  const run = async (job: () => Promise<unknown>, done: string, nearTest = false) => {
    setBusy(true);
    setMessage(null);
    try {
      await job();
      setMessage({ ok: true, text: done, nearTest });
      setStep('none');
      setCode('');
    } catch (e) {
      setMessage({ ok: false, text: errorText(e), nearTest });
      setStep((now) => (now === 'human' ? 'none' : now)); // 사람 확인은 한 번만 쓸 수 있어 처음부터
    } finally {
      setBusy(false);
    }
  };
  const go = (next: typeof step) => {
    setMessage(null);
    setStep(step === next ? 'none' : next);
  };

  const restore = () => {
    const id = parseRecoveryCode(code);
    if (!id) {
      setMessage({ ok: false, text: '복구 코드 모양이 달라요. 전체를 그대로 붙여 넣어 주세요.' });
      return;
    }
    run(() => s.restore(id), '이어받았어요. 저장해 둔 선택도 가져왔어요.');
  };

  const chip = (active: boolean) =>
    `px-3 py-1.5 rounded-full text-xs font-extrabold border transition cursor-pointer ${
      active ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
    }`;

  const result = message && (
    <p role="alert" className={`text-xs font-bold ${message.ok ? 'text-emerald-700' : 'text-rose-600'}`}>
      {message.text}
    </p>
  );

  return (
    <section className="space-y-3 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4">
      <div>
        <h4 className="text-sm font-extrabold text-slate-800 flex items-center gap-1.5">
          <BellRing className="w-4 h-4 text-indigo-600" />
          4. 매일 아침 8시, 폰으로 받기
        </h4>
        <p className="text-xs text-slate-600 mt-1">
          위에서 고른 대로 요약해서 무료 앱 <strong>ntfy</strong>로 보내 줘요.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {[false, true].map((v) => (
          <button key={String(v)} type="button" aria-pressed={s.starOnly === v} onClick={() => s.setStarOnly(v)} className={chip(s.starOnly === v)}>
            {v ? '⭐ 있는 날만 받기' : '매일 받기'}
          </button>
        ))}
      </div>

      {s.gone && !s.sub && (
        <p className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
          전에 하던 구독이 없어졌어요. 다른 기기에서 해지했거나 새 코드를 받았을 수 있어요. 계속 받으려면 다시 구독해 주세요.
        </p>
      )}

      {s.resumed && s.sub && (
        <p className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
          전에 받다 만 새 코드를 마저 받았어요. ntfy 앱에 아래 새 코드를 다시 넣고, 복구 코드도 새로 저장해 주세요.
        </p>
      )}

      {!s.sub ? (
        <>
          {step === 'human' ? (
            <div className="space-y-2">
              <p className="text-xs text-slate-600">{busy ? '코드를 만드는 중...' : '사람인지 확인하고 있어요.'}</p>
              <TurnstileBox
                onToken={(token) => run(() => s.signUp(token), '구독했어요! ①②③ 순서대로 폰에 연결해 주세요.')}
                onError={() => {
                  setStep('none');
                  setMessage({ ok: false, text: '사람 확인을 불러오지 못했어요. Safari나 Chrome에서 열어 다시 해 주세요.' });
                }}
              />
              {!busy && (
                <button type="button" onClick={() => go('none')} className={linkButton}>
                  취소
                </button>
              )}
            </div>
          ) : (
            <button type="button" onClick={() => go('human')} disabled={busy} className={mainButton}>
              구독하기 (무료)
            </button>
          )}
          <p className="text-[11px] text-slate-500 leading-relaxed">
            무작위 코드와 위에서 고른 내용만 저장해요. 이름이나 이메일은 받지 않아요. 90일 동안 앱을 열지 않으면 미리 알린 뒤 자동으로 해지돼요.
          </p>
          <button type="button" onClick={() => go('restore')} className={linkButton}>
            복구 코드가 있어요 (폰을 바꿨을 때)
          </button>
          {step === 'restore' && (
            <form
              className="flex gap-1.5"
              onSubmit={(e) => {
                e.preventDefault();
                restore();
              }}
            >
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                aria-label="복구 코드"
                placeholder="복구 코드 붙여 넣기"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
              />
              <button type="submit" disabled={busy || !code.trim()} className={`${subButton} shrink-0`}>
                이어받기
              </button>
            </form>
          )}
        </>
      ) : (
        <>
          <p className="text-xs font-bold text-slate-600" role="status">
            {s.sync === 'saved' && '✅ 구독 중 · 고른 내용이 저장됐어요'}
            {s.sync === 'saving' && '저장하는 중...'}
            {s.sync === 'error' && (
              <span className="text-rose-600">
                바꾼 내용을 저장하지 못했어요.{' '}
                <button type="button" onClick={s.retry} className="underline cursor-pointer">
                  다시 저장
                </button>
              </span>
            )}
          </p>

          <div className="grid grid-cols-2 gap-1 bg-white/80 p-1 rounded-xl">
            {(['iphone', 'android'] as const).map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={phone === p}
                onClick={() => setPhone(p)}
                className={`py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${phone === p ? 'bg-indigo-600 text-white' : 'text-slate-500'}`}
              >
                {p === 'iphone' ? '아이폰' : '안드로이드'}
              </button>
            ))}
          </div>
          {phone === 'iphone' && (
            <p className="text-[11px] text-slate-600 leading-relaxed">
              💡 Safari는 오래 안 쓴 사이트의 기록을 지울 수 있어요. 홈 화면에 추가한 앱에서 구독하고, 아래 복구 코드를 꼭 저장해 두세요.
            </p>
          )}
          <ol className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
            <li>
              <strong>① </strong>
              <a href={phone === 'iphone' ? IPHONE_APP : ANDROID_APP} target="_blank" rel="noreferrer" className="font-bold text-indigo-600 underline">
                ntfy 앱 설치
              </a>
              하고 알림을 허용해요.
            </li>
            <li className="space-y-1.5">
              {phone === 'android' ? (
                <>
                  <span className="block">
                    <strong>② </strong>아래 버튼을 눌러 ntfy 앱에 내 코드를 넣어요.
                  </span>
                  <a href={`ntfy://ntfy.sh/${s.sub.topic}?display=${encodeURIComponent('포고 판독기')}`} className={subButton}>
                    <ExternalLink className="w-3.5 h-3.5" />
                    ntfy 앱으로 열기
                  </a>
                  <span className="block text-[11px] text-slate-500">안 열리면 코드를 복사해 앱의 + 버튼에 붙여 넣어요.</span>
                </>
              ) : (
                <span className="block">
                  <strong>② </strong>코드를 복사하고, ntfy 앱의 <strong>+</strong> 버튼을 눌러 붙여 넣은 뒤 <strong>Subscribe</strong>를 눌러요.
                </span>
              )}
              <CopyRow key={s.sub.topic} label="코드" value={s.sub.topic} />
            </li>
            <li className="space-y-1.5">
              <span className="block">
                <strong>③ </strong>시험 알림이 폰에 오는지 확인해요.
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={() => run(() => sendTestAlert(s.sub!.topic, digest), '보냈어요! 폰을 확인해 주세요.', true)}
                className={subButton}
              >
                <Send className="w-3.5 h-3.5" />
                시험 알림 보내기
              </button>
              {message?.nearTest && result}
            </li>
          </ol>

          <p className="text-[11px] font-bold text-rose-600">코드는 비밀번호와 같아요. 다른 사람에게 알려 주지 마세요.</p>

          <details key={`d-${s.sub.topic}`} className="rounded-xl bg-white border border-slate-200 p-3">
            <summary className="text-xs font-bold text-slate-600 cursor-pointer">폰 바꿀 때 쓰는 복구 코드 보기</summary>
            <div className="space-y-2 pt-2">
              <p className="text-xs text-slate-600">
                ntfy 앱에 넣는 코드가 아니에요. 메모장에 저장해 두면 폰을 바꾸거나 기록이 지워져도 이 앱에서 구독을 이어서 고치고 해지할 수 있어요.
              </p>
              <CopyRow label="복구 코드" value={recoveryCode(s.sub)} secret />
            </div>
          </details>

          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <button type="button" onClick={() => go('rotate')} className={linkButton}>
              새 코드 받기
            </button>
            <button type="button" onClick={() => go('leave')} className={linkButton}>
              구독 해지
            </button>
          </div>
          {(step === 'rotate' || step === 'leave') && (
            <div className="rounded-xl bg-white border border-rose-200 p-3 space-y-2">
              <p className="text-xs text-slate-700">
                {step === 'rotate'
                  ? '코드가 남에게 알려졌을 때 써요. 지금 코드로는 알림이 더 오지 않으니, ntfy 앱에 새 코드를 다시 넣어야 해요.'
                  : '아침 알림을 그만 받아요. ntfy 앱에서도 이 구독을 지워 주세요.'}
              </p>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    step === 'rotate'
                      ? run(s.rotate, '새 코드가 나왔어요. ntfy 앱에 다시 넣고, 복구 코드도 새로 저장해 주세요.')
                      : run(s.unsubscribe, '해지했어요. ntfy 앱에서도 구독을 지워 주세요.')
                  }
                  className="rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-extrabold px-3 py-2 cursor-pointer"
                >
                  {step === 'rotate' ? '새 코드 받기' : '해지하기'}
                </button>
                <button type="button" onClick={() => go('none')} className={subButton}>
                  취소
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {message && !message.nearTest && result}
    </section>
  );
};

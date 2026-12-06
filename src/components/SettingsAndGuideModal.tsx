import React, { useState } from 'react';
import { BookOpen, GitCommitHorizontal, KeyRound, ShieldAlert, Sparkles, Trophy, X } from 'lucide-react';
import { APP_VERSION, VERSION_HISTORY } from '../version';

interface GuideModalProps {
  open: boolean;
  onClose: () => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({ open, onClose }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-600" />
            <h3 className="text-lg font-black text-slate-900">1분 만에 이해하는 포켓몬고 개체값 비밀!</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
          <div className="rounded-2xl bg-indigo-50/70 border border-indigo-100 p-4 space-y-1">
            <div className="font-extrabold text-indigo-900 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              1. 배틀리그(CP 1500 · 2500)는 왜 공격이 0에 가까워야 좋나요?
            </div>
            <p className="text-xs sm:text-sm text-slate-600">
              CP 계산식에서 <strong>공격력</strong>은 방어·체력보다 CP를 2배나 빨리 올려버려요! 그래서 공격이 낮고 방어·HP가 높으면(예: <code className="font-bold text-indigo-700">0/15/15</code>) 제한 CP 1500 안에서 레벨업을 훨씬 많이 할 수 있어 훨씬 단단하고 강해집니다. <strong>별이 1개라고 무조건 보내면 배틀 1등 보석을 놓칠 수 있어요!</strong>
            </p>
          </div>

          <div className="rounded-2xl bg-amber-50/70 border border-amber-100 p-4 space-y-1">
            <div className="font-extrabold text-amber-900 flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-600" />
              2. 레이드와 마스터리그는 무조건 높을수록(15/15/15) 좋나요?
            </div>
            <p className="text-xs sm:text-sm text-slate-600">
              네! 레이드와 마스터리그는 CP 제한이 없기 때문에 공격·방어·HP가 모두 높은 <strong>3성~4성(백)</strong>이 최고예요. 특히 레이드에서는 <strong>공격이 15</strong>인지가 가장 중요하답니다.
            </p>
          </div>

          <div className="rounded-2xl bg-purple-50/70 border border-purple-100 p-4 space-y-1">
            <div className="font-extrabold text-purple-900 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-purple-600" />
              3. 그림자 포켓몬은 왜 정화하면 안 되나요?
            </div>
            <p className="text-xs sm:text-sm text-slate-600">
              보라색 오라가 피어오르는 <strong>그림자 포켓몬</strong>은 공격력이 무려 <strong>20% 보너스</strong>를 받아요! 그래서 0성짜리 그림자 마기라스가 일반 100%(백) 마기라스보다 레이드 보스를 더 빨리 잡습니다. 정화하면 이 20% 보너스가 사라지니 1티어 딜러는 절대 정화하지 마세요!
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm transition"
        >
          완벽히 이해했어요!
        </button>
      </div>
    </div>
  );
};

interface AiSettingsModalProps {
  open: boolean;
  currentKey: string;
  onSave: (key: string) => void;
  onClose: () => void;
}

export const AiSettingsModal: React.FC<AiSettingsModalProps> = ({
  open,
  currentKey,
  onSave,
  onClose,
}) => {
  const [val, setVal] = useState(currentKey);
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-indigo-600" />
            <h3 className="text-lg font-black text-slate-900">AI 스크린샷 비전 설정 (선택)</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
          <p>
            기본적으로도 <strong>무료 내장 스캐너</strong>가 개체치 막대그래프와 CP, 글자를 자동으로 분석합니다!
          </p>
          <p>
            만약 조사 카드에 포켓몬 이름이 가려진 캡처에서도 <strong>3D 포켓몬 모습만으로 자동 인식</strong>하고 싶다면, Google AI Studio의 무료 Gemini API 키를 입력해 둘 수 있어요. (키는 이 브라우저에만 안전하게 저장됩니다.)
          </p>
          <input
            type="password"
            value={val}
            onChange={(e) => setVal(e.target.value)}
            placeholder="AIzaSy... (비워두면 기본 무료 스캐너 사용)"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-indigo-500 outline-none text-sm font-mono"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          {currentKey && (
            <button
              type="button"
              onClick={() => {
                setVal('');
                onSave('');
                onClose();
              }}
              className="px-3.5 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 mr-auto"
            >
              키 삭제
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200"
          >
            취소
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(val.trim());
              onClose();
            }}
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700"
          >
            저장하기
          </button>
        </div>
      </div>
    </div>
  );
};

interface VersionModalProps {
  open: boolean;
  onClose: () => void;
}

export const VersionModal: React.FC<VersionModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[88vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <GitCommitHorizontal className="w-5 h-5 text-indigo-600" />
            <h3 className="text-lg font-black text-slate-900">
              포고 판독기 버전 이력 <span className="text-indigo-600 text-sm">({APP_VERSION})</span>
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          {VERSION_HISTORY.map((item, idx) => (
            <div
              key={item.version}
              className={`rounded-2xl p-4 border space-y-1.5 ${
                idx === 0
                  ? 'bg-indigo-50/60 border-indigo-200'
                  : 'bg-slate-50/70 border-slate-200/80'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-md text-xs font-black ${
                      idx === 0
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {item.version}
                  </span>
                  {idx === 0 && (
                    <span className="text-[11px] font-extrabold text-indigo-700">최신 버전</span>
                  )}
                </div>
                <span className="text-xs font-medium text-slate-400">{item.date}</span>
              </div>
              <div className="text-sm font-extrabold text-slate-800">{item.title}</div>
              <ul className="list-disc list-inside space-y-1 text-xs text-slate-600 leading-relaxed pt-0.5">
                {item.changes.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm transition"
        >
          닫기
        </button>
      </div>
    </div>
  );
};

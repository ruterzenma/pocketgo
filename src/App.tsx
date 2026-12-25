import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BookmarkPlus,
  BookOpen,
  CalendarDays,
  Crown,
  Download,
  History,
  Radar,
  Swords,
  Trash2,
  Zap,
} from 'lucide-react';
import { HistoryEntry, IVSpread, PokemonSpecies, PokemonType } from './types/pokemon';
import { getConnectedEvolutionLine, getPokemonById, POKEMON_LIST } from './data';
import { MaxFormState } from './utils/dynamaxMeta';
import { evaluatePokemon } from './utils/pogoMath';
import { ScreenshotDropzone } from './components/ScreenshotDropzone';
import { PokemonSearchBox } from './components/PokemonSearchBox';
import { IvBarControl } from './components/IvBarControl';
import { VerdictCard } from './components/VerdictCard';
import { MetaExplorer } from './components/MetaExplorer';
import { RaidCounterTab } from './components/RaidCounterTab';
import { EventCalendarTab } from './components/EventCalendarTab';
import { AiSettingsModal, GuideModal, VersionModal } from './components/SettingsAndGuideModal';
import { PwaInstallModal, usePwaInstall } from './components/PwaInstallModal';
import { TypeChartModal, TypeTickerBar } from './components/TypeWeaknessUI';
import { AlertModal } from './components/AlertModal';
import { UpdateBanner } from './components/UpdateBanner';
import { useAlertPrefs, useTodayDigest } from './utils/pogoFeed';
import { useSubscription } from './utils/subscription';
import { APP_RELEASE_DATE, APP_VERSION } from './version';

const STORAGE_HISTORY_KEY = 'pogo_judge_history_v1';
const STORAGE_GEMINI_KEY = 'pogo_judge_gemini_key';

export const App: React.FC = () => {
  const defaultSpecies = getPokemonById('dratini') || POKEMON_LIST[0];

  const [activeTab, setActiveTab] = useState<'judge' | 'raidBoss' | 'calendar' | 'meta'>(() =>
    // 알림을 누르면 ?tab=calendar 주소로 달력이 바로 열린다
    new URLSearchParams(window.location.search).get('tab') === 'calendar' ? 'calendar' : 'judge'
  );
  const [selectedSpecies, setSelectedSpecies] = useState<PokemonSpecies>(defaultSpecies);
  const [overrideTargetId, setOverrideTargetId] = useState<string | null>(null);
  const [iv, setIv] = useState<IVSpread>({ atk: 15, def: 14, sta: 15 });
  const [maxForm, setMaxForm] = useState<MaxFormState>('none');
  const [inputCp, setInputCp] = useState<string>('');
  const isShadow = maxForm === 'shadow';

  const [history, setHistory] = useState<HistoryEntry[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_HISTORY_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [geminiKey, setGeminiKey] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_GEMINI_KEY) || '';
    } catch {
      return '';
    }
  });

  const [alertOpen, setAlertOpen] = useState(false);
  const [alertPrefs, setAlertPrefs] = useAlertPrefs();
  const { digest, status: feedStatus, reload: reloadFeed } = useTodayDigest(
    alertPrefs,
    alertOpen || activeTab === 'calendar'
  );
  const subscription = useSubscription(alertPrefs, setAlertPrefs, alertOpen);
  const [guideOpen, setGuideOpen] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [versionOpen, setVersionOpen] = useState(false);
  const [pwaModalOpen, setPwaModalOpen] = useState(false);
  const [typeChartOpen, setTypeChartOpen] = useState(false);
  const [typeChartInitial, setTypeChartInitial] = useState<PokemonType[] | undefined>(undefined);
  const { canNativePrompt, isInstalled, triggerNativeInstall } = usePwaInstall();

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(history));
    } catch {
      // ignore storage quota errors
    }
  }, [history]);

  const handleSaveGeminiKey = (key: string) => {
    setGeminiKey(key);
    try {
      if (key) localStorage.setItem(STORAGE_GEMINI_KEY, key);
      else localStorage.removeItem(STORAGE_GEMINI_KEY);
    } catch {
      // ignore
    }
  };

  const handleSelectSpecies = useCallback((sp: PokemonSpecies) => {
    setSelectedSpecies(sp);
    setOverrideTargetId(null);
  }, []);

  const handleScanApply = useCallback(
    (payload: {
      species?: PokemonSpecies;
      iv?: IVSpread;
      cp?: number;
      isShadow?: boolean;
      maxForm?: MaxFormState;
    }) => {
      if (payload.species) {
        setSelectedSpecies(payload.species);
        setOverrideTargetId(null);
      }
      if (payload.iv) {
        setIv(payload.iv);
      }
      if (typeof payload.cp === 'number') {
        setInputCp(String(payload.cp));
      }
      if (payload.maxForm) {
        setMaxForm(payload.maxForm);
      } else if (typeof payload.isShadow === 'boolean') {
        setMaxForm(payload.isShadow ? 'shadow' : 'none');
      }
    },
    []
  );

  const familyMembers = useMemo(
    () => getConnectedEvolutionLine(selectedSpecies),
    [selectedSpecies]
  );

  const overrideTarget = useMemo(
    () => (overrideTargetId ? getPokemonById(overrideTargetId) : undefined),
    [overrideTargetId]
  );

  const parsedCp = inputCp.trim() ? Number(inputCp) : undefined;

  const report = useMemo(
    () =>
      evaluatePokemon(
        selectedSpecies,
        familyMembers,
        iv,
        isShadow,
        parsedCp && !Number.isNaN(parsedCp) ? parsedCp : undefined,
        overrideTarget,
        maxForm
      ),
    [selectedSpecies, familyMembers, iv, isShadow, parsedCp, overrideTarget, maxForm]
  );

  const openInJudge = (sp: PokemonSpecies, mode: MaxFormState) => {
    setSelectedSpecies(sp);
    setOverrideTargetId(null);
    setMaxForm(mode);
    setInputCp(''); // 앞에서 보던 포켓몬의 CP로 레벨을 잘못 계산하지 않게 비운다
    setIv({ atk: 15, def: 14, sta: 15 });
    setActiveTab('judge');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBookmarkCurrent = () => {
    const entry: HistoryEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      speciesId: selectedSpecies.id,
      targetSpeciesId: report.targetSpecies.id,
      iv: { ...iv },
      isShadow,
      maxForm,
      inputCp: parsedCp,
      verdictLevel: report.verdictLevel,
      verdictBadge: report.verdictBadge,
      verdictRoleTag: report.verdictRoleTag,
    };
    setHistory((prev) => [entry, ...prev.slice(0, 11)]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top Navigation Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <img
              src={`${import.meta.env.BASE_URL}icon.svg`}
              alt="포고 판독기"
              className="w-10 h-10 rounded-2xl shadow-sm shrink-0"
            />
            <div>
              <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                포고 판독기
                <button
                  type="button"
                  onClick={() => setVersionOpen(true)}
                  title="버전 변경 이력 보기"
                  className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-slate-100 hover:bg-indigo-100 text-slate-600 hover:text-indigo-700 border border-slate-200 hover:border-indigo-200 transition cursor-pointer"
                >
                  {APP_VERSION}
                </button>
                <span className="hidden md:inline-block text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  1~9세대 전 포켓몬 지원
                </span>
              </h1>
              <p className="text-xs text-slate-500">
                레이드용? 배틀용? 키울지 박사님께 보낼지 한눈에 확인하세요!
              </p>
            </div>
          </div>

          {/* Right Navigation Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            <div className="flex items-center bg-slate-100 p-1 rounded-xl overflow-x-auto max-w-full">
              <button
                type="button"
                onClick={() => setActiveTab('judge')}
                className={`inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-extrabold whitespace-nowrap shrink-0 transition cursor-pointer ${
                  activeTab === 'judge'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Radar className="w-4 h-4 shrink-0" />
                <span>개체 판독기</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('raidBoss')}
                className={`inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-extrabold whitespace-nowrap shrink-0 transition cursor-pointer ${
                  activeTab === 'raidBoss'
                    ? 'bg-white text-rose-600 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Swords className="w-4 h-4 text-rose-500 shrink-0" />
                <span>보스 공략</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('calendar')}
                className={`inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-extrabold whitespace-nowrap shrink-0 transition cursor-pointer ${
                  activeTab === 'calendar'
                    ? 'bg-white text-emerald-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <CalendarDays className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>일정 달력</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('meta')}
                className={`inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-extrabold whitespace-nowrap shrink-0 transition cursor-pointer ${
                  activeTab === 'meta'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Crown className="w-4 h-4 text-amber-500 shrink-0" />
                <span>1티어 도감</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setAlertOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-900 text-xs font-extrabold whitespace-nowrap shrink-0 transition cursor-pointer shadow-xs"
            >
              <Bell className="w-3.5 h-3.5 shrink-0" />
              <span>알림</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTypeChartInitial(report.targetSpecies.types);
                setTypeChartOpen(true);
              }}
              className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold whitespace-nowrap shrink-0 transition cursor-pointer shadow-xs"
            >
              <Zap className="w-3.5 h-3.5 fill-amber-300 text-amber-300 shrink-0" />
              <span>상성표</span>
            </button>

            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-extrabold whitespace-nowrap shrink-0 transition cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">개체값 1분 비밀</span>
              <span className="sm:hidden">꿀팁</span>
            </button>

            {!isInstalled && (
              <button
                type="button"
                onClick={async () => {
                  if (canNativePrompt) {
                    const accepted = await triggerNativeInstall();
                    if (!accepted) setPwaModalOpen(true);
                  } else {
                    setPwaModalOpen(true);
                  }
                }}
                className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold whitespace-nowrap shrink-0 transition cursor-pointer shadow-xs"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>앱 설치</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Top Scrolling LED Type Weakness Ticker Bar */}
      <TypeTickerBar
        onOpenModal={(clickedType) => {
          setTypeChartInitial(clickedType ? [clickedType] : report.targetSpecies.types);
          setTypeChartOpen(true);
        }}
      />

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-6">
        {activeTab === 'raidBoss' ? (
          <RaidCounterTab
            onOpenInJudge={(sp, defaultCp) => {
              setSelectedSpecies(sp);
              setOverrideTargetId(null);
              setIv({ atk: 15, def: 15, sta: 15 });
              setMaxForm('none');
              if (defaultCp) setInputCp(String(defaultCp));
              setActiveTab('judge');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : activeTab === 'calendar' ? (
          <EventCalendarTab
            digest={digest}
            onOpenAlerts={() => setAlertOpen(true)}
            onOpenPokemonInJudge={openInJudge}
          />
        ) : activeTab === 'meta' ? (
          <MetaExplorer
            onPickSpecies={(sp, presetMode) => {
              setSelectedSpecies(sp);
              setOverrideTargetId(null);
              setIv(
                presetMode === 'pvp'
                  ? { atk: 0, def: 15, sta: 15 }
                  : { atk: 15, def: 14, sta: 15 }
              );
              setActiveTab('judge');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT PANEL: Screenshot Auto-Scanner + Search + IV Bars */}
            <div className="lg:col-span-5 space-y-4">
              <ScreenshotDropzone
                geminiApiKey={geminiKey}
                onScanApply={handleScanApply}
                onOpenAiSettings={() => setAiModalOpen(true)}
              />

              <PokemonSearchBox
                selected={selectedSpecies}
                onSelect={handleSelectSpecies}
                maxForm={maxForm}
                onMaxFormChange={setMaxForm}
                inputCp={inputCp}
                onInputCpChange={setInputCp}
              />

              <IvBarControl iv={iv} onChange={setIv} />

              {/* Bookmark / Comparison History Card */}
              <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <History className="w-4 h-4 text-slate-400" />
                    비교 보관함 ({history.length})
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleBookmarkCurrent}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition cursor-pointer"
                    >
                      <BookmarkPlus className="w-3.5 h-3.5" />
                      현재 결과 저장
                    </button>
                    {history.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setHistory([])}
                        title="보관함 비우기"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {history.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    여러 마리를 잡았을 때 &lsquo;현재 결과 저장&rsquo;을 누르면 누가 더 좋은지 한눈에 비교할 수 있어요!
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {history.map((h) => {
                      const sp = getPokemonById(h.speciesId);
                      if (!sp) return null;
                      const dotColor =
                        h.verdictLevel === 'JACKPOT'
                          ? 'bg-amber-500'
                          : h.verdictLevel === 'KEEP_MAIN'
                          ? 'bg-emerald-500'
                          : h.verdictLevel === 'KEEP_SUB'
                          ? 'bg-sky-500'
                          : h.verdictLevel === 'TROPHY'
                          ? 'bg-fuchsia-500'
                          : 'bg-slate-400';

                      return (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => {
                            setSelectedSpecies(sp);
                            setOverrideTargetId(null);
                            setIv(h.iv);
                            setMaxForm(h.maxForm ?? (h.isShadow ? 'shadow' : 'none'));
                            setInputCp(h.inputCp ? String(h.inputCp) : '');
                          }}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-indigo-50 border border-slate-200 text-xs font-bold text-slate-700 transition cursor-pointer"
                        >
                          <span className={`w-2 h-2 rounded-full ${dotColor}`} />
                          <span>
                            {h.maxForm === 'gigantamax'
                              ? '거다이 '
                              : h.maxForm === 'dynamax'
                              ? '다이맥스 '
                              : h.isShadow
                              ? '그림자 '
                              : ''}
                            {sp.nameKo}
                          </span>
                          <span className="text-[11px] text-slate-400 font-semibold">
                            {h.iv.atk}/{h.iv.def}/{h.iv.sta}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT PANEL: Live Comprehensive Verdict + Raid/Battle Breakdown + Graduation Moves */}
            <div className="lg:col-span-7 lg:sticky lg:top-20">
              <VerdictCard
                report={report}
                overrideTargetId={overrideTargetId}
                onSelectTargetSpecies={setOverrideTargetId}
                onOpenTypeChart={(types) => {
                  setTypeChartInitial(types);
                  setTypeChartOpen(true);
                }}
                onChangeMaxForm={setMaxForm}
              />
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-4 border-t border-slate-200/70 text-center sm:flex sm:items-center sm:justify-between text-xs text-slate-400">
        <span>포고 판독기 (PoGO Judge) — 레이드·배틀 개체 & 졸업스킬 한눈 판독</span>
        <button
          type="button"
          onClick={() => setVersionOpen(true)}
          className="mt-1 sm:mt-0 font-semibold text-slate-500 hover:text-indigo-600 transition cursor-pointer"
        >
          현재 버전 {APP_VERSION} ({APP_RELEASE_DATE}) · 변경 이력 보기
        </button>
      </footer>

      <UpdateBanner />

      {/* Modals */}
      <AlertModal
        open={alertOpen}
        prefs={alertPrefs}
        onPrefsChange={setAlertPrefs}
        subscription={subscription}
        digest={digest}
        status={feedStatus}
        onReload={reloadFeed}
        onOpenPokemon={(sp, mode) => {
          setAlertOpen(false);
          openInJudge(sp, mode);
        }}
        onClose={() => setAlertOpen(false)}
      />
      <GuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
      <AiSettingsModal
        open={aiModalOpen}
        currentKey={geminiKey}
        onSave={handleSaveGeminiKey}
        onClose={() => setAiModalOpen(false)}
      />
      <VersionModal open={versionOpen} onClose={() => setVersionOpen(false)} />
      <PwaInstallModal
        open={pwaModalOpen}
        canNativePrompt={canNativePrompt}
        onTriggerNative={triggerNativeInstall}
        onClose={() => setPwaModalOpen(false)}
      />
      <TypeChartModal
        open={typeChartOpen}
        initialTypes={typeChartInitial ?? report.targetSpecies.types}
        onClose={() => setTypeChartOpen(false)}
      />
    </div>
  );
};

export default App;

import { useState } from 'react';
import {
  Mic,
  MicOff,
  Sparkles,
  Zap,
  AlertTriangle,
  Play,
  Lock,
  Copy,
  Check,
  Award,
  BookOpen,
  Trophy,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { GAME_MODES } from '../engine/gameRegistry';
import type { PlayableModeId } from '../engine/types';
import { PREFECTURES } from '../data/prefectures';
import { useVoiceInput } from '../hooks/useVoiceInput';
import {
  getPlayerTitle,
  type VoiceFlashSaveData,
} from '../utils/storage';
import { VolumeGauge } from './VolumeGauge';
import { VoiceFrameGlow } from './VoiceFrameGlow';
import { PrefectureBookModal } from './PrefectureBookModal';
import { Ruby, useFurigana } from './Ruby';

interface TopScreenProps {
  saveData: VoiceFlashSaveData;
  onSelectMode: (modeId: PlayableModeId) => void;
}

export function TopScreen({ saveData, onSelectMode }: TopScreenProps) {
  const {
    volume,
    speech,
    activeTranscript,
    iosNonSafari,
    iosSpeechPriority,
    startAll,
    stopAll,
  } = useVoiceInput();
  const isMicTestRunning = volume.isActive || speech.isListening;
  const { furiganaEnabled, toggleFurigana } = useFurigana();
  const [copied, setCopied] = useState(false);
  const [bookOpen, setBookOpen] = useState(false);
  const [micPanelOpen, setMicPanelOpen] = useState(false);

  const isFirstVisit = saveData.totalCorrect === 0;
  const showMicDetails =
    micPanelOpen ||
    isMicTestRunning ||
    iosNonSafari ||
    Boolean(volume.error || speech.error);

  const playableModes = GAME_MODES.filter((m) => m.available);
  const upcomingModes = GAME_MODES.filter((m) => !m.available);

  const playerTitle = getPlayerTitle(saveData.totalCorrect);
  const unlockedPrefs = Object.keys(saveData.collectedPrefectures).length;

  const getModeBestScore = (modeId: string): number | null => {
    const entries = Object.entries(saveData.bestScores).filter(([k]) =>
      k.startsWith(modeId)
    );
    if (entries.length === 0) return null;
    return Math.max(...entries.map(([, v]) => v.score));
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleToggleMicTest = async () => {
    if (isMicTestRunning) {
      stopAll();
      setMicPanelOpen(false);
    } else {
      setMicPanelOpen(true);
      await startAll();
    }
  };

  const handleLaunch = (modeId: PlayableModeId) => {
    stopAll();
    onSelectMode(modeId);
  };

  return (
    <div className="relative min-h-screen bg-arcade-grid px-4 py-6 sm:px-6 lg:px-8">
      <VoiceFrameGlow
        volume={volume.volume}
        isSpeaking={volume.isSpeaking}
        accent="fuchsia"
      />

      {bookOpen && (
        <PrefectureBookModal
          collected={saveData.collectedPrefectures}
          onClose={() => setBookOpen(false)}
        />
      )}

      <div className="mx-auto max-w-5xl space-y-5">
        {/* Top Utility Strip: Player Badge + Stamp Book + Furigana Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Player Rank Pill */}
          <div className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-slate-900/80 px-4 py-1.5 backdrop-blur-md">
            <span className="text-lg">{playerTitle.emoji}</span>
            <div className="text-xs leading-tight">
              <div className="font-black text-yellow-300">
                Lv.{playerTitle.level} {playerTitle.title}
              </div>
              <div className="text-[11px] text-slate-400">
                <Ruby text="正解" reading="せいかい" /> {saveData.totalCorrect}かい
                {playerTitle.nextTarget !== null && (
                  <span className="ml-1.5 text-cyan-300">
                    （つぎまであと {playerTitle.nextTarget - saveData.totalCorrect}）
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Prefecture Stamp Book Button */}
            <button
              type="button"
              onClick={() => setBookOpen(true)}
              className="inline-flex items-center gap-2 rounded-full border border-fuchsia-400/40 bg-fuchsia-500/15 px-4 py-2 text-xs font-black text-fuchsia-100 hover:bg-fuchsia-500/25 transition-colors cursor-pointer"
            >
              <Award className="h-4 w-4 text-yellow-300" />
              スタンプずかん
              <span className="font-num rounded-full bg-slate-950/70 px-2 py-0.5 text-[11px] text-yellow-300">
                {unlockedPrefs}/{PREFECTURES.length}
              </span>
            </button>

            {/* Furigana Toggle */}
            <button
              type="button"
              onClick={toggleFurigana}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-black transition-colors cursor-pointer ${
                furiganaEnabled
                  ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                  : 'border-white/15 bg-slate-900/80 text-slate-300 hover:bg-white/10'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              ふりがな: {furiganaEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* Hero Header */}
        <header className="text-center space-y-1.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-fuchsia-400/40 bg-fuchsia-500/15 px-3.5 py-0.5 text-[11px] font-extrabold tracking-widest text-fuchsia-200 uppercase shadow-[0_0_24px_rgba(217,70,239,0.28)]">
            <Sparkles className="h-3 w-3 text-yellow-300" />
            SHOUT &amp; FLASH BRAIN PARTY
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-black tracking-tight bg-gradient-to-r from-cyan-300 via-white to-fuchsia-400 bg-clip-text text-transparent drop-shadow-[0_6px_24px_rgba(34,211,238,0.28)]">
            ボイスフラッシュ
          </h1>
          <p className="mx-auto max-w-xl text-xs sm:text-sm text-slate-300 font-medium">
            <Ruby text="画面" reading="がめん" />
            に光るお題へ
            <span className="text-yellow-300 font-extrabold">
              「<Ruby text="声" reading="こえ" />でさけんで<Ruby text="即答" reading="そくとう" />」
            </span>
            ！おおきな声で<span className="text-fuchsia-300 font-extrabold">メガシャウトボーナス</span>！
          </p>
        </header>

        {/* Compact Collapsible Mic Test Bar (1 line when collapsed) */}
        <section className="rounded-2xl border border-white/15 bg-slate-900/80 px-4 py-2.5 sm:px-5 sm:py-3 shadow-[0_8px_28px_rgba(0,0,0,0.4)] backdrop-blur-xl">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => setMicPanelOpen((v) => !v)}
              className="flex flex-wrap items-center gap-2 text-left cursor-pointer"
            >
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full ${
                  isMicTestRunning
                    ? 'bg-emerald-500/25 text-emerald-300 animate-pulse'
                    : 'bg-cyan-500/15 text-cyan-300'
                }`}
              >
                <Mic className="h-4 w-4" />
              </span>
              <span className="text-sm font-extrabold text-white">
                マイク＆<Ruby text="声量" reading="せいりょう" />テスト
              </span>
              {isFirstVisit && !isMicTestRunning && (
                <span className="rounded-full bg-yellow-300/90 px-2 py-0.5 text-[10px] font-black text-slate-950">
                  はじめての人おすすめ
                </span>
              )}
              <span
                className={`hidden sm:inline-block rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                  speech.isSupported
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                }`}
              >
                {speech.isSupported ? '音声認識OK' : '代替入力OK'}
              </span>
            </button>

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={handleToggleMicTest}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-black transition-all cursor-pointer shrink-0 ${
                  isMicTestRunning
                    ? 'bg-rose-500/20 text-rose-200 border border-rose-400/50 hover:bg-rose-500/30'
                    : 'bg-gradient-to-r from-cyan-400 to-fuchsia-500 text-slate-950 shadow-[0_0_18px_rgba(34,211,238,0.35)] hover:scale-[1.02] active:scale-[0.98]'
                }`}
              >
                {isMicTestRunning ? (
                  <>
                    <MicOff className="h-3.5 w-3.5" />
                    <Ruby text="停止" reading="ていし" />
                  </>
                ) : (
                  <>
                    <Mic className="h-3.5 w-3.5" />
                    マイク<Ruby text="許可" reading="きょか" />・テスト
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setMicPanelOpen((v) => !v)}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 cursor-pointer"
                aria-label={showMicDetails ? 'マイクテストを折りたたむ' : 'マイクテストを開く'}
              >
                {showMicDetails ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {showMicDetails && (
            <div className="mt-3.5 border-t border-white/10 pt-3.5 space-y-3">
              {!iosSpeechPriority && (
                <VolumeGauge
                  volume={volume.volume}
                  decibels={volume.decibels}
                  isSpeaking={volume.isSpeaking}
                  isActive={volume.isActive}
                  peakVolume={volume.peakVolume}
                />
              )}

              {iosSpeechPriority && (
                <div className="rounded-xl border border-cyan-400/25 bg-cyan-500/10 px-3.5 py-2 text-xs text-cyan-200">
                  Safari では音声認識を安定させるため、マイク認識優先モードで動作します。
                </div>
              )}

              {/* Live transcript preview */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-2.5 text-sm">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="shrink-0 rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-bold text-cyan-300">
                    リアルタイム<Ruby text="認識" reading="にんしき" />
                  </span>
                  <span className="truncate font-bold text-white">
                    {activeTranscript ? (
                      `「${activeTranscript}」`
                    ) : isMicTestRunning ? (
                      <span className="text-slate-400">
                        {speech.isSupported
                          ? '「あー！」や「おおさか！」とさけんでみてね…'
                          : '声量テスト中（音声認識は非対応ブラウザです）'}
                      </span>
                    ) : (
                      <span className="text-slate-500">たいきちゅう</span>
                    )}
                  </span>
                </div>
                {speech.isListening && (
                  <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                    <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                    LISTENING (ja-JP)
                  </span>
                )}
              </div>

              {iosNonSafari && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3.5 py-3 text-xs text-amber-100">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" />
                    <span>
                      iPhone の Chrome 等では Apple の仕様により音声認識（Web Speech API）が使えません。声で遊ぶには{' '}
                      <strong className="text-white underline">Safari</strong> で開いてください（このまま代替入力でも遊べます）。
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="inline-flex shrink-0 items-center gap-1.5 self-end sm:self-center rounded-lg border border-amber-300/50 bg-amber-400/20 px-3 py-1.5 text-[11px] font-black text-amber-50 hover:bg-amber-400/30 transition-colors cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-300" />
                        URLをコピーしました
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        URLをコピー（Safariで開く）
                      </>
                    )}
                  </button>
                </div>
              )}

              {(volume.error || speech.error) && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
                    <span>{volume.error || speech.error}</span>
                  </div>
                  {speech.error && (
                    <button
                      type="button"
                      onClick={handleCopyUrl}
                      className="inline-flex shrink-0 items-center gap-1.5 self-end sm:self-center rounded-lg border border-amber-300/40 bg-amber-400/15 px-3 py-1.5 text-[11px] font-black text-amber-100 hover:bg-amber-400/25 transition-colors cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-300" />
                          URLをコピーしました
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          {iosNonSafari
                            ? 'URLをコピー（Safariで開く）'
                            : 'URLをコピー（Chrome/Edgeで開く）'}
                        </>
                      )}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Main Playable Modes */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-yellow-300" />
            <h2 className="text-xl font-black tracking-wide text-white">
              ゲームモードをえらぼう
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {playableModes.map((mode) => {
              const best = getModeBestScore(mode.id);
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => handleLaunch(mode.id as PlayableModeId)}
                  className="group relative overflow-hidden rounded-3xl border border-white/15 bg-slate-900/80 p-6 text-left transition-all duration-200 hover:-translate-y-1 hover:border-white/35 hover:shadow-[0_18px_50px_rgba(34,211,238,0.2)] cursor-pointer"
                >
                  {/* Glow backdrop */}
                  <div
                    className={`pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-gradient-to-br ${mode.accentFrom} ${mode.accentTo} opacity-20 blur-2xl transition-opacity group-hover:opacity-35`}
                  />

                  <div className="relative space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-full bg-gradient-to-r ${mode.accentFrom} ${mode.accentTo} px-3 py-1 text-xs font-black tracking-wider text-slate-950`}
                        >
                          {mode.badge}
                        </span>
                        {best !== null && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/35 bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-black text-amber-200 font-num">
                            <Trophy className="h-3 w-3 text-yellow-300" />
                            BEST {best.toLocaleString()}
                          </span>
                        )}
                      </div>
                      <span className="text-4xl drop-shadow-md transition-transform group-hover:scale-110">
                        {mode.emoji}
                      </span>
                    </div>

                    <div>
                      <p className="font-num text-xs font-extrabold tracking-[0.2em] text-slate-400 uppercase">
                        {mode.englishTitle}
                      </p>
                      <h3 className="mt-1 text-2xl sm:text-3xl font-black text-white">
                        {mode.id === 'flash-anzan' ? (
                          <>
                            フラッシュ<Ruby text="暗算" reading="あんざん" />
                          </>
                        ) : (
                          <>
                            <Ruby text="都道府県" reading="とどうふけん" />
                            ボイスフラッシュ
                          </>
                        )}
                      </h3>
                      <p className="mt-1.5 text-sm font-bold text-cyan-300">
                        {mode.tagline}
                      </p>
                    </div>

                    <p className="text-xs sm:text-sm leading-relaxed text-slate-300">
                      {mode.description}
                    </p>

                    <div className="pt-2">
                      <span
                        className={`inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r ${mode.accentFrom} ${mode.accentTo} px-5 py-2.5 text-sm font-black text-slate-950 shadow-lg transition-transform group-hover:translate-x-1`}
                      >
                        <Play className="h-4 w-4 fill-slate-950" />
                        このモードであそぶ
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Extensible Roadmap / Upcoming Modes */}
        <section className="space-y-3 pb-6">
          <h3 className="text-xs font-extrabold tracking-widest text-slate-400 uppercase">
            これからふえるモード（おたのしみに！）
          </h3>
          <div className="grid gap-3 sm:grid-cols-3">
            {upcomingModes.map((mode) => (
              <div
                key={mode.id}
                className="rounded-2xl border border-white/10 bg-slate-900/45 p-4 opacity-75"
              >
                <div className="flex items-center justify-between">
                  <span className="text-2xl">{mode.emoji}</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-slate-300">
                    <Lock className="h-3 w-3" />
                    COMING SOON
                  </span>
                </div>
                <div className="mt-2 text-base font-extrabold text-slate-200">
                  {mode.title}
                </div>
                <p className="mt-1 text-xs text-slate-400">{mode.tagline}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

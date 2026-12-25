import { useCallback, useEffect, useRef, useState } from 'react';
import { Disc, Mic2, Piano, Sliders } from 'lucide-react';
import { MusingsAudioEngine } from './audio/engine.ts';
import type { UploadedBeatState } from './audio/uploadedBeat.ts';
import {
  createEmptyTracks,
  createHistoryStack,
  popRedo,
  popUndo,
  pushHistory,
  type HistoryStack,
  type PatternState,
  type TrackId,
} from './domain/beat.ts';
import {
  generateSchemeBlock,
  pickNextFamily,
  type RhymePromptSlot,
} from './domain/hinglish/engine.ts';
import type { FreestyleSettings, RhymeWord } from './domain/hinglish/schema.ts';
import { clonePresetPattern, type BeatPreset } from './domain/presets.ts';
import { decodePatternFromHash } from './domain/shareCodec.ts';
import { CrateDrawer } from './features/crate/CrateDrawer.tsx';
import { FreestyleStage } from './features/freestyle/FreestyleStage.tsx';
import { PianoDeck } from './features/piano/PianoDeck.tsx';
import { BeatLabPanel } from './features/sequencer/BeatLabPanel.tsx';
import { TransportBar } from './features/transport/TransportBar.tsx';
import {
  addCustomWord,
  deleteBeatFromCrate,
  loadCustomWords,
  loadSavedBeats,
  loadSessionDraft,
  loadUiPrefs,
  removeCustomWord,
  saveBeatToCrate,
  saveCustomWordsList,
  saveSessionDraft,
  saveUiPrefs,
  type SavedBeat,
  type UiMode,
} from './services/crateStorage.ts';

type StudioTab = 'beat' | 'piano' | 'freestyle';

function getInitialSession(): { pattern: PatternState; presetId: string } {
  if (typeof window !== 'undefined' && window.location.hash) {
    const decoded = decodePatternFromHash(
      window.location.hash,
      createEmptyTracks()
    );
    if (decoded) return { pattern: decoded, presetId: 'blank' };
  }
  const draft = typeof window !== 'undefined' ? loadSessionDraft() : null;
  if (draft) return { pattern: draft.pattern, presetId: draft.presetId };
  return { pattern: clonePresetPattern('boom-bap'), presetId: 'boom-bap' };
}

export function App() {
  const [initialSession] = useState(getInitialSession);
  const [initialPrefs] = useState(() => loadUiPrefs());

  const [activeTab, setActiveTab] = useState<StudioTab>('beat');
  const [uiMode, setUiModeState] = useState<UiMode>(initialPrefs.uiMode);
  const [pattern, setPattern] = useState<PatternState>(initialSession.pattern);
  const [activePresetId, setActivePresetId] = useState<string>(initialSession.presetId);
  const [history, setHistory] = useState<HistoryStack<PatternState>>(() =>
    createHistoryStack<PatternState>()
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [countInBeat, setCountInBeat] = useState<number | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [activeBeatInBar, setActiveBeatInBar] = useState(0);
  const [barStreak, setBarStreak] = useState(0);
  const [isDropActive, setIsDropActive] = useState(false);
  const [showMixRack, setShowMixRack] = useState(false);
  const [crateOpen, setCrateOpen] = useState(false);
  const [isOverdubArmed, setIsOverdubArmed] = useState(false);
  const [samplesReady, setSamplesReady] = useState(false);
  const [flashTrack, setFlashTrack] = useState<TrackId | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Local uploaded beat state (zero server upload)
  const [uploadedBeat, setUploadedBeat] = useState<UploadedBeatState | null>(null);
  const [uploadedPlaying, setUploadedPlaying] = useState(false);
  const [uploadedTime, setUploadedTime] = useState(0);
  const [uploadedLoop, setUploadedLoop] = useState(true);
  const uploadedAudioRef = useRef<HTMLAudioElement | null>(null);
  const uploadedBarRef = useRef<number>(-1);
  const uploadedBeatRef = useRef<number>(-1);

  const [savedBeats, setSavedBeats] = useState<SavedBeat[]>(() => loadSavedBeats());
  const [customWords, setCustomWords] = useState<RhymeWord[]>(() => loadCustomWords());
  const [freestyleSettings, setFreestyleSettings] = useState<FreestyleSettings>(
    initialPrefs.freestyleSettings
  );
  const [friends, setFriends] = useState<string[]>(initialPrefs.friends);
  const [barsPerTurn, setBarsPerTurn] = useState<4 | 8>(initialPrefs.barsPerTurn);
  const [schemeBlock, setSchemeBlock] = useState<RhymePromptSlot[]>(() =>
    generateSchemeBlock(initialPrefs.freestyleSettings, loadCustomWords())
  );
  const [blockIndex, setBlockIndex] = useState(0);

  const patternRef = useRef<PatternState>(pattern);
  patternRef.current = pattern;
  const settingsRef = useRef<FreestyleSettings>(freestyleSettings);
  settingsRef.current = freestyleSettings;
  const customWordsRef = useRef<RhymeWord[]>(customWords);
  customWordsRef.current = customWords;
  const blockIndexRef = useRef(blockIndex);
  blockIndexRef.current = blockIndex;
  const schemeBlockRef = useRef(schemeBlock);
  schemeBlockRef.current = schemeBlock;
  const lastGlobalBarRef = useRef<number>(-1);
  const kickPulseRef = useRef<number>(0);
  const savedDjFilterRef = useRef<number>(1);
  const lastStepRef = useRef<number>(-1);
  const lastBeatRef = useRef<number>(-1);
  const toastTimerRef = useRef<number | null>(null);
  const vuRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const uploadedPlayingRef = useRef(false);
  uploadedPlayingRef.current = uploadedPlaying;

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  const engineRef = useRef<MusingsAudioEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new MusingsAudioEngine(
      () => patternRef.current,
      (st) => {
        if (st.drumsReady && st.pianoReady && st.guitarReady) {
          setSamplesReady(true);
        }
      }
    );
  }

  useEffect(() => {
    engineRef.current?.syncMix();
  }, [
    pattern.masterVolume,
    pattern.drive,
    pattern.reverbMix,
    pattern.delayMix,
    pattern.djFilter,
    pattern.vinylCrackle,
    pattern.bpm,
  ]);

  // Keep uploaded audio element volume & loop synced
  useEffect(() => {
    const el = uploadedAudioRef.current;
    if (!el) return;
    el.volume = Math.max(0, Math.min(1, pattern.masterVolume));
    el.loop = uploadedLoop;
  }, [pattern.masterVolume, uploadedLoop, uploadedBeat]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveSessionDraft(pattern, activePresetId);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [pattern, activePresetId]);

  useEffect(() => {
    saveUiPrefs({ uiMode, freestyleSettings, friends, barsPerTurn });
  }, [uiMode, freestyleSettings, friends, barsPerTurn]);

  useEffect(() => {
    return () => {
      if (uploadedBeat?.url) URL.revokeObjectURL(uploadedBeat.url);
    };
  }, [uploadedBeat?.url]);

  const setUiMode = useCallback(
    (mode: UiMode) => {
      setUiModeState(mode);
      notify(mode === 'studio' ? 'Studio mode unlocked' : 'Simple mode');
    },
    [notify]
  );

  const advanceRhymeBar = useCallback(() => {
    const nextIdx = blockIndexRef.current + 1;
    setBarStreak((s) => s + 1);
    if (nextIdx >= 4) {
      const prevFam = schemeBlockRef.current[3]?.familyKey ?? null;
      const nextFam = settingsRef.current.lockFamily
        ? prevFam
        : pickNextFamily(settingsRef.current, prevFam, customWordsRef.current);
      setSchemeBlock(generateSchemeBlock(settingsRef.current, customWordsRef.current, nextFam));
      setBlockIndex(0);
    } else {
      setBlockIndex(nextIdx);
    }
  }, []);

  // Zero-re-render rAF loop driving Beat-4 cursor, kick pulse, and VU meter
  useEffect(() => {
    let rafId = 0;
    const loop = () => {
      const engine = engineRef.current;
      const audioEl = uploadedAudioRef.current;

      if (uploadedPlayingRef.current && audioEl && !audioEl.paused) {
        const t = audioEl.currentTime;
        const barSec = (60 / Math.max(40, patternRef.current.bpm)) * 4;
        const totalBars = Math.floor(t / barSec);
        const progress = (t % barSec) / barSec;
        const beat = Math.floor(progress * 4);
        document.documentElement.style.setProperty('--bar-progress', progress.toFixed(4));
        if (beat !== uploadedBeatRef.current) {
          uploadedBeatRef.current = beat;
          setActiveBeatInBar(beat);
        }
        if (totalBars !== uploadedBarRef.current) {
          if (uploadedBarRef.current >= 0) advanceRhymeBar();
          uploadedBarRef.current = totalBars;
        }
        setUploadedTime(t);
      } else if (engine) {
        const cues = engine.drainReadyCues(0);
        for (const cue of cues) {
          if (cue.step !== lastStepRef.current) {
            lastStepRef.current = cue.step;
            setCurrentStep(cue.step);
          }
          if (cue.beatInBar !== lastBeatRef.current) {
            lastBeatRef.current = cue.beatInBar;
            setActiveBeatInBar(cue.beatInBar);
          }
          if (cue.isKick) kickPulseRef.current = 1.0;
          if (cue.step % 16 === 0 && cue.globalBar !== lastGlobalBarRef.current) {
            if (lastGlobalBarRef.current >= 0) advanceRhymeBar();
            lastGlobalBarRef.current = cue.globalBar;
          }
        }

        const live = engine.getLiveBarProgress(0);
        if (live) {
          document.documentElement.style.setProperty(
            '--bar-progress',
            live.barProgress.toFixed(4)
          );
        }

        kickPulseRef.current *= 0.86;
        document.documentElement.style.setProperty(
          '--kick-pulse',
          kickPulseRef.current.toFixed(3)
        );

        const vuLevel = engine.getMeterLevel();
        const segs = vuRefs.current;
        for (let i = 0; i < segs.length; i++) {
          const el = segs[i];
          if (!el) continue;
          const threshold = (i + 1) / segs.length;
          el.style.backgroundColor =
            vuLevel >= threshold * 0.82
              ? i >= 8
                ? '#FF5A26'
                : i >= 6
                  ? '#F5B041'
                  : '#2ED3B7'
              : '';
        }
      }

      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [advanceRhymeBar]);

  const handleTogglePlay = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) return;
    if (uploadedPlaying && uploadedAudioRef.current) {
      uploadedAudioRef.current.pause();
      setUploadedPlaying(false);
    }
    if (isPlaying || countInBeat !== null) {
      engine.stop();
      setIsPlaying(false);
      setCountInBeat(null);
      return;
    }
    lastGlobalBarRef.current = -1;
    lastStepRef.current = -1;
    lastBeatRef.current = -1;
    await engine.start();
    setIsPlaying(true);
  }, [isPlaying, countInBeat, uploadedPlaying]);

  const handleStop = useCallback(() => {
    engineRef.current?.stop();
    if (uploadedAudioRef.current) {
      uploadedAudioRef.current.pause();
      uploadedAudioRef.current.currentTime = 0;
    }
    setIsPlaying(false);
    setUploadedPlaying(false);
    setUploadedTime(0);
    setCountInBeat(null);
    setCurrentStep(0);
    setActiveBeatInBar(0);
    setBarStreak(0);
    lastGlobalBarRef.current = -1;
    lastStepRef.current = -1;
    lastBeatRef.current = -1;
    uploadedBarRef.current = -1;
    document.documentElement.style.setProperty('--bar-progress', '0');
  }, []);

  const handleUploadBeatFile = useCallback(
    (file: File) => {
      engineRef.current?.stop();
      setIsPlaying(false);
      if (uploadedBeat?.url) URL.revokeObjectURL(uploadedBeat.url);
      const url = URL.createObjectURL(file);
      const next: UploadedBeatState = {
        name: file.name.replace(/\.[^.]+$/, ''),
        url,
        duration: 0,
      };
      setUploadedBeat(next);
      setUploadedTime(0);
      uploadedBarRef.current = -1;
      uploadedBeatRef.current = -1;
      notify(`Loaded beat: ${next.name}`);
    },
    [uploadedBeat, notify]
  );

  const handleToggleUploadedPlay = useCallback(async () => {
    const el = uploadedAudioRef.current;
    if (!el || !uploadedBeat) return;
    if (uploadedPlaying) {
      el.pause();
      setUploadedPlaying(false);
    } else {
      engineRef.current?.stop();
      setIsPlaying(false);
      await el.play();
      setUploadedPlaying(true);
    }
  }, [uploadedBeat, uploadedPlaying]);

  const handleClearUploadedBeat = useCallback(() => {
    const el = uploadedAudioRef.current;
    if (el) {
      el.pause();
      el.currentTime = 0;
    }
    if (uploadedBeat?.url) URL.revokeObjectURL(uploadedBeat.url);
    setUploadedBeat(null);
    setUploadedPlaying(false);
    setUploadedTime(0);
    uploadedBarRef.current = -1;
    notify('Switched back to built-in beat');
  }, [uploadedBeat, notify]);

  const handleStartCountInRecord = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) return;
    setIsOverdubArmed(true);
    lastGlobalBarRef.current = -1;
    await engine.start({
      withCountIn: true,
      onCountInTick: (beat) => setCountInBeat(beat),
      onTransportStart: () => {
        setCountInBeat(null);
        setIsPlaying(true);
      },
    });
  }, []);

  const handleUpdatePattern = useCallback(
    (updater: (prev: PatternState) => PatternState, recordUndo = false) => {
      if (recordUndo) {
        setHistory((h) => pushHistory(h, patternRef.current));
      }
      setPattern((prev) => updater(prev));
    },
    []
  );

  const handleUndo = useCallback(() => {
    setHistory((h) => {
      const { next, stack } = popUndo(h, patternRef.current);
      if (next) {
        setPattern(next);
        notify('Undid last change');
      }
      return stack;
    });
  }, [notify]);

  const handleRedo = useCallback(() => {
    setHistory((h) => {
      const { next, stack } = popRedo(h, patternRef.current);
      if (next) {
        setPattern(next);
        notify('Redid change');
      }
      return stack;
    });
  }, [notify]);

  const handleSelectPreset = useCallback(
    async (preset: BeatPreset) => {
      setHistory((h) => pushHistory(h, patternRef.current));
      setActivePresetId(preset.id);
      setPattern(clonePresetPattern(preset.id));
      setIsDropActive(false);
      if (uploadedPlaying && uploadedAudioRef.current) {
        uploadedAudioRef.current.pause();
        setUploadedPlaying(false);
      }
      if (!isPlaying && engineRef.current) {
        lastGlobalBarRef.current = -1;
        await engineRef.current.start();
        setIsPlaying(true);
      }
      notify(`Loaded ${preset.name}`);
    },
    [isPlaying, uploadedPlaying, notify]
  );

  const handleDropDown = useCallback(() => {
    if (!isDropActive) {
      savedDjFilterRef.current = patternRef.current.djFilter;
      setIsDropActive(true);
      setPattern((p) => ({ ...p, djFilter: 0.24 }));
    }
  }, [isDropActive]);

  const handleDropUp = useCallback(() => {
    setIsDropActive(false);
    setPattern((p) => ({ ...p, djFilter: savedDjFilterRef.current || 1 }));
  }, []);

  const handleDropToggle = useCallback(() => {
    setIsDropActive((prev) => {
      const next = !prev;
      if (next) {
        savedDjFilterRef.current = patternRef.current.djFilter;
        setPattern((p) => ({ ...p, djFilter: 0.24 }));
      } else {
        setPattern((p) => ({ ...p, djFilter: savedDjFilterRef.current || 1 }));
      }
      return next;
    });
  }, []);

  const handleQuantizedRecordHit = useCallback((trackId: TrackId, velocity: number) => {
    const engine = engineRef.current;
    if (!engine || !engine.running) return;
    const stepIdx = engine.getQuantizedPlayheadStep();
    const velLevel = velocity >= 0.9 ? 3 : velocity >= 0.55 ? 2 : 1;
    setHistory((h) => pushHistory(h, patternRef.current));
    setPattern((prev) => ({
      ...prev,
      tracks: prev.tracks.map((t) => {
        if (t.id !== trackId) return t;
        const steps = t.steps.map((s) => ({ ...s }));
        if (steps[stepIdx]) {
          steps[stepIdx] = { ...steps[stepIdx]!, vel: velLevel };
        }
        return { ...t, steps };
      }),
    }));
  }, []);

  const handleUpdateSettings = useCallback(
    (patch: Partial<FreestyleSettings>) => {
      setFreestyleSettings((prev) => {
        const next = { ...prev, ...patch };
        if (
          patch.scheme !== undefined ||
          patch.mixRatio !== undefined ||
          patch.theme !== undefined ||
          patch.includeSlang !== undefined ||
          patch.includeHalfRhymes !== undefined ||
          patch.wordSource !== undefined ||
          patch.vowelFilter !== undefined
        ) {
          setSchemeBlock(generateSchemeBlock(next, customWordsRef.current));
          setBlockIndex(0);
        }
        return next;
      });
    },
    []
  );

  const handleReplaceCustomWords = useCallback((words: RhymeWord[]) => {
    setCustomWords(words);
    saveCustomWordsList(words);
    setSchemeBlock(
      generateSchemeBlock({ ...settingsRef.current, wordSource: 'uploaded' }, words)
    );
    setBlockIndex(0);
  }, []);

  const handleUpdateCustomWord = useCallback((id: string, patch: Partial<RhymeWord>) => {
    setCustomWords((prev) => {
      const next = prev.map((w) => (w.id === id ? { ...w, ...patch } : w));
      saveCustomWordsList(next);
      return next;
    });
  }, []);

  const handleDeleteCustomWord = useCallback((id: string) => {
    setCustomWords((prev) => {
      const next = prev.filter((w) => w.id !== id);
      saveCustomWordsList(next);
      return next;
    });
  }, []);

  const handleRerollWord = useCallback(() => {
    const curFam = schemeBlockRef.current[blockIndexRef.current]?.familyKey ?? 'AAL';
    const nextBlock = generateSchemeBlock(
      settingsRef.current,
      customWordsRef.current,
      settingsRef.current.wordSource === 'uploaded' ? undefined : curFam
    );
    setSchemeBlock((prev) => {
      const copy = [...prev];
      const replacement = nextBlock[0];
      if (replacement && copy[blockIndexRef.current]) {
        copy[blockIndexRef.current] = {
          ...copy[blockIndexRef.current]!,
          word: replacement.word,
        };
      }
      return copy;
    });
  }, []);

  const handlePickWord = useCallback((word: RhymeWord) => {
    setSchemeBlock((prev) => {
      const copy = [...prev];
      if (copy[blockIndexRef.current]) {
        copy[blockIndexRef.current] = {
          ...copy[blockIndexRef.current]!,
          word,
        };
      }
      return copy;
    });
  }, []);

  const handleNewFamily = useCallback(() => {
    const curFam = schemeBlockRef.current[blockIndexRef.current]?.familyKey ?? null;
    const nextFam = pickNextFamily(
      { ...settingsRef.current, lockFamily: false },
      curFam,
      customWordsRef.current
    );
    setSchemeBlock(generateSchemeBlock(settingsRef.current, customWordsRef.current, nextFam));
    setBlockIndex(0);
  }, []);

  useEffect(() => {
    const keyTrackMap: Record<string, TrackId> = {
      KeyZ: 'kick',
      KeyX: 'snare',
      KeyC: 'clap',
      KeyQ: 'chop',
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        if (uploadedBeat) void handleToggleUploadedPlay();
        else void handleTogglePlay();
      } else if (e.code === 'KeyR') {
        handleRerollWord();
      } else if (activeTab === 'beat' && keyTrackMap[e.code]) {
        const tid = keyTrackMap[e.code]!;
        engineRef.current?.previewTrack(tid, 0.9);
        setFlashTrack(tid);
        window.setTimeout(() => setFlashTrack((cur) => (cur === tid ? null : cur)), 110);
        if (isOverdubArmed && isPlaying) {
          handleQuantizedRecordHit(tid, 0.9);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeTab,
    handleQuantizedRecordHit,
    handleRedo,
    handleRerollWord,
    handleTogglePlay,
    handleToggleUploadedPlay,
    handleUndo,
    isOverdubArmed,
    isPlaying,
    uploadedBeat,
  ]);

  const currentSlot = schemeBlock[blockIndex] ?? schemeBlock[0]!;
  const nextSlot = schemeBlock[(blockIndex + 1) % schemeBlock.length] ?? currentSlot;

  return (
    <div className="studio-shell">
      {/* Hidden local HTML5 audio element for uploaded instrumental beats */}
      {uploadedBeat && (
        <audio
          ref={uploadedAudioRef}
          src={uploadedBeat.url}
          loop={uploadedLoop}
          onLoadedMetadata={(e) => {
            const dur = e.currentTarget.duration;
            if (Number.isFinite(dur)) {
              setUploadedBeat((prev) => (prev ? { ...prev, duration: dur } : prev));
            }
          }}
          onEnded={() => {
            if (!uploadedLoop) setUploadedPlaying(false);
          }}
        />
      )}

      <TransportBar
        pattern={pattern}
        uiMode={uiMode}
        isPlaying={isPlaying}
        isDropActive={isDropActive}
        countInBeat={countInBeat}
        canUndo={history.past.length > 0}
        vuRefs={vuRefs}
        onTogglePlay={() => void handleTogglePlay()}
        onStop={handleStop}
        onUndo={handleUndo}
        onSetUiMode={setUiMode}
        onUpdatePattern={(updater) => handleUpdatePattern(updater, false)}
        onDropDown={handleDropDown}
        onDropUp={handleDropUp}
        onDropToggle={handleDropToggle}
        onOpenCrate={() => setCrateOpen(true)}
        onOpenMix={() => {
          setShowMixRack((v) => !v);
          if (activeTab !== 'beat') setActiveTab('beat');
        }}
        mixOpen={showMixRack && activeTab === 'beat'}
      />

      <nav className="mode-tabs" aria-label="Studio workspace mode">
        <div className="tab-strip">
          <button
            type="button"
            className={`tab-pill ${activeTab === 'beat' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('beat')}
          >
            <Sliders size={15} color={activeTab === 'beat' ? 'var(--accent-orange)' : undefined} />
            <span>Beat</span>
          </button>
          <button
            type="button"
            className={`tab-pill ${activeTab === 'piano' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('piano')}
          >
            <Piano size={15} color={activeTab === 'piano' ? 'var(--accent-cobalt)' : undefined} />
            <span>Piano</span>
          </button>
          <button
            type="button"
            className={`tab-pill ${activeTab === 'freestyle' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('freestyle')}
          >
            <Mic2 size={15} color={activeTab === 'freestyle' ? 'var(--accent-mint)' : undefined} />
            <span>Freestyle</span>
          </button>
        </div>

        <div className="hw-label hide-xs" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Disc size={12} color={samplesReady ? 'var(--accent-mint)' : 'var(--accent-amber)'} />
            {samplesReady
              ? 'Piano, Acoustic Guitar & Drums ready · Space to play'
              : 'Tap Play or any vibe to start'}
          </span>
        </div>
      </nav>

      <main className={`workspace-grid ${activeTab !== 'freestyle' ? 'has-dock' : ''}`}>
        {activeTab === 'beat' && (
          <BeatLabPanel
            pattern={pattern}
            uiMode={uiMode}
            activePresetId={activePresetId}
            currentStep={currentStep}
            isPlaying={isPlaying}
            showMixRack={showMixRack}
            flashTrack={flashTrack}
            onSelectPreset={(preset) => void handleSelectPreset(preset)}
            onSetUiMode={setUiMode}
            onUpdatePattern={handleUpdatePattern}
            onPreviewTrack={(tid, vel) => engineRef.current?.previewTrack(tid, vel)}
            onQuantizedRecordHit={handleQuantizedRecordHit}
            onStartCountInRecord={() => void handleStartCountInRecord()}
            isOverdubArmed={isOverdubArmed}
            onToggleOverdub={() => setIsOverdubArmed((v) => !v)}
            onNotify={notify}
          />
        )}

        {activeTab === 'piano' && (
          <PianoDeck
            pattern={pattern}
            isPlaying={isPlaying}
            getQuantizedStep={() => engineRef.current?.getQuantizedPlayheadStep() ?? 0}
            onUpdatePattern={handleUpdatePattern}
            onNoteOn={(midi, vel, vid) => engineRef.current?.noteOn(midi, pattern.voice, vel, vid)}
            onNoteOff={(midi, vid) => engineRef.current?.noteOff(midi, vid)}
            onPlayChord={(notes, vel, dur) =>
              engineRef.current?.playChord(notes, pattern.voice, vel, dur, 16)
            }
          />
        )}

        <div className={activeTab !== 'freestyle' ? 'is-desktop-dock' : ''}>
          <FreestyleStage
            compact={activeTab !== 'freestyle'}
            isPlaying={isPlaying}
            activeBeatInBar={activeBeatInBar}
            barStreak={barStreak}
            currentSlot={currentSlot}
            nextSlot={nextSlot}
            schemeBlock={schemeBlock}
            activeBlockIndex={blockIndex}
            settings={freestyleSettings}
            customWords={customWords}
            friends={friends}
            barsPerTurn={barsPerTurn}
            uploadedBeat={uploadedBeat}
            uploadedPlaying={uploadedPlaying}
            uploadedTime={uploadedTime}
            uploadedLoop={uploadedLoop}
            onUploadBeatFile={handleUploadBeatFile}
            onToggleUploadedPlay={() => void handleToggleUploadedPlay()}
            onSeekUploaded={(sec) => {
              if (uploadedAudioRef.current) uploadedAudioRef.current.currentTime = sec;
              setUploadedTime(sec);
            }}
            onToggleUploadedLoop={() => setUploadedLoop((v) => !v)}
            onClearUploadedBeat={handleClearUploadedBeat}
            onUpdateFriends={setFriends}
            onUpdateBarsPerTurn={setBarsPerTurn}
            onUpdateSettings={handleUpdateSettings}
            onReplaceCustomWords={handleReplaceCustomWords}
            onUpdateCustomWord={handleUpdateCustomWord}
            onDeleteCustomWord={handleDeleteCustomWord}
            onRerollWord={handleRerollWord}
            onNewFamily={handleNewFamily}
            onPickWord={handlePickWord}
            onJumpToSlot={(idx) => setBlockIndex(idx)}
            onNotify={notify}
          />
        </div>
      </main>

      <CrateDrawer
        open={crateOpen}
        pattern={pattern}
        savedBeats={savedBeats}
        customWords={customWords}
        onClose={() => setCrateOpen(false)}
        onSaveBeat={(name) => {
          const updated = saveBeatToCrate(pattern, name);
          setSavedBeats(updated);
          setPattern((p) => ({ ...p, name: name.trim() || p.name }));
          notify(`Saved "${name.trim() || pattern.name}"`);
        }}
        onLoadBeat={(beat) => {
          setHistory((h) => pushHistory(h, patternRef.current));
          setPattern(JSON.parse(JSON.stringify(beat.pattern)) as PatternState);
          setActivePresetId('blank');
          notify(`Loaded "${beat.name}"`);
        }}
        onDeleteBeat={(id) => {
          setSavedBeats(deleteBeatFromCrate(id));
          notify('Removed beat from crate');
        }}
        onAddCustomWord={(word) => {
          setCustomWords(addCustomWord(word));
          notify(`Added "${word.word}"`);
        }}
        onRemoveCustomWord={(id) => setCustomWords(removeCustomWord(id))}
      />

      {toast && (
        <div className="studio-toast toast-pill" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
export default App;

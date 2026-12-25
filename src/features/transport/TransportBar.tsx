import { useRef, useState } from 'react';
import {
  Disc3,
  FolderOpen,
  Pause,
  Play,
  SlidersHorizontal,
  Square,
  Undo2,
  Volume2,
  Zap,
} from 'lucide-react';
import { MusingsLogo } from '../../components/MusingsLogo.tsx';
import type { PatternState, ScaleId } from '../../domain/beat.ts';
import { NOTE_NAMES, SCALES } from '../../domain/musicTheory.ts';
import type { UiMode } from '../../services/crateStorage.ts';

interface TransportBarProps {
  pattern: PatternState;
  uiMode: UiMode;
  isPlaying: boolean;
  isDropActive: boolean;
  countInBeat: number | null;
  canUndo: boolean;
  vuRefs: React.MutableRefObject<Array<HTMLSpanElement | null>>;
  onTogglePlay: () => void;
  onStop: () => void;
  onUndo: () => void;
  onSetUiMode: (mode: UiMode) => void;
  onUpdatePattern: (updater: (prev: PatternState) => PatternState) => void;
  onDropDown: () => void;
  onDropUp: () => void;
  onDropToggle: () => void;
  onOpenCrate: () => void;
  onOpenMix: () => void;
  mixOpen: boolean;
}

const VU_SEGMENTS = 10;

export function TransportBar({
  pattern,
  uiMode,
  isPlaying,
  isDropActive,
  countInBeat,
  canUndo,
  vuRefs,
  onTogglePlay,
  onStop,
  onUndo,
  onSetUiMode,
  onUpdatePattern,
  onDropDown,
  onDropUp,
  onDropToggle,
  onOpenCrate,
  onOpenMix,
  mixOpen,
}: TransportBarProps) {
  const [controlsExpanded, setControlsExpanded] = useState(false);
  const tapTimesRef = useRef<number[]>([]);
  const holdTimerRef = useRef<number | null>(null);
  const heldRef = useRef(false);

  const handleTapTempo = () => {
    const now = performance.now();
    const recent = tapTimesRef.current.filter((t) => now - t < 2600);
    recent.push(now);
    tapTimesRef.current = recent.slice(-5);
    if (recent.length >= 2) {
      let sum = 0;
      for (let i = 1; i < recent.length; i++) {
        sum += recent[i]! - recent[i - 1]!;
      }
      const avgMs = sum / (recent.length - 1);
      const nextBpm = Math.max(60, Math.min(175, Math.round(60000 / avgMs)));
      onUpdatePattern((prev) => ({ ...prev, bpm: nextBpm }));
    }
  };

  // DROP works as BOTH a quick tap toggle AND a DJ momentary hold!
  const handleDropPointerDown = () => {
    heldRef.current = false;
    holdTimerRef.current = window.setTimeout(() => {
      heldRef.current = true;
      onDropDown();
    }, 180);
  };

  const handleDropPointerUp = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (heldRef.current) {
      onDropUp();
      heldRef.current = false;
    } else {
      onDropToggle();
    }
  };

  const showSecondary = uiMode === 'studio' || controlsExpanded;

  return (
    <header className="deck transport-bar" aria-label="Studio transport controls">
      {/* Slim Primary Row — ALWAYS compact & fits single row on 360px phones! */}
      <div className="transport-primary-row">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <div className="brand-mark">
            <MusingsLogo size={32} />
            <div>
              <div className="brand-title" style={{ fontSize: 16 }}>Musings</div>
              <div className="brand-sub">Sunday Night Sessions</div>
            </div>
          </div>

          <button
            type="button"
            className={`hw-btn tactile-btn ${isPlaying ? 'is-active' : 'hw-btn-primary'}`}
            style={{ minHeight: 38, padding: '0 12px' }}
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause playback' : 'Start playback'}
            title="Play / Pause (Space)"
          >
            {countInBeat !== null ? (
              <span className="hw-num" style={{ minWidth: 28, textAlign: 'center' }}>
                • {countInBeat}
              </span>
            ) : isPlaying ? (
              <>
                <Pause size={15} fill="currentColor" />
                <span className="hide-xs">Pause</span>
              </>
            ) : (
              <>
                <Play size={15} fill="currentColor" />
                <span className="hide-xs">Play</span>
              </>
            )}
          </button>

          {uiMode === 'studio' && (
            <button
              type="button"
              className="hw-btn hw-btn-sm tactile-btn hide-xs"
              onClick={onStop}
              aria-label="Stop and rewind"
              title="Stop & Reset"
            >
              <Square size={12} fill="currentColor" />
            </button>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          {/* Compact BPM + Quick Expand */}
          <button
            type="button"
            className="hw-btn hw-btn-sm tactile-btn hide-xs"
            onClick={() => setControlsExpanded((v) => !v)}
            title="Adjust tempo, key, swing, and volume"
          >
            <span className="hw-num">{pattern.bpm} BPM</span>
          </button>

          {canUndo && (
            <button
              type="button"
              className="hw-btn hw-btn-sm tactile-btn"
              style={{ padding: '0 8px' }}
              onClick={onUndo}
              title="Undo last beat change (Ctrl+Z)"
              aria-label="Undo last beat change"
            >
              <Undo2 size={13} />
            </button>
          )}

          {/* Simple ↔ Studio Toggle */}
          <div className="mode-switch" role="group" aria-label="Interface complexity">
            <button
              type="button"
              className={`mode-switch-btn ${uiMode === 'simple' ? 'is-active' : ''}`}
              onClick={() => onSetUiMode('simple')}
            >
              Simple
            </button>
            <button
              type="button"
              className={`mode-switch-btn is-studio ${uiMode === 'studio' ? 'is-active' : ''}`}
              onClick={() => onSetUiMode('studio')}
            >
              Studio
            </button>
          </div>

          <button
            type="button"
            className="hw-btn hw-btn-sm tactile-btn"
            style={{ padding: '0 9px' }}
            onClick={onOpenCrate}
            title="Save beats, share link, export WAV, or add custom Hinglish words"
            aria-label="Open Save and Export drawer"
          >
            <FolderOpen size={13} />
            <span className="hide-xs">Save</span>
          </button>
        </div>
      </div>

      {/* Simple-mode compact secondary toggle on narrow phones */}
      {uiMode === 'simple' && !controlsExpanded && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className="hw-btn hw-btn-sm tactile-btn"
              style={{ minHeight: 30, padding: '0 8px' }}
              onClick={handleTapTempo}
              title="Tap repeatedly to set tempo"
            >
              <span className="hw-num">{pattern.bpm} BPM</span> · Tap
            </button>
            <select
              className="hw-select"
              style={{ height: 30, minHeight: 30, lineHeight: '28px', padding: '0 24px 0 8px' }}
              value={pattern.scale}
              aria-label="Major or Minor scale"
              onChange={(e) =>
                onUpdatePattern((prev) => ({
                  ...prev,
                  scale: e.target.value as ScaleId,
                }))
              }
            >
              <option value="major">Major</option>
              <option value="minor">Minor</option>
            </select>
            <select
              className="hw-select"
              style={{ height: 30, minHeight: 30, lineHeight: '28px', padding: '0 24px 0 8px' }}
              value={pattern.rootKey}
              aria-label="Root musical key"
              onChange={(e) =>
                onUpdatePattern((prev) => ({
                  ...prev,
                  rootKey: Number(e.target.value),
                }))
              }
            >
              {NOTE_NAMES.map((n, i) => (
                <option key={n} value={i}>
                  Key: {n}
                </option>
              ))}
            </select>
          </div>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <button
              type="button"
              className={`hw-btn hw-btn-sm tactile-btn ${isDropActive ? 'is-active' : ''}`}
              style={{ minHeight: 30, padding: '0 9px' }}
              onPointerDown={handleDropPointerDown}
              onPointerUp={handleDropPointerUp}
              onPointerCancel={() => {
                if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
                if (heldRef.current) onDropUp();
              }}
              title="Tap to toggle or hold to muffle before your punchline"
            >
              <Zap size={12} />
              <span>{isDropActive ? 'Dropped' : 'Drop'}</span>
            </button>
            <button
              type="button"
              className="hw-btn hw-btn-sm tactile-btn"
              style={{ minHeight: 30, padding: '0 9px' }}
              onClick={() => setControlsExpanded(true)}
            >
              <SlidersHorizontal size={12} />
              <span>Tune</span>
            </button>
          </div>
        </div>
      )}

      {/* Full Secondary Strip (Studio mode OR expanded Tune panel) */}
      {showSecondary && (
        <div className="transport-secondary-row">
          <div className="transport-group">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span className="hw-label">BPM</span>
                <span className="hw-num" style={{ fontSize: 12, fontWeight: 700 }}>
                  {pattern.bpm}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <input
                  type="range"
                  className="hw-slider"
                  style={{ width: 84 }}
                  min={60}
                  max={175}
                  value={pattern.bpm}
                  aria-label="Tempo BPM"
                  onChange={(e) =>
                    onUpdatePattern((prev) => ({
                      ...prev,
                      bpm: Number(e.target.value),
                    }))
                  }
                />
                <button
                  type="button"
                  className="hw-btn hw-btn-sm tactile-btn"
                  onClick={handleTapTempo}
                  title="Tap repeatedly to set tempo"
                >
                  TAP
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                <span className="hw-label">Swing</span>
                <span className="hw-num" style={{ fontSize: 11, color: 'var(--accent-amber)' }}>
                  {Math.round(pattern.swing)}%
                </span>
              </div>
              <input
                type="range"
                className="hw-slider"
                style={{ width: 68 }}
                min={50}
                max={68}
                step={1}
                value={pattern.swing}
                aria-label="Groove swing percentage"
                onChange={(e) =>
                  onUpdatePattern((prev) => ({
                    ...prev,
                    swing: Number(e.target.value),
                  }))
                }
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span className="hw-label">Bars</span>
              <div style={{ display: 'flex', gap: 3 }}>
                {([1, 2, 4] as const).map((b) => (
                  <button
                    key={b}
                    type="button"
                    className={`hw-btn hw-btn-sm tactile-btn ${pattern.bars === b ? 'is-amber' : ''}`}
                    style={{ minWidth: 28, padding: '0 6px' }}
                    onClick={() => onUpdatePattern((prev) => ({ ...prev, bars: b }))}
                    aria-label={`Set loop length to ${b} bars`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span className="hw-label">Key / Scale</span>
              <div style={{ display: 'flex', gap: 4 }}>
                <select
                  className="hw-select"
                  value={pattern.rootKey}
                  aria-label="Root musical key"
                  onChange={(e) =>
                    onUpdatePattern((prev) => ({
                      ...prev,
                      rootKey: Number(e.target.value),
                    }))
                  }
                >
                  {NOTE_NAMES.map((n, i) => (
                    <option key={n} value={i}>
                      {n}
                    </option>
                  ))}
                </select>
                <select
                  className="hw-select"
                  style={{ maxWidth: 124 }}
                  value={pattern.scale}
                  aria-label="Musical scale"
                  onChange={(e) =>
                    onUpdatePattern((prev) => ({
                      ...prev,
                      scale: e.target.value as ScaleId,
                    }))
                  }
                >
                  {(Object.keys(SCALES) as ScaleId[]).map((s) => (
                    <option key={s} value={s}>
                      {SCALES[s].name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="transport-group">
            <button
              type="button"
              className={`hw-btn hw-btn-sm tactile-btn ${isDropActive ? 'is-active' : ''}`}
              onPointerDown={handleDropPointerDown}
              onPointerUp={handleDropPointerUp}
              onPointerCancel={() => {
                if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
                if (heldRef.current) onDropUp();
              }}
              title="Tap to toggle or hold to muffle before your punchline"
            >
              <Zap size={13} />
              <span>{isDropActive ? 'Dropped' : 'Drop'}</span>
            </button>

            <button
              type="button"
              className={`hw-btn hw-btn-sm tactile-btn ${mixOpen ? 'is-cobalt' : ''}`}
              onClick={onOpenMix}
              aria-expanded={mixOpen}
              title="Adjust warmth, room, echo, and vinyl dust"
            >
              <SlidersHorizontal size={13} />
              <span>Feel</span>
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Volume2 size={14} color="var(--ink-muted)" />
              <input
                type="range"
                className="hw-slider"
                style={{ width: 64 }}
                min={0}
                max={1}
                step={0.02}
                value={pattern.masterVolume}
                aria-label="Master volume"
                onChange={(e) =>
                  onUpdatePattern((prev) => ({
                    ...prev,
                    masterVolume: Number(e.target.value),
                  }))
                }
              />
              <div className="vu-meter" aria-hidden="true" title="Master output level">
                {Array.from({ length: VU_SEGMENTS }).map((_, i) => (
                  <span
                    key={i}
                    ref={(el) => {
                      vuRefs.current[i] = el;
                    }}
                    className="vu-seg"
                  />
                ))}
              </div>
            </div>

            {pattern.vinylCrackle > 0.02 && (
              <Disc3
                size={15}
                color="var(--accent-amber)"
                aria-hidden="true"
                style={{ opacity: isPlaying ? 0.95 : 0.4 }}
              />
            )}

            {uiMode === 'simple' && (
              <button
                type="button"
                className="hw-btn hw-btn-sm tactile-btn"
                onClick={() => setControlsExpanded(false)}
              >
                Done
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

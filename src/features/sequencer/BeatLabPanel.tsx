import { useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Circle,
  Dices,
  Grid3X3,
  Lightbulb,
  Play,
  Sparkles,
  Trash2,
  Volume2,
  Waves,
} from 'lucide-react';
import {
  CLAP_VARIANTS,
  mutatePattern,
  nextStepVelocity,
  PERC_VARIANTS,
  STEPS_PER_BAR,
  toggleStepVelocity,
  TRACK_META,
  type PatternState,
  type StepRatchet,
  type TrackId,
} from '../../domain/beat.ts';
import { BEAT_COACH_TIPS } from '../../domain/hinglish/tips.ts';
import { BEAT_PRESETS, type BeatPreset } from '../../domain/presets.ts';
import type { UiMode } from '../../services/crateStorage.ts';

type EditMode = 'toggle' | 'vel' | 'roll' | 'pitch';
type SubView = 'grid' | 'mpc';

const SIMPLE_TRACK_IDS: TrackId[] = ['kick', 'snare', 'chh', 'perc'];
const BASS_OFFSETS = [0, 1, 3, 5, 7, 8, 10, 12, -2, -4, -5];

function vibrate(ms = 6): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch {
    // ignore unsupported
  }
}

interface BeatLabPanelProps {
  pattern: PatternState;
  uiMode: UiMode;
  activePresetId: string;
  currentStep: number;
  isPlaying: boolean;
  showMixRack: boolean;
  flashTrack: TrackId | null;
  onSelectPreset: (preset: BeatPreset) => void;
  onSetUiMode: (mode: UiMode) => void;
  onUpdatePattern: (
    updater: (prev: PatternState) => PatternState,
    recordUndo?: boolean
  ) => void;
  onPreviewTrack: (trackId: TrackId, velocity?: number) => void;
  onQuantizedRecordHit: (trackId: TrackId, velocity: number) => void;
  onStartCountInRecord: () => void;
  isOverdubArmed: boolean;
  onToggleOverdub: () => void;
  onOpenMix?: () => void;
  onNotify: (msg: string) => void;
}

export function BeatLabPanel({
  pattern,
  uiMode,
  activePresetId,
  currentStep,
  isPlaying,
  showMixRack,
  flashTrack,
  onSelectPreset,
  onSetUiMode,
  onUpdatePattern,
  onPreviewTrack,
  onQuantizedRecordHit,
  onStartCountInRecord,
  isOverdubArmed,
  onToggleOverdub,
  onNotify,
}: BeatLabPanelProps) {
  const [viewBar, setViewBar] = useState(0);
  const [followPlayhead, setFollowPlayhead] = useState(true);
  const [subView, setSubView] = useState<SubView>('grid');
  const [editMode, setEditMode] = useState<EditMode>('toggle');
  const [guideOn, setGuideOn] = useState(false);
  const [showTips, setShowTips] = useState(false);
  const [tipIdx, setTipIdx] = useState(0);
  const [hitPad, setHitPad] = useState<string | null>(null);
  const [mpcVel, setMpcVel] = useState(0.9);

  const isStudio = uiMode === 'studio';
  const activePreset =
    BEAT_PRESETS.find((p) => p.id === activePresetId) ?? BEAT_PRESETS[0]!;

  const safeViewBar =
    followPlayhead && isPlaying
      ? Math.floor(currentStep / STEPS_PER_BAR) % pattern.bars
      : Math.min(viewBar, pattern.bars - 1);

  const barOffset = safeViewBar * STEPS_PER_BAR;

  const visibleTracks = isStudio
    ? pattern.tracks
    : pattern.tracks.filter((t) => SIMPLE_TRACK_IDS.includes(t.id));

  // Fixed StrictMode bug: preview drum sound OUTSIDE the React state updater!
  const handleStepClick = (
    trackId: TrackId,
    localStep: number,
    forceVelocityCycle = false
  ) => {
    const stepIdx = barOffset + localStep;
    const track = pattern.tracks.find((t) => t.id === trackId);
    const cur = track?.steps[stepIdx];
    if (!cur) return;

    const effectiveMode: EditMode = forceVelocityCycle ? 'vel' : isStudio ? editMode : 'toggle';
    let nextVel = cur.vel;
    let nextRatchet = cur.ratchet;
    let nextOffset = cur.noteOffset ?? 0;
    let nextSlide = cur.slide ?? false;

    if (effectiveMode === 'toggle') {
      nextVel = toggleStepVelocity(cur.vel);
    } else if (effectiveMode === 'vel') {
      nextVel = nextStepVelocity(cur.vel);
    } else if (effectiveMode === 'roll') {
      if (cur.vel === 0) {
        nextVel = 2;
        nextRatchet = 2;
      } else {
        nextRatchet = ((cur.ratchet % 4) + 1) as StepRatchet;
      }
    } else if (effectiveMode === 'pitch' && trackId === 'bass') {
      if (cur.vel === 0) {
        nextVel = 3;
        nextOffset = 0;
        nextSlide = false;
      } else {
        const idx = BASS_OFFSETS.indexOf(cur.noteOffset ?? 0);
        nextOffset = BASS_OFFSETS[(idx + 1) % BASS_OFFSETS.length] ?? 0;
        nextSlide = nextOffset !== 0;
      }
    } else {
      nextVel = toggleStepVelocity(cur.vel);
    }

    if (nextVel > 0) {
      onPreviewTrack(trackId, nextVel === 1 ? 0.42 : nextVel === 3 ? 1.0 : 0.8);
      vibrate(4);
    }

    onUpdatePattern(
      (prev) => ({
        ...prev,
        tracks: prev.tracks.map((t) => {
          if (t.id !== trackId) return t;
          const steps = t.steps.map((s, idx) =>
            idx === stepIdx
              ? {
                  ...s,
                  vel: nextVel,
                  ratchet: nextRatchet,
                  noteOffset: nextOffset,
                  slide: nextSlide,
                }
              : s
          );
          return { ...t, steps };
        }),
      }),
      true
    );
  };

  const toggleMute = (trackId: TrackId) => {
    onUpdatePattern((prev) => ({
      ...prev,
      tracks: prev.tracks.map((t) =>
        t.id === trackId ? { ...t, muted: !t.muted } : t
      ),
    }));
  };

  const toggleSolo = (trackId: TrackId) => {
    onUpdatePattern((prev) => ({
      ...prev,
      tracks: prev.tracks.map((t) =>
        t.id === trackId ? { ...t, solo: !t.solo } : t
      ),
    }));
  };

  const handleClearAll = () => {
    onUpdatePattern(
      (prev) => ({
        ...prev,
        tracks: prev.tracks.map((t) => ({
          ...t,
          steps: t.steps.map(() => ({
            vel: 0,
            ratchet: 1,
            noteOffset: 0,
            slide: false,
          })),
        })),
      }),
      true
    );
    onNotify('Beat cleared · Ctrl+Z to undo');
  };

  const handleClearTrack = (trackId: TrackId) => {
    onUpdatePattern(
      (prev) => ({
        ...prev,
        tracks: prev.tracks.map((t) =>
          t.id === trackId
            ? {
                ...t,
                steps: t.steps.map(() => ({
                  vel: 0,
                  ratchet: 1,
                  noteOffset: 0,
                  slide: false,
                })),
              }
            : t
        ),
      }),
      true
    );
  };

  const handleMpcTrigger = (trackId: TrackId, vel: number, key: string) => {
    setHitPad(key);
    onPreviewTrack(trackId, vel);
    vibrate(7);
    if (isOverdubArmed && isPlaying) {
      onQuantizedRecordHit(trackId, vel);
    }
    window.setTimeout(() => {
      setHitPad((prev) => (prev === key ? null : prev));
    }, 110);
  };

  const ghostMap = new Map<string, number>();
  if (guideOn) {
    for (const cs of activePreset.coachSteps) {
      for (const localS of cs.steps) {
        ghostMap.set(`${cs.track}:${localS}`, cs.suggestedVel);
      }
    }
  }

  const tip = BEAT_COACH_TIPS[tipIdx % BEAT_COACH_TIPS.length]!;

  const mpcPads: Array<{ key: string; track: TrackId; label: string; sub: string; vel: number; color: string }> = [
    { key: 'p1', track: 'chop', label: 'STAB', sub: 'Vinyl Chord [Q]', vel: mpcVel, color: '#8EA2FF' },
    { key: 'p2', track: 'bass', label: '808 SUB', sub: 'Low Glide [W]', vel: mpcVel, color: '#FF7D4D' },
    { key: 'p3', track: 'perc', label: pattern.percVariant.toUpperCase(), sub: 'Accent Hit', vel: 1.0, color: '#E07A5F' },
    { key: 'p4', track: 'ohh', label: 'OPEN HAT', sub: 'Choked by Hat', vel: mpcVel, color: '#5CE6CF' },
    { key: 'p5', track: 'chh', label: 'HAT SOFT', sub: 'Ghost Groove', vel: 0.42, color: '#2ED3B7' },
    { key: 'p6', track: 'chh', label: 'HAT CRISP', sub: 'Main Pulse [A]', vel: mpcVel, color: '#2ED3B7' },
    { key: 'p7', track: 'ohh', label: 'OHH SHORT', sub: 'Lift Accent [S]', vel: 0.72, color: '#5CE6CF' },
    { key: 'p8', track: 'perc', label: pattern.percVariant.toUpperCase(), sub: 'Pocket Tap [D]', vel: 0.72, color: '#E07A5F' },
    { key: 'p9', track: 'snare', label: 'SNR GHOST', sub: '35% Pocket', vel: 0.36, color: '#F5B041' },
    { key: 'p10', track: 'snare', label: 'SNARE', sub: 'Backbeat [X]', vel: 0.94, color: '#F5B041' },
    { key: 'p11', track: 'clap', label: pattern.clapVariant.toUpperCase(), sub: 'Stereo Snap [C]', vel: 0.88, color: '#F7C96B' },
    { key: 'p12', track: 'kick', label: 'KICK SOFT', sub: 'Pickup Hit', vel: 0.56, color: '#FF5A26' },
    { key: 'p13', track: 'kick', label: 'KICK HARD', sub: 'Punch 1 [Z]', vel: 1.0, color: '#FF5A26' },
    { key: 'p14', track: 'snare', label: 'RIM/CRACK', sub: 'Layer Accent', vel: 1.0, color: '#F5B041' },
    { key: 'p15', track: 'bass', label: '808 PUNCH', sub: 'Full Sub', vel: 1.0, color: '#FF7D4D' },
    { key: 'p16', track: 'chop', label: 'CHOP HIGH', sub: 'Hook Stab', vel: 0.96, color: '#8EA2FF' },
  ];

  const simpleCorePresets = BEAT_PRESETS.slice(0, 4);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0, maxWidth: '100%' }}>
      {/* Warm Room & Feel Drawer */}
      {showMixRack && (
        <section className="deck" aria-label="Room and Feel">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Waves size={15} color="var(--accent-amber)" />
              <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14 }}>
                Room &amp; Feel
              </span>
            </div>
            <span className="hw-label">Shape the late-night vibe</span>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
              gap: 12,
            }}
          >
            {[
              { label: 'Bounce', key: 'sidechainDuck' as const, max: 1, pct: true },
              { label: 'Warmth', key: 'drive' as const, max: 1, pct: true },
              { label: 'Room', key: 'reverbMix' as const, max: 0.85, pct: true },
              { label: 'Echo', key: 'delayMix' as const, max: 0.75, pct: true },
              { label: 'Vinyl Dust', key: 'vinylCrackle' as const, max: 0.6, pct: true },
              { label: 'Muffle', key: 'djFilter' as const, max: 1, pct: true },
              { label: 'Loose Feel', key: 'humanizeMs' as const, max: 14, pct: false },
            ].map((item) => (
              <div key={item.key} className="well" style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="hw-label">{item.label}</span>
                  <span className="hw-num" style={{ fontSize: 11, color: 'var(--ink-primary)' }}>
                    {item.pct
                      ? `${Math.round((pattern[item.key] / item.max) * 100)}%`
                      : `${Math.round(pattern[item.key])}ms`}
                  </span>
                </div>
                <input
                  type="range"
                  className="hw-slider"
                  min={0}
                  max={item.max}
                  step={item.pct ? 0.02 : 1}
                  value={pattern[item.key]}
                  aria-label={item.label}
                  onChange={(e) =>
                    onUpdatePattern((prev) => ({
                      ...prev,
                      [item.key]: Number(e.target.value),
                    }))
                  }
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Main Beat Deck */}
      <section className="deck" aria-label="Beat Sequencer and Pads">
        {/* Vibe Presets Strip — Calm 4 chips in Simple, all 7 + Pad switch in Studio */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 12 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <span className="hw-label" style={{ marginRight: 2 }}>Vibe</span>
            {(isStudio ? BEAT_PRESETS : simpleCorePresets).map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`hw-btn hw-btn-sm tactile-btn ${activePresetId === preset.id ? 'is-active' : ''}`}
                onClick={() => onSelectPreset(preset)}
                title={`${preset.mood} — tap to load${!isPlaying ? ' & play' : ''}`}
              >
                {!isPlaying && activePresetId !== preset.id && (
                  <Play size={10} style={{ opacity: 0.55 }} />
                )}
                <span>{preset.name}</span>
              </button>
            ))}
            {!isStudio && (
              <select
                className="hw-select"
                style={{ height: 34, minHeight: 34, lineHeight: '32px' }}
                value={
                  simpleCorePresets.some((p) => p.id === activePresetId)
                    ? ''
                    : activePresetId
                }
                aria-label="More beat vibes"
                onChange={(e) => {
                  const found = BEAT_PRESETS.find((p) => p.id === e.target.value);
                  if (found) onSelectPreset(found);
                }}
              >
                <option value="" disabled>
                  More vibes
                </option>
                {BEAT_PRESETS.slice(4).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            {isStudio && (
              <>
                <button
                  type="button"
                  className={`hw-btn hw-btn-sm tactile-btn ${subView === 'grid' ? 'is-cobalt' : ''}`}
                  onClick={() => setSubView('grid')}
                >
                  <Grid3X3 size={13} />
                  <span>Steps</span>
                </button>
                <button
                  type="button"
                  className={`hw-btn hw-btn-sm tactile-btn ${subView === 'mpc' ? 'is-cobalt' : ''}`}
                  onClick={() => setSubView('mpc')}
                >
                  <Volume2 size={13} />
                  <span>4×4 Pads</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Toolbar */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            marginBottom: 12,
            paddingBottom: 10,
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            {isStudio && (
              <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                <span className="hw-label" style={{ marginRight: 2 }}>Bar</span>
                {Array.from({ length: pattern.bars }).map((_, b) => (
                  <button
                    key={b}
                    type="button"
                    className={`hw-btn hw-btn-sm tactile-btn ${safeViewBar === b ? 'is-amber' : ''}`}
                    style={{ minWidth: 30, padding: '0 8px' }}
                    onClick={() => {
                      setFollowPlayhead(false);
                      setViewBar(b);
                    }}
                  >
                    {b + 1}
                  </button>
                ))}
                {pattern.bars > 1 && (
                  <button
                    type="button"
                    className={`hw-btn hw-btn-sm tactile-btn ${followPlayhead ? 'is-mint' : ''}`}
                    onClick={() => setFollowPlayhead((v) => !v)}
                    title="Auto-follow playhead across bars"
                  >
                    Follow
                  </button>
                )}
              </div>
            )}

            {isStudio && subView === 'grid' && (
              <div style={{ display: 'flex', gap: 4 }}>
                {(
                  [
                    { id: 'toggle', label: 'On/Off' },
                    { id: 'vel', label: 'Soft/Loud' },
                  ] as Array<{ id: EditMode; label: string }>
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`hw-btn hw-btn-sm tactile-btn ${editMode === m.id ? 'is-active' : ''}`}
                    onClick={() => setEditMode(m.id)}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            )}

            {!isStudio && (
              <span className="hw-label" style={{ color: 'var(--ink-secondary)' }}>
                Tap squares to add or remove beats
              </span>
            )}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            {isStudio && (
              <>
                <select
                  className="hw-select"
                  style={{ height: 34, minHeight: 34, lineHeight: '32px' }}
                  value={pattern.clapVariant}
                  aria-label="Clap or rimshot style"
                  onChange={(e) =>
                    onUpdatePattern((prev) => ({
                      ...prev,
                      clapVariant: e.target.value as PatternState['clapVariant'],
                    }))
                  }
                >
                  {CLAP_VARIANTS.map((v) => (
                    <option key={v} value={v}>
                      {v === 'clap' ? 'Clap (Trap)' : 'Rim (Lo-Fi)'}
                    </option>
                  ))}
                </select>

                <select
                  className="hw-select"
                  style={{ height: 34, minHeight: 34, lineHeight: '32px' }}
                  value={pattern.percVariant}
                  aria-label="Desi percussion layer"
                  onChange={(e) =>
                    onUpdatePattern((prev) => ({
                      ...prev,
                      percVariant: e.target.value as PatternState['percVariant'],
                    }))
                  }
                >
                  {PERC_VARIANTS.map((v) => (
                    <option key={v} value={v}>
                      {v === 'tabla'
                        ? 'Tabla (Desi)'
                        : v === 'dholak'
                          ? 'Dholak (Gully)'
                          : v === 'shaker'
                            ? 'Shaker'
                            : 'Cowbell'}
                    </option>
                  ))}
                </select>
              </>
            )}

            <button
              type="button"
              className={`hw-btn hw-btn-sm tactile-btn ${guideOn ? 'is-amber' : ''}`}
              onClick={() => {
                const next = !guideOn;
                setGuideOn(next);
                if (next) setShowTips(true);
              }}
              title="Highlight simple spots on the grid to build this vibe"
            >
              <Sparkles size={13} />
              <span>{guideOn ? 'Guide On' : 'Guide Me'}</span>
            </button>

            <button
              type="button"
              className="hw-btn hw-btn-sm tactile-btn"
              onClick={() => {
                onUpdatePattern((prev) => mutatePattern(prev), true);
                onNotify('Mixed up the groove · Ctrl+Z to undo');
              }}
              title="Mix up the groove a bit without losing the pocket"
            >
              <Dices size={13} />
              <span>Mix It Up</span>
            </button>

            {isStudio && (
              <button
                type="button"
                className="hw-btn hw-btn-sm tactile-btn"
                onClick={handleClearAll}
                title="Clear all drum steps"
                aria-label="Clear drum grid"
              >
                <Trash2 size={13} />
              </button>
            )}
          </div>
        </div>

        {/* SEQUENCER GRID OR MPC PADS */}
        {!isStudio || subView === 'grid' ? (
          <>
            <div className="seq-scroll">
              <div className={`seq-grid-inner ${isStudio ? '' : 'is-simple'}`}>
                {/* Step Ruler */}
                <div className={`seq-header-row ${isStudio ? '' : 'is-simple'}`}>
                  <div className="hw-label" style={{ paddingLeft: 4 }}>
                    {isStudio ? 'Track / M · S' : 'Drum'}
                  </div>
                  {Array.from({ length: 16 }).map((_, s) => {
                    const globalS = barOffset + s;
                    const isBeat = s % 4 === 0;
                    const isBeat4 = s === 12;
                    const isPlayhead = isPlaying && currentStep === globalS;
                    const beatGap = s === 3 || s === 7 || s === 11;
                    return (
                      <div
                        key={s}
                        className={`seq-step-num ${isBeat ? 'is-beat' : ''} ${isBeat4 ? 'is-beat4' : ''} ${isPlayhead ? 'is-playhead' : ''} ${beatGap ? 'is-beat-gap' : ''}`}
                      >
                        {isBeat ? `B${s / 4 + 1}` : s + 1}
                      </div>
                    );
                  })}
                </div>

                {/* Track Rows */}
                {visibleTracks.map((track) => {
                  const meta = TRACK_META[track.id];
                  const displayName = !isStudio
                    ? track.id === 'kick'
                      ? 'Kick'
                      : track.id === 'snare'
                        ? 'Snare'
                        : track.id === 'chh'
                          ? 'Hi-Hat'
                          : pattern.percVariant.charAt(0).toUpperCase() +
                            pattern.percVariant.slice(1)
                    : track.id === 'clap'
                      ? pattern.clapVariant === 'rim'
                        ? 'Rimshot'
                        : 'Clap 808'
                      : track.id === 'perc'
                        ? pattern.percVariant.charAt(0).toUpperCase() +
                          pattern.percVariant.slice(1)
                        : meta.name;

                  return (
                    <div
                      key={track.id}
                      className={`seq-track-row ${isStudio ? '' : 'is-simple'}`}
                    >
                      <div className="track-ctrl">
                        <button
                          type="button"
                          className={`track-pad-trigger tactile-btn ${flashTrack === track.id ? 'is-flash' : ''}`}
                          style={isStudio ? undefined : { minHeight: 44 }}
                          onPointerDown={() => {
                            onPreviewTrack(track.id);
                            vibrate(6);
                          }}
                          onDoubleClick={() => isStudio && handleClearTrack(track.id)}
                          title={`${displayName}: tap to hear${isStudio ? ' · double-click to clear' : ''}`}
                        >
                          <span style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                            <span
                              className="track-dot"
                              style={{ backgroundColor: track.color, opacity: track.muted ? 0.3 : 1 }}
                            />
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {displayName}
                            </span>
                          </span>
                        </button>
                        {isStudio && (
                          <>
                            <button
                              type="button"
                              className={`mini-toggle ${track.muted ? 'is-muted' : ''}`}
                              onClick={() => toggleMute(track.id)}
                              title={`Mute ${displayName}`}
                              aria-label={`Mute ${displayName}`}
                            >
                              M
                            </button>
                            <button
                              type="button"
                              className={`mini-toggle ${track.solo ? 'is-solo' : ''}`}
                              onClick={() => toggleSolo(track.id)}
                              title={`Solo ${displayName}`}
                              aria-label={`Solo ${displayName}`}
                            >
                              S
                            </button>
                          </>
                        )}
                      </div>

                      {Array.from({ length: 16 }).map((_, localStep) => {
                        const stepIdx = barOffset + localStep;
                        const step = track.steps[stepIdx];
                        const activeVel = step?.vel ?? 0;
                        const ratchet = step?.ratchet ?? 1;
                        const isPlayhead = isPlaying && currentStep === stepIdx;
                        const isAltBeat = Math.floor(localStep / 4) % 2 === 1;
                        const beatGap = localStep === 3 || localStep === 7 || localStep === 11;
                        const ghostSuggested = ghostMap.get(`${track.id}:${localStep}`);
                        const showGhost = Boolean(ghostSuggested && activeVel === 0);

                        const fillPct =
                          activeVel === 1 ? '32%' : activeVel === 2 ? '64%' : activeVel === 3 ? '88%' : '0%';
                        const cellBg =
                          activeVel > 0
                            ? {
                                background:
                                  activeVel === 1
                                    ? `${track.color}55`
                                    : activeVel === 2
                                      ? `${track.color}CC`
                                      : track.color,
                                borderColor: track.color,
                                boxShadow:
                                  activeVel === 3
                                    ? `0 0 12px ${track.color}55, inset 0 1px 0 rgba(255,255,255,0.35)`
                                    : 'inset 0 1px 0 rgba(255,255,255,0.2)',
                              }
                            : undefined;

                        return (
                          <button
                            key={localStep}
                            type="button"
                            className={`step-cell tactile-btn ${isStudio ? '' : 'is-simple'} ${isAltBeat ? 'is-alt-beat' : ''} ${beatGap ? 'is-beat-gap' : ''} ${isPlayhead ? 'is-playhead' : ''} ${showGhost ? 'is-ghost-target ghost-guide-active' : ''}`}
                            style={cellBg}
                            onClick={(e) => handleStepClick(track.id, localStep, e.shiftKey)}
                            onContextMenu={(e) => {
                              if (!isStudio) return;
                              e.preventDefault();
                              handleStepClick(track.id, localStep, true);
                            }}
                            aria-label={`${displayName} step ${localStep + 1} ${activeVel === 0 ? 'off' : 'on'}`}
                          >
                            {activeVel > 0 && track.id === 'bass' && (
                              <span className="note-tag">
                                {(step?.noteOffset ?? 0) === 0
                                  ? 'RT'
                                  : `${(step?.noteOffset ?? 0) > 0 ? '+' : ''}${step?.noteOffset}`}
                                {step?.slide ? '~' : ''}
                              </span>
                            )}
                            {activeVel > 0 && track.id !== 'bass' && (
                              <span
                                className="vel-bar"
                                style={{
                                  height: fillPct,
                                  backgroundColor:
                                    activeVel === 1 ? 'rgba(255,255,255,0.55)' : 'rgba(20,18,15,0.42)',
                                }}
                              />
                            )}
                            {ratchet > 1 && <span className="ratchet-tag">{ratchet}×</span>}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>

            {!isStudio && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, flexWrap: 'wrap', gap: 6 }}>
                <span className="hw-label">
                  Swipe grid on mobile to reach beats 3 &amp; 4
                </span>
                <button
                  type="button"
                  onClick={() => onSetUiMode('studio')}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    fontSize: 12,
                    fontWeight: 600,
                    color: 'var(--accent-cobalt)',
                  }}
                >
                  Open all 8 tracks &amp; rolls →
                </button>
              </div>
            )}
          </>
        ) : (
          /* 4x4 Finger-Drumming MPC Pad View (Studio mode) */
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <button
                  type="button"
                  className={`hw-btn hw-btn-sm tactile-btn ${isOverdubArmed ? 'is-active' : ''}`}
                  onClick={onToggleOverdub}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: isOverdubArmed ? '#FF5A26' : '#5e5850',
                    }}
                    className={isOverdubArmed && isPlaying ? 'rec-dot' : ''}
                  />
                  <span>{isOverdubArmed ? 'Overdub Armed' : 'Arm Overdub'}</span>
                </button>
                <button
                  type="button"
                  className="hw-btn hw-btn-sm tactile-btn"
                  onClick={onStartCountInRecord}
                >
                  Count-In Rec (1-2-3-4)
                </button>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="hw-label">Pad Vel</span>
                <input
                  type="range"
                  className="hw-slider"
                  style={{ width: 76 }}
                  min={0.3}
                  max={1}
                  step={0.05}
                  value={mpcVel}
                  onChange={(e) => setMpcVel(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="mpc-grid">
              {mpcPads.map((pad) => {
                const pressed = hitPad === pad.key;
                return (
                  <button
                    key={pad.key}
                    type="button"
                    className={`mpc-pad tactile-btn ${pressed ? 'is-hit' : ''}`}
                    style={
                      pressed
                        ? {
                            borderColor: pad.color,
                            background: `linear-gradient(180deg, ${pad.color}44 0%, #24201c 100%)`,
                            boxShadow: `0 0 22px ${pad.color}55, var(--shadow-pad-pressed)`,
                          }
                        : undefined
                    }
                    onPointerDown={() => handleMpcTrigger(pad.track, pad.vel, pad.key)}
                  >
                    <span
                      className="mpc-led"
                      style={{
                        backgroundColor: pad.color,
                        boxShadow: pressed ? `0 0 12px ${pad.color}` : 'none',
                      }}
                    />
                    <div>
                      <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 13 }}>
                        {pad.label}
                      </div>
                      <div className="hw-label" style={{ marginTop: 2 }}>
                        {pad.sub}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Calm Collapsible Beat Tips Shelf */}
      <section className="deck" aria-label="Beat Creation Guide and Coaching" style={{ padding: showTips ? undefined : '12px 18px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <button
            type="button"
            onClick={() => setShowTips((v) => !v)}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              color: 'var(--ink-secondary)',
              fontSize: 13,
              fontWeight: 600,
              textAlign: 'left',
            }}
          >
            <Lightbulb size={15} color="var(--accent-amber)" />
            <span>
              <strong style={{ color: 'var(--ink-primary)' }}>{activePreset.name}</strong> ·{' '}
              {showTips ? 'Hide beat tips' : 'Want a quick tip on how this beat works?'}
            </span>
          </button>

          {showTips && (
            <button
              type="button"
              className="hw-btn hw-btn-sm tactile-btn"
              onClick={() => setTipIdx((i) => (i + 1) % BEAT_COACH_TIPS.length)}
            >
              <span>Another Tip</span>
              <ChevronRight size={13} />
            </button>
          )}
        </div>

        {showTips && (
          <>
            <p style={{ margin: '10px 0 12px', fontSize: 12.5, color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
              {activePreset.coachSummary}
            </p>
            <div className="coach-grid">
              {activePreset.coachSteps.map((cs) => {
                const track = pattern.tracks.find((t) => t.id === cs.track);
                const done =
                  track !== undefined &&
                  cs.steps.every((s) => (track.steps[barOffset + s]?.vel ?? 0) > 0);
                return (
                  <div
                    key={cs.id}
                    className={`coach-card ${done ? 'is-done' : ''}`}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {done ? (
                        <CheckCircle2 size={14} color="var(--accent-mint)" />
                      ) : (
                        <Circle size={14} color="var(--ink-muted)" />
                      )}
                      <span style={{ fontSize: 12, fontWeight: 700, color: done ? '#b8fff3' : 'var(--ink-primary)' }}>
                        {cs.title}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: 11.5, color: 'var(--ink-secondary)', lineHeight: 1.45 }}>
                      {cs.explanation}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="engineer-banner">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink-primary)' }}>
                  {tip.title}
                </span>
                <span className="hw-label">{tip.tag}</span>
              </div>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--ink-secondary)', lineHeight: 1.45 }}>
                {tip.body}
              </p>
              <div style={{ fontSize: 11.5, color: 'var(--accent-amber)' }}>
                {tip.actionHint}
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

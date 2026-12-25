import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Keyboard,
  Piano,
  RotateCcw,
  Trash2,
  Usb,
} from 'lucide-react';
import type { InstrumentVoice, PatternState, PianoEvent, ScaleId } from '../../domain/beat.ts';
import {
  buildChordPads,
  getScaleMidiRange,
  isBlackKey,
  isNoteInScale,
  midiToName,
  NOTE_NAMES,
  OFFSET_TO_KEYCAP,
  PROGRESSION_RECIPES,
  QWERTY_PIANO_MAP,
  SCALES,
} from '../../domain/musicTheory.ts';

function vibrate(ms = 4): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch {
    // ignore
  }
}

interface PianoDeckProps {
  pattern: PatternState;
  isPlaying: boolean;
  getQuantizedStep: () => number;
  onUpdatePattern: (
    updater: (prev: PatternState) => PatternState,
    recordUndo?: boolean
  ) => void;
  onNoteOn: (midi: number, velocity?: number, voiceId?: string) => void;
  onNoteOff: (midi: number, voiceId?: string) => void;
  onPlayChord: (notes: number[], velocity?: number, durationSec?: number) => void;
}

const NATURAL_VOICES: Array<{ id: InstrumentVoice; label: string; desc: string }> = [
  { id: 'grand', label: 'Grand Piano', desc: 'Real recorded Yamaha C5 acoustic grand' },
  { id: 'felt', label: 'Felt Piano', desc: 'Warm cloth-damped late-night piano' },
  { id: 'guitar', label: 'Acoustic Guitar', desc: 'Warm nylon-string acoustic guitar' },
];

export function PianoDeck({
  pattern,
  isPlaying,
  getQuantizedStep,
  onUpdatePattern,
  onNoteOn,
  onNoteOff,
  onPlayChord,
}: PianoDeckProps) {
  const [baseOctave, setBaseOctave] = useState(3); // C3..C5
  const [layout, setLayout] = useState<'piano' | 'scale'>('piano');
  const [showKeycaps, setShowKeycaps] = useState(
    () => (typeof window !== 'undefined' ? window.innerWidth >= 768 : true)
  );
  const [showTheory, setShowTheory] = useState(true);
  const [activeGuideId, setActiveGuideId] = useState<string | null>(null);
  const [pressedNotes, setPressedNotes] = useState<Set<number>>(new Set());
  const [chordLitNotes, setChordLitNotes] = useState<Set<number>>(new Set());
  const [activeChordDeg, setActiveChordDeg] = useState<number | null>(null);
  const [isRecArmed, setIsRecArmed] = useState(false);
  const [sustain, setSustain] = useState(false);
  const [midiLabel, setMidiLabel] = useState<string | null>(null);
  const [midiHelpOpen, setMidiHelpOpen] = useState(false);
  const [lastTakeIds, setLastTakeIds] = useState<string[]>([]);

  const voiceCounterRef = useRef(0);
  const noteStartRef = useRef<Map<number, { startStep: number; voiceId: string }>>(new Map());
  const sustainedVoicesRef = useRef<Array<{ midi: number; voiceId: string }>>([]);
  const glissPointerRef = useRef<number | null>(null);
  const glissMidiRef = useRef<number | null>(null);

  const baseMidi = (baseOctave + 1) * 12; // C3 = 48
  const highMidi = baseMidi + 24; // C5 = 72
  const qwertyBaseMidi = baseMidi + 12; // C4..E5 mapped to A..;

  const chordPads = useMemo(
    () => buildChordPads(pattern.rootKey, pattern.scale),
    [pattern.rootKey, pattern.scale]
  );

  const scalePads = useMemo(
    () => getScaleMidiRange(pattern.rootKey, pattern.scale, baseMidi, highMidi),
    [pattern.rootKey, pattern.scale, baseMidi, highMidi]
  );

  const activeGuide = PROGRESSION_RECIPES.find((r) => r.id === activeGuideId) ?? null;

  const { whiteKeys, blackKeys } = useMemo(() => {
    const whites: number[] = [];
    const blacks: Array<{ midi: number; leftPct: number }> = [];
    for (let m = baseMidi; m <= highMidi; m++) {
      if (!isBlackKey(m)) whites.push(m);
    }
    const wCount = whites.length;
    for (let m = baseMidi; m <= highMidi; m++) {
      if (isBlackKey(m)) {
        let whitesLeft = 0;
        for (let k = baseMidi; k < m; k++) {
          if (!isBlackKey(k)) whitesLeft++;
        }
        blacks.push({ midi: m, leftPct: (whitesLeft / wCount) * 100 });
      }
    }
    return { whiteKeys: whites, blackKeys: blacks };
  }, [baseMidi, highMidi]);

  const toggleSustain = () => {
    setSustain((prev) => {
      const next = !prev;
      if (!next && sustainedVoicesRef.current.length > 0) {
        for (const v of sustainedVoicesRef.current) {
          onNoteOff(v.midi, v.voiceId);
        }
        sustainedVoicesRef.current = [];
      }
      return next;
    });
  };

  const velocityFromPointer = (el: HTMLElement | null, clientY: number): number => {
    if (!el) return 0.85;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height)));
    return 0.48 + ratio * 0.48;
  };

  const recordEvents = (events: PianoEvent[]) => {
    if (events.length === 0) return;
    setLastTakeIds((prev) => [...prev, ...events.map((e) => e.id)]);
    onUpdatePattern((prev) => ({
      ...prev,
      pianoEvents: [...prev.pianoEvents, ...events],
    }));
  };

  const triggerDown = (midi: number, velocity = 0.85) => {
    if (noteStartRef.current.has(midi)) return;
    voiceCounterRef.current += 1;
    const voiceId = `k-${midi}-${voiceCounterRef.current}`;
    onNoteOn(midi, velocity, voiceId);
    noteStartRef.current.set(midi, {
      startStep: isPlaying ? getQuantizedStep() : 0,
      voiceId,
    });
    setPressedNotes((prev) => {
      const next = new Set(prev);
      next.add(midi);
      return next;
    });
  };

  const triggerUp = (midi: number) => {
    const info = noteStartRef.current.get(midi);
    if (!info) return;
    noteStartRef.current.delete(midi);
    if (sustain) {
      sustainedVoicesRef.current.push({ midi, voiceId: info.voiceId });
    } else {
      onNoteOff(midi, info.voiceId);
    }
    setPressedNotes((prev) => {
      const next = new Set(prev);
      next.delete(midi);
      return next;
    });

    if (isRecArmed && isPlaying) {
      const ev: PianoEvent = {
        id: `ev-${Date.now()}-${voiceCounterRef.current}`,
        midi,
        startStep: info.startStep,
        durationSteps: sustain ? 6 : 2.5,
        velocity: 0.72,
      };
      recordEvents([ev]);
    }
  };

  const handleBedPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = (e.target as HTMLElement | null)?.closest('[data-midi]') as HTMLElement | null;
    if (!target) return;
    const midi = Number(target.dataset.midi);
    if (Number.isNaN(midi)) return;
    glissPointerRef.current = e.pointerId;
    glissMidiRef.current = midi;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    triggerDown(midi, velocityFromPointer(target, e.clientY));
  };

  const handleBedPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (glissPointerRef.current !== e.pointerId) return;
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-midi]') as HTMLElement | null;
    const nextMidi = el ? Number(el.dataset.midi) : NaN;
    if (Number.isNaN(nextMidi) || nextMidi === glissMidiRef.current) return;
    if (glissMidiRef.current !== null) triggerUp(glissMidiRef.current);
    glissMidiRef.current = nextMidi;
    triggerDown(nextMidi, velocityFromPointer(el, e.clientY));
  };

  const handleBedPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (glissPointerRef.current !== e.pointerId) return;
    if (glissMidiRef.current !== null) triggerUp(glissMidiRef.current);
    glissPointerRef.current = null;
    glissMidiRef.current = null;
  };

  const triggerChord = (deg: number, notes: number[]) => {
    setActiveChordDeg(deg);
    setChordLitNotes(new Set(notes));
    onPlayChord(notes, 0.62, sustain ? 2.4 : 1.4);
    vibrate(4);

    if (isRecArmed && isPlaying) {
      const step = getQuantizedStep();
      const events: PianoEvent[] = notes.map((midi, i) => ({
        id: `ch-${Date.now()}-${i}-${voiceCounterRef.current++}`,
        midi,
        startStep: step + i * 0.08,
        durationSteps: sustain ? 12 : 8,
        velocity: 0.6,
      }));
      recordEvents(events);
    }

    window.setTimeout(() => {
      setActiveChordDeg((cur) => (cur === deg ? null : cur));
      setChordLitNotes(new Set());
    }, 620);
  };

  // Laptop QWERTY keyboard play
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const offset = QWERTY_PIANO_MAP[e.code];
      if (offset === undefined) return;
      triggerDown(qwertyBaseMidi + offset, 0.85);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const offset = QWERTY_PIANO_MAP[e.code];
      if (offset === undefined) return;
      triggerUp(qwertyBaseMidi + offset);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  });

  const connectMidi = async () => {
    setMidiHelpOpen(true);
    const nav = navigator as unknown as {
      requestMIDIAccess?: () => Promise<{
        inputs: Map<
          string,
          { name?: string; onmidimessage: ((ev: { data: Uint8Array }) => void) | null }
        >;
      }>;
    };
    if (!nav.requestMIDIAccess) {
      setMidiLabel('Not supported in this browser (use Chrome/Edge)');
      return;
    }
    try {
      const access = await nav.requestMIDIAccess();
      let count = 0;
      let firstName = '';
      access.inputs.forEach((input) => {
        count += 1;
        if (!firstName && input.name) firstName = input.name;
        input.onmidimessage = (msg) => {
          const status = msg.data[0] ?? 0;
          const note = msg.data[1] ?? 60;
          const vel = (msg.data[2] ?? 0) / 127;
          const cmd = status & 0xf0;
          if (cmd === 0x90 && vel > 0) triggerDown(note, Math.max(0.18, vel));
          else if (cmd === 0x80 || (cmd === 0x90 && vel === 0)) triggerUp(note);
        };
      });
      setMidiLabel(
        count > 0
          ? `Connected: ${firstName || 'USB MIDI Keyboard'}`
          : 'No USB MIDI keyboard detected yet — plug one in & click MIDI again'
      );
    } catch {
      setMidiLabel('MIDI permission blocked');
    }
  };

  const handleUndoTake = () => {
    if (lastTakeIds.length === 0) return;
    const lastId = lastTakeIds[lastTakeIds.length - 1];
    setLastTakeIds((prev) => prev.slice(0, -1));
    onUpdatePattern((prev) => ({
      ...prev,
      pianoEvents: prev.pianoEvents.filter((e) => e.id !== lastId),
    }));
  };

  const scaleProgressions = PROGRESSION_RECIPES.filter(
    (p) => p.scale === pattern.scale
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0, maxWidth: '100%' }}>
      <section className="deck" aria-label="Natural Piano and Acoustic Guitar">
        {/* Top Controls: 3 Natural Voices + Key & Major/Minor */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            marginBottom: 14,
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <Piano size={16} color="var(--accent-cobalt)" />
            {NATURAL_VOICES.map((v) => (
              <button
                key={v.id}
                type="button"
                className={`hw-btn hw-btn-sm tactile-btn ${pattern.voice === v.id ? 'is-cobalt' : ''}`}
                onClick={() => onUpdatePattern((prev) => ({ ...prev, voice: v.id }))}
                title={v.desc}
              >
                {v.label}
              </button>
            ))}
          </div>

          {/* Explicit Key + Major | Minor Toggle! */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <select
              className="hw-select"
              value={pattern.rootKey}
              aria-label="Song root key"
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

            <div className="mode-switch" role="group" aria-label="Major or Minor scale">
              {(['major', 'minor'] as ScaleId[]).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  className={`mode-switch-btn ${pattern.scale === sc ? 'is-active' : ''}`}
                  style={
                    pattern.scale === sc && sc === 'major'
                      ? { background: 'rgba(245, 176, 65, 0.25)', color: '#ffe6ad' }
                      : pattern.scale === sc
                        ? { background: 'rgba(91, 124, 255, 0.25)', color: '#dbe4ff' }
                        : undefined
                  }
                  onClick={() => {
                    setActiveGuideId(null);
                    onUpdatePattern((prev) => ({ ...prev, scale: sc }));
                  }}
                >
                  {SCALES[sc].name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Pure Major / Minor Triads */}
        <div style={{ marginBottom: 14 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
            <span className="hw-label">
              {NOTE_NAMES[pattern.rootKey]} {SCALES[pattern.scale].name} Chords · {SCALES[pattern.scale].vibe}
            </span>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <button
                type="button"
                className={`hw-btn hw-btn-sm tactile-btn ${showKeycaps ? 'is-amber' : ''}`}
                onClick={() => setShowKeycaps((v) => !v)}
                title="Show laptop keyboard letters directly on piano keys"
              >
                <Keyboard size={12} />
                <span>Keys Guide</span>
              </button>
              <button
                type="button"
                className={`hw-btn hw-btn-sm tactile-btn ${midiLabel?.startsWith('Connected') ? 'is-mint' : ''}`}
                onClick={() => void connectMidi()}
                title="Plug in a USB MIDI keyboard to play live"
              >
                <Usb size={12} />
                <span>MIDI</span>
              </button>
            </div>
          </div>

          {midiHelpOpen && (
            <div
              className="well"
              style={{
                padding: '8px 12px',
                marginBottom: 8,
                fontSize: 11.5,
                color: midiLabel?.startsWith('Connected') ? 'var(--accent-mint)' : 'var(--ink-secondary)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <span>
                {midiLabel ??
                  'Plug in any USB MIDI keyboard (in Chrome or Edge), then click MIDI to play these keys live.'}
              </span>
              <button
                type="button"
                onClick={() => setMidiHelpOpen(false)}
                style={{ background: 'none', border: 'none', color: 'var(--ink-muted)', fontSize: 11 }}
              >
                Dismiss
              </button>
            </div>
          )}

          <div className="chord-grid">
            {chordPads.map((pad) => {
              const stepNumbers: number[] = [];
              if (activeGuide) {
                activeGuide.degrees.forEach((d, idx) => {
                  if (d === pad.degree) stepNumbers.push(idx + 1);
                });
              }
              const isHighlighted = stepNumbers.length > 0;

              return (
                <button
                  key={pad.degree}
                  type="button"
                  className={`chord-pad tactile-btn ${activeChordDeg === pad.degree ? 'is-active' : ''}`}
                  style={
                    isHighlighted
                      ? {
                          borderColor: 'var(--accent-orange)',
                          boxShadow: '0 0 14px rgba(255, 90, 38, 0.25), var(--shadow-pad-rest)',
                        }
                      : undefined
                  }
                  onPointerDown={() => triggerChord(pad.degree, pad.midiNotes)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span className="hw-label" style={{ color: pad.quality === 'maj' ? 'var(--accent-amber)' : 'var(--accent-cobalt)' }}>
                      {pad.roman}
                    </span>
                    {isHighlighted && (
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: 9,
                          fontWeight: 700,
                          color: '#15120f',
                          background: 'var(--accent-orange)',
                          borderRadius: 99,
                          padding: '1px 5px',
                        }}
                      >
                        {stepNumbers.join(',')}
                      </span>
                    )}
                  </div>
                  <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16 }}>
                    {pad.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Playable Keys with Laptop Keycap Legends! */}
        {layout === 'piano' ? (
          <div className="piano-scroll">
            <div className="piano-felt" />
            <div
              className="piano-bed"
              role="group"
              aria-label="2-octave natural piano and acoustic guitar keyboard"
              onPointerDown={handleBedPointerDown}
              onPointerMove={handleBedPointerMove}
              onPointerUp={handleBedPointerUp}
              onPointerCancel={handleBedPointerUp}
            >
              {whiteKeys.map((midi) => {
                const inScale = isNoteInScale(midi, pattern.rootKey, pattern.scale);
                const isRoot = midi % 12 === pattern.rootKey;
                const pressed = pressedNotes.has(midi);
                const chordLit = chordLitNotes.has(midi);
                const keycap = showKeycaps ? OFFSET_TO_KEYCAP[midi - qwertyBaseMidi] : undefined;

                return (
                  <button
                    key={midi}
                    type="button"
                    data-midi={midi}
                    className={`white-key ${pressed ? 'is-pressed' : ''} ${chordLit ? 'is-chord-lit' : ''}`}
                    aria-label={`Piano key ${midiToName(midi)}${keycap ? ` keyboard ${keycap}` : ''}`}
                  >
                    {keycap && (
                      <span
                        className="hw-num"
                        style={{
                          position: 'absolute',
                          top: 8,
                          fontSize: 10,
                          fontWeight: 700,
                          color: '#5a5043',
                          background: 'rgba(20, 16, 12, 0.1)',
                          border: '1px solid rgba(20, 16, 12, 0.18)',
                          borderRadius: 4,
                          padding: '1px 5px',
                        }}
                      >
                        {keycap}
                      </span>
                    )}
                    {inScale && (
                      <span className={`scale-pip ${isRoot ? 'is-root' : ''}`} />
                    )}
                    <span className="hw-num" style={{ fontSize: 10, fontWeight: 700, opacity: isRoot ? 1 : 0.6 }}>
                      {midiToName(midi)}
                    </span>
                  </button>
                );
              })}

              {blackKeys.map(({ midi, leftPct }) => {
                const inScale = isNoteInScale(midi, pattern.rootKey, pattern.scale);
                const isRoot = midi % 12 === pattern.rootKey;
                const pressed = pressedNotes.has(midi);
                const chordLit = chordLitNotes.has(midi);
                const blackWidthPct = (100 / whiteKeys.length) * 0.62;
                const keycap = showKeycaps ? OFFSET_TO_KEYCAP[midi - qwertyBaseMidi] : undefined;

                return (
                  <button
                    key={midi}
                    type="button"
                    data-midi={midi}
                    className={`black-key ${pressed ? 'is-pressed' : ''} ${chordLit ? 'is-chord-lit' : ''}`}
                    style={{ left: `${leftPct}%`, width: `${blackWidthPct}%` }}
                    aria-label={`Piano sharp key ${midiToName(midi)}${keycap ? ` keyboard ${keycap}` : ''}`}
                  >
                    {keycap && (
                      <span
                        className="hw-num"
                        style={{
                          fontSize: 9,
                          fontWeight: 700,
                          color: pressed ? '#fff' : '#d6cbb9',
                          background: 'rgba(255, 250, 240, 0.12)',
                          borderRadius: 3,
                          padding: '1px 4px',
                          marginBottom: 4,
                        }}
                      >
                        {keycap}
                      </span>
                    )}
                    {inScale && (
                      <span className={`scale-pip ${isRoot ? 'is-root' : ''}`} />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="scale-pads-grid">
            {scalePads.map((midi) => {
              const isRoot = midi % 12 === pattern.rootKey;
              const pressed = pressedNotes.has(midi) || chordLitNotes.has(midi);
              return (
                <button
                  key={midi}
                  type="button"
                  className={`scale-pad tactile-btn ${isRoot ? 'is-root' : ''} ${pressed ? 'is-pressed' : ''}`}
                  onPointerDown={() => {
                    triggerDown(midi, 0.85);
                    vibrate(4);
                  }}
                  onPointerUp={() => triggerUp(midi)}
                  onPointerLeave={() => triggerUp(midi)}
                  onPointerCancel={() => triggerUp(midi)}
                >
                  <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16 }}>
                    {NOTE_NAMES[midi % 12]}
                  </span>
                  <span className="hw-label">{midiToName(midi)}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Slim Bottom Bar: Keys/Easy Pads, Octave, Sustain, Loop Record */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            marginTop: 12,
            paddingTop: 12,
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <button
              type="button"
              className={`hw-btn hw-btn-sm tactile-btn ${layout === 'piano' ? 'is-active' : ''}`}
              onClick={() => setLayout('piano')}
            >
              Keys
            </button>
            <button
              type="button"
              className={`hw-btn hw-btn-sm tactile-btn ${layout === 'scale' ? 'is-mint' : ''}`}
              onClick={() => setLayout('scale')}
            >
              Easy Pads
            </button>
            <button
              type="button"
              className="hw-btn hw-btn-sm tactile-btn"
              onClick={() => setBaseOctave((o) => Math.max(2, o - 1))}
            >
              − Oct
            </button>
            <span className="hw-num" style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
              C{baseOctave}–C{baseOctave + 2}
            </span>
            <button
              type="button"
              className="hw-btn hw-btn-sm tactile-btn"
              onClick={() => setBaseOctave((o) => Math.min(4, o + 1))}
            >
              + Oct
            </button>
            <button
              type="button"
              className={`hw-btn hw-btn-sm tactile-btn ${sustain ? 'is-amber' : ''}`}
              onClick={toggleSustain}
            >
              Sustain
            </button>
          </div>

          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <button
              type="button"
              className={`hw-btn hw-btn-sm tactile-btn ${isRecArmed ? 'is-active' : ''}`}
              onClick={() => setIsRecArmed((r) => !r)}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: isRecArmed ? '#FF5A26' : '#655f56',
                }}
                className={isRecArmed && isPlaying ? 'rec-dot' : ''}
              />
              <span>{isRecArmed ? 'Recording' : `Record (${pattern.pianoEvents.length})`}</span>
            </button>
            <button
              type="button"
              className="hw-btn hw-btn-sm tactile-btn"
              onClick={handleUndoTake}
              disabled={lastTakeIds.length === 0}
              aria-label="Undo last note"
            >
              <RotateCcw size={12} />
            </button>
            <button
              type="button"
              className="hw-btn hw-btn-sm tactile-btn"
              onClick={() => {
                setLastTakeIds([]);
                onUpdatePattern((prev) => ({ ...prev, pianoEvents: [] }), true);
              }}
              aria-label="Clear loop"
            >
              <Trash2 size={12} />
            </button>
          </div>
        </div>
      </section>

      {/* Beginner Music Theory Card — Create a Song in 3 Steps */}
      <section className="deck" aria-label="Basic Music Theory for Chords and Melodies">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: showTheory ? 12 : 0 }}>
          <button
            type="button"
            onClick={() => setShowTheory((v) => !v)}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              color: 'var(--ink-primary)',
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              fontSize: 14,
            }}
          >
            <BookOpen size={15} color="var(--accent-amber)" />
            <span>How to Make a Simple Melody ({SCALES[pattern.scale].name})</span>
          </button>
          <span className="hw-label">{showTheory ? 'Hide' : 'Show'}</span>
        </div>

        {showTheory && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="coach-grid">
              <div className="coach-card">
                <strong style={{ fontSize: 12, color: 'var(--accent-amber)' }}>1. Major vs Minor</strong>
                <p style={{ margin: 0, fontSize: 11.5, color: 'var(--ink-secondary)', lineHeight: 1.45 }}>
                  <strong>Major</strong> feels bright, open, and hopeful. <strong>Minor</strong> feels emotional, deep, and classic for hip-hop storytelling.
                </p>
              </div>
              <div className="coach-card">
                <strong style={{ fontSize: 12, color: 'var(--accent-orange)' }}>2. Pick a 4-Chord Loop</strong>
                <p style={{ margin: 0, fontSize: 11.5, color: 'var(--ink-secondary)', lineHeight: 1.45 }}>
                  Click any song pattern below. We&apos;ll number the exact chord pads <strong>1 → 2 → 3 → 4</strong> above!
                </p>
              </div>
              <div className="coach-card">
                <strong style={{ fontSize: 12, color: 'var(--accent-cobalt)' }}>3. Play Dotted Keys Only</strong>
                <p style={{ margin: 0, fontSize: 11.5, color: 'var(--ink-secondary)', lineHeight: 1.45 }}>
                  Blue and orange dots mark your <strong>{NOTE_NAMES[pattern.rootKey]} {SCALES[pattern.scale].name}</strong> notes. Hum a tune and tap them slowly — no wrong notes!
                </p>
              </div>
            </div>

            <div className="coach-grid">
              {scaleProgressions.map((rec) => {
                const selected = activeGuideId === rec.id;
                const names = rec.degrees.map((d) => chordPads[d]?.name ?? `${d + 1}`).join(' → ');
                return (
                  <button
                    key={rec.id}
                    type="button"
                    className={`coach-card tactile-btn ${selected ? 'is-selected' : ''}`}
                    style={{ textAlign: 'left', cursor: 'pointer' }}
                    onClick={() => setActiveGuideId(selected ? null : rec.id)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <strong style={{ fontSize: 12 }}>{rec.name}</strong>
                      <span className="hw-num" style={{ fontSize: 10, color: 'var(--accent-amber)' }}>
                        {rec.mood}
                      </span>
                    </div>
                    <div className="hw-num" style={{ fontSize: 12.5, color: 'var(--accent-cobalt)' }}>
                      {names}
                    </div>
                    <p style={{ margin: 0, fontSize: 11, color: 'var(--ink-secondary)', lineHeight: 1.4 }}>
                      {rec.tip}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

import { useMemo, useState } from 'react';
import {
  isMuted,
  LANES,
  stepLevel,
  STEPS_PER_BAR,
  volumeOf,
  withStep,
  type Beat,
  type Lane,
  type Part,
} from '../music/beat.ts';
import { BASS_IDS, BASSES, INSTRUMENT_IDS, INSTRUMENTS, KIT_IDS, KITS } from '../music/sounds.ts';
import { keyShiftOf } from '../music/loops.ts';
import { keyOf, noteName, pitchClass } from '../music/theory.ts';
import { MOODS, tuneFor } from '../music/tutorial.ts';
import { useBars, useIsPlaying, usePlayer, useStep } from '../state/hooks.ts';
import { Button, Pills, Slider } from '../ui/controls.tsx';

const LANE_NAMES: Record<Lane, string> = {
  kick: 'Kick',
  snare: 'Snare',
  hat: 'Hat',
  openHat: 'Open hat',
  clap: 'Clap or rim',
  percHigh: 'Perc high',
  percLow: 'Perc low',
};

const TAP_ADDS = [
  { value: 2, label: 'Normal' },
  { value: 3, label: 'Loud' },
  { value: 1, label: 'Soft' },
  { value: 4, label: 'Roll x2' },
  { value: 5, label: 'Roll x3' },
];

const RHYTHMS: ReadonlyArray<{ name: string; hits: Beat['chordRhythm'] }> = [
  { name: 'Hold', hits: [[0, 14]] },
  { name: 'Twice', hits: [[0, 7], [8, 6]] },
  { name: 'Stabs', hits: [[0, 2], [6, 2], [10, 2]] },
  { name: 'Offbeat', hits: [[2, 1], [6, 1], [10, 1], [14, 1]] },
  { name: 'Swung', hits: [[0, 5], [7, 2], [10, 4]] },
];

const RECORD_TONES = [
  { name: 'Clear', tone: 0 },
  { name: 'Warm', tone: 0.35 },
  { name: 'Dark', tone: 0.7 },
];

type KnobKey = 'swing' | 'loose' | 'room' | 'echo' | 'muffle' | 'vinyl';
const KNOBS: ReadonlyArray<{ key: KnobKey; name: string; say: string; min: number; max: number }> = [
  { key: 'swing', name: 'Swing', say: 'How late the off-beats land', min: 50, max: 68 },
  { key: 'loose', name: 'Loose', say: 'Human timing', min: 0, max: 100 },
  { key: 'room', name: 'Room', say: 'Space around the band', min: 0, max: 100 },
  { key: 'echo', name: 'Echo', say: 'Repeats on the tune', min: 0, max: 60 },
  { key: 'muffle', name: 'Muffle', say: 'Like hearing it next door', min: 0, max: 100 },
  { key: 'vinyl', name: 'Vinyl', say: 'Crackle', min: 0, max: 150 },
];

type Edit = (change: (beat: Beat) => Beat, group?: string) => void;

interface StudioScreenProps {
  beat: Beat;
  canUndo: boolean;
  onEdit: Edit;
  onUndo: () => void;
  onSaveCopy: (beat: Beat) => void;
  onRap: () => void;
  onShare: () => void;
  onDownload: () => void;
}

export function StudioScreen({ beat, canUndo, onEdit, onUndo, onSaveCopy, onRap, onShare, onDownload }: StudioScreenProps) {
  const hasDrums = LANES.some((lane) => /[1-5]/.test(beat.drums[lane]));
  return (
    <>
      <div className="row">
        <h1 className="grow">{beat.name}</h1>
        <Button size="small" disabled={!canUndo} onClick={onUndo}>
          Undo
        </Button>
        <Button size="small" disabled={!hasDrums} onClick={() => onEdit(varyDrums)}>
          Vary
        </Button>
        <Button size="small" onClick={() => onSaveCopy({ ...beat, name: mixName(beat.name) })}>
          Save as new beat
        </Button>
        <Button size="small" onClick={onShare}>
          Copy link
        </Button>
        <Button size="small" onClick={onDownload}>
          Download WAV
        </Button>
        <Button size="small" onClick={onRap}>
          Rap on this
        </Button>
      </div>
      <DrumPanel beat={beat} onEdit={onEdit} />
      <BandPanel beat={beat} onEdit={onEdit} />
      <section className="panel" aria-label="Sound">
        <h2>Sound</h2>
        <div className="knobs">
          {KNOBS.map(({ key, name, say, min, max }) => {
            const scale = key === 'swing' ? 1 : 100;
            return (
              <Slider
                key={key}
                label={
                  <>
                    <b>{name}</b> {say}
                  </>
                }
                min={min}
                max={max}
                value={Math.round(beat[key] * scale)}
                onChange={(value) => onEdit((b) => ({ ...b, [key]: value / scale }), `${beat.id} ${key}`)}
              />
            );
          })}
        </div>
      </section>
    </>
  );
}

const mixName = (name: string): string => `${name.replace(/ \(my mix\)$/, '').slice(0, 48)} (my mix)`;

/** Changes a hit or two in the drums, and leaves the first beat and the backbeat alone. */
function varyDrums(beat: Beat): Beat {
  const drums = { ...beat.drums };
  for (const lane of ['hat', 'kick', 'snare', 'percHigh'] as const) {
    if (!drums[lane]) continue;
    const step = 1 + Math.floor(Math.random() * 31);
    if (step % 16 === 0 || step % 8 === 4) continue;
    const isSilent = stepLevel(drums[lane], step) === 0;
    drums[lane] = withStep(drums[lane], step, isSilent ? (lane === 'kick' ? 2 : 1) : 0);
  }
  return { ...beat, drums };
}

const toggleMute =
  (part: Part) =>
  (beat: Beat): Beat => ({ ...beat, muted: { ...beat.muted, [part]: !isMuted(beat, part) } });

function MuteButton({ name, part, beat, onEdit }: { name: string; part: Part; beat: Beat; onEdit: Edit }) {
  const off = isMuted(beat, part);
  return (
    <button type="button" className="mute" aria-pressed={!off} aria-label={name} onClick={() => onEdit(toggleMute(part))}>
      <b>{name}</b>
      <span>{off ? 'Off' : 'On'}</span>
    </button>
  );
}

function DrumPanel({ beat, onEdit }: { beat: Beat; onEdit: Edit }) {
  const player = usePlayer();
  const playing = useIsPlaying();
  const [bar, setBar] = useState(0);
  const [adds, setAdds] = useState(2);

  const tap = (lane: Lane, step: number): void => {
    const level = stepLevel(beat.drums[lane], step) === adds ? 0 : adds;
    onEdit((b) => ({ ...b, drums: { ...b.drums, [lane]: withStep(b.drums[lane], step, level) } }));
    if (level > 0 && !playing) void player.tapDrum(beat.kit, lane);
  };

  return (
    <section className="panel" aria-label="Drum pattern">
      <div className="row is-spread">
        <Pills
          label="Bar"
          options={[{ value: 0, label: 'Bar 1' }, { value: 1, label: 'Bar 2' }]}
          isOn={(value) => value === bar}
          onPick={setBar}
        />
        <Pills label="What a tap adds" options={TAP_ADDS} isOn={(value) => value === adds} onPick={setAdds} />
      </div>
      {beat.loop && <p>The drums of this beat are part of the track. Hits you add here play on top of them.</p>}
      <div className="drum-grid">
        <Playhead bar={bar} />
        {LANES.map((lane) => (
          <div key={lane} className={`drum-lane lane-${lane} ${isMuted(beat, lane) ? 'is-off' : ''}`}>
            <MuteButton name={LANE_NAMES[lane]} part={lane} beat={beat} onEdit={onEdit} />
            {Array.from({ length: STEPS_PER_BAR }, (_, i) => {
              const step = bar * STEPS_PER_BAR + i;
              const level = stepLevel(beat.drums[lane], step);
              return (
                <button
                  key={i}
                  type="button"
                  className={`cell level-${level}`}
                  aria-pressed={level > 0}
                  aria-label={`${LANE_NAMES[lane]}, step ${i + 1}`}
                  onClick={() => tap(lane, step)}
                >
                  {level > 3 ? `x${level - 2}` : ''}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div className="row">
        <Button size="small" aria-pressed={beat.fill} onClick={() => onEdit((b) => ({ ...b, fill: !b.fill }))}>
          Drum fill {beat.fill ? 'on' : 'off'}
        </Button>
        <Button
          size="small"
          onClick={() =>
            onEdit((b) => ({
              ...b,
              drums: { kick: '', snare: '', hat: '', openHat: '', clap: '', percHigh: '', percLow: '' },
            }))
          }
        >
          Clear drums
        </Button>
      </div>
    </section>
  );
}

/** The moving line. It is its own component so the grid does not redraw on every step. */
function Playhead({ bar }: { bar: number }) {
  const step = useStep();
  const bars = useBars();
  if (step < 0 || bars % 2 !== bar) return null;
  return <div className="playhead" style={{ gridColumn: `${step + 2} / ${step + 3}` }} aria-hidden="true" />;
}

interface Strip {
  part: Part;
  name: string;
  /** Names of the sounds to step through. */
  sounds: string[];
  at: number;
  choose: (index: number) => (beat: Beat) => Beat;
}

function stripsFor(beat: Beat): Strip[] {
  const instrumentNames = INSTRUMENT_IDS.map((id) => INSTRUMENTS[id].name);
  const strips: Strip[] = [
    {
      part: 'drums',
      name: 'Drums',
      sounds: KIT_IDS.map((id) => KITS[id].name),
      at: KIT_IDS.indexOf(beat.kit),
      choose: (i) => (b) => ({ ...b, kit: KIT_IDS[i]! }),
    },
  ];
  if (beat.record || beat.loop) {
    strips.push({
      part: 'record',
      name: beat.loop ? 'Track' : 'Record',
      sounds: RECORD_TONES.map((t) => t.name),
      at: Math.min(RECORD_TONES.length - 1, Math.round(beat.recordTone / 0.35)),
      choose: (i) => (b) => ({ ...b, recordTone: RECORD_TONES[i]!.tone }),
    });
  }
  if (beat.chords && beat.chordRhythm.length > 0) {
    strips.push({
      part: 'chords',
      name: 'Chords',
      sounds: instrumentNames,
      at: INSTRUMENT_IDS.indexOf(beat.chordInstrument),
      choose: (i) => (b) => ({ ...b, chordInstrument: INSTRUMENT_IDS[i]! }),
    });
  }
  if (!beat.loop) {
    strips.push({
      part: 'bass',
      name: 'Bass',
      sounds: BASS_IDS.map((id) => BASSES[id].name),
      at: BASS_IDS.indexOf(beat.bass),
      choose: (i) => (b) => ({ ...b, bass: BASS_IDS[i]!, bassGain: BASSES[BASS_IDS[i]!].gain }),
    });
  }
  if (beat.lead.length > 0) {
    strips.push({
      part: 'lead',
      name: 'Tune',
      sounds: instrumentNames,
      at: INSTRUMENT_IDS.indexOf(beat.leadInstrument),
      choose: (i) => (b) => ({ ...b, leadInstrument: INSTRUMENT_IDS[i]! }),
    });
  }
  if (beat.tune) {
    strips.push({
      part: 'tune',
      name: 'Your tune',
      sounds: instrumentNames,
      at: INSTRUMENT_IDS.indexOf(beat.tune.instrument),
      choose: (i) => (b) => (b.tune ? { ...b, tune: { ...b.tune, instrument: INSTRUMENT_IDS[i]! } } : b),
    });
  }
  return strips;
}

function BandPanel({ beat, onEdit }: { beat: Beat; onEdit: Edit }) {
  const strips = useMemo(() => stripsFor(beat), [beat]);
  const key = keyOf(beat);
  const chordNames =
    beat.chords?.map((c) => noteName(pitchClass(c.root + keyShiftOf(beat)), key.usesFlats) + c.kind).join('  ') ?? 'None yet';
  const rhythm = RHYTHMS.findIndex((r) => JSON.stringify(r.hits) === JSON.stringify(beat.chordRhythm));
  const mood = MOODS.findIndex((m) => JSON.stringify(m.chords) === JSON.stringify(beat.chords));

  const nextChords = (): void =>
    onEdit((b) => {
      const next = MOODS[(mood + 1) % MOODS.length]!;
      return {
        ...b,
        chords: next.chords,
        root: next.root,
        mode: next.mode,
        shift: 0,
        chordRhythm: b.chordRhythm.length > 0 ? b.chordRhythm : RHYTHMS[1]!.hits,
        lead: b.lead.length > 0 ? tuneFor(next.chords, 0) : [],
      };
    });

  return (
    <section className="panel" aria-label="Band">
      <h2>Band</h2>
      {strips.map(({ part, name, sounds, at, choose }) => {
        const step = (by: number): void => onEdit(choose((at + by + sounds.length) % sounds.length));
        return (
          <div key={part} className="strip">
            <MuteButton name={name} part={part} beat={beat} onEdit={onEdit} />
            <div className="stepper">
              <button type="button" aria-label={`Previous sound for ${name}`} onClick={() => step(-1)}>
                ‹
              </button>
              <span>{sounds[at]}</span>
              <button type="button" aria-label={`Next sound for ${name}`} onClick={() => step(1)}>
                ›
              </button>
            </div>
            <input
              type="range"
              aria-label={`${name} volume`}
              min={0}
              max={150}
              value={Math.round(volumeOf(beat, part) * 100)}
              onChange={(e) => {
                const level = Number(e.target.value) / 100;
                onEdit((b) => ({ ...b, volume: { ...b.volume, [part]: level } }), `${beat.id} ${part} volume`);
              }}
            />
          </div>
        );
      })}
      <div className="row band-key">
        <span>
          Key <b>{key.name}</b>
        </span>
        {/* A loop changes key only with its speed. */}
        {!beat.loop && (
          <>
            <Button size="small" disabled={beat.shift <= -5} onClick={() => onEdit((b) => ({ ...b, shift: b.shift - 1 }))}>
              Lower
            </Button>
            <Button size="small" disabled={beat.shift >= 6} onClick={() => onEdit((b) => ({ ...b, shift: b.shift + 1 }))}>
              Higher
            </Button>
          </>
        )}
        <span>
          Chords <b>{chordNames}</b>
        </span>
        {/* A record or a loop already has its chords in it, so they cannot be swapped. */}
        {!beat.record && !beat.loop && (
          <>
            <Button size="small" onClick={nextChords}>
              Other chords
            </Button>
            <span>
              Rhythm <b>{RHYTHMS[rhythm]?.name ?? 'Its own'}</b>
            </span>
            <Button
              size="small"
              onClick={() => onEdit((b) => ({ ...b, chordRhythm: RHYTHMS[(rhythm + 1) % RHYTHMS.length]!.hits }))}
            >
              Other rhythm
            </Button>
          </>
        )}
      </div>
    </section>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { connectMidi, midiSupported } from '../audio/midi.ts';
import type { MutedParts } from '../audio/sequencer.ts';
import type { Voice } from '../audio/voices.ts';
import { STEPS_PER_BAR, type Beat, type Chord } from '../music/beat.ts';
import { keyShiftOf, speedRange } from '../music/loops.ts';
import { PROGRESSIONS, chordsInKey, CHORD_KIND_NAMES, guitarShape, isMinorKind, keyOf, noteName, pitchClass, safeNotes, transposeChord } from '../music/theory.ts';
import { INSTRUMENT_IDS, INSTRUMENTS, type InstrumentId } from '../music/sounds.ts';
import { MOODS } from '../music/tutorial.ts';
import { isTyping, useBars, useIsPlaying, useLatest, usePlayer, usePlayerState } from '../state/hooks.ts';
import { TAKE_BARS, useTuneRecorder, type RecorderState } from '../state/tuneRecorder.ts';
import { Button, Pills, Slider, Tip } from '../ui/controls.tsx';
import { GuitarChart } from '../ui/GuitarChart.tsx';
import { GuitarStrings } from '../ui/GuitarStrings.tsx';
import { PianoKeys, TYPING_KEYS } from '../ui/PianoKeys.tsx';

type Mode = 'piano' | 'guitar' | 'melody';

export interface KeysSettings {
  mode: Mode;
  /** Use the beat's own key and chords instead of the one chosen here. */
  followBeat: boolean;
  root: number;
  minor: boolean;
  progression: number;
  instrument: InstrumentId;
  octave: number;
  withBass: boolean;
  playForMe: boolean;
}

export const START_KEYS: KeysSettings = {
  mode: 'piano',
  followBeat: false,
  root: 0,
  minor: false,
  progression: 0,
  instrument: 'piano',
  octave: 0,
  withBass: false,
  playForMe: false,
};

/** The band leaves out whatever you are playing yourself. */
export function keysMutes({ mode, withBass }: KeysSettings, recording: boolean): MutedParts {
  return {
    lead: true,
    chords: mode !== 'melody',
    record: mode !== 'melody',
    bass: mode === 'piano' && withBass,
    tune: recording,
  };
}

const MODES: Array<{ value: Mode; label: string }> = [
  { value: 'piano', label: 'Piano' },
  { value: 'guitar', label: 'Guitar' },
  { value: 'melody', label: 'Melody' },
];
const ROOTS = [0, 2, 4, 5, 7, 9].map((value) => ({ value, label: noteName(value, false) }));
const INSTRUMENT_OPTIONS = INSTRUMENT_IDS.map((value) => ({ value, label: INSTRUMENTS[value].name }));
const OCTAVES = [
  { value: -1, label: 'Low' },
  { value: 0, label: 'Middle' },
  { value: 1, label: 'High' },
];
/** Down on the counts, up in between: the first strum most guitarists learn. */
const STRUM_PATTERN: Record<number, 'down' | 'up'> = { 0: 'down', 4: 'down', 6: 'up', 10: 'up', 12: 'down', 14: 'up' };

interface KeysScreenProps {
  isPhone: boolean;
  settings: KeysSettings;
  /** What the band is playing. */
  beat: Beat;
  /** The selected beat, before any practice key is applied. */
  original: Beat;
  recording: boolean;
  onSettings: (patch: Partial<KeysSettings>) => void;
  onRecording: (recording: boolean) => void;
  onBpm: (bpm: number) => void;
  onTune: (tune: Beat['tune']) => void;
}

export function KeysScreen(props: KeysScreenProps) {
  const { isPhone, settings, beat, original, onSettings, onRecording, onTune } = props;
  const player = usePlayer();
  const playing = useIsPlaying();
  const bars = useBars();
  const error = usePlayerState((s) => s.error);
  const ready = usePlayerState((s) => s.instrumentsReady);
  const [lastChord, setLastChord] = useState(0);
  const [pickingKey, setPickingKey] = useState(false);
  const [lit, setLit] = useState<number[]>([]);
  const [waiting, setWaiting] = useState(false);

  const key = keyOf(beat);
  const bandChords = (beat.chords ?? MOODS[0]!.chords).map((c) => transposeChord(c, keyShiftOf(beat)));
  const isSame = (a: Chord, b: Chord): boolean => a.root === b.root && a.kind === b.kind;
  // One card for each chord, even when the beat comes back to it.
  const beatChords = bandChords.filter((chord, i) => bandChords.findIndex((c) => isSame(c, chord)) === i);
  const chords = settings.followBeat ? beatChords : chordsInKey(settings.root, settings.minor);
  const nowChord = playing ? bandChords[bars % 4]! : null;
  const shapeOf = (chord: Chord) => guitarShape(chord.root, isMinorKind(chord.kind));
  const selected = chords[Math.min(lastChord, chords.length - 1)]!;
  const melodyInstrument = settings.instrument;

  const recorder = useTuneRecorder(player, (notes) => {
    if (notes.length === 0) return;
    // Over a loop the tune is kept in the loop's written key, so it follows the loop when its speed changes.
    const moved = original.loop ? keyShiftOf(original) : 0;
    onTune({
      instrument: melodyInstrument,
      notes: notes.map(([bar, step, midi, length]) => [bar, step, midi - moved, length]),
    });
  });
  const isRecording = recorder.state.status !== 'off';
  useEffect(() => onRecording(isRecording), [isRecording, onRecording]);
  useEffect(() => () => onRecording(false), [onRecording]);
  // A take belongs to the beat it was played over.
  const { cancel: cancelTake } = recorder;
  useEffect(() => cancelTake, [original.id, cancelTake]);

  /** Runs `action` once the instruments are there. The first tap waits for them. */
  const withInstruments = async (action: () => void): Promise<void> => {
    if (!player.getSnapshot().instrumentsReady) setWaiting(true);
    const ok = await player.prepareInstruments();
    setWaiting(false);
    if (ok) action();
  };

  // ---------- single notes ----------
  const held = useRef(new Map<string, () => void>());
  const release = useCallback((id: string) => {
    held.current.get(id)?.();
    held.current.delete(id);
    if (held.current.size === 0) setLit([]);
  }, []);
  const press = (id: string, midi: number, loudness: number): void => {
    release(id);
    let voice: Voice | null = null;
    let released = false;
    let noteUp: (() => void) | null = null;
    held.current.set(id, () => {
      released = true;
      noteUp?.();
      player.releaseNote(voice, melodyInstrument);
    });
    setLit([pitchClass(midi)]);
    if (!player.getSnapshot().instrumentsReady) setWaiting(true);
    void player.startNote(melodyInstrument, midi, loudness).then((started) => {
      setWaiting(false);
      voice = started;
      noteUp = recorder.noteDown(midi);
      if (released) {
        noteUp();
        player.releaseNote(voice, melodyInstrument);
      }
    });
  };
  const releaseAll = useCallback(() => [...held.current.keys()].forEach(release), [release]);
  useEffect(() => {
    window.addEventListener('blur', releaseAll);
    return () => {
      window.removeEventListener('blur', releaseAll);
      releaseAll();
    };
  }, [releaseAll]);

  // ---------- typing on the letter keys, and MIDI ----------
  const from = 60 + settings.octave * 12;
  const live = useLatest({ press, from, hasPiano: settings.mode !== 'guitar' });
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      const offset = TYPING_KEYS.indexOf(e.key.toLowerCase());
      if (offset < 0 || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTyping(e.target) || !live.current.hasPiano) return;
      live.current.press(`typed-${e.code}`, live.current.from + offset, 0.78);
    };
    const onKeyUp = (e: KeyboardEvent): void => release(`typed-${e.code}`);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [live, release]);

  const disconnectMidi = useRef<(() => void) | null>(null);
  const [midiStatus, setMidiStatus] = useState<string | null>(null);
  useEffect(() => () => disconnectMidi.current?.(), []);
  const startMidi = async (): Promise<void> => {
    try {
      disconnectMidi.current?.();
      const { names, disconnect } = await connectMidi({
        onDown: (midi, loudness) => live.current.press(`midi-${midi}`, midi, loudness),
        onUp: (midi) => release(`midi-${midi}`),
      });
      disconnectMidi.current = disconnect;
      setMidiStatus(names.length > 0 ? `${names.join(', ')} connected` : 'No keyboard found. Plug one in and press again.');
    } catch {
      setMidiStatus('The browser blocked MIDI. Allow it in the site settings.');
    }
  };

  // ---------- chords ----------
  const glowTimer = useRef<number | undefined>(undefined);
  const glow = (notes: readonly number[]): void => {
    setLit(notes.map(pitchClass));
    window.clearTimeout(glowTimer.current);
    glowTimer.current = window.setTimeout(() => setLit([]), 420);
  };
  useEffect(() => () => window.clearTimeout(glowTimer.current), []);

  const chordNotes = (chord: Chord): number[] => (settings.withBass ? [...chord.notes, chord.bass] : chord.notes);
  const tapChord = (index: number, direction: 'down' | 'up' = 'down'): void => {
    const chord = chords[index]!;
    setLastChord(index);
    glow(chord.notes);
    void withInstruments(() => {
      if (settings.mode === 'guitar') player.strum(shapeOf(chord), direction, 0.85);
      else player.playChord(settings.instrument, chordNotes(chord), 0.78);
    });
  };

  const accompany = useLatest({ settings, chordNotes, shapeOf });
  useEffect(
    () =>
      player.onStep(({ n, time, beat: playingBeat }) => {
        const { settings: s, chordNotes: notesOf, shapeOf: shape } = accompany.current;
        const source = playingBeat.chords?.[Math.floor(n / STEPS_PER_BAR) % 4];
        if (!s.playForMe || s.mode === 'melody' || !source) return;
        const chord = transposeChord(source, keyShiftOf(playingBeat));
        const step = n % STEPS_PER_BAR;
        const direction = STRUM_PATTERN[step];
        if (s.mode === 'guitar') {
          if (direction) player.strum(shape(chord), direction, step % 8 === 0 ? 0.8 : 0.6, time);
        } else if (step === 0) {
          player.playChord(s.instrument, notesOf(chord), 0.76, time);
        } else if (step === 8) {
          player.playChord(s.instrument, chord.notes, 0.62, time);
        }
      }),
    [player, accompany]
  );

  const togglePlayForMe = (): void => {
    onSettings({ playForMe: !settings.playForMe });
    if (!settings.playForMe) void withInstruments(() => void player.play());
  };

  const setMode = (mode: Mode): void => {
    recorder.cancel();
    releaseAll();
    setLastChord(0);
    onSettings({ mode, instrument: mode === 'piano' ? 'piano' : settings.instrument });
  };

  // ---------- pieces shared by the phone and the laptop ----------
  const chordCards = chords.map((chord, i) => {
    const isNow = nowChord !== null && isSame(nowChord, chord);
    const name = noteName(chord.root, key.usesFlats);
    const minor = isMinorKind(chord.kind);
    const isGuitar = settings.mode === 'guitar';
    return (
      <button
        key={`${i}-${chord.root}${chord.kind}`}
        type="button"
        className={`chord-card ${isNow ? 'is-now' : ''} ${isGuitar ? 'is-guitar' : ''}`}
        aria-pressed={isGuitar && i === lastChord}
        aria-label={`${name} ${isGuitar ? (minor ? 'minor' : 'major') : CHORD_KIND_NAMES[chord.kind]}`}
        onPointerDown={(e) => {
          if (e.button === 0) tapChord(i);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.repeat) tapChord(i);
        }}
      >
        <b>{name + (isGuitar ? (minor ? 'm' : '') : chord.kind)}</b>
        <span>{isGuitar ? (minor ? 'minor' : 'major') : CHORD_KIND_NAMES[chord.kind]}</span>
        {isGuitar && <GuitarChart shape={shapeOf(chord)} />}
        {!isGuitar && !isPhone && <small>{chord.notes.map((n) => noteName(n, key.usesFlats)).join(' ')}</small>}
      </button>
    );
  });
  const strings = (
    <GuitarStrings
      shape={shapeOf(selected)}
      onPluck={(string) => void withInstruments(() => player.pluck(shapeOf(selected), string))}
    />
  );
  const piano = (
    <PianoKeys
      from={from}
      usesFlats={key.usesFlats}
      lit={lit}
      guide={settings.mode === 'piano' && nowChord ? nowChord.notes.map(pitchClass) : []}
      safe={settings.mode === 'melody' ? safeNotes(key) : []}
      showLetters={!isPhone}
      onDown={press}
      onUp={release}
    />
  );
  const keyPicker = (
    <div className="key-picker">
      <Pills
        label="Key note"
        options={ROOTS}
        isOn={(root) => !settings.followBeat && root === settings.root}
        onPick={(root) => onSettings({ root, followBeat: false })}
      />
      <Pills
        label="Major or minor"
        options={[{ value: false, label: 'Major' }, { value: true, label: 'Minor' }]}
        isOn={(minor) => !settings.followBeat && minor === settings.minor}
        onPick={(minor) => onSettings({ minor, followBeat: false, progression: 0 })}
      />
      <Pills
        label="Use the key of the beat"
        options={[{ value: true, label: `Same as the beat: ${keyOf(original).name}` }]}
        isOn={() => settings.followBeat}
        onPick={() => onSettings({ followBeat: true })}
      />
    </div>
  );
  const loadingNote = waiting && !ready && !error ? <p role="status">Loading the instruments. One moment.</p> : null;

  const metronome = <Metronome beatBpm={beat.bpm} beatRange={speedRange(original)} onBeatBpm={props.onBpm} />;

  if (isPhone) {
    return (
      <>
        <div className="row is-spread">
          <h1>{key.name}</h1>
          <Button size="small" onClick={() => setPickingKey(!pickingKey)}>
            {pickingKey ? 'Done' : 'Change key'}
          </Button>
        </div>
        {loadingNote}
        {pickingKey ? (
          keyPicker
        ) : (
          <>
            <Pills label="What to play" options={MODES} isOn={(mode) => mode === settings.mode} onPick={setMode} />
            {settings.mode === 'piano' && <div className="chords is-two">{chordCards}</div>}
            {settings.mode === 'guitar' && (
              <>
                <div className="chords is-three">{chordCards}</div>
                {strings}
              </>
            )}
            {settings.mode === 'melody' && (
              <>
                {piano}
                <p className="lead">Keys with a blue dot always sound right.</p>
              </>
            )}
            {metronome}
          </>
        )}
      </>
    );
  }

  return (
    <>
      <div className="row is-spread">
        <h1>You are in {key.name}</h1>
        <Pills label="What to play" options={MODES} isOn={(mode) => mode === settings.mode} onPick={setMode} />
      </div>
      <div className="row is-spread">
        {keyPicker}
        {metronome}
      </div>
      <p className="lead">{explain(settings, key.name)}</p>
      {loadingNote}

      {settings.mode === 'melody' && (
        <Pills label="Height" options={OCTAVES} isOn={(o) => o === settings.octave} onPick={(octave) => onSettings({ octave })} />
      )}
      {settings.mode !== 'melody' && <div className="chords">{chordCards}</div>}
      {settings.mode === 'guitar' ? (
        <div className="strum-area">
          {strings}
          <div>
            <b>{noteName(selected.root, key.usesFlats) + (isMinorKind(selected.kind) ? 'm' : '')}</b>
            <Button onClick={() => tapChord(chords.indexOf(selected), 'down')}>Strum down</Button>
            <Button onClick={() => tapChord(chords.indexOf(selected), 'up')}>Strum up</Button>
          </div>
        </div>
      ) : (
        <>
          <Pills
            label="Instrument"
            options={INSTRUMENT_OPTIONS}
            isOn={(id) => id === settings.instrument}
            onPick={(instrument) => {
              recorder.cancel();
              releaseAll();
              onSettings({ instrument });
            }}
          />
          {piano}
        </>
      )}

      {settings.mode === 'melody' ? (
        <RecordRow
          beat={original}
          state={recorder.state}
          onStart={() => {
            // The tune loops on the beat itself, so it has to be played in the beat's key.
            onSettings({ followBeat: true });
            recorder.start();
          }}
          onCancel={recorder.cancel}
          onTune={onTune}
        />
      ) : (
        <div className="row">
          <Button aria-pressed={settings.playForMe} onClick={togglePlayForMe}>
            {settings.playForMe ? 'Stop playing for me' : 'Play it for me'}
          </Button>
          {settings.mode === 'piano' && (
            <Button aria-pressed={settings.withBass} onClick={() => onSettings({ withBass: !settings.withBass })}>
              Bass note {settings.withBass ? 'on' : 'off'}
            </Button>
          )}
          <span>
            The band plays: {bandChords.map((c) => noteName(c.root, key.usesFlats) + c.kind).join('  ')}
          </span>
          {!settings.followBeat && (
            <Button
              onClick={() => onSettings({ progression: (settings.progression + 1) % PROGRESSIONS.major.length })}
            >
              Change order
            </Button>
          )}
        </div>
      )}
      <Tip from="Teacher">{teach(settings)}</Tip>
      {settings.mode !== 'guitar' && midiSupported() && (
        <div className="row">
          <Button size="small" onClick={() => void startMidi()}>
            Connect a MIDI keyboard
          </Button>
          <span role="status">{midiStatus}</span>
        </div>
      )}
    </>
  );
}

function explain({ mode, followBeat }: KeysSettings, keyName: string): string {
  if (mode === 'melody') return `Every key with a blue dot sounds right in ${keyName}. Hold a key to let the note ring.`;
  if (mode === 'guitar') {
    return followBeat
      ? 'This beat as guitar shapes. Tap a card to strum it, or drag across the strings.'
      : 'The same shapes you play on your own guitar. Tap a card to strum it, or drag across the strings.';
  }
  return followBeat
    ? 'These are the chords in this beat. Press Play and follow the lit one.'
    : `These six chords belong to ${keyName}. Any order sounds right. Press Play and follow the lit one.`;
}

function teach({ mode, followBeat }: KeysSettings): string {
  if (mode === 'melody') return 'A flute or sax player has to breathe. Leave gaps where you would breathe.';
  if (mode === 'guitar') {
    return 'Strum down on the counts and up in between. Let your hand keep moving even when you miss the strings.';
  }
  return followBeat
    ? 'Hold each chord for the whole bar. Do not rush to the next one.'
    : 'Major chords sound bright, minor chords sound sad. Tap one of each and listen.';
}

interface MetronomeProps {
  beatBpm: number;
  beatRange: [min: number, max: number];
  onBeatBpm: (bpm: number) => void;
}

/** Alone it has its own, wider speed range. With the band playing, it changes the speed of the beat. */
function Metronome({ beatBpm, beatRange, onBeatBpm }: MetronomeProps) {
  const player = usePlayer();
  const playing = useIsPlaying();
  const on = usePlayerState((s) => s.metronome);
  const click = usePlayerState((s) => s.click);
  const ownBpm = usePlayerState((s) => s.metronomeBpm);
  const [min, max] = playing ? beatRange : [40, 200];
  const bpm = playing ? beatBpm : (ownBpm ?? beatBpm);
  const setBpm = (next: number): void => {
    const safe = Math.min(max, Math.max(min, next));
    if (playing) onBeatBpm(safe);
    else player.setMetronomeBpm(safe);
  };
  return (
    <div className="metronome">
      <Button size="small" aria-pressed={on} onClick={() => player.setMetronome(!on)}>
        Metronome {on ? 'on' : 'off'}
      </Button>
      {on && (
        <>
          <span className="clicks" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <i key={i} className={i === click ? 'is-now' : ''}>
                {i + 1}
              </i>
            ))}
          </span>
          <div className="metronome-speed">
            <Button size="small" aria-label="Slower" disabled={bpm <= min} onClick={() => setBpm(bpm - 1)}>
              −
            </Button>
            <Slider
              label={`${bpm} BPM${playing ? ', with the beat' : ''}`}
              min={min}
              max={max}
              value={bpm}
              onChange={setBpm}
            />
            <Button size="small" aria-label="Faster" disabled={bpm >= max} onClick={() => setBpm(bpm + 1)}>
              +
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

interface RecordRowProps {
  beat: Beat;
  state: RecorderState;
  onStart: () => void;
  onCancel: () => void;
  onTune: (tune: Beat['tune']) => void;
}

function RecordRow({ beat, state, onStart, onCancel, onTune }: RecordRowProps) {
  const off = state.status === 'off';
  const say =
    state.status === 'recording'
      ? `Recording bar ${state.bar} of ${TAKE_BARS}. Play now.`
      : state.status === 'waiting'
        ? `Get ready in ${keyOf(beat).name}, the beat's own key. It starts on the next bar.`
        : beat.tune
          ? `Your ${INSTRUMENTS[beat.tune.instrument].name.toLowerCase()} tune is on the beat. It loops every ${TAKE_BARS} bars.`
          : `Four bars in ${keyOf(beat).name}, then it loops on the beat.`;
  return (
    <div className="row">
      <Button className={off ? '' : 'is-recording'} onClick={off ? onStart : onCancel}>
        {off ? 'Record onto the beat' : 'Stop recording'}
      </Button>
      <span role="status" className="grow">
        {say}
      </span>
      {off && beat.tune && <Button onClick={() => onTune(null)}>Remove my tune</Button>}
    </div>
  );
}

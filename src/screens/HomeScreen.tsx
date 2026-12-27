import { useRef } from 'react';
import type { OwnTrack } from '../audio/player.ts';
import type { Beat } from '../music/beat.ts';
import { useIsPlaying } from '../state/hooks.ts';
import { Button } from '../ui/controls.tsx';
import { SoundCredits } from '../ui/SoundCredits.tsx';

interface HomeScreenProps {
  isPhone: boolean;
  mine: Beat[];
  ready: Beat[];
  changedIds: string[];
  currentId: string | null;
  track: OwnTrack | null;
  onPick: (id: string) => void;
  onMake: () => void;
  onRemove: (beat: Beat) => void;
  onUndo: (() => void) | null;
  onTrack: (track: OwnTrack | null) => void;
  onToast: (message: string) => void;
}

export function HomeScreen(props: HomeScreenProps) {
  return props.isPhone ? <PhoneHome {...props} /> : <LaptopHome {...props} />;
}

function PhoneHome({ mine, ready, currentId, onPick, onMake }: HomeScreenProps) {
  return (
    <>
      <h1>Pick a beat</h1>
      <div className="stack">
        {[...mine, ...ready].map((beat) => (
          <BeatCard key={beat.id} beat={beat} selected={beat.id === currentId} onPick={onPick} brief />
        ))}
      </div>
      <Button size="big" onClick={onMake}>
        Make your own beat
      </Button>
      <SoundCredits />
    </>
  );
}

function LaptopHome(props: HomeScreenProps) {
  const { mine, ready, changedIds, currentId, onPick, onMake, onRemove, onUndo } = props;
  return (
    <>
      <section className="panel hero">
        <div>
          <h1>Make your own beat to rap on</h1>
          <p className="lead">
            Eight small steps with a producer beside you. Then open it in the studio and change anything you like.
          </p>
        </div>
        <Button look="primary" size="big" onClick={onMake}>
          {mine.length === 0 ? 'Make your first beat' : 'Make another beat'}
        </Button>
      </section>

      {(mine.length > 0 || onUndo) && (
        <div className="row">
          {mine.length > 0 && <h2 className="grow">Your beats</h2>}
          {onUndo && (
            <Button size="small" onClick={onUndo}>
              Undo
            </Button>
          )}
        </div>
      )}
      {mine.length > 0 && (
        <div className="cards">
          {mine.map((beat) => (
            <div key={beat.id} className="card-with-action">
              <BeatCard beat={beat} selected={beat.id === currentId} onPick={onPick} />
              <Button look="quiet" size="small" onClick={() => onRemove(beat)} aria-label={`Delete ${beat.name}`}>
                Delete
              </Button>
            </div>
          ))}
        </div>
      )}

      <h2>Or start with a ready beat</h2>
      <div className="cards">
        {ready.map((beat) => (
          <BeatCard
            key={beat.id}
            beat={beat}
            changed={changedIds.includes(beat.id)}
            selected={beat.id === currentId}
            onPick={onPick}
          />
        ))}
      </div>

      <OwnTrackPicker {...props} />
      <SoundCredits />
    </>
  );
}

interface BeatCardProps {
  beat: Beat;
  selected: boolean;
  changed?: boolean;
  /** Name only, for the phone. */
  brief?: boolean;
  onPick: (id: string) => void;
}

function BeatCard({ beat, selected, changed = false, brief = false, onPick }: BeatCardProps) {
  const isPlaying = useIsPlaying() && selected;
  return (
    <button
      type="button"
      className="beat-card"
      aria-pressed={selected}
      aria-label={`${isPlaying ? 'Pause' : 'Play'} ${beat.name}`}
      onClick={() => onPick(beat.id)}
    >
      <span className="grow">
        <span className="choice-name">{beat.name}</span>
        {!brief && (
          <>
            <span className="choice-say">{beat.mood}</span>
            <span className="choice-detail">
              {beat.style}, {beat.bpm} BPM{changed ? ', changed' : ''}
            </span>
          </>
        )}
      </span>
      <span className="act">{isPlaying ? 'Pause' : 'Play'}</span>
    </button>
  );
}

const isAudio = (file: File): boolean =>
  file.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|flac|aac|webm)$/i.test(file.name);

function OwnTrackPicker({ track, onTrack, onToast }: HomeScreenProps) {
  const input = useRef<HTMLInputElement>(null);
  const open = (file: File | undefined): void => {
    if (!file) return;
    if (!isAudio(file)) {
      onToast('That is not an audio file. Try an MP3 or WAV.');
      return;
    }
    const name = file.name.replace(/\.[^.]+$/, '').slice(0, 60);
    onTrack({ name, url: URL.createObjectURL(file), bpm: 90 });
  };
  return (
    <section className="row own-track">
      <span className="grow">
        {track
          ? `${track.name} is loaded. Press Play, then use Tap the speed so the rap screen counts with it.`
          : 'Have an instrumental already? It stays on this device.'}
      </span>
      <input
        ref={input}
        type="file"
        accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac"
        hidden
        onChange={(e) => {
          open(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <Button size="small" onClick={() => input.current?.click()}>
        {track ? 'Use a different file' : 'Use my own file'}
      </Button>
      {track && (
        <Button size="small" onClick={() => onTrack(null)}>
          Remove it
        </Button>
      )}
    </section>
  );
}

import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { exportBeatToWav } from './audio/exportWav.ts';
import { Player, type OwnTrack } from './audio/player.ts';
import type { MutedParts } from './audio/sequencer.ts';
import type { Beat } from './music/beat.ts';
import { speedRange } from './music/loops.ts';
import { practiceBeat } from './music/practice.ts';
import { READY_BEATS } from './music/readyBeats.ts';
import { beatFromHash, beatToHash } from './music/shareLink.ts';
import { keyOf } from './music/theory.ts';
import { beatFromDraft, newDraft, type Draft } from './music/tutorial.ts';
import { FreestyleScreen } from './screens/FreestyleScreen.tsx';
import { HomeScreen } from './screens/HomeScreen.tsx';
import { KeysScreen, keysMutes, START_KEYS, type KeysSettings } from './screens/KeysScreen.tsx';
import { MakeScreen } from './screens/MakeScreen.tsx';
import { StudioScreen } from './screens/StudioScreen.tsx';
import { IS_CLAUDE_PREVIEW, PREVIEW_NOTE, saveFile } from './state/files.ts';
import { isTyping, PlayerContext, useLatest, useMediaQuery, usePlayerState, useToast } from './state/hooks.ts';
import { createLibrary, currentBeat, findBeat, libraryReducer } from './state/library.ts';
import { loadLibrary, saveLibrary } from './state/storage.ts';
import { BeatSwitcher } from './ui/BeatSwitcher.tsx';
import { PhonePlayerBar, PlayerBar } from './ui/PlayerBar.tsx';

export type Screen = 'home' | 'make' | 'studio' | 'keys' | 'freestyle';

const PHONE = '(max-width: 700px), (max-height: 480px)';
const LAPTOP_TABS: Array<[Screen, string]> = [
  ['freestyle', 'Freestyle'],
  ['home', 'Beats'],
  ['studio', 'Studio'],
  ['keys', 'Keys'],
];
const PHONE_TABS: Array<[Screen, string]> = [
  ['freestyle', 'Rap'],
  ['home', 'Beats'],
  ['keys', 'Jam'],
];

const newId = (): string => `mine-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
const player = new Player();

export function App() {
  const isPhone = useMediaQuery(PHONE);
  const [screenState, setScreen] = useState<Screen>('freestyle');
  // The phone has no studio, so a window made narrow falls back to the beat list.
  const screen = isPhone && screenState === 'studio' ? 'home' : screenState;

  const [library, dispatch] = useReducer(libraryReducer, undefined, () => createLibrary(loadLibrary() ?? {}));
  const [draft, setDraft] = useState<Draft>(() => newDraft('Meri pehli beat'));
  const [keys, setKeys] = useState<KeysSettings>(START_KEYS);
  const [recording, setRecording] = useState(false);
  const [track, setTrack] = useState<OwnTrack | null>(null);
  const [toast, showToast] = useToast();

  const selected = useMemo(() => currentBeat(library), [library]);
  const playing = useMemo<Beat>(() => {
    if (screen === 'make') return beatFromDraft(draft);
    if (screen === 'keys' && !keys.followBeat) return practiceBeat(selected, keys);
    return selected;
  }, [screen, draft, keys, selected]);
  const mutes: MutedParts = screen === 'keys' ? keysMutes(keys, recording) : {};

  const latest = useLatest({ playing, mutes });
  useEffect(() => {
    player.getBeat = () => latest.current.playing;
    player.getMutes = () => latest.current.mutes;
  }, [latest]);

  useEffect(() => {
    const timer = window.setTimeout(() => saveLibrary(library), 400);
    return () => window.clearTimeout(timer);
  }, [library]);

  // A shared beat arrives in the link. Keep it, then tidy the address.
  const openedLink = useRef(false);
  useEffect(() => {
    if (openedLink.current) return;
    openedLink.current = true;
    const shared = beatFromHash(window.location.hash);
    if (!shared) return;
    dispatch({ type: 'add', beat: { ...shared, id: newId() } });
    showToast(`${shared.name} was added to your beats. Press Play to rap on it.`);
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }, [showToast]);

  const go = (to: Screen): void => {
    if ((screen === 'make') !== (to === 'make')) player.stop();
    // Only the beat list and the rap screen work with your own audio file.
    if (to === 'studio' || to === 'keys' || to === 'make') changeTrack(null);
    if (to !== 'keys') player.setMetronome(false);
    setScreen(to);
  };

  const changeTrack = (next: OwnTrack | null): void => {
    if (track && track.url !== next?.url) URL.revokeObjectURL(track.url);
    player.setTrack(next);
    setTrack(next);
  };

  const pickBeat = (id: string): void => {
    if (id === library.currentId && !track) {
      player.toggle();
      return;
    }
    player.stop();
    changeTrack(null);
    dispatch({ type: 'pick', id });
    // Playing starts after React has swapped the beat in.
    window.setTimeout(() => void player.play());
  };

  /** Swaps the beat without stopping, so a rapper can change it in the middle of a round. */
  const switchBeat = (id: string): void => {
    const restart = track !== null && player.getSnapshot().playing;
    if (track) changeTrack(null);
    dispatch({ type: 'pick', id });
    if (restart) window.setTimeout(() => void player.play());
  };

  const saveBeat = (beat: Beat, then: Screen): void => {
    player.stop();
    dispatch({ type: 'add', beat: { ...beat, id: newId() } });
    setScreen(then);
    showToast(`Saved as ${beat.name}.`);
  };

  const startMaking = (): void => {
    const count = library.mine.length;
    setDraft(newDraft(count === 0 ? 'Meri pehli beat' : `Beat number ${count + 1}`));
    go('make');
  };

  const removeBeat = (beat: Beat): void => {
    if (library.currentId === beat.id) player.stop();
    dispatch({ type: 'remove', id: beat.id });
    showToast(`Deleted ${beat.name}. Press Undo to bring it back.`);
  };

  const shareBeat = async (): Promise<void> => {
    if (IS_CLAUDE_PREVIEW) return showToast(PREVIEW_NOTE);
    const hash = beatToHash(selected);
    const link = `${window.location.origin}${window.location.pathname}${hash}`;
    try {
      await navigator.clipboard.writeText(link);
      showToast('Link copied. Anyone who opens it gets this beat.');
    } catch {
      window.history.replaceState(null, '', hash);
      showToast('Copying is blocked here. Copy the link from the address bar.');
    }
  };

  const downloadBeat = async (): Promise<void> => {
    if (IS_CLAUDE_PREVIEW) return showToast(PREVIEW_NOTE);
    showToast('Making the WAV file. This takes a few seconds.');
    try {
      const samples = await player.getSamples(selected);
      if (!samples) throw new Error('Sounds are not loaded');
      const name = selected.name.replace(/[^\p{L}\p{M}\p{N}]+/gu, '-');
      saveFile(`${name}-${selected.bpm}bpm.wav`, await exportBeatToWav(selected, samples));
      showToast('Your WAV file is ready.');
    } catch {
      showToast('The WAV file could not be made. Please try again.');
    }
  };

  const undo = (): void => dispatch({ type: 'undo' });

  const keyActions = useLatest({ undo, canUndo: screen === 'studio' || screen === 'home' });
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (isTyping(e.target)) return;
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && keyActions.current.canUndo) {
        e.preventDefault();
        keyActions.current.undo();
      } else if (e.code === 'Space' && !e.repeat) {
        // Space always means play or pause here, even with a button in focus.
        e.preventDefault();
        player.toggle();
      }
    };
    const stopSpaceClick = (e: KeyboardEvent): void => {
      if (e.code === 'Space' && !isTyping(e.target)) e.preventDefault();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', stopSpaceClick);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', stopSpaceClick);
    };
  }, [keyActions]);

  const setBpm = (bpm: number): void => {
    if (track) changeTrack({ ...track, bpm });
    else if (screen === 'make') setDraft({ ...draft, bpm });
    else dispatch({ type: 'setBpm', bpm });
  };
  const bpm = track?.bpm ?? playing.bpm;
  const speeds: [number, number] = track ? [60, 180] : speedRange(screen === 'make' ? playing : selected);
  const mine = library.mine.map((b) => findBeat(library, b.id));
  const ready = READY_BEATS.map((b) => findBeat(library, b.id));
  const name = track?.name ?? playing.name;
  const detail = !track && playing.chords ? `${keyOf(playing).name}, ${bpm} BPM` : `${bpm} BPM`;
  const switcher = (
    <BeatSwitcher
      beats={[...mine, ...ready]}
      currentId={track ? null : library.currentId}
      name={name}
      detail={detail}
      onPick={switchBeat}
    />
  );
  const tabs = isPhone ? PHONE_TABS : LAPTOP_TABS;

  return (
    <PlayerContext value={player}>
      <div className={`app ${isPhone ? 'is-phone' : 'is-laptop'} on-${screen}`}>
        <header className="top">
          {!isPhone && <span className="brand">Musings</span>}
          <nav aria-label="Main" className="tabs" style={{ gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }}>
            {tabs.map(([id, label]) => {
              const isHere = id === screen || (id === 'home' && screen === 'make');
              return (
                <button key={id} type="button" aria-current={isHere ? 'page' : undefined} onClick={() => go(id)}>
                  {label}
                </button>
              );
            })}
          </nav>
        </header>

        <main>
          {screen === 'home' && (
            <HomeScreen
              isPhone={isPhone}
              mine={mine}
              ready={ready}
              changedIds={Object.keys(library.edits)}
              currentId={track ? null : library.currentId}
              track={track}
              onPick={pickBeat}
              onMake={startMaking}
              onRemove={removeBeat}
              onUndo={library.undo.length > 0 ? undo : null}
              onTrack={changeTrack}
              onToast={showToast}
            />
          )}
          {screen === 'make' && (
            <MakeScreen
              isPhone={isPhone}
              draft={draft}
              onChange={setDraft}
              onCancel={() => go('home')}
              onSave={(then) => saveBeat(beatFromDraft(draft), then)}
            />
          )}
          {screen === 'studio' && (
            <StudioScreen
              beat={selected}
              canUndo={library.undo.length > 0}
              onEdit={(change, group) => dispatch({ type: 'edit', change, group })}
              onUndo={undo}
              onSaveCopy={(beat) => saveBeat(beat, 'studio')}
              onRap={() => go('freestyle')}
              onShare={() => void shareBeat()}
              onDownload={() => void downloadBeat()}
            />
          )}
          {screen === 'keys' && (
            <KeysScreen
              isPhone={isPhone}
              settings={keys}
              beat={playing}
              original={selected}
              recording={recording}
              onSettings={(patch) => setKeys((before) => ({ ...before, ...patch }))}
              onRecording={setRecording}
              onBpm={setBpm}
              onTune={(tune) => dispatch({ type: 'edit', change: (beat) => ({ ...beat, tune }) })}
            />
          )}
          {screen === 'freestyle' && (
            <FreestyleScreen
              isPhone={isPhone}
              switcher={switcher}
              bpm={bpm}
              speeds={speeds}
              onBpm={setBpm}
              onToast={showToast}
            />
          )}
        </main>

        <PlayerMessage toast={toast} />
        {!isPhone && (
          <PlayerBar
            bpm={bpm}
            onBpm={setBpm}
            speeds={speeds}
            onOpenStudio={screen === 'make' || screen === 'studio' || track ? null : () => go('studio')}
          >
            {/* While you make a beat, the player holds that beat. */}
            {screen === 'make' ? (
              <div className="player-now">
                <b>{playing.name}</b>
                <span>{detail}</span>
              </div>
            ) : (
              switcher
            )}
          </PlayerBar>
        )}
        {/* On a phone, the rap screen puts its own New word button beside Play. */}
        {isPhone && screen === 'home' && <PhonePlayerBar top={<span>{name}</span>} />}
        {isPhone && screen === 'keys' && <PhonePlayerBar top={switcher} label="Play the band" />}
      </div>
    </PlayerContext>
  );
}

function PlayerMessage({ toast }: { toast: string | null }) {
  const error = usePlayerState((s) => s.error);
  const message = error ?? toast;
  return (
    <div role="status" className="toast" hidden={!message}>
      {message}
    </div>
  );
}

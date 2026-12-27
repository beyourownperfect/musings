import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Couplet, Suggestion } from '../domain/hinglish/couplets.ts';
import { RHYME_TYPES, type RhymeType } from '../domain/hinglish/rhymes.ts';
import { DEFAULT_FREESTYLE_SETTINGS, type RhymeWord } from '../domain/hinglish/schema.ts';
import { HYPE_IDEAS, PRACTICE_INFO, STUCK_IDEAS } from '../freestyle/practices.ts';
import { fourBarTurn, RoundDeck, setupTurn, type Phase, type Turn } from '../freestyle/rounds.ts';
import { WordSettings } from '../freestyle/WordSettings.tsx';
import { isTyping, useBars, useCount, useIsPlaying, useLatest } from '../state/hooks.ts';
import {
  loadCustomWords,
  loadFreestylePrefs,
  PRACTICES,
  saveCustomWords,
  saveFreestylePrefs,
  type FreestylePrefs,
  type Practice,
} from '../state/storage.ts';
import { Button, Pills, Slider, Tip } from '../ui/controls.tsx';
import { PhonePlayerBar } from '../ui/PlayerBar.tsx';

const TYPE_INFO: Record<RhymeType, { name: string; say: string }> = {
  full: { name: 'Full', say: 'same ending' },
  slant: { name: 'Slant', say: 'same vowels' },
  half: { name: 'Half', say: 'loose match' },
};
const TYPE_OPTIONS = RHYME_TYPES.map((value) => ({ value, label: TYPE_INFO[value].name }));
const PRACTICE_OPTIONS = PRACTICES.map((value) => ({ value, label: PRACTICE_INFO[value].name }));
/** The phone keeps to the two that can be done alone. */
const PHONE_PRACTICES = PRACTICE_OPTIONS.filter(({ value }) => value !== 'hype');
const LENGTH_OPTIONS = [
  { value: 1 as const, label: 'Any length' },
  { value: 2 as const, label: '2 or more syllables' },
  { value: 3 as const, label: '3 or more' },
];
const THINK_OPTIONS = [
  { value: 2 as const, label: '2 bars to think' },
  { value: 0 as const, label: 'No break' },
];

const PHASE_TEXT: Record<Phase, string> = {
  idle: 'Press Play. The big word is your punchline.',
  think: 'Think. Which rhyme sets it up?',
  line1: 'Line 1 now. End on a rhyme.',
  line2: 'Line 2 now. Land the punchline.',
};

interface FreestyleScreenProps {
  isPhone: boolean;
  /** Changes the beat. The laptop has it in the player at the bottom. */
  switcher: ReactNode;
  bpm: number;
  /** Slowest and fastest speed of the beat. */
  speeds: [min: number, max: number];
  onBpm: (bpm: number) => void;
  onToast: (message: string) => void;
}

export function FreestyleScreen({ isPhone, switcher, bpm, speeds, onBpm, onToast }: FreestyleScreenProps) {
  const [prefs, setPrefs] = useState<FreestylePrefs>(loadFreestylePrefs);
  const [customWords, setCustomWords] = useState<RhymeWord[]>(loadCustomWords);
  const [skipped, setSkipped] = useState(0);
  useEffect(() => void saveFreestylePrefs(prefs), [prefs]);

  const update = (patch: Partial<FreestylePrefs>): void => setPrefs((before) => ({ ...before, ...patch }));
  const changeWords = (words: RhymeWord[]): void => {
    setCustomWords(words);
    if (!saveCustomWords(words)) onToast('Your words work now, but the browser will not remember them.');
  };

  const [picked, setPractice] = useState<Practice>(PRACTICES[0]);
  const practice = isPhone && picked === 'hype' ? PRACTICES[0] : picked;
  const { types, length, mixRatio, theme, wordSource, cleanOnly } = prefs;
  const deck = useMemo(
    () =>
      new RoundDeck({
        settings: { ...DEFAULT_FREESTYLE_SETTINGS, mixRatio, theme, wordSource, cleanOnly },
        // The other practices put a rhyme in every bar, so half rhymes would sound weak there.
        types: practice === 'setup' ? types : ['full', 'slant'],
        length,
        custom: wordSource === 'dictionary' ? [] : customWords,
      }),
    [practice, types, length, mixRatio, theme, wordSource, cleanOnly, customWords]
  );

  const newWord = (): void => setSkipped((n) => n + 1);
  const latestNewWord = useLatest(newWord);
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key.toLowerCase() !== 'r' || e.repeat || e.ctrlKey || e.metaKey || isTyping(e.target)) return;
      latestNewWord.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [latestNewWord]);

  const toggleType = (type: RhymeType): void => {
    const next = types.includes(type) ? types.filter((t) => t !== type) : RHYME_TYPES.filter((t) => t === type || types.includes(t));
    // At least one kind stays on.
    if (next.length > 0) update({ types: next });
  };

  const shared = { practice, onPractice: setPractice, prefs, deck, skipped, update, toggleType, onNewWord: newWord };
  return isPhone ? (
    <PhoneRap {...shared} switcher={switcher} bpm={bpm} speeds={speeds} onBpm={onBpm} />
  ) : (
    <LaptopRap {...shared} customWords={customWords} onWords={changeWords} onToast={onToast} />
  );
}

interface RapProps {
  practice: Practice;
  onPractice: (practice: Practice) => void;
  prefs: FreestylePrefs;
  deck: RoundDeck;
  /** Words skipped with New word. */
  skipped: number;
  update: (patch: Partial<FreestylePrefs>) => void;
  toggleType: (type: RhymeType) => void;
  onNewWord: () => void;
}

type StageProps = Pick<RapProps, 'prefs' | 'deck' | 'skipped'>;

const turnName = (player: string): string => (player.toLowerCase() === 'you' ? 'Your turn' : `${player}'s turn`);
const mentionName = (player: string): string => (player.toLowerCase() === 'you' ? 'you' : player);

/** Whose turn it is and which line they are on. */
function useSetupTurn(prefs: FreestylePrefs) {
  const playing = useIsPlaying();
  const turn = setupTurn(useBars(), prefs.think, prefs.players.length);
  const phase: Phase = playing ? turn.phase : 'idle';
  return { turn, phase };
}

// ---------- phone ----------

interface PhoneRapProps extends RapProps {
  switcher: ReactNode;
  bpm: number;
  /** Slowest and fastest speed of the beat. */
  speeds: [min: number, max: number];
  onBpm: (bpm: number) => void;
}

function PhoneRap(props: PhoneRapProps) {
  const { practice, onPractice, prefs, deck, skipped, update, toggleType, switcher, bpm, speeds, onBpm, onNewWord } = props;
  const [showOptions, setShowOptions] = useState(false);

  return (
    <>
      <div className="row is-spread">
        <PlayerHeading practice={practice} prefs={prefs} />
        <Button look="quiet" onClick={() => setShowOptions(!showOptions)}>
          {showOptions ? 'Done' : 'Options'}
        </Button>
      </div>
      {showOptions ? (
        <div className="stack is-roomy">
          {practice === 'setup' && (
            <div className="labelled">
              <span>Kinds of rhyme</span>
              <Pills label="Kinds of rhyme" options={TYPE_OPTIONS} isOn={(t) => prefs.types.includes(t)} onPick={toggleType} />
            </div>
          )}
          <div className="labelled">
            <span>How much of the word rhymes</span>
            <Pills label="How much of the word rhymes" options={LENGTH_OPTIONS} isOn={(l) => l === prefs.length} onPick={(l) => update({ length: l })} />
          </div>
          {practice === 'setup' && (
            <>
              <div className="labelled">
                <span>Before you rap</span>
                <Pills label="Before you rap" options={THINK_OPTIONS} isOn={(t) => t === prefs.think} onPick={(think) => update({ think })} />
              </div>
              <ShowToggles prefs={prefs} update={update} />
            </>
          )}
          <PlayersField players={prefs.players} onChange={(players) => update({ players })} />
          <Slider label={`Speed: ${bpm} BPM`} min={speeds[0]} max={speeds[1]} value={bpm} onChange={onBpm} />
        </div>
      ) : (
        <>
          <Pills label="Practice" options={PHONE_PRACTICES} isOn={(value) => value === practice} onPick={onPractice} />
          {practice === 'setup' ? (
            <PhoneSetup prefs={prefs} deck={deck} skipped={skipped} />
          ) : (
            <section className="phone-move" aria-label="Your turn">
              <FourBarWords practice="move" prefs={prefs} deck={deck} skipped={skipped} />
            </section>
          )}
        </>
      )}
      <PhonePlayerBar top={switcher}>
        {!showOptions && (
          <Button size="big" onClick={onNewWord}>
            New word
          </Button>
        )}
      </PhonePlayerBar>
    </>
  );
}

function PhoneSetup({ prefs, deck, skipped }: StageProps) {
  const { turn, phase } = useSetupTurn(prefs);
  const couplet = deck.at(turn.round + skipped);
  return (
    <section className="lines" aria-label="Your lines">
      <div className={`line ${phase === 'line1' ? 'is-now' : ''}`}>
        <span>Line 1: rhyme suggestions</span>
        <p className="suggestions">
          {couplet?.suggestions.map(({ word }) => (
            <Word key={word.id} word={word} prefs={prefs} brief />
          )) ?? 'No rhymes fit these options.'}
        </p>
      </div>
      <div className={`line ${phase === 'line2' ? 'is-now' : ''}`}>
        <span>Line 2: land on</span>
        {couplet && <Punchline word={couplet.punchline} prefs={prefs} />}
      </div>
      <p role="status" className={`phase ${phase === 'line1' || phase === 'line2' ? 'is-now' : ''}`}>
        {PHASE_TEXT[phase]}
      </p>
    </section>
  );
}

/** Whose turn it is, on its own so that the options do not redraw with the beat. */
function PlayerHeading({ practice, prefs }: { practice: Practice; prefs: FreestylePrefs }) {
  const bars = useBars();
  const { players, think } = prefs;
  const turn = practice === 'setup' ? setupTurn(bars, think, players.length) : fourBarTurn(bars, players.length);
  return <h2>{turnName(players[turn.player]!)}</h2>;
}

// ---------- laptop ----------

interface LaptopRapProps extends RapProps {
  customWords: RhymeWord[];
  onWords: (words: RhymeWord[]) => void;
  onToast: (message: string) => void;
}

function LaptopRap({ practice, onPractice, prefs, deck, skipped, update, toggleType, customWords, onWords, onNewWord, onToast }: LaptopRapProps) {
  const playing = useIsPlaying();
  const info = PRACTICE_INFO[practice];
  return (
    <>
      <Pills label="Practice" options={PRACTICE_OPTIONS} isOn={(value) => value === practice} onPick={onPractice} />
      {!playing && <p className="lead">{info.how}</p>}

      {practice === 'setup' ? (
        <SetupStage prefs={prefs} deck={deck} skipped={skipped} />
      ) : (
        <FourBarStage practice={practice} prefs={prefs} deck={deck} skipped={skipped} />
      )}

      <div className="row has-gaps">
        {practice === 'setup' && (
          <Pills label="Kinds of rhyme" options={TYPE_OPTIONS} isOn={(t) => prefs.types.includes(t)} onPick={toggleType} />
        )}
        <Pills label="How much of the word rhymes" options={LENGTH_OPTIONS} isOn={(l) => l === prefs.length} onPick={(l) => update({ length: l })} />
        <Button onClick={onNewWord}>New word</Button>
      </div>
      {practice === 'setup' && (
        <div className="row has-gaps">
          <Pills label="Before you rap" options={THINK_OPTIONS} isOn={(t) => t === prefs.think} onPick={(think) => update({ think })} />
          <ShowToggles prefs={prefs} update={update} />
        </div>
      )}
      <Tip from="Coach">{info.tip}</Tip>
      <StuckLine />
      <details className="panel">
        <summary>Players and words</summary>
        <PlayersField players={prefs.players} onChange={(players) => update({ players })} />
        <WordSettings prefs={prefs} words={customWords} onUpdate={update} onWords={onWords} onToast={onToast} />
      </details>
    </>
  );
}

function SetupStage({ prefs, deck, skipped }: StageProps) {
  const { turn, phase } = useSetupTurn(prefs);
  const couplet = deck.at(turn.round + skipped);
  const next = deck.at(turn.round + skipped + 1);
  const isRapping = phase === 'line1' || phase === 'line2';
  return (
    <section className="panel stage" aria-label="Your lines">
      <TurnRow turn={turn} players={prefs.players} />
      <div role="status" className={`phase ${isRapping ? 'is-now' : ''}`}>
        {PHASE_TEXT[phase]}
      </div>
      {couplet ? (
        <div className="lines">
          <div className={`line ${phase === 'line1' ? 'is-now' : ''}`}>
            <span>Line 1, the setup. Rhyme suggestions:</span>
            <SuggestionGroups couplet={couplet} prefs={prefs} />
          </div>
          <div className={`line ${phase === 'line2' ? 'is-now' : ''}`}>
            <span className="row is-spread">
              <span>Line 2, the punchline. Land on:</span>
              {next && (
                <span>
                  Next word: <b className="shout">{next.punchline.word}</b>
                </span>
              )}
            </span>
            <Punchline word={couplet.punchline} prefs={prefs} />
          </div>
        </div>
      ) : (
        <p>No words fit these options. Turn on another kind of rhyme, or choose a shorter length.</p>
      )}
      <Counts rhymeOn={3} label={phase === 'line1' ? 'setup' : phase === 'line2' ? 'punch' : 'rhyme'} />
      <Crowd on={phase === 'line2'} rhymeOn={3} rest="Friends shout after the punchline" />
    </section>
  );
}

function SuggestionGroups({ couplet, prefs }: { couplet: Couplet; prefs: FreestylePrefs }) {
  return (
    <dl className="rhyme-groups">
      {RHYME_TYPES.map((type) => {
        const words = couplet.suggestions.filter((s: Suggestion) => s.type === type);
        if (words.length === 0) return null;
        return (
          <div key={type}>
            <dt>
              {TYPE_INFO[type].name}, {TYPE_INFO[type].say}
            </dt>
            <dd>
              {words.map(({ word }) => (
                <Word key={word.id} word={word} prefs={prefs} />
              ))}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

type FourBarProps = StageProps & { practice: 'move' | 'hype' };

function FourBarStage(props: FourBarProps) {
  const turn = fourBarTurn(useBars(), props.prefs.players.length);
  return (
    <section className="panel stage" aria-label="Your turn">
      <TurnRow turn={turn} players={props.prefs.players} />
      <FourBarWords {...props} />
      <Crowd on rhymeOn={rhymeCount(props.practice, turn)} rest="Friends shout after the rhyme" />
    </section>
  );
}

/** Which count to rhyme on. It moves one place every turn in Move the rhyme. */
const rhymeCount = (practice: Practice, turn: Turn): number => (practice === 'move' ? 3 - (turn.round % 4) : 3);

function FourBarWords({ practice, prefs, deck, skipped }: FourBarProps) {
  const bars = useBars();
  const { players } = prefs;
  const turn = fourBarTurn(bars, players.length);
  const round = deck.fourBarsAt(turn.round + skipped);
  if (!round) return <p>No words fit these options. Choose a shorter length.</p>;
  const { words, more } = round;
  const about = players.length === 1 ? 'a friend' : mentionName(players[turn.nextPlayer]!);
  return (
    <>
      <div className="one-word">
        <span>{practice === 'hype' ? `About ${about}: ${HYPE_IDEAS[turn.round % HYPE_IDEAS.length]}` : 'Rhyme with'}</span>
        <BigWord>{words[bars % words.length]!.word}</BigWord>
        <p className="more-rhymes" aria-label="More words that rhyme">
          {more.map((w) => (
            <span key={w.id}>{w.word}</span>
          ))}
        </p>
        <span>
          Next: <b className="shout">{words[(bars + 1) % words.length]!.word}</b>
        </span>
      </div>
      <Counts rhymeOn={rhymeCount(practice, turn)} label="rhyme here" />
    </>
  );
}

function TurnRow({ turn, players }: { turn: Turn; players: string[] }) {
  const then = players.length > 1 ? `, then ${mentionName(players[turn.nextPlayer]!)}` : '';
  const { left } = turn;
  const text =
    left.kind === 'round'
      ? `Round ${left.number} of ${left.of}${left.number === left.of ? then : ''}`
      : left.count === 1
        ? `Last bar${then}`
        : `${left.count} bars left`;
  return (
    <div className="row is-spread">
      <h2>{turnName(players[turn.player]!)}</h2>
      <span className="lead">{text}</span>
    </div>
  );
}

/** The four counts of the bar, with the one to rhyme on marked. */
function Counts({ rhymeOn, label }: { rhymeOn: number; label: string }) {
  const count = useCount();
  return (
    <div className="counts" aria-label="The four counts of a bar">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className={`${i === rhymeOn ? 'is-rhyme' : ''} ${i === count ? 'is-now' : ''}`}>
          <b>{i + 1}</b>
          <span>{i === rhymeOn ? label : 'anything'}</span>
        </div>
      ))}
    </div>
  );
}

function Crowd({ on, rhymeOn, rest }: { on: boolean; rhymeOn: number; rest: string }) {
  const count = useCount();
  const shout = on && count === rhymeOn;
  return <div className={`crowd ${shout ? 'is-now' : ''}`}>{shout ? 'Everyone: OYE!' : rest}</div>;
}

function StuckLine() {
  const bars = useBars();
  return <p className="lead">Stuck? {STUCK_IDEAS[(Math.floor(bars / 4) + 1) % STUCK_IDEAS.length]}.</p>;
}

// ---------- words ----------

/** Friends' own words have no Hindi script, so nothing shows for them. */
const extras = (word: RhymeWord, { showHindi, showMeaning }: FreestylePrefs): string =>
  [showHindi && word.devanagari, showMeaning && word.meaning].filter(Boolean).join(', ');

function Word({ word, prefs, brief = false }: { word: RhymeWord; prefs: FreestylePrefs; brief?: boolean }) {
  const extra = brief ? '' : extras(word, prefs);
  return (
    <span className="word">
      <b className="shout">{word.word}</b>
      {extra && <small>{extra}</small>}
    </span>
  );
}

function Punchline({ word, prefs }: { word: RhymeWord; prefs: FreestylePrefs }) {
  const extra = extras(word, prefs);
  return (
    <>
      <BigWord>{word.word}</BigWord>
      {extra && <span className="meaning">{extra}</span>}
    </>
  );
}

function BigWord({ children }: { children: string }) {
  return <div className={`big-word shout ${children.length > 13 ? 'is-long' : ''}`}>{children}</div>;
}

// ---------- settings ----------

function ShowToggles({ prefs, update }: Pick<RapProps, 'prefs' | 'update'>) {
  return (
    <Pills
      label="Show with the word"
      options={[
        { value: 'showMeaning' as const, label: 'Meaning' },
        { value: 'showHindi' as const, label: 'Hindi script' },
      ]}
      isOn={(key) => prefs[key]}
      onPick={(key) => update({ [key]: !prefs[key] })}
    />
  );
}

function PlayersField({ players, onChange }: { players: string[]; onChange: (players: string[]) => void }) {
  const [text, setText] = useState(players.join(', '));
  return (
    <label className="field">
      Who is rapping, in order
      <input
        type="text"
        value={text}
        placeholder="You, Kabir, Priya"
        onChange={(e) => {
          setText(e.target.value);
          const names = e.target.value.split(',').map((n) => n.trim().slice(0, 24)).filter(Boolean).slice(0, 8);
          onChange(names.length > 0 ? names : ['You']);
        }}
      />
    </label>
  );
}

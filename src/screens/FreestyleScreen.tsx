import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { alternateLanguages, type Couplet, type Suggestion } from '../domain/hinglish/couplets.ts';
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
} from '../state/storage.ts';
import { Button, Pills, Slider, Tip } from '../ui/controls.tsx';
import { PhonePlayerBar } from '../ui/PlayerBar.tsx';

const TYPE_INFO: Record<RhymeType, { name: string; say: string }> = {
  full: { name: 'Full', say: 'same ending' },
  slant: { name: 'Slant', say: 'same vowels' },
  half: { name: 'Half', say: 'loose match' },
};
const TYPE_OPTIONS = RHYME_TYPES.map((value) => ({ value, label: TYPE_INFO[value].name }));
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
  /** Changes the beat without leaving the screen. */
  switcher: ReactNode;
  bpm: number;
  onBpm: (bpm: number) => void;
  onToast: (message: string) => void;
}

export function FreestyleScreen({ isPhone, switcher, bpm, onBpm, onToast }: FreestyleScreenProps) {
  const [prefs, setPrefs] = useState<FreestylePrefs>(loadFreestylePrefs);
  const [customWords, setCustomWords] = useState<RhymeWord[]>(loadCustomWords);
  const [skipped, setSkipped] = useState(0);
  useEffect(() => void saveFreestylePrefs(prefs), [prefs]);

  const update = (patch: Partial<FreestylePrefs>): void => setPrefs((before) => ({ ...before, ...patch }));
  const changeWords = (words: RhymeWord[]): void => {
    setCustomWords(words);
    if (!saveCustomWords(words)) onToast('Your words work now, but the browser will not remember them.');
  };

  const practice = isPhone ? 'setup' : prefs.practice;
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

  const shared = { prefs, deck, skipped, update, toggleType };
  return isPhone ? (
    <PhoneRap {...shared} switcher={switcher} bpm={bpm} onBpm={onBpm} onNewWord={newWord} />
  ) : (
    <LaptopRap {...shared} switcher={switcher} practice={practice} customWords={customWords} onWords={changeWords} onNewWord={newWord} onToast={onToast} />
  );
}

interface RapProps {
  prefs: FreestylePrefs;
  deck: RoundDeck;
  /** Words skipped with New word. */
  skipped: number;
  update: (patch: Partial<FreestylePrefs>) => void;
  toggleType: (type: RhymeType) => void;
  onNewWord: () => void;
}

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
  onBpm: (bpm: number) => void;
}

function PhoneRap({ prefs, deck, skipped, update, toggleType, switcher, bpm, onBpm, onNewWord }: PhoneRapProps) {
  const [showOptions, setShowOptions] = useState(false);
  const { turn, phase } = useSetupTurn(prefs);
  const couplet = deck.at(turn.round + skipped);

  return (
    <>
      <div className="row is-spread">
        <h2>{turnName(prefs.players[turn.player]!)}</h2>
        <Button look="quiet" onClick={() => setShowOptions(!showOptions)}>
          {showOptions ? 'Done' : 'Options'}
        </Button>
      </div>
      {showOptions ? (
        <div className="stack is-roomy">
          <div className="labelled">
            <span>Kinds of rhyme</span>
            <Pills label="Kinds of rhyme" options={TYPE_OPTIONS} isOn={(t) => prefs.types.includes(t)} onPick={toggleType} />
          </div>
          <div className="labelled">
            <span>How much of the word rhymes</span>
            <Pills label="How much of the word rhymes" options={LENGTH_OPTIONS} isOn={(l) => l === prefs.length} onPick={(l) => update({ length: l })} />
          </div>
          <div className="labelled">
            <span>Before you rap</span>
            <Pills label="Before you rap" options={THINK_OPTIONS} isOn={(t) => t === prefs.think} onPick={(think) => update({ think })} />
          </div>
          <ShowToggles prefs={prefs} update={update} />
          <PlayersField players={prefs.players} onChange={(players) => update({ players })} />
          <Slider label={`Speed: ${bpm} BPM`} min={60} max={100} value={bpm} onChange={onBpm} />
        </div>
      ) : (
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
      )}
      <PhonePlayerBar name={switcher}>
        {!showOptions && (
          <Button size="big" onClick={onNewWord}>
            New word
          </Button>
        )}
      </PhonePlayerBar>
    </>
  );
}

// ---------- laptop ----------

interface LaptopRapProps extends RapProps {
  switcher: ReactNode;
  practice: FreestylePrefs['practice'];
  customWords: RhymeWord[];
  onWords: (words: RhymeWord[]) => void;
  onToast: (message: string) => void;
}

function LaptopRap({ switcher, practice, prefs, deck, skipped, update, toggleType, customWords, onWords, onNewWord, onToast }: LaptopRapProps) {
  const playing = useIsPlaying();
  const info = PRACTICE_INFO[practice];
  return (
    <>
      <div className="row is-spread">
        <Pills
          label="Practice"
          options={PRACTICES.map((value) => ({ value, label: PRACTICE_INFO[value].name }))}
          isOn={(value) => value === practice}
          onPick={(value) => update({ practice: value })}
        />
        {switcher}
      </div>
      {!playing && <p className="lead">{info.how}</p>}
      {practice === 'words' && <ThreeWordInputs words={prefs.threeWords} onChange={(threeWords) => update({ threeWords })} />}

      {practice === 'setup' ? (
        <SetupStage prefs={prefs} deck={deck} skipped={skipped} />
      ) : (
        <FourBarStage practice={practice} prefs={prefs} deck={deck} skipped={skipped} />
      )}

      {practice !== 'words' && (
        <div className="row has-gaps">
          {practice === 'setup' && (
            <Pills label="Kinds of rhyme" options={TYPE_OPTIONS} isOn={(t) => prefs.types.includes(t)} onPick={toggleType} />
          )}
          <Pills label="How much of the word rhymes" options={LENGTH_OPTIONS} isOn={(l) => l === prefs.length} onPick={(l) => update({ length: l })} />
          <Button onClick={onNewWord}>New word</Button>
        </div>
      )}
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

function SetupStage({ prefs, deck, skipped }: Pick<RapProps, 'prefs' | 'deck' | 'skipped'>) {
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

function FourBarStage({ practice, prefs, deck, skipped }: Pick<RapProps, 'prefs' | 'deck' | 'skipped'> & { practice: 'move' | 'words' | 'hype' }) {
  const bars = useBars();
  const turn = fourBarTurn(bars, prefs.players.length);
  const couplet = deck.at(turn.round + skipped);
  const isWords = practice === 'words';
  const words = isWords
    ? prefs.threeWords.map((w) => w.trim() || 'any word')
    : couplet
      ? alternateLanguages(couplet, 4).map((w) => w.word)
      : ['any word'];
  const rhymeOn = practice === 'move' ? 3 - (turn.round % 4) : 3;
  const about = prefs.players[turn.nextPlayer]!;
  const heading = isWords
    ? 'Use this word'
    : practice === 'hype'
      ? `About ${prefs.players.length === 1 ? 'a friend' : mentionName(about)}: ${HYPE_IDEAS[turn.round % HYPE_IDEAS.length]}`
      : 'Rhyme with';
  return (
    <section className="panel stage" aria-label="Your turn">
      <TurnRow turn={turn} players={prefs.players} />
      <div className="one-word">
        <span>{heading}</span>
        <BigWord>{words[bars % words.length]!}</BigWord>
        <span>
          Next: <b className="shout">{words[(bars + 1) % words.length]}</b>
        </span>
      </div>
      <Counts rhymeOn={isWords ? null : rhymeOn} label="rhyme here" />
      {!isWords && <Crowd on rhymeOn={rhymeOn} rest="Friends shout after the rhyme" />}
    </section>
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
function Counts({ rhymeOn, label }: { rhymeOn: number | null; label: string }) {
  const count = useCount();
  return (
    <div className="counts" aria-label="The four counts of a bar">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className={`${i === rhymeOn ? 'is-rhyme' : ''} ${i === count ? 'is-now' : ''}`}>
          <b>{i + 1}</b>
          <span>{i === rhymeOn ? label : rhymeOn === null ? 'talk' : 'anything'}</span>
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

function ThreeWordInputs({ words, onChange }: { words: string[]; onChange: (words: string[]) => void }) {
  return (
    <div className="three-words">
      {words.map((word, i) => (
        <label key={i} className="field">
          Word {i + 1}
          <input type="text" maxLength={16} value={word} onChange={(e) => onChange(words.map((w, j) => (j === i ? e.target.value : w)))} />
        </label>
      ))}
    </div>
  );
}

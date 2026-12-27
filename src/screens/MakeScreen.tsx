import { useEffect, useState } from 'react';
import {
  BASS_MOVES,
  FEELS,
  isPadStage,
  isStageDone,
  MOODS,
  PAD_IDEAS,
  PAD_LANES,
  PHRASES,
  STAGES,
  targetPads,
  TUNE_VOICES,
  type Draft,
  type PadLane,
} from '../music/tutorial.ts';
import { keyOf, noteName } from '../music/theory.ts';
import { useIsPlaying, usePlayer, useStep } from '../state/hooks.ts';
import { Button, Choice, Slider, Tip } from '../ui/controls.tsx';

const LAYERS: Record<PadLane, { name: string; word: string }> = {
  kick: { name: 'Boom', word: 'boom' },
  snare: { name: 'Bap', word: 'bap' },
  hat: { name: 'Tick', word: 'tick' },
};
const PADS = [0, 1, 2, 3, 4, 5, 6, 7];

interface MakeScreenProps {
  isPhone: boolean;
  draft: Draft;
  onChange: (draft: Draft) => void;
  onCancel: () => void;
  onSave: (then: 'home' | 'studio') => void;
}

export function MakeScreen({ isPhone, draft, onChange, onCancel, onSave }: MakeScreenProps) {
  const player = usePlayer();
  const [nudge, setNudge] = useState('');
  const stage = STAGES[draft.stage]!;
  const done = isStageDone(draft);
  useEffect(() => setNudge(''), [draft]);

  const update = (patch: Partial<Draft>): void => onChange({ ...draft, ...patch });
  /** For choices that are best judged by ear. */
  const updateAndPlay = (patch: Partial<Draft>): void => {
    update(patch);
    void player.play();
  };

  const next = (): void => {
    if (stage.id === 'finish') onSave('home');
    else if (done) update({ stage: draft.stage + 1 });
    else setNudge(isPadStage(stage.id) ? 'Tap the ringed pads first, or press Show me.' : 'Pick one first.');
  };

  return (
    <>
      <nav aria-label="Steps" className="steps">
        {STAGES.map(({ id, tab }, i) => (
          <button
            key={id}
            type="button"
            className={i < draft.stage ? 'is-past' : undefined}
            aria-current={i === draft.stage ? 'step' : undefined}
            disabled={i > draft.stage}
            onClick={() => update({ stage: i })}
          >
            {tab}
          </button>
        ))}
      </nav>

      <div>
        <h1>{stage.title}</h1>
        <p className="lead">{stage.text}</p>
      </div>

      {stage.id === 'feel' && (
        <div className="cards">
          {FEELS.map((feel, i) => (
            <Choice
              key={feel.name}
              name={feel.name}
              say={feel.say}
              detail={`${feel.bpm} BPM`}
              selected={draft.feel === i}
              onPick={() => update({ feel: i, bpm: feel.bpm, swing: feel.swing })}
            />
          ))}
        </div>
      )}
      {isPadStage(stage.id) && <PadStage key={stage.id} lane={stage.id} draft={draft} onChange={onChange} />}
      {stage.id === 'chords' && (
        <div className="cards">
          {MOODS.map((mood, i) => {
            const key = keyOf({ root: mood.root, mode: mood.mode, shift: 0, loop: null, bpm: draft.bpm });
            const chords = mood.chords.map((c) => noteName(c.root, key.usesFlats) + c.kind).join('  ');
            return (
              <Choice
                key={mood.name}
                name={mood.name}
                say={mood.say}
                detail={`${key.name}: ${chords}`}
                selected={draft.mood === i}
                onPick={() => updateAndPlay({ mood: i })}
              />
            );
          })}
        </div>
      )}
      {stage.id === 'bass' && (
        <div className="cards">
          {BASS_MOVES.map((move, i) => (
            <Choice
              key={move.name}
              name={move.name}
              say={move.say}
              selected={draft.bassMove === i}
              onPick={() => updateAndPlay({ bassMove: i })}
            />
          ))}
        </div>
      )}
      {stage.id === 'tune' && (
        <>
          <div className="cards is-narrow">
            {TUNE_VOICES.map((voice, i) => (
              <Choice
                key={voice.name}
                name={voice.name}
                say={voice.say}
                selected={draft.voice === i}
                onPick={() => updateAndPlay({ voice: i })}
              />
            ))}
          </div>
          <div className="row">
            <span className="grow">Tune: {PHRASES[draft.phrase]!.name}</span>
            <Button
              onClick={() =>
                updateAndPlay({
                  phrase: (draft.phrase + 1) % PHRASES.length,
                  voice: draft.voice === null || !TUNE_VOICES[draft.voice]!.instrument ? 0 : draft.voice,
                })
              }
            >
              Another idea
            </Button>
          </div>
        </>
      )}
      {stage.id === 'finish' && <FinishStage isPhone={isPhone} draft={draft} onUpdate={update} onSave={onSave} />}

      {!isPhone && <SoFar draft={draft} />}
      {!isPhone && <Tip from="Producer">{stage.tip}</Tip>}

      <div className="row step-buttons">
        <Button onClick={() => (draft.stage > 0 ? update({ stage: draft.stage - 1 }) : onCancel())}>
          {draft.stage > 0 ? 'Back' : 'Cancel'}
        </Button>
        <span role="status" className="grow nudge">
          {nudge}
        </span>
        {stage.id !== 'finish' && (
          <Button look={done ? 'primary' : 'plain'} onClick={next}>
            Next
          </Button>
        )}
      </div>
    </>
  );
}

function PadStage({ lane, draft, onChange }: { lane: PadLane; draft: Draft; onChange: (draft: Draft) => void }) {
  const player = usePlayer();
  const playing = useIsPlaying();
  const step = useStep();
  const placed = draft.pads[lane];
  const target = targetPads(draft, lane);
  const done = isStageDone(draft);
  const idea = draft.idea[lane];

  const setPads = (pads: number[], ideaShown = idea): void =>
    onChange({ ...draft, pads: { ...draft.pads, [lane]: pads }, idea: { ...draft.idea, [lane]: ideaShown } });

  const tap = (pad: number): void => {
    if (placed.includes(pad)) {
      setPads(placed.filter((p) => p !== pad));
      return;
    }
    setPads([...placed, pad]);
    if (!playing) void player.tapDrum(FEELS[draft.feel]!.kit, lane);
  };

  const praise = !done
    ? `${target.filter((pad) => placed.includes(pad)).length} of ${target.length} pads placed`
    : idea !== null
      ? `Nice. ${PAD_IDEAS[lane][idea]!.say}.`
      : playing
        ? 'That is it. Nod along.'
        : 'That is it. Press Play and nod along.';

  return (
    <>
      <div className={`pads lane-${lane}`}>
        {PADS.map((pad) => {
          const on = placed.includes(pad);
          const count = pad % 2 === 0 ? String(pad / 2 + 1) : 'and';
          return (
            <button
              key={pad}
              type="button"
              className={[
                target.includes(pad) && !on ? 'is-wanted' : '',
                playing && Math.floor(step / 2) === pad ? 'is-now' : '',
              ].join(' ')}
              aria-pressed={on}
              aria-label={`${LAYERS[lane].word} on ${pad % 2 === 0 ? count : `the and after ${(pad + 1) / 2}`}`}
              onClick={() => tap(pad)}
            >
              <b>{count}</b>
              <span>{on ? LAYERS[lane].word : ''}</span>
            </button>
          );
        })}
      </div>
      <div className="row">
        <span role="status" className="grow">
          {praise}
        </span>
        <Button
          onClick={() => {
            setPads([...target]);
            void player.play();
          }}
        >
          Show me
        </Button>
        <Button
          onClick={() => {
            const nextIdea = idea === null ? 0 : (idea + 1) % PAD_IDEAS[lane].length;
            setPads([...PAD_IDEAS[lane][nextIdea]!.pads], nextIdea);
            void player.play();
          }}
        >
          Another idea
        </Button>
      </div>
    </>
  );
}

interface FinishStageProps {
  isPhone: boolean;
  draft: Draft;
  onUpdate: (patch: Partial<Draft>) => void;
  onSave: (then: 'home' | 'studio') => void;
}

function FinishStage({ isPhone, draft, onUpdate, onSave }: FinishStageProps) {
  const feel = draft.swing < 53 ? 'Straight' : draft.swing < 60 ? 'Relaxed' : 'Very lazy';
  return (
    <>
      {!isPhone && (
        <div className="cards">
          <Slider label={`Speed: ${draft.bpm} BPM`} min={60} max={100} value={draft.bpm} onChange={(bpm) => onUpdate({ bpm })} />
          <Slider label={`Drums: ${feel}, ${draft.swing}`} min={50} max={66} value={draft.swing} onChange={(swing) => onUpdate({ swing })} />
        </div>
      )}
      <label className="field">
        Name
        <input type="text" maxLength={40} value={draft.name} onChange={(e) => onUpdate({ name: e.target.value })} />
      </label>
      <div className="row">
        <Button look="primary" onClick={() => onSave('home')}>
          Save my beat
        </Button>
        {!isPhone && (
          <>
            <Button onClick={() => onSave('studio')}>Save and open in the studio</Button>
            <Button aria-pressed={draft.vinyl} onClick={() => onUpdate({ vinyl: !draft.vinyl })}>
              Vinyl crackle {draft.vinyl ? 'on' : 'off'}
            </Button>
          </>
        )}
      </div>
    </>
  );
}

/** The drum layers placed in earlier steps. */
function SoFar({ draft }: { draft: Draft }) {
  const here = STAGES[draft.stage]!.id;
  const others = PAD_LANES.filter((lane) => lane !== here && draft.pads[lane].length > 0);
  if (here === 'feel' || others.length === 0) return null;
  return (
    <div className="so-far" aria-label="Your beat so far">
      <span>Your beat so far</span>
      {others.map((lane) => (
        <div key={lane} className={`lane-${lane}`}>
          <span>{LAYERS[lane].name}</span>
          {PADS.map((pad) => (
            <i key={pad} className={draft.pads[lane].includes(pad) ? 'is-on' : undefined} />
          ))}
        </div>
      ))}
    </div>
  );
}

import { LOOP_ARTIST, LOOPS } from '../music/loops.ts';

/** The CC BY recordings need this shown wherever the app is shared. */
export function SoundCredits() {
  return (
    <details className="credits">
      <summary>Sound credits</summary>
      <p>
        Beats by {LOOP_ARTIST}:{' '}
        {Object.values(LOOPS).map(({ title, page }, i) => (
          <span key={title}>
            {i > 0 && ', '}
            <a href={page} target="_blank" rel="noreferrer">
              {title}
            </a>
          </span>
        ))}
        . All are{' '}
        <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
          CC BY 4.0
        </a>
        , cut into loops for this app.
      </p>
      <p>
        Piano: Salamander Grand Piano by Alexander Holm. Guitar, flute, saxophone, harmonium and bass: tonejs-instruments. Both are{' '}
        <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">
          CC BY 3.0
        </a>
        , edited for this app. Other instruments: GeneralUser GS by S. Christian Collins. Some drums: @fluid-music/tr-808.
      </p>
    </details>
  );
}

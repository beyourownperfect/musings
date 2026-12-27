import type { GuitarShape } from '../music/theory.ts';

const X = (string: number): number => 14 + string * 14;
const Y = (row: number): number => 18 + row * 16;

/** A chord box, drawn the way guitar books draw them: low E on the left. */
export function GuitarChart({ shape }: { shape: GuitarShape }) {
  const fretted = shape.filter((f): f is number => f !== null && f > 0);
  const base = Math.max(...fretted) > 4 ? Math.min(...fretted) : 1;
  return (
    <svg className="chart" viewBox="-4 0 100 88" aria-hidden="true">
      {shape.map((_, string) => (
        <path key={`s${string}`} d={`M${X(string)} ${Y(0)}V${Y(4)}`} className="chart-line" />
      ))}
      {[0, 1, 2, 3, 4].map((row) => (
        <path key={`f${row}`} d={`M${X(0)} ${Y(row)}H${X(5)}`} className={row === 0 && base === 1 ? 'chart-nut' : 'chart-line'} />
      ))}
      {shape.map((fret, string) =>
        fret ? (
          <circle key={string} cx={X(string)} cy={Y(fret - base) + 8} r="6.4" />
        ) : (
          <text key={string} x={X(string)} y="12" fontSize="12">
            {fret === null ? 'x' : 'o'}
          </text>
        )
      )}
      {base > 1 && (
        <text x="3" y="30" fontSize="11">
          {base}
        </text>
      )}
    </svg>
  );
}

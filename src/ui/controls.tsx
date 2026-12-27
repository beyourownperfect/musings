import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  look?: 'plain' | 'primary' | 'quiet';
  size?: 'normal' | 'small' | 'big';
};

export function Button({ look = 'plain', size = 'normal', className = '', ...props }: ButtonProps) {
  return <button type="button" className={`button is-${look} is-${size} ${className}`} {...props} />;
}

interface PillsProps<T> {
  label: string;
  options: ReadonlyArray<{ value: T; label: string }>;
  isOn: (value: T) => boolean;
  onPick: (value: T) => void;
}

export function Pills<T extends string | number | boolean>({ label, options, isOn, onPick }: PillsProps<T>) {
  return (
    <div role="group" aria-label={label} className="pills">
      {options.map((option) => (
        <button
          key={String(option.value)}
          type="button"
          className="pill"
          aria-pressed={isOn(option.value)}
          onClick={() => onPick(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

interface ChoiceProps {
  name: string;
  say: string;
  detail?: string;
  selected: boolean;
  onPick: () => void;
}

export function Choice({ name, say, detail, selected, onPick }: ChoiceProps) {
  return (
    <button type="button" className="choice" aria-pressed={selected} onClick={onPick}>
      <span className="choice-name">{name}</span>
      <span className="choice-say">{say}</span>
      {detail && <span className="choice-detail">{detail}</span>}
    </button>
  );
}

interface SliderProps {
  label: ReactNode;
  min: number;
  max: number;
  value: number;
  onChange: (value: number) => void;
}

export function Slider({ label, min, max, value, onChange }: SliderProps) {
  return (
    <label className="slider">
      <span>{label}</span>
      <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

export function Tip({ from, children }: { from: string; children: ReactNode }) {
  return (
    <p className="tip">
      <b>{from}:</b> {children}
    </p>
  );
}

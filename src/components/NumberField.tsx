import { useEffect, useState } from 'react';

interface NumberFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  disabled?: boolean;
  onChange: (value: number) => void;
}

/** Exact entry beside a slider. Keeps partial text like "-" or "-0." while typing. */
export function NumberField({ label, value, min, max, disabled, onChange }: NumberFieldProps) {
  const [text, setText] = useState(String(value));

  useEffect(() => {
    setText((t) => (parseFloat(t) === value ? t : String(value)));
  }, [value]);

  return (
    <input
      aria-label={`${label}, exact value`}
      inputMode="decimal"
      autoComplete="off"
      value={text}
      disabled={disabled}
      onChange={(e) => {
        setText(e.target.value);
        const next = Number(e.target.value.replace('−', '-'));
        if (e.target.value.trim() !== '' && next >= min && next <= max) onChange(next);
      }}
      onBlur={() => setText(String(value))}
      className="w-20 px-2 py-1 text-right text-xs font-mono font-semibold tabular-nums rounded-md border border-slate-300 bg-white text-slate-900 disabled:bg-slate-50 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-600/40"
    />
  );
}

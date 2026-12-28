import { useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Minus, Plus, RotateCcw } from 'lucide-react';
import { VENN, powerText, placeDecimal } from '../math/numbers';
import type { Answer, Play } from '../math/numbers';

type PlayOf<T extends Play['type']> = Extract<Play, { type: T }>;
type AnswerOf<T extends Answer['type']> = Extract<Answer, { type: T }>;

interface PlayProps<T extends Play['type']> {
  play: PlayOf<T>;
  answer: AnswerOf<T>;
  solved: boolean;
  onChange: (next: Answer) => void;
}

const INPUT =
  'px-3 py-2 text-lg font-mono tabular-nums rounded-md border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600/40 disabled:bg-slate-50';
const ICON_BUTTON =
  'inline-flex items-center justify-center w-11 h-11 rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-default';

/** Picks the interactive board for a question */
export function NumberPlay({ play, answer, solved, onChange }: { play: Play; answer: Answer; solved: boolean; onChange: (next: Answer) => void }) {
  const shared = { solved, onChange };
  if (play.type === 'dial' && answer.type === 'dial') return <DialBoard play={play} answer={answer} {...shared} />;
  if (play.type === 'decimal' && answer.type === 'decimal') return <DecimalBoard play={play} answer={answer} {...shared} />;
  if (play.type === 'pairs' && answer.type === 'pairs') return <PairsBoard play={play} answer={answer} {...shared} />;
  if (play.type === 'surd' && answer.type === 'surd') return <SurdBoard play={play} answer={answer} {...shared} />;
  if (play.type === 'number' && answer.type === 'number') return <NumberBoard play={play} answer={answer} {...shared} />;
  if (play.type === 'share' && answer.type === 'share') return <ShareBoard play={play} answer={answer} {...shared} />;
  if (play.type === 'venn' && answer.type === 'venn') return <VennBoard play={play} answer={answer} {...shared} />;
  return null;
}

function Stepper({ value, label, disabled, onStep }: { value: ReactNode; label: string; disabled: boolean; onStep: (by: number) => void }) {
  return (
    <div className="flex items-center gap-2" role="group" aria-label={label}>
      <button type="button" className={ICON_BUTTON} disabled={disabled} onClick={() => onStep(-1)} aria-label={`Lower ${label}`}>
        <Minus className="w-4 h-4" />
      </button>
      <output className="w-12 text-center text-2xl font-mono font-semibold tabular-nums text-violet-800">{value}</output>
      <button type="button" className={ICON_BUTTON} disabled={disabled} onClick={() => onStep(1)} aria-label={`Raise ${label}`}>
        <Plus className="w-4 h-4" />
      </button>
    </div>
  );
}

// ---------- Power Forge and Log Ladder ----------

function DialBoard({ play, answer, solved, onChange }: PlayProps<'dial'>) {
  const n = solved ? play.answer : answer.n;
  const step = (by: number) => onChange({ type: 'dial', n: Math.max(-20, Math.min(20, (answer.n ?? 0) + by)) });
  const showValue = solved || play.showValue;

  return (
    <div className="space-y-6">
      {play.tiles && <FactorTiles base={play.base} top={play.tiles.top} bottom={play.tiles.bottom} solved={solved} />}
      <div className="flex flex-wrap items-center justify-center gap-6">
        <div className="font-mono font-semibold text-slate-900 text-5xl leading-none pt-4" aria-hidden="true">
          {play.base}
          <sup className="text-2xl text-violet-800">{n ?? '?'}</sup>
        </div>
        <Stepper value={n ?? '?'} label="power" disabled={solved} onStep={step} />
      </div>
      {play.ladder && <Ladder base={play.base} n={n} showValue={Boolean(showValue)} />}
    </div>
  );
}

function FactorTiles({ base, top, bottom, solved }: { base: number; top: number[]; bottom: number; solved: boolean }) {
  const tile = (key: string, cancelled: boolean, tone: string) => (
    <span
      key={key}
      className={`inline-flex items-center justify-center w-9 h-9 rounded-md border font-mono font-semibold ${
        cancelled ? 'border-dashed border-slate-300 text-slate-400 line-through' : tone
      }`}
    >
      {base}
    </span>
  );
  const tones = ['bg-violet-100 border-violet-300 text-violet-900', 'bg-sky-100 border-sky-300 text-sky-900'];
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex flex-wrap justify-center gap-x-5 gap-y-2">
        {top.map((count, group) => (
          <div key={group} className="flex flex-wrap gap-1.5">
            {Array.from({ length: count }, (_, i) => tile(`${group}-${i}`, solved && i < bottom, tones[group]))}
          </div>
        ))}
      </div>
      {bottom > 0 && (
        <>
          <div className="h-0.5 w-full max-w-sm bg-slate-700" />
          <div className="flex gap-1.5">{Array.from({ length: bottom }, (_, i) => tile(`b-${i}`, solved, tones[1]))}</div>
        </>
      )}
    </div>
  );
}

function Ladder({ base, n, showValue }: { base: number; n: number | null; showValue: boolean }) {
  // Keep the current rung in view
  const low = Math.min(-3, (n ?? 0) - 1);
  const high = Math.max(5, (n ?? 0) + 1);
  const rungs = Array.from({ length: high - low + 1 }, (_, i) => high - i);
  return (
    <ol className="max-w-xs mx-auto border-x-4 border-amber-700/70 px-2 py-1 space-y-1" aria-label="Ladder of powers">
      {rungs.map((r) => (
        <li
          key={r}
          aria-current={r === n ? 'step' : undefined}
          className={`flex items-center justify-between rounded px-3 py-1 text-sm font-mono ${
            r === n ? 'bg-violet-700 text-white font-semibold' : r === 0 ? 'bg-slate-200 text-slate-700' : 'bg-slate-100 text-slate-500'
          }`}
        >
          <span>{base}<sup>{r}</sup></span>
          {r === n && showValue && <span>= {powerText(base, r)}</span>}
        </li>
      ))}
    </ol>
  );
}

// ---------- Decimal Hopper ----------

function DecimalBoard({ play, answer, solved, onChange }: PlayProps<'decimal'>) {
  const point = solved ? 1 : answer.point;
  const power = solved ? play.givenPower + play.startPoint - 1 : answer.power;
  const hop = (by: number) => onChange({ ...answer, point: Math.max(-8, Math.min(10, answer.point + by)) });
  const hops = Math.abs(point - play.startPoint);

  return (
    <div className="space-y-6 text-center">
      <div className="text-3xl sm:text-4xl font-mono font-semibold tabular-nums text-slate-900 break-all">
        {placeDecimal(play.digits, point)}
        <span className="text-slate-500"> × 10</span>
        <sup className="text-xl text-violet-800">{power}</sup>
      </div>
      <div className="flex flex-wrap items-start justify-center gap-x-10 gap-y-5">
        <div>
          <div className="text-xs font-medium text-slate-600 mb-2">Decimal point</div>
          <div className="flex items-center justify-center gap-2">
            <button type="button" className={ICON_BUTTON} disabled={solved} onClick={() => hop(-1)} aria-label="Move point left">
              <ArrowLeft className="w-4 h-4" />
            </button>
            <span className="w-20 text-sm tabular-nums text-slate-600">{hops} {hops === 1 ? 'hop' : 'hops'}</span>
            <button type="button" className={ICON_BUTTON} disabled={solved} onClick={() => hop(1)} aria-label="Move point right">
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div>
          <div className="text-xs font-medium text-slate-600 mb-2">Power of ten</div>
          <Stepper value={power} label="power of ten" disabled={solved} onStep={(by) => onChange({ ...answer, power: Math.max(-20, Math.min(20, answer.power + by)) })} />
        </div>
      </div>
    </div>
  );
}

// ---------- Root Breaker ----------

function PairsBoard({ play, answer, solved, onChange }: PlayProps<'pairs'>) {
  const [selected, setSelected] = useState<number | null>(null);

  const tap = (i: number) => {
    if (selected === null) return setSelected(i);
    setSelected(null);
    if (selected === i) return;
    if (answer.inside[selected] !== answer.inside[i]) return setSelected(i);
    onChange({
      type: 'pairs',
      outside: answer.outside * answer.inside[i],
      inside: answer.inside.filter((_, j) => j !== i && j !== selected),
    });
  };

  return (
    <div className="space-y-5 text-center">
      <div className="flex items-center justify-center gap-2">
        <span className="min-w-14 text-4xl font-mono font-semibold text-emerald-800" aria-label={`Outside the root: ${answer.outside}`}>
          {answer.outside}
        </span>
        <span className="text-5xl text-slate-700" aria-hidden="true">√</span>
        <div className="flex flex-wrap items-center gap-2 border-t-2 border-slate-700 pt-3 px-2 min-h-16 min-w-20">
          {answer.inside.length === 0 && <span className="text-2xl font-mono text-slate-500">1</span>}
          {answer.inside.map((p, i) => (
            <button
              key={i}
              type="button"
              disabled={solved}
              aria-pressed={selected === i}
              aria-label={`Factor ${p}`}
              onClick={() => tap(i)}
              className={`w-12 h-12 rounded-lg border-2 text-xl font-mono font-semibold transition-colors cursor-pointer disabled:cursor-default ${
                selected === i ? 'bg-violet-700 border-violet-700 text-white' : 'bg-violet-50 border-violet-300 text-violet-900 hover:bg-violet-100'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>
      {!solved && answer.inside.length < play.primes.length && (
        <button
          type="button"
          onClick={() => {
            setSelected(null);
            onChange({ type: 'pairs', outside: 1, inside: play.primes });
          }}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Start this one again
        </button>
      )}
    </div>
  );
}

function SurdBoard({ play, answer, solved, onChange }: PlayProps<'surd'>) {
  return (
    <div className="flex items-center justify-center gap-2">
      <input
        aria-label="Number outside the root"
        inputMode="numeric"
        autoComplete="off"
        autoFocus
        disabled={solved}
        value={solved ? play.a : answer.a}
        onChange={(e) => onChange({ ...answer, a: e.target.value })}
        className={`${INPUT} w-20 text-center`}
      />
      <span className="text-4xl text-slate-700" aria-hidden="true">√</span>
      <input
        aria-label="Number under the root"
        inputMode="numeric"
        autoComplete="off"
        disabled={solved}
        value={solved ? play.b : answer.b}
        onChange={(e) => onChange({ ...answer, b: e.target.value })}
        className={`${INPUT} w-20 text-center`}
      />
    </div>
  );
}

// ---------- Vault Growth and solve-for-x ----------

function NumberBoard({ play, answer, solved, onChange }: PlayProps<'number'>) {
  const { balances } = play;
  const max = balances ? Math.max(...balances) : 0;
  return (
    <div className="space-y-6">
      {balances && (
        <div className="flex items-end justify-center gap-3 h-48 border-b border-slate-300" aria-hidden="true">
          {balances.map((b, i) => {
            const known = i === 0 || solved;
            return (
              <div key={i} className="flex-1 max-w-20 h-full flex flex-col justify-end items-center gap-1">
                <span className="text-xs font-mono tabular-nums text-slate-700">{known ? `$${Math.round(b)}` : '?'}</span>
                <div
                  className={`w-full rounded-t-md transition-[height] duration-700 ${known ? 'bg-amber-500' : 'bg-slate-100 border border-dashed border-slate-300'}`}
                  style={{ height: `${known ? (b / max) * 75 : 30}%`, transitionDelay: `${i * 120}ms` }}
                />
                <span className="text-xs text-slate-500">{i === 0 ? 'Start' : balances.length === 2 ? 'After' : `Year ${i}`}</span>
              </div>
            );
          })}
        </div>
      )}
      <label className="flex items-center justify-center gap-2 text-lg text-slate-700">
        <span>{play.prefix ?? 'x ='}</span>
        <input
          aria-label="Your answer"
          inputMode="decimal"
          autoComplete="off"
          autoFocus
          disabled={solved}
          value={solved ? (play.prefix ? play.answer.toFixed(2) : play.answer) : answer.text}
          onChange={(e) => onChange({ type: 'number', text: e.target.value })}
          className={`${INPUT} w-40`}
        />
      </label>
    </div>
  );
}

// ---------- Treasure Split ----------

const SHARE_COLORS = ['bg-amber-500', 'bg-sky-600', 'bg-violet-600'];

function ShareBoard({ play, answer, solved, onChange }: PlayProps<'share'>) {
  const texts = solved ? play.amounts.map(String) : answer.texts;
  const values = texts.map((t) => Math.max(0, parseFloat(t) || 0));
  const sum = values.reduce((t, v) => t + v, 0);
  const scale = Math.max(sum, play.total ?? 0, 1);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex h-12 rounded-lg overflow-hidden border border-slate-300 bg-slate-100" aria-hidden="true">
          {values.map((v, i) => (
            <div key={i} className={`${SHARE_COLORS[i]} transition-[width] duration-300`} style={{ width: `${(v / scale) * 100}%` }} />
          ))}
        </div>
        <p className="mt-2 text-sm tabular-nums text-slate-600">
          {play.total !== null ? `${sum} of ${play.total} coins shared` : `${sum} coins in total`}
        </p>
      </div>
      <div className="flex flex-wrap gap-4">
        {play.names.map((name, i) => (
          <label key={name} className="text-sm font-medium text-slate-700">
            <span className="flex items-center gap-1.5 mb-1.5">
              <span className={`w-3 h-3 rounded-sm ${SHARE_COLORS[i]}`} aria-hidden="true" />
              {name}
              <span className="font-normal text-slate-500">({play.parts[i]} {play.parts[i] === 1 ? 'part' : 'parts'})</span>
            </span>
            <input
              inputMode="numeric"
              autoComplete="off"
              autoFocus={i === 0}
              disabled={solved}
              value={texts[i]}
              onChange={(e) => onChange({ type: 'share', texts: answer.texts.map((t, j) => (j === i ? e.target.value : t)) })}
              className={`${INPUT} w-32`}
            />
          </label>
        ))}
      </div>
    </div>
  );
}

// ---------- Venn Zones ----------

// Circles of radius 110 centred at (190, 150) and (310, 150) meet at x = 250
const MEET_Y = Math.sqrt(110 ** 2 - 60 ** 2);
const TOP = `250 ${150 - MEET_Y}`;
const BOTTOM = `250 ${150 + MEET_Y}`;
const ZONES = [
  { bit: VENN.outside, name: 'Outside both circles', d: 'M10 10 H490 V290 H10 Z' },
  { bit: VENN.onlyA, name: 'A only', d: `M${TOP} A110 110 0 1 0 ${BOTTOM} A110 110 0 0 1 ${TOP} Z` },
  { bit: VENN.onlyB, name: 'B only', d: `M${TOP} A110 110 0 1 1 ${BOTTOM} A110 110 0 0 0 ${TOP} Z` },
  { bit: VENN.both, name: 'Overlap of A and B', d: `M${TOP} A110 110 0 0 1 ${BOTTOM} A110 110 0 0 1 ${TOP} Z` },
];

function VennBoard({ play, answer, solved, onChange }: PlayProps<'venn'>) {
  const mask = solved ? play.mask : answer.mask;
  const toggle = (bit: number) => {
    if (!solved) onChange({ type: 'venn', mask: answer.mask ^ bit });
  };
  return (
    <svg viewBox="0 0 500 300" className="w-full max-w-lg mx-auto block" role="group" aria-label="Venn diagram zones">
      {ZONES.map(({ bit, name, d }) => {
        const lit = (mask & bit) !== 0;
        return (
          <path
            key={bit}
            d={d}
            role="checkbox"
            aria-checked={lit}
            aria-disabled={solved}
            aria-label={name}
            tabIndex={solved ? -1 : 0}
            onClick={() => toggle(bit)}
            onKeyDown={(e: KeyboardEvent) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                toggle(bit);
              }
            }}
            strokeWidth={2.5}
            className={`stroke-slate-700 transition-colors focus:outline-none focus-visible:stroke-sky-600 focus-visible:[stroke-width:5] ${
              lit ? 'fill-violet-400' : 'fill-white'
            } ${solved ? '' : 'cursor-pointer hover:fill-violet-200'}`}
          />
        );
      })}
      <g className="pointer-events-none fill-slate-900 text-2xl font-semibold" textAnchor="middle">
        <text x={105} y={60}>A</text>
        <text x={395} y={60}>B</text>
        <text x={32} y={40}>U</text>
      </g>
    </svg>
  );
}

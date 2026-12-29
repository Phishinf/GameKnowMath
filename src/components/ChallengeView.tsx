import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowRight, RotateCcw, Target, Undo2 } from 'lucide-react';
import type { BalanceVisual, ChallengeMission, FieldId, LinearSide } from '../types/game';
import { STAR_BONUS, missionStars } from '../math/engine';
import { applyMove, explainChallengeMiss, isolatedX, parseAnswer, parseFrac, sideLatex } from '../math/challenges';
import type { MoveOp } from '../math/challenges';
import { playBeaconSweep, playClick, playMiss, playSuccess } from '../utils/audio';
import { BagStage } from './BagStage';
import { BalanceStage } from './BalanceStage';
import { MathText } from './MathText';
import { FeedbackNote, Hint, MissionHeader, SolvedPanel } from './MissionParts';
import type { MissionScreenProps } from './MissionParts';
import { TriangleStage } from './TriangleStage';

interface ChallengeViewProps extends MissionScreenProps {
  mission: ChallengeMission;
}

/** Balance, Pythagoras and probability missions. Mount with key={mission.id} so state resets between missions. */
export function ChallengeView({ mission, ...props }: ChallengeViewProps) {
  return mission.visual.type === 'balance' ? (
    <BalancePlay mission={mission} visual={mission.visual} {...props} />
  ) : (
    <AnswerPlay mission={mission} {...props} />
  );
}

const PANEL = 'lg:col-span-4 flex flex-col gap-5 bg-white border border-slate-200 rounded-xl p-6';
const PRIMARY =
  'inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors cursor-pointer';
const INPUT =
  'w-full px-3 py-2 text-base font-mono tabular-nums rounded-md border border-slate-300 bg-white text-slate-900 disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-amber-600/40';

function Prompt({ mission }: { mission: ChallengeMission }) {
  return (
    <>
      <p className="text-sm leading-relaxed text-slate-700">{mission.brief}</p>
      <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-4 py-3 text-lg text-slate-900 overflow-x-auto overflow-y-hidden">
        <MathText latex={mission.promptLatex} block />
      </div>
    </>
  );
}

function NextButton({ isEndless, hasNextMission, muted, onNextMission }: Pick<MissionScreenProps, 'isEndless' | 'hasNextMission' | 'muted' | 'onNextMission'>) {
  const ref = useRef<HTMLButtonElement | null>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <button
      ref={ref}
      type="button"
      onClick={() => {
        playClick(muted);
        onNextMission();
      }}
      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors cursor-pointer"
    >
      {isEndless ? 'Next Practice Problem' : hasNextMission ? 'Next Mission' : 'Back to Map'}
      <ArrowRight className="w-4 h-4" />
    </button>
  );
}

function useHint(muted: boolean) {
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false);
  const toggle = () => {
    playClick(muted);
    setUsed(true);
    setOpen((v) => !v);
  };
  return { open, used, toggle };
}

// ===================== Typed answers: triangles and bags =====================

function AnswerPlay({ mission, ...props }: ChallengeViewProps) {
  const { muted, onComplete } = props;
  const { visual } = mission;
  const [texts, setTexts] = useState<Partial<Record<FieldId, string>>>({});
  const [attempts, setAttempts] = useState(0);
  const [status, setStatus] = useState<'idle' | 'wrong' | 'right'>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const [stars, setStars] = useState(0);
  const hint = useHint(muted);
  const solved = status === 'right';

  const values: Partial<Record<FieldId, number>> = {};
  for (const f of mission.fields) {
    const v = parseAnswer(texts[f.id] ?? '');
    if (v !== null) values[f.id] = v;
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (solved) return;
    if (mission.fields.some((f) => values[f.id] === undefined)) {
      setMessage(
        visual.type === 'bag'
          ? 'Type a probability. Fractions like 1/4, decimals and percentages all work.'
          : 'Fill in every box with a number, without the units.'
      );
      return;
    }
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    const miss = explainChallengeMiss(mission, values);
    setMessage(miss);
    if (miss) {
      playMiss(muted);
      setStatus('wrong');
      return;
    }
    const earned = missionStars(nextAttempts, hint.used);
    playSuccess(muted);
    setStatus('right');
    setStars(earned);
    onComplete(earned, nextAttempts, mission.xpReward + STAR_BONUS[earned]);
  };

  const p = values.p;
  return (
    <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-6">
      <MissionHeader mission={mission} counter={{ label: 'Attempts', value: attempts }} {...props} />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6 items-start">
        <div className="lg:col-span-8">
          {visual.type === 'triangle' && <TriangleStage visual={visual} fields={mission.fields} values={values} status={status} />}
          {visual.type === 'bag' && (
            <BagStage visual={visual} prediction={status !== 'idle' && p !== undefined && p >= 0 && p <= 1 ? p : null} />
          )}
        </div>
        <form onSubmit={handleSubmit} className={PANEL}>
          <Prompt mission={mission} />
          <div className="grid gap-3">
            {mission.fields.map((f, i) => (
              <label key={f.id} className="text-xs font-medium text-slate-700">
                <span className="block mb-1">{f.label}</span>
                <input
                  autoFocus={i === 0}
                  autoComplete="off"
                  disabled={solved}
                  placeholder={f.placeholder}
                  value={texts[f.id] ?? ''}
                  onChange={(e) => {
                    const text = e.target.value;
                    setTexts((t) => ({ ...t, [f.id]: text }));
                    setStatus('idle');
                    setMessage(null);
                  }}
                  className={INPUT}
                />
              </label>
            ))}
          </div>
          <div aria-live="polite" className="empty:hidden">
            {message && <FeedbackNote message={message} wrong={status === 'wrong'} />}
            {solved && (
              <SolvedPanel title={visual.type === 'bag' ? 'Prediction correct' : 'Perfect fit'} stars={stars} steps={mission.solutionSteps} />
            )}
          </div>
          {solved ? (
            <NextButton {...props} />
          ) : (
            <>
              <button type="submit" className={PRIMARY}>
                <Target className="w-4 h-4" />
                {visual.type === 'bag' ? 'Test Prediction' : 'Check Length'}
              </button>
              <Hint mission={mission} open={hint.open} onToggle={hint.toggle} />
            </>
          )}
        </form>
      </div>
    </div>
  );
}

// ===================== Moves on both sides: balance =====================

const OPS: Array<{ op: MoveOp; symbol: string; name: string }> = [
  { op: 'add', symbol: '+', name: 'Add' },
  { op: 'subtract', symbol: '−', name: 'Subtract' },
  { op: 'multiply', symbol: '×', name: 'Multiply by' },
  { op: 'divide', symbol: '÷', name: 'Divide by' },
];

interface Position {
  left: LinearSide;
  right: LinearSide;
  /** The move that led here, e.g. "− 5" */
  move?: string;
}

function BalancePlay({ mission, visual, ...props }: ChallengeViewProps & { visual: BalanceVisual }) {
  const { muted, onComplete } = props;
  const [history, setHistory] = useState<Position[]>([{ left: visual.left, right: visual.right }]);
  const [moveKey, setMoveKey] = useState(0);
  const [op, setOp] = useState<MoveOp>('subtract');
  const [unit, setUnit] = useState<'number' | 'x'>('number');
  const [text, setText] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [stars, setStars] = useState(0);
  const hint = useHint(muted);

  const { left, right } = history[history.length - 1];
  const moves = history.length - 1;
  const solved = isolatedX(left, right) !== null;
  const scales = op === 'multiply' || op === 'divide';
  const activeUnit = scales ? 'number' : unit;
  const symbol = OPS.find((o) => o.op === op)?.symbol;

  const handleApply = (e: FormEvent) => {
    e.preventDefault();
    if (solved) return;
    const amount = parseFrac(activeUnit === 'x' && text.trim() === '' ? '1' : text);
    if (!amount || amount.n === 0) {
      setMessage('Type an amount other than 0. Whole numbers and fractions like 5/2 both work.');
      return;
    }
    const move = { op, amount, unit: activeUnit };
    const next = { left: applyMove(left, move), right: applyMove(right, move) };
    if ([next.left.x, next.left.c, next.right.x, next.right.c].some((f) => Math.abs(f.n) > 9999 || f.d > 9999)) {
      setMessage('That makes the numbers too big for the scale. Try a smaller amount.');
      return;
    }
    const amountText = activeUnit === 'x' ? `${text.trim() === '1' ? '' : text.trim()}x` : text.trim();
    setHistory((h) => [...h, { ...next, move: `${symbol} ${amountText}` }]);
    setMoveKey((k) => k + 1);
    setText('');
    setMessage(null);
    if (isolatedX(next.left, next.right) === null) {
      playBeaconSweep(muted);
      return;
    }
    // Each move over par counts like one extra attempt
    const count = Math.max(1, moves + 1 - visual.par + 1);
    const earned = missionStars(count, hint.used);
    playSuccess(muted);
    setStars(earned);
    onComplete(earned, count, mission.xpReward + STAR_BONUS[earned]);
  };

  const rewind = (to: number) => {
    playClick(muted);
    setHistory((h) => h.slice(0, to));
    setMoveKey((k) => k + 1);
    setMessage(null);
  };

  const toggleStyle = (on: boolean) =>
    `py-2 text-base font-semibold rounded-md border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
      on ? 'bg-violet-700 border-violet-700 text-white' : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
    }`;

  return (
    <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-6">
      <MissionHeader mission={mission} counter={{ label: 'Moves', value: `${moves} (best ${visual.par})` }} {...props} />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          <BalanceStage left={left} right={right} moveKey={moveKey} solved={solved} />
          <ol aria-label="Your working" className="bg-white border border-slate-200 rounded-xl px-5 py-3 divide-y divide-slate-100">
            {history.map((pos, i) => (
              <li key={i} className={`py-2 flex items-center justify-between gap-4 ${i === moves ? 'text-slate-900' : 'text-slate-500'}`}>
                <MathText latex={`${sideLatex(pos.left)} = ${sideLatex(pos.right)}`} />
                <span className="text-xs font-mono">{pos.move ? `${pos.move} on both sides` : 'Start'}</span>
              </li>
            ))}
          </ol>
        </div>

        <form onSubmit={handleApply} className={PANEL}>
          <Prompt mission={mission} />
          {!solved && (
            <fieldset className="space-y-3">
              <legend className="text-xs font-medium text-slate-700 mb-2">Do this to both sides</legend>
              <div className="grid grid-cols-4 gap-2">
                {OPS.map((o) => (
                  <button key={o.op} type="button" aria-label={o.name} aria-pressed={op === o.op} onClick={() => setOp(o.op)} className={toggleStyle(op === o.op)}>
                    {o.symbol}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-[1fr_auto] gap-2">
                <input
                  autoFocus
                  autoComplete="off"
                  aria-label="Amount"
                  placeholder="Amount"
                  value={text}
                  onChange={(e) => {
                    setText(e.target.value);
                    setMessage(null);
                  }}
                  className={INPUT}
                />
                <div className="grid grid-cols-2 gap-2 w-36">
                  <button type="button" aria-pressed={activeUnit === 'number'} onClick={() => setUnit('number')} className={`${toggleStyle(activeUnit === 'number')} text-xs!`}>
                    number
                  </button>
                  <button type="button" aria-pressed={activeUnit === 'x'} disabled={scales} onClick={() => setUnit('x')} className={toggleStyle(activeUnit === 'x')}>
                    x
                  </button>
                </div>
              </div>
            </fieldset>
          )}
          <div aria-live="polite" className="empty:hidden">
            {message && <FeedbackNote message={message} wrong={false} />}
            {solved && <SolvedPanel title={moves <= visual.par ? 'Solved in the fewest moves' : 'x is alone'} stars={stars} steps={mission.solutionSteps} />}
          </div>
          {solved ? (
            <NextButton {...props} />
          ) : (
            <>
              <button type="submit" className={PRIMARY}>
                Apply to Both Sides
              </button>
              {moves > 0 && (
                <div className="flex gap-5 text-xs font-medium text-slate-600">
                  <button type="button" onClick={() => rewind(moves)} className="inline-flex items-center gap-1.5 hover:text-slate-900 cursor-pointer">
                    <Undo2 className="w-3.5 h-3.5" /> Undo
                  </button>
                  <button type="button" onClick={() => rewind(1)} className="inline-flex items-center gap-1.5 hover:text-slate-900 cursor-pointer">
                    <RotateCcw className="w-3.5 h-3.5" /> Start over
                  </button>
                </div>
              )}
              <Hint mission={mission} open={hint.open} onToggle={hint.toggle} />
            </>
          )}
        </form>
      </div>
    </div>
  );
}

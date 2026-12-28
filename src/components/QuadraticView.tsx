import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, HelpCircle, Star, Target, Volume2, VolumeX } from 'lucide-react';
import type { QuadraticMission } from '../types/game';
import { STAR_BONUS, missionStars } from '../math/engine';
import { explainMiss, orderRoots, parseAnswer } from '../math/quadratics';
import type { QuadraticValues } from '../math/quadratics';
import { playClick, playLaunch, playMiss, playSuccess } from '../utils/audio';
import { MathText } from './MathText';
import { QuadraticStage } from './QuadraticStage';

interface QuadraticViewProps {
  mission: QuadraticMission;
  realmTotal: number;
  isEndless: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onBackToMap: () => void;
  onComplete: (stars: number, attempts: number, xpEarned: number) => void;
  onNextMission: () => void;
  hasNextMission: boolean;
}

/** Solve-the-equation missions. Mount with key={mission.id} so state resets between missions. */
export function QuadraticView({
  mission,
  realmTotal,
  isEndless,
  muted,
  onToggleMute,
  onBackToMap,
  onComplete,
  onNextMission,
  hasNextMission,
}: QuadraticViewProps) {
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [attempts, setAttempts] = useState(0);
  const [usedHint, setUsedHint] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);
  const [status, setStatus] = useState<'idle' | 'wrong' | 'right'>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const [stars, setStars] = useState(0);
  const nextRef = useRef<HTMLButtonElement | null>(null);
  const solved = status === 'right';

  const values: QuadraticValues = {};
  for (const f of mission.fields) {
    const v = parseAnswer(texts[f.id] ?? '');
    if (v !== null) values[f.id] = v;
  }

  useEffect(() => {
    if (solved) nextRef.current?.focus();
  }, [solved]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (solved) return;
    if (mission.fields.some((f) => values[f.id] === undefined)) {
      setMessage('Fill in every box with a number. Decimals and fractions like 5/2 both work.');
      return;
    }
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    const miss = explainMiss(mission, orderRoots(values));
    setMessage(miss);
    if (miss) {
      playMiss(muted);
      setStatus('wrong');
      return;
    }
    const earned = missionStars(nextAttempts, usedHint);
    playLaunch(muted);
    playSuccess(muted);
    setStatus('right');
    setStars(earned);
    onComplete(earned, nextAttempts, mission.xpReward + STAR_BONUS[earned]);
  };

  return (
    <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="flex items-center gap-4 min-w-0">
          <button
            onClick={() => {
              playClick(muted);
              onBackToMap();
            }}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Map
          </button>
          <span className="text-slate-300" aria-hidden="true">/</span>
          <div className="min-w-0">
            <div className="text-xs text-slate-500">
              Parabola Cannon · {isEndless ? 'Endless Practice' : `Mission ${mission.index} of ${realmTotal}`} · {mission.difficulty}
            </div>
            <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">{mission.title}</h1>
          </div>
        </div>
        <div className="flex items-center gap-5 shrink-0 text-sm text-slate-600 tabular-nums">
          <span>Attempts: <strong className="font-semibold text-slate-900">{attempts}</strong></span>
          <span>Reward: <strong className="font-semibold text-slate-900">{mission.xpReward} XP</strong></span>
          <button
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6 items-start">
        <div className="lg:col-span-8">
          <QuadraticStage path={mission.path} values={values} status={status} />
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-4 flex flex-col gap-5 bg-white border border-slate-200 rounded-xl p-6">
          <p className="text-sm leading-relaxed text-slate-700">{mission.brief}</p>
          <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-4 py-3 text-lg text-slate-900 overflow-x-auto overflow-y-hidden">
            <MathText latex={mission.promptLatex} block />
          </div>

          <div className="grid grid-cols-2 gap-3">
            {mission.fields.map((f, i) => (
              <label key={f.id} className="text-xs font-medium text-slate-700">
                <span className="block mb-1">{f.label}</span>
                <input
                  autoFocus={i === 0}
                  autoComplete="off"
                  disabled={solved}
                  value={texts[f.id] ?? ''}
                  onChange={(e) => {
                    const text = e.target.value;
                    setTexts((t) => ({ ...t, [f.id]: text }));
                    setStatus('idle');
                    setMessage(null);
                  }}
                  className="w-full px-3 py-2 text-base font-mono tabular-nums rounded-md border border-slate-300 bg-white text-slate-900 disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-amber-600/40"
                />
              </label>
            ))}
          </div>

          <div aria-live="polite" className="empty:hidden">
            {message && (
              <div
                className={`rounded-lg px-3.5 py-3 text-sm leading-relaxed border flex items-start gap-2.5 ${
                  status === 'wrong' ? 'bg-red-50 border-red-200 text-red-900' : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <p>{message}</p>
              </div>
            )}
            {solved && (
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-emerald-800">Path solved</span>
                  <span className="flex gap-1" role="img" aria-label={`Earned ${stars} out of 3 stars`}>
                    {[1, 2, 3].map((s) => (
                      <Star key={s} className={`w-5 h-5 ${s <= stars ? 'fill-amber-500 text-amber-600' : 'text-slate-300'}`} />
                    ))}
                  </span>
                </div>
                <ol className="space-y-2.5 border-t border-slate-200/80 pt-3">
                  {mission.solutionSteps.map((step, i) => (
                    <li key={i} className="text-xs text-slate-600">
                      <div className="mb-0.5">{i + 1}. {step.label}</div>
                      <div className="text-slate-900 overflow-x-auto overflow-y-hidden"><MathText latex={step.latex} /></div>
                      {step.note && <p className="mt-0.5">{step.note}</p>}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>

          {solved ? (
            <button
              ref={nextRef}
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
          ) : (
            <>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Target className="w-4 h-4" />
                Launch
              </button>
              <button
                type="button"
                aria-expanded={hintOpen}
                onClick={() => {
                  playClick(muted);
                  setUsedHint(true);
                  setHintOpen((v) => !v);
                }}
                className="self-start inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                {hintOpen ? 'Hide hint' : 'Show hint'}
              </button>
              {hintOpen && (
                <div className="rounded-lg bg-amber-50/70 border border-amber-200/80 px-3.5 py-2.5 text-xs text-slate-700 space-y-1.5">
                  <div className="overflow-x-auto overflow-y-hidden text-slate-900"><MathText latex={mission.hintLatex} /></div>
                  <p>{mission.hintText}</p>
                </div>
              )}
            </>
          )}
        </form>
      </div>
    </div>
  );
}

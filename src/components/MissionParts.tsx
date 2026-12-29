import { AlertCircle, ArrowLeft, HelpCircle, Star, Volume2, VolumeX } from 'lucide-react';
import type { Mission } from '../types/game';
import { REALMS } from '../math/engine';
import { playClick } from '../utils/audio';
import { MathText } from './MathText';

export interface MissionScreenProps {
  realmTotal: number;
  isEndless: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onBackToMap: () => void;
  onComplete: (stars: number, attempts: number, xpEarned: number) => void;
  onNextMission: () => void;
  hasNextMission: boolean;
}

interface MissionHeaderProps extends Pick<MissionScreenProps, 'realmTotal' | 'isEndless' | 'muted' | 'onToggleMute' | 'onBackToMap'> {
  mission: Mission;
  counter: { label: string; value: string | number };
}

export function MissionHeader({ mission, counter, realmTotal, isEndless, muted, onToggleMute, onBackToMap }: MissionHeaderProps) {
  const realm = REALMS.find((r) => r.id === mission.realm);
  return (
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
            {realm?.title} · {isEndless ? 'Endless Practice' : `Mission ${mission.index} of ${realmTotal}`} · {mission.difficulty}
          </div>
          <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">{mission.title}</h1>
        </div>
      </div>
      <div className="flex items-center gap-5 shrink-0 text-sm text-slate-600 tabular-nums">
        <span>{counter.label}: <strong className="font-semibold text-slate-900">{counter.value}</strong></span>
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
  );
}

export function FeedbackNote({ message, wrong }: { message: string; wrong: boolean }) {
  return (
    <div
      className={`rounded-lg px-3.5 py-3 text-sm leading-relaxed border flex items-start gap-2.5 ${
        wrong ? 'bg-red-50 border-red-200 text-red-900' : 'bg-slate-50 border-slate-200 text-slate-800'
      }`}
    >
      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
      <p>{message}</p>
    </div>
  );
}

export function SolvedPanel({ title, stars, steps }: { title: string; stars: number; steps: Mission['solutionSteps'] }) {
  return (
    <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-emerald-800">{title}</span>
        <span className="flex gap-1" role="img" aria-label={`Earned ${stars} out of 3 stars`}>
          {[1, 2, 3].map((s) => (
            <Star key={s} className={`w-5 h-5 ${s <= stars ? 'fill-amber-500 text-amber-600' : 'text-slate-300'}`} />
          ))}
        </span>
      </div>
      <ol className="space-y-2.5 border-t border-slate-200/80 pt-3">
        {steps.map((step, i) => (
          <li key={i} className="text-xs text-slate-600">
            <div className="mb-0.5">{i + 1}. {step.label}</div>
            <div className="text-slate-900 overflow-x-auto overflow-y-hidden"><MathText latex={step.latex} /></div>
            {step.note && <p className="mt-0.5">{step.note}</p>}
          </li>
        ))}
      </ol>
    </div>
  );
}

interface HintProps {
  mission: Mission;
  open: boolean;
  onToggle: () => void;
}

export function Hint({ mission, open, onToggle }: HintProps) {
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="self-start inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
      >
        <HelpCircle className="w-3.5 h-3.5" />
        {open ? 'Hide hint' : 'Show hint'}
      </button>
      {open && (
        <div className="rounded-lg bg-amber-50/70 border border-amber-200/80 px-3.5 py-2.5 text-xs text-slate-700 space-y-1.5">
          <div className="overflow-x-auto overflow-y-hidden text-slate-900"><MathText latex={mission.hintLatex} /></div>
          <p>{mission.hintText}</p>
        </div>
      )}
    </>
  );
}

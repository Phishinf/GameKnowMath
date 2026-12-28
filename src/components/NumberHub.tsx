import { ArrowRight, Star } from 'lucide-react';
import { LEVELS, NUMBER_TOPICS, levelKey } from '../math/numbers';
import type { Level, NumberTopicId } from '../math/numbers';
import { MathText } from './MathText';

interface NumberHubProps {
  numbers: Record<string, number>;
  onStart: (topic: NumberTopicId, level: Level) => void;
}

export function NumberHub({ numbers, onStart }: NumberHubProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
      {NUMBER_TOPICS.map((t) => (
        <article key={t.id} className="flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="flex-1 p-5">
            <div className="text-xs font-medium text-violet-800">{t.topic}</div>
            <h3 className="mt-1 text-xl font-semibold tracking-tight text-slate-900">{t.game}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{t.description}</p>
            <div className="mt-3 text-sm text-slate-900 overflow-x-auto">
              <MathText latex={t.formulaLatex} />
            </div>
          </div>
          <div className="divide-y divide-slate-100 border-t border-slate-200">
            {LEVELS.map(({ level, name }) => {
              const stars = numbers[levelKey(t.id, level)] ?? 0;
              return (
                <button
                  key={level}
                  onClick={() => onStart(t.id, level)}
                  className="group w-full px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-slate-900">{name}</span>
                    <span className="block text-xs text-slate-500">{t.levels[level]}</span>
                  </span>
                  <span className="flex items-center gap-3 shrink-0">
                    <span className="flex gap-0.5" role="img" aria-label={`${stars} out of 3 stars`}>
                      {[1, 2, 3].map((s) => (
                        <Star key={s} className={`w-3.5 h-3.5 ${s <= stars ? 'fill-amber-500 text-amber-600' : 'text-slate-300'}`} />
                      ))}
                    </span>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-900 transition-colors" />
                  </span>
                </button>
              );
            })}
          </div>
        </article>
      ))}
    </div>
  );
}

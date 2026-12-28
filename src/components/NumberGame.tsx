import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, HelpCircle, RefreshCw, Star, Volume2, VolumeX } from 'lucide-react';
import {
  LEVELS,
  NUMBER_TOPICS,
  QUESTIONS_PER_ROUND,
  checkAnswer,
  generateRound,
  initialAnswer,
  roundStars,
} from '../math/numbers';
import type { Level, NumberTopicId } from '../math/numbers';
import { playClick, playMiss, playSuccess } from '../utils/audio';
import { MathText } from './MathText';
import { NumberPlay } from './NumberPlay';

interface NumberGameProps {
  topicId: NumberTopicId;
  level: Level;
  muted: boolean;
  onToggleMute: () => void;
  onBack: () => void;
  /** clean = right first time with no hint */
  onSolved: (clean: boolean) => void;
  onRoundDone: (topic: NumberTopicId, level: Level, stars: number) => void;
  onStartLevel: (topic: NumberTopicId, level: Level) => void;
}

type Outcome = 'clean' | 'helped' | 'shown';

const OUTCOME_STYLE: Record<Outcome, { dot: string; label: string }> = {
  clean: { dot: 'bg-emerald-600', label: 'right first time' },
  helped: { dot: 'bg-amber-500', label: 'solved with help' },
  shown: { dot: 'bg-slate-400', label: 'answer shown' },
};

const PRIMARY =
  'inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-white text-sm font-semibold transition-colors cursor-pointer';

export function NumberGame({
  topicId,
  level,
  muted,
  onToggleMute,
  onBack,
  onSolved,
  onRoundDone,
  onStartLevel,
}: NumberGameProps) {
  const topicIndex = NUMBER_TOPICS.findIndex((t) => t.id === topicId);
  const topic = NUMBER_TOPICS[topicIndex];

  const [round, setRound] = useState(() => generateRound(topicId, level));
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState(() => initialAnswer(round[0].play));
  const [misses, setMisses] = useState(0);
  const [hintUsed, setHintUsed] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);
  const [message, setMessage] = useState<{ wrong: boolean; text: string } | null>(null);
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const [finished, setFinished] = useState(false);
  const nextRef = useRef<HTMLButtonElement | null>(null);

  const question = round[index];
  const outcome = outcomes[index];
  const done = outcome !== undefined;
  const clean = outcomes.filter((o) => o === 'clean').length;
  const stars = roundStars(clean);

  // Move focus on so Enter continues to the next question
  useEffect(() => {
    if (done) nextRef.current?.focus();
  }, [done]);

  const loadQuestion = (questions: typeof round, i: number) => {
    setIndex(i);
    setAnswer(initialAnswer(questions[i].play));
    setMisses(0);
    setHintUsed(false);
    setHintOpen(false);
    setMessage(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (done) return;
    const result = checkAnswer(question, answer);
    if (result.status === 'right') {
      const isClean = misses === 0 && !hintUsed;
      playSuccess(muted);
      setMessage(null);
      setOutcomes((o) => [...o, isClean ? 'clean' : 'helped']);
      onSolved(isClean);
      return;
    }
    if (result.status === 'wrong') {
      playMiss(muted);
      setMisses((m) => m + 1);
    }
    setMessage({ wrong: result.status === 'wrong', text: result.message });
  };

  const handleNext = () => {
    playClick(muted);
    if (index + 1 < round.length) {
      loadQuestion(round, index + 1);
    } else {
      setFinished(true);
      onRoundDone(topicId, level, stars);
    }
  };

  const handleReplay = () => {
    playClick(muted);
    const fresh = generateRound(topicId, level);
    setRound(fresh);
    setOutcomes([]);
    setFinished(false);
    loadQuestion(fresh, 0);
  };

  const nextUp =
    level < 3
      ? { topic, level: (level + 1) as Level }
      : NUMBER_TOPICS[topicIndex + 1]
      ? { topic: NUMBER_TOPICS[topicIndex + 1], level: 1 as Level }
      : null;

  return (
    <div className="max-w-[1120px] mx-auto px-5 sm:px-8 py-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="flex items-center gap-4 min-w-0">
          <button onClick={onBack} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors shrink-0 cursor-pointer">
            <ArrowLeft className="w-4 h-4" />
            Numbers
          </button>
          <span className="text-slate-300" aria-hidden="true">/</span>
          <div className="min-w-0">
            <div className="text-xs text-slate-500">
              {topic.topic} · {LEVELS[level - 1].name}
            </div>
            <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">{topic.game}</h1>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <ol className="flex items-center gap-1.5" aria-label="Round progress">
            {round.map((_, i) => {
              const o = outcomes[i];
              return (
                <li
                  key={i}
                  aria-label={`Question ${i + 1}: ${o ? OUTCOME_STYLE[o].label : i === index ? 'current' : 'to do'}`}
                  className={`h-2.5 rounded-full ${o ? `w-2.5 ${OUTCOME_STYLE[o].dot}` : i === index ? 'w-6 bg-slate-900' : 'w-2.5 bg-slate-300'}`}
                />
              );
            })}
          </ol>
          <button
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {finished ? (
        <div className="mt-10 max-w-md mx-auto text-center bg-white border border-slate-200 rounded-xl p-8">
          <div className="flex justify-center gap-1.5" role="img" aria-label={`Earned ${stars} out of 3 stars`}>
            {[1, 2, 3].map((s) => (
              <Star key={s} className={`w-9 h-9 ${s <= stars ? 'fill-amber-500 text-amber-600' : 'text-slate-300'}`} />
            ))}
          </div>
          <h2 className="mt-4 text-2xl font-semibold text-slate-900">
            {clean} of {QUESTIONS_PER_ROUND} right first time
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            {stars === 3
              ? 'A perfect round.'
              : `Get ${stars === 2 ? 5 : stars === 1 ? 4 : 3} right first time to earn ${stars === 0 ? 'your first star' : 'another star'}.`}
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            {nextUp && (
              <button onClick={() => onStartLevel(nextUp.topic.id, nextUp.level)} className={`${PRIMARY} bg-slate-900 hover:bg-slate-800`}>
                Next: {nextUp.topic === topic ? LEVELS[nextUp.level - 1].name : nextUp.topic.game}
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={handleReplay}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Play again with new questions
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 sm:p-7">
            <p className="text-base leading-relaxed text-slate-700">{question.instruction}</p>
            <div className="mt-3 text-2xl text-slate-900 overflow-x-auto overflow-y-hidden py-1">
              <MathText latex={question.promptLatex} block />
            </div>
            <div className="mt-5">
              <NumberPlay
                key={index}
                play={question.play}
                answer={answer}
                solved={done}
                onChange={(next) => {
                  setAnswer(next);
                  setMessage(null);
                }}
              />
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col gap-4 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <div aria-live="polite" className="space-y-4">
              {message && (
                <div
                  className={`rounded-lg px-3.5 py-3 text-sm leading-relaxed border flex items-start gap-2.5 ${
                    message.wrong ? 'bg-red-50 border-red-200 text-red-900' : 'bg-slate-50 border-slate-200 text-slate-800'
                  }`}
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <p>{message.text}</p>
                </div>
              )}
              {done && (
                <>
                  <div
                    className={`rounded-lg px-3.5 py-3 text-sm font-semibold border flex items-center gap-2.5 ${
                      outcome === 'shown' ? 'bg-slate-50 border-slate-200 text-slate-800' : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    {outcome === 'clean' ? 'Right first time' : outcome === 'helped' ? 'Solved' : 'Here is how it works'}
                  </div>
                  <ol className="space-y-3">
                    {question.steps.map((step, i) => (
                      <li key={i} className="text-sm text-slate-600">
                        <div>{i + 1}. {step.label}</div>
                        <div className="mt-1 text-slate-900 overflow-x-auto overflow-y-hidden">
                          <MathText latex={step.latex} />
                        </div>
                      </li>
                    ))}
                  </ol>
                </>
              )}
            </div>

            {done ? (
              <button ref={nextRef} type="button" onClick={handleNext} className={`${PRIMARY} bg-emerald-700 hover:bg-emerald-800`}>
                {index + 1 < round.length ? 'Next question' : 'See your stars'}
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <>
                <button type="submit" className={`${PRIMARY} bg-slate-900 hover:bg-slate-800`}>Check answer</button>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    aria-expanded={hintOpen}
                    onClick={() => {
                      playClick(muted);
                      setHintUsed(true);
                      setHintOpen((v) => !v);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    {hintOpen ? 'Hide hint' : 'Show hint'}
                  </button>
                  {misses >= 2 && (
                    <button
                      type="button"
                      onClick={() => {
                        playClick(muted);
                        setMessage(null);
                        setOutcomes((o) => [...o, 'shown']);
                      }}
                      className="text-xs font-medium text-slate-600 hover:text-slate-900 underline underline-offset-2 cursor-pointer"
                    >
                      Show me how
                    </button>
                  )}
                </div>
                {hintOpen && (
                  <p className="rounded-lg bg-amber-50/70 border border-amber-200/80 px-3.5 py-2.5 text-sm leading-relaxed text-slate-700">
                    {question.hint}
                  </p>
                )}
              </>
            )}
          </div>
        </form>
      )}
    </div>
  );
}

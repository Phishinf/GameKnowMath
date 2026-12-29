import { useMemo, useState } from 'react';
import type { PointerEvent } from 'react';
import type { BagVisual, MarbleColor } from '../types/game';
import { simulateDraws } from '../math/challenges';
import { useProgress } from '../utils/useProgress';

interface BagStageProps {
  visual: BagVisual;
  /** The prediction being tested, or null before the player submits */
  prediction: number | null;
}

const TRIALS = 500;
const COLORS: MarbleColor[] = ['red', 'blue', 'gold'];
const FILL: Record<MarbleColor, string> = { red: '#DC2626', blue: '#2563EB', gold: '#FBBF24' };

const L = 400;
const R = 730;
const T = 130;
const B = 400;
const px = (trial: number) => L + (trial / TRIALS) * (R - L);
const py = (p: number) => B - p * (B - T);

/** The bag on the left; on the right, 500 experiments run against the player's prediction */
export function BagStage({ visual, prediction }: BagStageProps) {
  const running = useMemo(() => (prediction === null ? null : simulateDraws(visual, TRIALS)), [visual, prediction]);
  const progress = useProgress(running !== null, 2200);
  const [hover, setHover] = useState<number | null>(null);

  const marbles = COLORS.flatMap((color) => Array.from({ length: visual.counts[color] ?? 0 }, () => color));
  const twoDraws = visual.event.kind === 'both' || visual.event.kind === 'atLeastOne';
  const done = Math.max(1, Math.round(progress * TRIALS));
  const shown = hover !== null && hover <= done ? hover : done;
  const line = running?.slice(0, done).map((p, i) => `${px(i + 1)},${py(p)}`).join(' ');

  const handleMove = (e: PointerEvent<SVGRectElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    setHover(Math.min(TRIALS, Math.max(1, Math.round(((e.clientX - box.left) / box.width) * TRIALS))));
  };

  return (
    <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
      <svg
        viewBox="0 0 780 530"
        className="w-full block"
        role="img"
        aria-label={`Bag of marbles: ${COLORS.filter((c) => visual.counts[c]).map((c) => `${visual.counts[c]} ${c}`).join(', ')}`}
      >
        {/* Bag */}
        <path d="M 110 120 Q 180 146 250 120 L 262 170 Q 330 250 318 350 Q 306 432 180 432 Q 54 432 42 350 Q 30 250 98 170 Z" fill="#E2E8F0" stroke="#64748B" strokeWidth={3} />
        <path d="M 98 170 Q 180 194 262 170" fill="none" stroke="#0F766E" strokeWidth={6} strokeLinecap="round" />
        {marbles.map((color, i) => {
          const row = Math.floor(i / 5);
          const inRow = Math.min(5, marbles.length - row * 5);
          const cx = 180 + ((i % 5) - (inRow - 1) / 2) * 44;
          return <circle key={i} cx={cx} cy={398 - row * 44} r={19} fill={FILL[color]} stroke="#0F172A" strokeOpacity={0.45} strokeWidth={2} />;
        })}
        {COLORS.filter((c) => visual.counts[c]).map((color, i, all) => {
          const x = 180 + (i - (all.length - 1) / 2) * 90;
          return (
            <g key={color}>
              <circle cx={x - 32} cy={470} r={7} fill={FILL[color]} stroke="#0F172A" strokeOpacity={0.45} />
              <text x={x - 20} y={475} fontSize={16} fontWeight={600} fill="#0F172A">{visual.counts[color]} {color}</text>
            </g>
          );
        })}
        <text x={180} y={80} textAnchor="middle" fontSize={16} fontWeight={600} fill="#475569">
          {!twoDraws ? 'Draw 1 marble' : visual.replacement ? 'Draw, put it back, draw again' : 'Draw 2, keep both out'}
        </text>

        {/* Experiment */}
        <text x={L} y={80} fontSize={16} fontWeight={600} fill="#0F172A">Fraction of tries that worked</text>
        <g fontSize={13} fill="#475569" fontFamily="IBM Plex Mono, monospace">
          {[0, 0.25, 0.5, 0.75, 1].map((p) => (
            <g key={p}>
              <line x1={L} x2={R} y1={py(p)} y2={py(p)} stroke="#0F172A" strokeOpacity={p === 0 ? 0.5 : 0.1} />
              <text x={L - 8} y={py(p) + 4} textAnchor="end">{p}</text>
            </g>
          ))}
          {[0, 250, 500].map((n) => <text key={n} x={px(n)} y={B + 22} textAnchor="middle">{n}</text>)}
        </g>
        <text x={(L + R) / 2} y={B + 44} textAnchor="middle" fontSize={13} fill="#475569">Number of tries</text>

        {!running && (
          <text x={(L + R) / 2} y={(T + B) / 2 + 5} textAnchor="middle" fontSize={15} fill="#475569">
            Predict first, then watch 500 tries
          </text>
        )}
        {running && prediction !== null && (
          <g>
            <line x1={L} x2={R} y1={py(prediction)} y2={py(prediction)} stroke="#334155" strokeWidth={2} strokeDasharray="7 5" />
            <polyline points={line} fill="none" stroke="#0F766E" strokeWidth={2} strokeLinejoin="round" />
            {hover !== null && <line x1={px(shown)} x2={px(shown)} y1={T} y2={B} stroke="#64748B" />}
            <circle cx={px(shown)} cy={py(running[shown - 1])} r={5} fill="#0F766E" stroke="#F8FAFC" strokeWidth={2} />
            <g fontSize={14} fill="#0F172A">
              <line x1={L} x2={L + 24} y1={470} y2={470} stroke="#334155" strokeWidth={2} strokeDasharray="7 5" />
              <text x={L + 32} y={475}>Your prediction: {prediction.toFixed(3)}</text>
              <line x1={L} x2={L + 24} y1={496} y2={496} stroke="#0F766E" strokeWidth={2} />
              <text x={L + 32} y={501}>
                After {shown} {shown === 1 ? 'try' : 'tries'}: {running[shown - 1].toFixed(3)}
              </text>
            </g>
            <rect
              x={L} y={T} width={R - L} height={B - T} fill="transparent"
              onPointerMove={handleMove}
              onPointerLeave={() => setHover(null)}
            />
          </g>
        )}
      </svg>
    </div>
  );
}

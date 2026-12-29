import type { AnswerField, FieldId, TriangleVisual } from '../types/game';
import { useProgress } from '../utils/useProgress';

interface TriangleStageProps {
  visual: TriangleVisual;
  fields: AnswerField[];
  values: Partial<Record<FieldId, number>>;
  status: 'idle' | 'wrong' | 'right';
}

type SideId = 'a' | 'b' | 'c';
const tidy = (n: number) => String(Number(n.toFixed(2))).replace('-', '−');

/** Draws the triangle to scale. After a submit, the player's length is laid along the unknown side. */
export function TriangleStage({ visual, fields, values, status }: TriangleStageProps) {
  const progress = useProgress(status !== 'idle', 900);
  const { a, b, c, labels } = visual;
  const scale = Math.min(430 / a, 310 / b);
  const w = a * scale;
  const h = b * scale;
  const x0 = (780 - w) / 2;
  const y0 = 440;
  const unit = Object.values(labels).map((l) => l.match(/\d\s*([a-z]+)$/)?.[1]).find(Boolean) ?? '';

  // Each side runs from a fixed start towards its far corner
  const sides: Record<SideId, { from: [number, number]; to: [number, number]; length: number; label: [number, number]; anchor: 'start' | 'middle' | 'end' }> = {
    a: { from: [x0, y0], to: [x0 + w, y0], length: a, label: [x0 + w / 2, y0 + 36], anchor: 'middle' },
    b: { from: [x0, y0], to: [x0, y0 - h], length: b, label: [x0 - 18, y0 - h / 2 + 6], anchor: 'end' },
    c: { from: [x0 + w, y0], to: [x0, y0 - h], length: c, label: [x0 + w / 2 + 20, y0 - h / 2 - 10], anchor: 'start' },
  };
  const unknown = new Set(fields.map((f) => f.id as SideId));
  const isRight = (f: AnswerField) => Math.abs((values[f.id] ?? NaN) - f.answer) <= f.tolerance;
  const tested = status === 'idle' ? [] : fields.filter((f) => (values[f.id] ?? 0) > 0);

  return (
    <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
      <svg viewBox="0 0 780 530" className="w-full block" role="img" aria-label="Right triangle with one or more unknown sides">
        <rect x={0} y={y0} width={780} height={530 - y0} fill="#E2E8F0" />
        <path d={`M ${x0} ${y0} H ${x0 + w} L ${x0} ${y0 - h} Z`} fill="#FFE4E6" fillOpacity={0.6} />
        <path d={`M ${x0 + 20} ${y0} V ${y0 - 20} H ${x0}`} fill="none" stroke="#475569" strokeWidth={2} />

        {(['a', 'b', 'c'] as const).map((id) => {
          const { from, to } = sides[id];
          return (
            <line
              key={id}
              x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]}
              stroke={unknown.has(id) ? '#94A3B8' : '#0F172A'}
              strokeWidth={unknown.has(id) ? 3 : 5}
              strokeDasharray={unknown.has(id) ? '8 7' : undefined}
              strokeLinecap="round"
            />
          );
        })}

        {tested.map((f) => {
          const { from, to, length } = sides[f.id as SideId];
          const right = isRight(f);
          // Very long answers are cut off so they stay on screen
          const ratio = (right ? 1 : Math.min(1.2, (values[f.id] ?? 0) / length)) * progress;
          const end = [from[0] + (to[0] - from[0]) * ratio, from[1] + (to[1] - from[1]) * ratio];
          const tone = right ? '#047857' : '#B91C1C';
          return (
            <g key={f.id}>
              <line x1={from[0]} y1={from[1]} x2={end[0]} y2={end[1]} stroke={tone} strokeWidth={9} strokeLinecap="round" />
              <circle cx={end[0]} cy={end[1]} r={8} fill="#F8FAFC" stroke={tone} strokeWidth={4} />
            </g>
          );
        })}

        {(['a', 'b', 'c'] as const).map((id) => {
          const { label, anchor } = sides[id];
          const f = tested.find((t) => t.id === id);
          const text = f ? `${tidy(values[f.id] ?? 0)} ${unit}` : labels[id];
          return (
            <text
              key={id}
              x={label[0]} y={label[1]} textAnchor={anchor} fontSize={20} fontWeight={600}
              fill={f ? (isRight(f) ? '#047857' : '#B91C1C') : unknown.has(id) ? '#BE123C' : '#0F172A'}
              stroke="#F8FAFC" strokeWidth={5} paintOrder="stroke"
            >
              {text}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

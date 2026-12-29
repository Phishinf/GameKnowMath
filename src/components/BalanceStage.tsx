import type { Frac, LinearSide } from '../types/game';

interface BalanceStageProps {
  left: LinearSide;
  right: LinearSide;
  /** Changes with every move, so the beam rocks and settles again */
  moveKey: number;
  solved: boolean;
}

const fracText = ({ n, d }: Frac) => `${n < 0 ? '−' : ''}${Math.abs(n)}${d === 1 ? '' : `/${d}`}`;

interface Item {
  kind: 'crate' | 'weight';
  text: string;
  width: number;
  negative: boolean;
}

/** Whole numbers of x up to 6 become separate crates; anything else is one labelled crate */
function itemsFor({ x, c }: LinearSide): Item[] {
  const items: Item[] = [];
  const count = Math.abs(x.n);
  if (x.n !== 0) {
    const negative = x.n < 0;
    if (x.d === 1 && count <= 6) {
      for (let i = 0; i < count; i++) items.push({ kind: 'crate', text: negative ? '−x' : 'x', width: 44, negative });
    } else {
      items.push({ kind: 'crate', text: x.d === 1 ? `${fracText(x)}x` : `${fracText(x)} x`, width: 92, negative });
    }
  }
  if (c.n !== 0) {
    const text = fracText(c);
    items.push({ kind: 'weight', text, width: Math.max(48, 22 + text.length * 11), negative: c.n < 0 });
  }
  return items;
}

const GAP = 6;
const PER_ROW = 4;

function Pan({ cx, side, solved }: { cx: number; side: LinearSide; solved: boolean }) {
  const items = itemsFor(side);
  const rows: Item[][] = [];
  for (let i = 0; i < items.length; i += PER_ROW) rows.push(items.slice(i, i + PER_ROW));

  return (
    <g>
      <path d={`M ${cx} 130 L ${cx - 125} 370 M ${cx} 130 L ${cx + 125} 370`} stroke="#94A3B8" strokeWidth={2} fill="none" />
      <path d={`M ${cx - 140} 370 H ${cx + 140} Q ${cx + 110} 408 ${cx} 408 Q ${cx - 110} 408 ${cx - 140} 370 Z`} fill="#475569" />
      {items.length === 0 && (
        <text x={cx} y={358} textAnchor="middle" fontSize={20} fontWeight={600} fill="#475569">0</text>
      )}
      {rows.map((row, r) => {
        const width = row.reduce((sum, it) => sum + it.width + GAP, -GAP);
        let x = cx - width / 2;
        return row.map((it, i) => {
          const left = x;
          x += it.width + GAP;
          const y = 370 - 44 - r * 48;
          const crate = it.kind === 'crate';
          const ink = it.negative ? '#B91C1C' : crate ? '#4C1D95' : '#0F172A';
          return (
            <g key={`${r}-${i}`}>
              <rect
                x={left}
                y={y}
                width={it.width}
                height={43}
                rx={crate ? 4 : 14}
                fill={it.negative ? '#FEF2F2' : crate ? (solved ? '#D1FAE5' : '#DDD6FE') : '#E2E8F0'}
                stroke={it.negative ? '#B91C1C' : crate ? (solved ? '#047857' : '#6D28D9') : '#64748B'}
                strokeWidth={2}
                strokeDasharray={it.negative ? '5 4' : undefined}
              />
              <text x={left + it.width / 2} y={y + 28} textAnchor="middle" fontSize={18} fontWeight={600} fill={ink}>
                {it.text}
              </text>
            </g>
          );
        });
      })}
    </g>
  );
}

/** A level scale. Dashed red pieces are amounts taken away. */
export function BalanceStage({ left, right, moveKey, solved }: BalanceStageProps) {
  return (
    <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
      <svg viewBox="0 0 780 530" className="w-full block" role="img" aria-label="Balance scale showing both sides of the equation">
        <rect x={0} y={480} width={780} height={50} fill="#E2E8F0" />
        <path d="M 382 130 H 398 L 404 460 H 376 Z" fill="#64748B" />
        <rect x={300} y={458} width={180} height={22} rx={6} fill="#475569" />
        <g key={moveKey} className={moveKey > 0 ? 'scale-settle' : undefined}>
          <rect x={185} y={124} width={410} height={12} rx={6} fill="#334155" />
          <Pan cx={195} side={left} solved={solved} />
          <Pan cx={585} side={right} solved={solved} />
        </g>
        <circle cx={390} cy={130} r={15} fill={solved ? '#047857' : '#6D28D9'} stroke="#F8FAFC" strokeWidth={4} />
        <text x={390} y={88} textAnchor="middle" fontSize={16} fontWeight={600} fill={solved ? '#047857' : '#475569'}>
          {solved ? 'x is alone' : 'Balanced'}
        </text>
      </svg>
    </div>
  );
}

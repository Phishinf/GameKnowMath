import { useEffect, useRef, useState } from 'react';
import type { QuadraticMission } from '../types/game';
import { heightAt } from '../math/quadratics';
import type { QuadraticValues } from '../math/quadratics';

interface QuadraticStageProps {
  path: QuadraticMission['path'];
  values: QuadraticValues;
  status: 'idle' | 'wrong' | 'right';
}

const X_MAX = 14;
const Y_MIN = -3;
const Y_MAX = 10;
const sx = (x: number) => 50 + x * 50;
const sy = (y: number) => 20 + (Y_MAX - y) * 38;
const inView = (x: number, y: number) => x >= 0 && x <= X_MAX && y >= Y_MIN && y <= Y_MAX;
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

/** Shows the player's pads and ring. The path itself only appears once it is solved. */
export function QuadraticStage({ path, values, status }: QuadraticStageProps) {
  const [progress, setProgress] = useState(0);
  const frame = useRef(0);

  useEffect(() => {
    if (status !== 'right') return setProgress(0);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setProgress(1);
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - start) / 1600));
      setProgress(p);
      if (p < 1) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, [status]);

  const reach = Math.sqrt(-path.k / path.a);
  const start = path.h - reach;
  const ballX = start + 2 * reach * progress;
  const trail = Array.from({ length: 61 }, (_, i) => start + ((ballX - start) * i) / 60)
    .map((x) => `${sx(x)},${sy(heightAt(path, x))}`)
    .join(' ');

  const pads = [values.x1, values.x2].filter((x): x is number => x !== undefined && inView(x, 0));
  const { h, k } = values;
  const ring = h !== undefined && k !== undefined && inView(h, k) ? { x: h, y: k } : null;
  const checkedXs = status === 'wrong' ? [...pads, ...(ring ? [ring.x] : [])] : [];
  const tone = status === 'right' ? '#047857' : status === 'wrong' ? '#B91C1C' : '#0F172A';

  return (
    <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
      <svg viewBox="0 0 780 530" className="w-full block" role="img" aria-label="Coordinate grid showing your answers">
        <rect x={0} y={sy(0)} width={780} height={530 - sy(0)} fill="#E2E8F0" />
        <g stroke="#0F172A" strokeOpacity={0.09}>
          {range(0, X_MAX).map((x) => <line key={x} x1={sx(x)} x2={sx(x)} y1={sy(Y_MAX)} y2={sy(Y_MIN)} />)}
          {range(Y_MIN, Y_MAX).map((y) => <line key={y} y1={sy(y)} y2={sy(y)} x1={sx(0)} x2={sx(X_MAX)} />)}
        </g>
        <g stroke="#334155" strokeWidth={2}>
          <line x1={sx(0)} x2={sx(X_MAX)} y1={sy(0)} y2={sy(0)} />
          <line x1={sx(0)} x2={sx(0)} y1={sy(Y_MAX)} y2={sy(Y_MIN)} />
        </g>
        <g fill="#475569" fontSize={14} fontFamily="IBM Plex Mono, monospace">
          {range(1, X_MAX).map((x) => <text key={x} x={sx(x)} y={sy(0) + 34} textAnchor="middle">{x}</text>)}
          {range(0, 5).map((i) => <text key={i} x={sx(0) - 10} y={sy(i * 2) + 5} textAnchor="end">{i * 2}</text>)}
        </g>

        {/* After a miss, show the one point of the path above or below each guess */}
        {checkedXs.map((x, i) => {
          const y = heightAt(path, x);
          return inView(x, y) ? (
            <g key={i}>
              <line x1={sx(x)} x2={sx(x)} y1={sy(0)} y2={sy(y)} stroke="#B91C1C" strokeWidth={2} strokeDasharray="5 5" />
              <circle cx={sx(x)} cy={sy(y)} r={6} fill="#B45309" />
            </g>
          ) : null;
        })}

        {pads.map((x, i) => (
          <g key={i}>
            <rect x={sx(x) - 20} y={sy(0) - 5} width={40} height={10} rx={3} fill={tone} />
            <text x={sx(x)} y={sy(0) + 54} textAnchor="middle" fontSize={15} fontWeight={600} fill={tone}>
              x = {Number(x.toFixed(2))}
            </text>
          </g>
        ))}
        {ring && (
          <g>
            <circle cx={sx(ring.x)} cy={sy(ring.y)} r={15} fill="none" stroke={tone} strokeWidth={5} />
            <text x={sx(ring.x) + 26} y={sy(ring.y) + 5} fontSize={15} fontWeight={600} fill={tone}>
              ({Number(ring.x.toFixed(2))}, {Number(ring.y.toFixed(2))})
            </text>
          </g>
        )}
        {!ring && k !== undefined && inView(0, k) && (
          <line x1={sx(0)} x2={sx(X_MAX)} y1={sy(k)} y2={sy(k)} stroke={tone} strokeWidth={2} strokeDasharray="8 6" />
        )}

        {status === 'right' && (
          <g>
            <polyline points={trail} fill="none" stroke="#B45309" strokeWidth={4} strokeLinecap="round" />
            <circle cx={sx(ballX)} cy={sy(heightAt(path, ballX))} r={9} fill="#F59E0B" stroke="#78350F" strokeWidth={2} />
          </g>
        )}
      </svg>
    </div>
  );
}

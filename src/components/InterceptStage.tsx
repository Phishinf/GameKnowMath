import React, { useEffect, useRef } from 'react';
import type { InterceptMission } from '../types/game';

interface InterceptStageProps {
  mission: InterceptMission;
  m2: number;
  b2: number;
  guessX: number | null;
  guessY: number | null;
  onSelectCoord?: (x: number, y: number) => void;
  fireTrigger: number;
  lastHit: boolean | null;
}

const G_MIN = -6;
const G_MAX = 8;

export function InterceptStage({
  mission,
  m2,
  b2,
  guessX,
  guessY,
  onSelectCoord,
  fireTrigger,
  lastHit,
}: InterceptStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const stateRef = useRef({
    mission,
    m2,
    b2,
    guessX,
    guessY,
    lastHit,
    pulse: 0,
    flash: 0,
  });

  stateRef.current.mission = mission;
  stateRef.current.m2 = m2;
  stateRef.current.b2 = b2;
  stateRef.current.guessX = guessX;
  stateRef.current.guessY = guessY;
  stateRef.current.lastHit = lastHit;

  useEffect(() => {
    if (fireTrigger > 0) {
      stateRef.current.flash = 1.0;
    }
  }, [fireTrigger]);

  const getTransform = (w: number, h: number) => {
    const pad = 42;
    const size = Math.min(w - pad * 2, h - pad * 2);
    const ox = (w - size) / 2;
    const oy = (h - size) / 2;
    const toSX = (gx: number) => ox + ((gx - G_MIN) / (G_MAX - G_MIN)) * size;
    const toSY = (gy: number) => oy + ((G_MAX - gy) / (G_MAX - G_MIN)) * size;
    const toGX = (sx: number) => G_MIN + ((sx - ox) / size) * (G_MAX - G_MIN);
    const toGY = (sy: number) => G_MAX - ((sy - oy) / size) * (G_MAX - G_MIN);
    const unitPx = size / (G_MAX - G_MIN);
    return { ox, oy, size, toSX, toSY, toGX, toGY, unitPx };
  };

  useEffect(() => {
    let rafId = 0;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let lastTime = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const st = stateRef.current;
      st.pulse += dt * 3;
      if (st.flash > 0) st.flash = Math.max(0, st.flash - dt * 1.6);

      const parent = containerRef.current;
      if (!parent) {
        rafId = requestAnimationFrame(draw);
        return;
      }
      const rect = parent.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const cssW = Math.max(300, Math.floor(rect.width));
      const cssH = Math.max(300, Math.floor(rect.height));

      if (canvas.width !== cssW * dpr || canvas.height !== cssH * dpr) {
        canvas.width = cssW * dpr;
        canvas.height = cssH * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const tf = getTransform(cssW, cssH);
      const m = st.mission;

      // Background
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, cssW, cssH);

      // Subtle inner plot surface
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(tf.ox, tf.oy, tf.size, tf.size);
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1;
      ctx.strokeRect(tf.ox, tf.oy, tf.size, tf.size);

      // Grid lines
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.07)';
      ctx.lineWidth = 1;
      for (let g = G_MIN; g <= G_MAX; g++) {
        ctx.beginPath();
        ctx.moveTo(tf.toSX(g), tf.oy);
        ctx.lineTo(tf.toSX(g), tf.oy + tf.size);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(tf.ox, tf.toSY(g));
        ctx.lineTo(tf.ox + tf.size, tf.toSY(g));
        ctx.stroke();
      }

      // Main X & Y axes
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(tf.toSX(0), tf.oy);
      ctx.lineTo(tf.toSX(0), tf.oy + tf.size);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(tf.ox, tf.toSY(0));
      ctx.lineTo(tf.ox + tf.size, tf.toSY(0));
      ctx.stroke();

      // Tick numbers
      ctx.fillStyle = '#64748B';
      ctx.font = '500 10.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let g = G_MIN; g <= G_MAX; g += 2) {
        if (g === 0) continue;
        ctx.fillText(String(g), tf.toSX(g), tf.toSY(0) + 5);
      }
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let g = G_MIN; g <= G_MAX; g += 2) {
        if (g === 0) continue;
        ctx.fillText(String(g), tf.toSX(0) - 6, tf.toSY(g));
      }

      // Clip lines to plot rectangle
      ctx.save();
      ctx.beginPath();
      ctx.rect(tf.ox, tf.oy, tf.size, tf.size);
      ctx.clip();

      const drawLine = (slope: number, intercept: number, color: string, width: number, dashed = false) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.setLineDash(dashed ? [7, 5] : []);
        ctx.beginPath();
        ctx.moveTo(tf.toSX(G_MIN), tf.toSY(slope * G_MIN + intercept));
        ctx.lineTo(tf.toSX(G_MAX), tf.toSY(slope * G_MAX + intercept));
        ctx.stroke();
        ctx.setLineDash([]);
      };

      // Fixed Beam L1 (brass)
      drawLine(m.m1, m.b1, '#D97706', 3);

      // Player or Second Beam L2 (cerulean)
      if (m.mode === 'calibrate_line') {
        drawLine(st.m2, st.b2, '#0369A1', 3);
      } else {
        drawLine(m.m2, m.b2, '#0369A1', 3);
      }

      // Optional hazard or required anchor waypoint
      if (m.hazard) {
        const hx = tf.toSX(m.hazard.x);
        const hy = tf.toSY(m.hazard.y);
        if (m.hazard.r > 0) {
          // Obstacle to avoid
          const rp = m.hazard.r * tf.unitPx;
          ctx.fillStyle = 'rgba(220, 38, 38, 0.14)';
          ctx.strokeStyle = '#DC2626';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(hx, hy, rp, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#991B1B';
          ctx.font = '600 10px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(`Hazard (${m.hazard.x},${m.hazard.y})`, hx, hy - rp - 4);
        } else {
          // Required waypoint anchor
          ctx.fillStyle = '#0369A1';
          ctx.beginPath();
          ctx.arc(hx, hy, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = '#0C4A6E';
          ctx.font = '600 10.5px "IBM Plex Mono", monospace';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'bottom';
          ctx.fillText(`Relay (${m.hazard.x}, ${m.hazard.y})`, hx + 10, hy - 6);
        }
      }

      // Draw Target Relay Hub (in calibrate mode it's visible; in solve mode only flash after success!)
      if (m.mode === 'calibrate_line' || st.lastHit === true) {
        const ix = tf.toSX(m.ix);
        const iy = tf.toSY(m.iy);
        const pr = 12 + Math.sin(st.pulse) * 3;
        ctx.strokeStyle = st.lastHit ? 'rgba(4,120,87,0.45)' : 'rgba(4,120,87,0.28)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ix, iy, pr + st.flash * 14, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#047857';
        ctx.beginPath();
        ctx.moveTo(ix, iy - 9);
        ctx.lineTo(ix + 9, iy);
        ctx.lineTo(ix, iy + 9);
        ctx.lineTo(ix - 9, iy);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.fillStyle = '#065F46';
        ctx.font = '600 10.5px "IBM Plex Mono", monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(`Hub (${m.ix}, ${m.iy})`, ix + 12, iy - 6);
      }

      // Player's selected coordinate marker in solve_intersection mode
      if (m.mode === 'solve_intersection' && st.guessX !== null && st.guessY !== null) {
        const gx = tf.toSX(st.guessX);
        const gy = tf.toSY(st.guessY);
        ctx.fillStyle = st.lastHit === true ? '#047857' : st.lastHit === false ? '#DC2626' : '#0F172A';
        ctx.beginPath();
        ctx.arc(gx, gy, 7 + st.flash * 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        ctx.font = '600 11px "IBM Plex Mono", monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(`(${st.guessX}, ${st.guessY})`, gx + 10, gy + 6);
      }

      ctx.restore();

      // Axis titles
      ctx.fillStyle = '#475569';
      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText('x', tf.ox + tf.size - 4, tf.toSY(0) - 4);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('y', tf.toSX(0) + 6, tf.oy + 4);

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (mission.mode !== 'solve_intersection' || !onSelectCoord) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const tf = getTransform(rect.width, rect.height);
    const gx = Math.round(tf.toGX(e.clientX - rect.left));
    const gy = Math.round(tf.toGY(e.clientY - rect.top));
    if (gx >= G_MIN && gx <= G_MAX && gy >= G_MIN && gy <= G_MAX) {
      onSelectCoord(gx, gy);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full h-full min-h-[360px] rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
      <canvas
        ref={canvasRef}
        onClick={handleClick}
        className={`w-full h-full block ${mission.mode === 'solve_intersection' ? 'cursor-crosshair' : 'cursor-default'}`}
      />
      <div className="pointer-events-none absolute top-3 right-3 text-[11px] font-medium text-slate-600 bg-white/90 px-2.5 py-1 rounded-md border border-slate-200/80">
        {mission.mode === 'solve_intersection'
          ? 'Click grid to place (x, y) pin'
          : 'Calibrate Beam L₂ slope & intercept'}
      </div>
    </div>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import type { ParabolaMission } from '../types/game';

interface ParabolaStageProps {
  mission: ParabolaMission;
  a: number;
  h: number;
  k: number;
  showFullPreview: boolean;
  onVertexDrag?: (nextH: number, nextK: number) => void;
  fireTrigger: number;
  onFireResult: (hit: boolean, reason: string) => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

const WORLD_X_MIN = -1.5;
const WORLD_X_MAX = 14.5;
const WORLD_Y_MIN = -1.2;
const WORLD_Y_MAX = 11.2;

export function ParabolaStage({
  mission,
  a,
  h,
  k,
  showFullPreview,
  onVertexDrag,
  fireTrigger,
  onFireResult,
}: ParabolaStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [draggingVertex, setDraggingVertex] = useState(false);

  // Refs for animation loop so we don't restart RAF on slider move
  const stateRef = useRef({
    a,
    h,
    k,
    mission,
    showFullPreview,
    projectile: null as null | { x: number; trail: Array<{ x: number; y: number }>; active: boolean; hit: boolean; reason: string; finishedReported: boolean },
    particles: [] as Particle[],
    shake: 0,
    pulse: 0,
  });

  stateRef.current.a = a;
  stateRef.current.h = h;
  stateRef.current.k = k;
  stateRef.current.mission = mission;
  stateRef.current.showFullPreview = showFullPreview;

  // Trigger projectile launch
  useEffect(() => {
    if (fireTrigger === 0) return;
    stateRef.current.projectile = {
      x: mission.cannonX,
      trail: [{ x: mission.cannonX, y: evalY(mission.cannonX, a, h, k) }],
      active: true,
      hit: false,
      reason: '',
      finishedReported: false,
    };
    stateRef.current.particles = [];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fireTrigger]);

  // Reset projectile on mission change
  useEffect(() => {
    stateRef.current.projectile = null;
    stateRef.current.particles = [];
    stateRef.current.shake = 0;
  }, [mission.id]);

  const evalY = (x: number, ca: number, ch: number, ck: number) => ca * (x - ch) * (x - ch) + ck;

  const getTransform = (w: number, hPx: number) => {
    const padL = 44;
    const padR = 24;
    const padT = 24;
    const padB = 38;
    const plotW = Math.max(100, w - padL - padR);
    const plotH = Math.max(100, hPx - padT - padB);
    const toScreenX = (wx: number) => padL + ((wx - WORLD_X_MIN) / (WORLD_X_MAX - WORLD_X_MIN)) * plotW;
    const toScreenY = (wy: number) => padT + ((WORLD_Y_MAX - wy) / (WORLD_Y_MAX - WORLD_Y_MIN)) * plotH;
    const toWorldX = (sx: number) => WORLD_X_MIN + ((sx - padL) / plotW) * (WORLD_X_MAX - WORLD_X_MIN);
    const toWorldY = (sy: number) => WORLD_Y_MAX - ((sy - padT) / plotH) * (WORLD_Y_MAX - WORLD_Y_MIN);
    const scaleX = plotW / (WORLD_X_MAX - WORLD_X_MIN);
    const scaleY = plotH / (WORLD_Y_MAX - WORLD_Y_MIN);
    return { padL, padR, padT, padB, plotW, plotH, toScreenX, toScreenY, toWorldX, toWorldY, scaleX, scaleY };
  };

  useEffect(() => {
    let rafId = 0;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let lastTime = performance.now();

    const spawnBurst = (wx: number, wy: number, color: string, count: number) => {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const speed = 1.6 + Math.random() * 4.2;
        stateRef.current.particles.push({
          x: wx,
          y: wy,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed + 1.2,
          life: 1.0,
          color,
          size: 2.5 + Math.random() * 3.5,
        });
      }
    };

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      stateRef.current.pulse += dt * 2.8;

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

      // Apply micro-shake
      const st = stateRef.current;
      if (st.shake > 0.05) {
        ctx.translate((Math.random() - 0.5) * st.shake * 7, (Math.random() - 0.5) * st.shake * 7);
        st.shake *= Math.pow(0.04, dt);
      } else {
        st.shake = 0;
      }

      const tf = getTransform(cssW, cssH);

      // Sky / Drafting paper gradient
      const sky = ctx.createLinearGradient(0, 0, 0, cssH);
      sky.addColorStop(0, '#F1F5F9');
      sky.addColorStop(0.75, '#F8FAFC');
      sky.addColorStop(1, '#EEF2F6');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, cssW, cssH);

      // Subtle architectural mountain silhouettes
      ctx.fillStyle = '#E6ECF3';
      ctx.beginPath();
      ctx.moveTo(0, tf.toScreenY(0));
      ctx.lineTo(tf.toScreenX(1.5), tf.toScreenY(4.2));
      ctx.lineTo(tf.toScreenX(4.4), tf.toScreenY(2.2));
      ctx.lineTo(tf.toScreenX(8.0), tf.toScreenY(5.6));
      ctx.lineTo(tf.toScreenX(11.6), tf.toScreenY(3.1));
      ctx.lineTo(tf.toScreenX(14.5), tf.toScreenY(4.8));
      ctx.lineTo(cssW, tf.toScreenY(0));
      ctx.closePath();
      ctx.fill();

      // Coordinate grid lines
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.07)';
      ctx.lineWidth = 1;
      for (let gx = Math.ceil(WORLD_X_MIN); gx <= Math.floor(WORLD_X_MAX); gx++) {
        const sx = tf.toScreenX(gx);
        ctx.beginPath();
        ctx.moveTo(sx, tf.padT);
        ctx.lineTo(sx, cssH - tf.padB);
        ctx.stroke();
      }
      for (let gy = Math.ceil(WORLD_Y_MIN); gy <= Math.floor(WORLD_Y_MAX); gy++) {
        const sy = tf.toScreenY(gy);
        ctx.beginPath();
        ctx.moveTo(tf.padL, sy);
        ctx.lineTo(cssW - tf.padR, sy);
        ctx.stroke();
      }

      // Ground earth band (below y = 0)
      const groundY = tf.toScreenY(0);
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(0, groundY, cssW, cssH - groundY);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(0, groundY, cssW, 2);

      // Axes
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.6;
      const originX = tf.toScreenX(0);
      ctx.beginPath();
      ctx.moveTo(originX, tf.padT);
      ctx.lineTo(originX, cssH - tf.padB);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(tf.padL, groundY);
      ctx.lineTo(cssW - tf.padR, groundY);
      ctx.stroke();

      // Axis ticks & numbers
      ctx.fillStyle = '#475569';
      ctx.font = '500 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let gx = 0; gx <= 14; gx += 2) {
        const sx = tf.toScreenX(gx);
        ctx.fillText(String(gx), sx, groundY + 7);
      }
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let gy = 0; gy <= 10; gy += 2) {
        const sy = tf.toScreenY(gy);
        ctx.fillText(String(gy), tf.padL - 8, sy);
      }

      // Axis labels
      ctx.fillStyle = '#64748B';
      ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('x (m)', cssW - tf.padR, groundY + 22);
      ctx.textAlign = 'left';
      ctx.fillText('y (m)', tf.padL + 6, tf.padT + 8);

      const m = st.mission;

      // Elevated cannon ridge if cannonY > 0
      if (m.cannonY > 0) {
        ctx.fillStyle = '#94A3B8';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(tf.toScreenX(-1.5), groundY);
        ctx.lineTo(tf.toScreenX(-1.5), tf.toScreenY(m.cannonY));
        ctx.lineTo(tf.toScreenX(m.cannonX + 0.55), tf.toScreenY(m.cannonY));
        ctx.lineTo(tf.toScreenX(m.cannonX + 1.0), groundY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Elevated target pedestal if targetY > 0
      if (m.targetY > 0) {
        const tx = tf.toScreenX(m.targetX);
        const ty = tf.toScreenY(m.targetY);
        ctx.fillStyle = '#CBD5E1';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.4;
        ctx.fillRect(tx - 14, ty + 8, 28, groundY - (ty + 8));
        ctx.strokeRect(tx - 14, ty + 8, 28, groundY - (ty + 8));
      }

      // Draw limestone obstacles / viaduct walls
      m.obstacles.forEach((ob) => {
        const ox = tf.toScreenX(ob.x);
        const ow = ob.width * tf.scaleX;
        const oy = tf.toScreenY(ob.height);
        const oh = groundY - oy;

        ctx.fillStyle = '#475569';
        ctx.fillRect(ox, oy, ow, oh);
        // Stone cap
        ctx.fillStyle = '#334155';
        ctx.fillRect(ox - 3, oy, ow + 6, 6);
        // Hatch lines
        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 1;
        for (let hy = oy + 18; hy < groundY - 6; hy += 14) {
          ctx.beginPath();
          ctx.moveTo(ox + 2, hy);
          ctx.lineTo(ox + ow - 2, hy);
          ctx.stroke();
        }
        if (ob.label) {
          ctx.fillStyle = '#0F172A';
          ctx.font = '600 10px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(ob.label, ox + ow / 2, oy - 5);
        }
      });

      // Draw Parabola curve preview
      const startY = evalY(m.cannonX, st.a, st.h, st.k);
      const launchMismatch = Math.abs(startY - m.cannonY) > 0.35;

      ctx.save();
      ctx.beginPath();
      const maxX = st.showFullPreview && !m.partialPreview ? WORLD_X_MAX : m.cannonX + 3.2;
      let started = false;
      for (let wx = m.cannonX; wx <= maxX; wx += 0.12) {
        const wy = evalY(wx, st.a, st.h, st.k);
        if (wy < WORLD_Y_MIN - 1 || wy > WORLD_Y_MAX + 2) continue;
        const sx = tf.toScreenX(wx);
        const sy = tf.toScreenY(wy);
        if (!started) {
          ctx.moveTo(sx, sy);
          started = true;
        } else {
          ctx.lineTo(sx, sy);
        }
      }
      ctx.strokeStyle = launchMismatch ? 'rgba(220, 38, 38, 0.55)' : 'rgba(180, 83, 9, 0.65)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // If curve misses cannon origin, draw small indicator
      if (launchMismatch) {
        const sy = tf.toScreenY(Math.max(WORLD_Y_MIN, Math.min(WORLD_Y_MAX, startY)));
        ctx.fillStyle = '#DC2626';
        ctx.beginPath();
        ctx.arc(tf.toScreenX(m.cannonX), sy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '600 10px "IBM Plex Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`y(0)=${startY.toFixed(1)}`, tf.toScreenX(m.cannonX) + 9, sy + 3);
      }

      // Draw Draggable Vertex Handle (only when not blind shot or when unlocked)
      if (!m.partialPreview || (!m.lockH || !m.lockK)) {
        const vx = tf.toScreenX(st.h);
        const vy = tf.toScreenY(st.k);
        if (vy >= tf.padT - 10 && vy <= cssH - tf.padB + 10) {
          // Dashed symmetry guide line
          ctx.strokeStyle = 'rgba(180, 83, 9, 0.22)';
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(vx, vy);
          ctx.lineTo(vx, groundY);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = '#B45309';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(vx, vy, 7.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#92400E';
          ctx.font = '600 10.5px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(`V(${st.h.toFixed(1)}, ${st.k.toFixed(1)})`, vx, vy - 11);
        }
      }

      // Draw Target Beacon
      const tx = tf.toScreenX(m.targetX);
      const ty = tf.toScreenY(m.targetY);
      const rPx = Math.max(12, m.targetRadius * Math.min(tf.scaleX, tf.scaleY));
      const pulseRing = rPx + 4 + Math.sin(st.pulse) * 3.5;

      ctx.strokeStyle = 'rgba(4, 120, 87, 0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tx, ty, pulseRing, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(4, 120, 87, 0.14)';
      ctx.beginPath();
      ctx.arc(tx, ty, rPx, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#047857';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(tx, ty, rPx * 0.65, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#047857';
      ctx.beginPath();
      ctx.arc(tx, ty, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#065F46';
      ctx.font = '600 10.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(`Target (${m.targetX}, ${m.targetY})`, tx, ty - rPx - 8);

      // Draw Brass Cannon at (cannonX, cannonY)
      const cx = tf.toScreenX(m.cannonX);
      const cy = tf.toScreenY(m.cannonY);
      const slope = 2 * st.a * (m.cannonX - st.h);
      const barrelAngle = -Math.atan2(slope * tf.scaleY, tf.scaleX);

      ctx.save();
      ctx.translate(cx, cy);
      // Base mount
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(0, 6, 11, Math.PI, 0);
      ctx.fill();
      // Rotating barrel
      ctx.rotate(barrelAngle);
      ctx.fillStyle = '#B45309';
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 1.6;
      ctx.fillRect(-6, -6, 30, 12);
      ctx.strokeRect(-6, -6, 30, 12);
      ctx.fillStyle = '#FDE68A';
      ctx.fillRect(21, -7.5, 5, 15);
      ctx.strokeRect(21, -7.5, 5, 15);
      ctx.restore();

      // Cannon coordinate label
      ctx.fillStyle = '#334155';
      ctx.font = '600 10.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(`(${m.cannonX}, ${m.cannonY})`, cx + 6, cy - 16);

      // Update & draw projectile
      const proj = st.projectile;
      if (proj) {
        if (proj.active) {
          const speed = 7.4; // world units/sec
          const nextX = proj.x + speed * dt;
          const steps = 6;
          for (let s = 1; s <= steps; s++) {
            const sampleX = proj.x + ((nextX - proj.x) * s) / steps;
            const sampleY = evalY(sampleX, st.a, st.h, st.k);
            proj.trail.push({ x: sampleX, y: sampleY });

            // First-sample check: curve must start near the cannon muzzle!
            if (proj.trail.length === 2 && Math.abs(evalY(m.cannonX, st.a, st.h, st.k) - m.cannonY) > 0.55) {
              const startVal = evalY(m.cannonX, st.a, st.h, st.k);
              proj.active = false;
              proj.hit = false;
              proj.reason = `Curve starts at y(0) = ${startVal.toFixed(2)}, not ${m.cannonY}. Adjust k or a so it passes through the cannon!`;
              st.shake = 0.6;
              spawnBurst(m.cannonX, startVal, '#DC2626', 14);
              break;
            }

            // Obstacle collision check
            const hitObs = m.obstacles.find(
              (ob) => sampleX >= ob.x && sampleX <= ob.x + ob.width && sampleY <= ob.height
            );
            if (hitObs) {
              proj.active = false;
              proj.hit = false;
              proj.reason = `Blocked by the ${hitObs.height} m viaduct near x = ${(hitObs.x + hitObs.width / 2).toFixed(1)}. Raise vertex k higher!`;
              st.shake = 1.0;
              spawnBurst(sampleX, sampleY, '#DC2626', 18);
              break;
            }

            // Target hit check
            const dist = Math.hypot(sampleX - m.targetX, sampleY - m.targetY);
            if (dist <= m.targetRadius + 0.16) {
              proj.active = false;
              proj.hit = true;
              proj.reason = `Direct impact! y(${m.targetX}) = ${evalY(m.targetX, st.a, st.h, st.k).toFixed(2)} hits (${m.targetX}, ${m.targetY}).`;
              st.shake = 0.7;
              spawnBurst(m.targetX, m.targetY, '#047857', 26);
              spawnBurst(m.targetX, m.targetY, '#D97706', 14);
              break;
            }

            // Out of bounds
            if (sampleX > WORLD_X_MAX || sampleY < -0.6 || sampleY > WORLD_Y_MAX + 2.5) {
              proj.active = false;
              proj.hit = false;
              proj.reason =
                sampleY < -0.6
                  ? `Fell short at x = ${sampleX.toFixed(1)}. Increase height k or flatten |a|.`
                  : `Overshot the target beacon. Try lowering k or making a more negative.`;
              st.shake = 0.45;
              spawnBurst(sampleX, Math.max(0, sampleY), '#B45309', 12);
              break;
            }
          }
          proj.x = nextX;
        }

        // Draw trail
        if (proj.trail.length > 1) {
          ctx.beginPath();
          proj.trail.forEach((pt, idx) => {
            const sx = tf.toScreenX(pt.x);
            const sy = tf.toScreenY(pt.y);
            if (idx === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          });
          ctx.strokeStyle = proj.hit ? '#047857' : '#D97706';
          ctx.lineWidth = 3.2;
          ctx.stroke();

          const head = proj.trail[proj.trail.length - 1];
          const hx = tf.toScreenX(head.x);
          const hy = tf.toScreenY(head.y);
          ctx.fillStyle = proj.hit ? '#047857' : '#F59E0B';
          ctx.beginPath();
          ctx.arc(hx, hy, 6.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        if (!proj.active && !proj.finishedReported) {
          proj.finishedReported = true;
          onFireResult(proj.hit, proj.reason);
        }
      }

      // Particles
      for (let i = st.particles.length - 1; i >= 0; i--) {
        const p = st.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy -= 5.8 * dt;
        p.life -= dt * 1.45;
        if (p.life <= 0) {
          st.particles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(tf.toScreenX(p.x), tf.toScreenY(p.y), p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [onFireResult]);

  // Direct pointer drag on vertex handle
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!onVertexDrag || mission.partialPreview) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const tf = getTransform(rect.width, rect.height);
    const vx = tf.toScreenX(h);
    const vy = tf.toScreenY(k);
    if (Math.hypot(sx - vx, sy - vy) <= 26) {
      setDraggingVertex(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingVertex || !onVertexDrag) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const tf = getTransform(rect.width, rect.height);
    const nextH = mission.lockH
      ? h
      : Math.max(1, Math.min(12, Math.round(tf.toWorldX(e.clientX - rect.left) * 10) / 10));
    const nextK = mission.lockK
      ? k
      : Math.max(1, Math.min(10.5, Math.round(tf.toWorldY(e.clientY - rect.top) * 10) / 10));
    onVertexDrag(nextH, nextK);
  };

  const handlePointerUp = () => setDraggingVertex(false);

  return (
    <div ref={containerRef} className="relative w-full h-full min-h-[360px] rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
      <canvas
        ref={canvasRef}
        className={`w-full h-full block touch-none ${draggingVertex ? 'cursor-grabbing' : !mission.partialPreview ? 'cursor-grab' : 'cursor-default'}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      />
      {!mission.partialPreview && (
        <div className="pointer-events-none absolute top-3 right-3 text-[11px] font-medium text-slate-600 bg-white/90 px-2.5 py-1 rounded-md border border-slate-200/80">
          Drag vertex V(h, k) on canvas
        </div>
      )}
      {mission.partialPreview && (
        <div className="pointer-events-none absolute top-3 right-3 text-[11px] font-semibold text-amber-800 bg-amber-50/95 px-2.5 py-1 rounded-md border border-amber-200">
          Blind shot — preview limited
        </div>
      )}
    </div>
  );
}

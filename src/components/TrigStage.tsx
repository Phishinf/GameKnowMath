import { useEffect, useRef } from 'react';
import type { TrigMission } from '../types/game';

interface TrigStageProps {
  mission: TrigMission;
  playerValue: number;
  fireTrigger: number;
  onFireResult: (hit: boolean, reason: string) => void;
}

export function TrigStage({ mission, playerValue, fireTrigger, onFireResult }: TrigStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const stateRef = useRef({
    mission,
    playerValue,
    beamProgress: 0,
    beamActive: false,
    beamResultReported: true,
    beamHit: false,
    pulse: 0,
  });

  stateRef.current.mission = mission;
  stateRef.current.playerValue = playerValue;

  useEffect(() => {
    if (fireTrigger === 0) return;
    const expected =
      mission.mode === 'find_angle'
        ? mission.angleDeg
        : mission.mode === 'find_height'
        ? mission.height
        : mission.mode === 'find_hypotenuse'
        ? mission.hypotenuse
        : mission.base;
    const diff = Math.abs(playerValue - expected);
    const hit = diff <= mission.tolerance;

    stateRef.current.beamProgress = 0;
    stateRef.current.beamActive = true;
    stateRef.current.beamResultReported = false;
    stateRef.current.beamHit = hit;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fireTrigger]);

  useEffect(() => {
    stateRef.current.beamProgress = 0;
    stateRef.current.beamActive = false;
    stateRef.current.beamResultReported = true;
    stateRef.current.beamHit = false;
  }, [mission.id]);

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

      const m = st.mission;

      // Sky gradient tailored by scenario
      const sky = ctx.createLinearGradient(0, 0, 0, cssH);
      sky.addColorStop(0, '#EDF4FA');
      sky.addColorStop(0.75, '#F8FAFC');
      sky.addColorStop(1, '#E2ECF5');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, cssW, cssH);

      // Subtle architectural radial protractor background from origin
      const padL = 72;
      const padR = 72;
      const padT = 56;
      const padB = 64;
      const ox = padL;
      const oy = cssH - padB;

      const maxBase = Math.max(m.base * 1.25, m.mode === 'find_base' ? st.playerValue * 1.15 : m.base);
      const maxHeight = Math.max(m.height * 1.28, m.mode === 'find_height' ? st.playerValue * 1.15 : m.height);
      const scale = Math.min((cssW - padL - padR) / maxBase, (cssH - padT - padB) / maxHeight);

      // Subtle degree arcs
      ctx.strokeStyle = 'rgba(3, 105, 161, 0.08)';
      ctx.lineWidth = 1;
      for (let r = 80; r <= Math.max(cssW, cssH); r += 80) {
        ctx.beginPath();
        ctx.arc(ox, oy, r, -Math.PI / 2, 0);
        ctx.stroke();
      }

      // Water/Horizon ground band
      ctx.fillStyle = '#CBDCEB';
      ctx.fillRect(0, oy, cssW, cssH - oy);
      ctx.fillStyle = '#0369A1';
      ctx.fillRect(0, oy, cssW, 2);

      // Actual target coordinates
      const targetX = ox + m.base * scale;
      const targetY = oy - m.height * scale;

      // Player's live triangle coordinates
      let pBase = m.base;
      let pHeight = m.height;
      let pAngleRad = (m.angleDeg * Math.PI) / 180;
      if (m.mode === 'find_angle') {
        pAngleRad = (st.playerValue * Math.PI) / 180;
        pHeight = m.base * Math.tan(pAngleRad);
      } else if (m.mode === 'find_height') {
        pHeight = st.playerValue;
      } else if (m.mode === 'find_base') {
        pBase = st.playerValue;
      } else if (m.mode === 'find_hypotenuse') {
        const ratio = Math.max(0.1, st.playerValue / m.hypotenuse);
        pBase = m.base * ratio;
        pHeight = m.height * ratio;
      }

      const endX = ox + pBase * scale;
      const endY = oy - pHeight * scale;

      // Reference right-triangle target outline (subtle)
      ctx.fillStyle = 'rgba(3, 105, 161, 0.06)';
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(targetX, oy);
      ctx.lineTo(targetX, targetY);
      ctx.closePath();
      ctx.fill();

      // Right angle square at target base
      const sq = 13;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(targetX - sq, oy - sq, sq, sq);

      // Base dashed line (adjacent)
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(targetX, oy);
      ctx.stroke();

      // Vertical line (opposite)
      ctx.beginPath();
      ctx.moveTo(targetX, oy);
      ctx.lineTo(targetX, targetY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Player's active beam guide
      ctx.strokeStyle = 'rgba(3, 105, 161, 0.55)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(endX, endY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Live protractor angle arc
      const arcR = Math.min(58, Math.max(36, Math.hypot(endX - ox, endY - oy) * 0.25));
      ctx.fillStyle = 'rgba(3, 105, 161, 0.14)';
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.arc(ox, oy, arcR, -pAngleRad, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0369A1';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(ox, oy, arcR, -pAngleRad, 0);
      ctx.stroke();

      // Angle label
      const angleLabelText =
        m.mode === 'find_angle' ? `θ = ${st.playerValue.toFixed(1)}°` : `${m.angleDeg.toFixed(1)}°`;
      ctx.fillStyle = '#0C4A6E';
      ctx.font = '600 12px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        angleLabelText,
        ox + (arcR + 10) * Math.cos(-pAngleRad / 2),
        oy + (arcR + 10) * Math.sin(-pAngleRad / 2)
      );

      // Adjacent (base) label
      ctx.fillStyle = m.mode === 'find_base' ? '#0369A1' : '#1E293B';
      ctx.font = '600 12px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(
        m.mode === 'find_base' ? `d = ${st.playerValue.toFixed(1)} m` : `${m.base} m`,
        (ox + targetX) / 2,
        oy + 12
      );

      // Opposite (height) label
      ctx.fillStyle = m.mode === 'find_height' ? '#0369A1' : '#1E293B';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        m.mode === 'find_height' ? `h = ${st.playerValue.toFixed(1)} m` : `${m.height} m`,
        targetX + 12,
        (oy + targetY) / 2
      );

      // Hypotenuse label
      ctx.fillStyle = m.mode === 'find_hypotenuse' ? '#0369A1' : '#475569';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText(
        m.mode === 'find_hypotenuse' ? `r = ${st.playerValue.toFixed(1)} m` : 'r = ?',
        (ox + targetX) / 2 - 12,
        (oy + targetY) / 2 - 8
      );

      // Animated beam firing
      if (st.beamActive) {
        st.beamProgress = Math.min(1, st.beamProgress + dt * 2.8);
        const bx = ox + (endX - ox) * st.beamProgress;
        const by = oy + (endY - oy) * st.beamProgress;

        ctx.strokeStyle = st.beamHit ? 'rgba(4, 120, 87, 0.35)' : 'rgba(217, 119, 6, 0.35)';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(bx, by);
        ctx.stroke();

        ctx.strokeStyle = st.beamHit ? '#047857' : '#D97706';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(bx, by);
        ctx.stroke();

        if (st.beamProgress >= 1 && !st.beamResultReported) {
          st.beamResultReported = true;
          const expected =
            m.mode === 'find_angle'
              ? m.angleDeg
              : m.mode === 'find_height'
              ? m.height
              : m.mode === 'find_hypotenuse'
              ? m.hypotenuse
              : m.base;
          const msg = st.beamHit
            ? `Beacon locked! Exact value is ${expected}${m.unit} (you entered ${st.playerValue.toFixed(1)}${m.unit}).`
            : `Beam missed the prism (entered ${st.playerValue.toFixed(1)}${m.unit}). Re-check your trig ratio!`;
          onFireResult(st.beamHit, msg);
        }
      }

      // Draw Lighthouse origin emitter
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(ox - 10, oy - 14, 20, 14);
      ctx.fillStyle = '#0369A1';
      ctx.beginPath();
      ctx.arc(ox, oy, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Draw Target Prism at (targetX, targetY)
      const pulseR = 16 + Math.sin(st.pulse) * 3.5;
      ctx.strokeStyle = st.beamHit && st.beamProgress >= 1 ? 'rgba(4,120,87,0.4)' : 'rgba(180,83,9,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(targetX, targetY, pulseR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = st.beamHit && st.beamProgress >= 1 ? '#047857' : '#D97706';
      ctx.beginPath();
      ctx.moveTo(targetX, targetY - 12);
      ctx.lineTo(targetX + 10, targetY);
      ctx.lineTo(targetX, targetY + 12);
      ctx.lineTo(targetX - 10, targetY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Player's marker dot at end of beam (helps visually compare when tuning height/base/hyp)
      if (m.mode !== 'find_angle' || Math.hypot(endX - targetX, endY - targetY) > 6) {
        ctx.fillStyle = '#0369A1';
        ctx.beginPath();
        ctx.arc(endX, endY, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [onFireResult]);

  return (
    <div ref={containerRef} className="relative w-full h-full min-h-[360px] rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
      <canvas ref={canvasRef} className="w-full h-full block" />
      <div className="pointer-events-none absolute top-3 right-3 text-[11px] font-medium text-slate-600 bg-white/90 px-2.5 py-1 rounded-md border border-slate-200/80">
        {mission.mode === 'find_angle'
          ? 'Solve elevation angle θ'
          : mission.mode === 'find_height'
          ? 'Solve opposite height h'
          : mission.mode === 'find_hypotenuse'
          ? 'Solve hypotenuse length r'
          : 'Solve adjacent span d'}
      </div>
    </div>
  );
}

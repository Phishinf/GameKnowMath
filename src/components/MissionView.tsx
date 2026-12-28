import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  HelpCircle,
  RefreshCw,
  Star,
  Target,
  Volume2,
  VolumeX,
  AlertCircle,
} from 'lucide-react';
import type { CanvasMission, InterceptMission, ParabolaMission, TrigMission } from '../types/game';
import { STAR_BONUS, missionStars } from '../math/engine';
import { MathText } from './MathText';
import { NumberField } from './NumberField';
import { ParabolaStage } from './ParabolaStage';
import { TrigStage } from './TrigStage';
import { InterceptStage } from './InterceptStage';
import { playBeaconSweep, playClick, playLaunch, playMiss, playSuccess } from '../utils/audio';

interface MissionViewProps {
  mission: CanvasMission;
  realmTotal: number;
  isEndless: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onBackToMap: () => void;
  onComplete: (stars: number, attempts: number, xpEarned: number) => void;
  onNextMission: () => void;
  hasNextMission: boolean;
}

export function MissionView({
  mission,
  realmTotal,
  isEndless,
  muted,
  onToggleMute,
  onBackToMap,
  onComplete,
  onNextMission,
  hasNextMission,
}: MissionViewProps) {
  const [attempts, setAttempts] = useState(0);
  const [hintOpen, setHintOpen] = useState(false);
  const [usedHint, setUsedHint] = useState(false);
  const [solved, setSolved] = useState(false);
  const [earnedStars, setEarnedStars] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [fireTrigger, setFireTrigger] = useState(0);
  const [isFiring, setIsFiring] = useState(false);

  // Parabola state
  const pMission = mission.realm === 'parabola' ? (mission as ParabolaMission) : null;
  const [pA, setPA] = useState(pMission ? pMission.initialA : -0.2);
  const [pH, setPH] = useState(pMission ? pMission.initialH : 5);
  const [pK, setPK] = useState(pMission ? pMission.initialK : 5);
  const [showFullPreview, setShowFullPreview] = useState(mission.difficulty === 'Foundations');
  const [usedPreview, setUsedPreview] = useState(false);

  // Trig state
  const tMission = mission.realm === 'trig' ? (mission as TrigMission) : null;
  const [tVal, setTVal] = useState(tMission ? tMission.initialValue : 45);

  // Intercept state
  const iMission = mission.realm === 'intercept' ? (mission as InterceptMission) : null;
  const [iM2, setIM2] = useState(iMission?.initialM2 ?? 0);
  const [iB2, setIB2] = useState(iMission?.initialB2 ?? 0);
  const [guessX, setGuessX] = useState<number | null>(null);
  const [guessY, setGuessY] = useState<number | null>(null);
  const [lastInterceptHit, setLastInterceptHit] = useState<boolean | null>(null);

  // Reset all controls when mission changes
  useEffect(() => {
    setAttempts(0);
    setHintOpen(false);
    setUsedHint(false);
    setSolved(false);
    setEarnedStars(0);
    setFeedback(null);
    setFireTrigger(0);
    setIsFiring(false);
    setLastInterceptHit(null);
    setGuessX(null);
    setGuessY(null);
    // Past Foundations the curve starts hidden, so the shot has to be calculated
    setShowFullPreview(mission.difficulty === 'Foundations');
    setUsedPreview(false);

    if (mission.realm === 'parabola') {
      setPA(mission.initialA);
      setPH(mission.initialH);
      setPK(mission.initialK);
    } else if (mission.realm === 'trig') {
      setTVal(mission.initialValue);
    } else {
      setIM2(mission.initialM2 ?? 0);
      setIB2(mission.initialB2 ?? 0);
    }
  }, [mission]);

  const finishSuccess = useCallback(
    (nextAttempts: number, text: string) => {
      playSuccess(muted);
      const stars = missionStars(nextAttempts, usedHint || usedPreview);
      setEarnedStars(stars);
      setSolved(true);
      setFeedback({ ok: true, text });
      onComplete(stars, nextAttempts, mission.xpReward + STAR_BONUS[stars]);
    },
    [mission.xpReward, muted, onComplete, usedHint, usedPreview]
  );

  const handleStageResult = useCallback(
    (hit: boolean, reason: string) => {
      setIsFiring(false);
      if (hit) {
        finishSuccess(attempts, reason);
      } else {
        playMiss(muted);
        setFeedback({ ok: false, text: reason });
      }
    },
    [attempts, finishSuccess, muted]
  );

  const handleLaunchAction = () => {
    if (isFiring || solved) return;
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    setFeedback(null);

    if (mission.realm === 'parabola') {
      playLaunch(muted);
      setIsFiring(true);
      setFireTrigger((c) => c + 1);
      return;
    }

    if (mission.realm === 'trig') {
      playBeaconSweep(muted);
      setIsFiring(true);
      setFireTrigger((c) => c + 1);
      return;
    }

    // Intercept verification is immediate + canvas pulse
    const im = mission as InterceptMission;
    setFireTrigger((c) => c + 1);
    if (im.mode === 'solve_intersection') {
      if (guessX === null || guessY === null) {
        setFeedback({ ok: false, text: 'Enter or click coordinates (x, y) on the grid first.' });
        setAttempts(attempts);
        return;
      }
      const hit = Math.abs(guessX - im.ix) <= 0.1 && Math.abs(guessY - im.iy) <= 0.1;
      setLastInterceptHit(hit);
      if (hit) {
        finishSuccess(nextAttempts, `Intersection locked at (${im.ix}, ${im.iy})! Both equations balance.`);
      } else {
        playMiss(muted);
        const y1 = im.m1 * guessX + im.b1;
        const y2 = im.m2 * guessX + im.b2;
        setFeedback({
          ok: false,
          text: `At x = ${guessX}, L₁ gives y = ${y1.toFixed(1)} while L₂ gives y = ${y2.toFixed(1)}. Try again!`,
        });
      }
    } else {
      // calibrate_line
      const yAtHub = iM2 * im.ix + iB2;
      const hubDist = Math.abs(yAtHub - im.iy);
      if (hubDist > 0.25) {
        playMiss(muted);
        setLastInterceptHit(false);
        setFeedback({
          ok: false,
          text: `At x = ${im.ix}, your Beam L₂ reaches y = ${yAtHub.toFixed(2)} instead of ${im.iy}.`,
        });
        return;
      }

      if (im.hazard) {
        if (im.hazard.r > 0) {
          // Shortest point-to-line distance from hazard (hx, hy) to y = m2*x + b2
          const dist = Math.abs(iM2 * im.hazard.x - im.hazard.y + iB2) / Math.hypot(iM2, 1);
          if (dist < im.hazard.r) {
            playMiss(muted);
            setLastInterceptHit(false);
            setFeedback({
              ok: false,
              text: `Beam L₂ clips the hazard pillar at (${im.hazard.x}, ${im.hazard.y}). Adjust m₂ and b₂ to steer around it!`,
            });
            return;
          }
        } else {
          // Required waypoint pass-through check
          const yAtRelay = iM2 * im.hazard.x + iB2;
          if (Math.abs(yAtRelay - im.hazard.y) > 0.25) {
            playMiss(muted);
            setLastInterceptHit(false);
            setFeedback({
              ok: false,
              text: `Beam L₂ passes through (${im.ix}, ${im.iy}) but misses the ridge relay (${im.hazard.x}, ${im.hazard.y})!`,
            });
            return;
          }
        }
      }

      setLastInterceptHit(true);
      finishSuccess(nextAttempts, `Beam L₂ calibrated cleanly through (${im.ix}, ${im.iy})!`);
    }
  };

  const handleResetInputs = () => {
    playClick(muted);
    setFeedback(null);
    setLastInterceptHit(null);
    if (mission.realm === 'parabola') {
      setPA(mission.initialA);
      setPH(mission.initialH);
      setPK(mission.initialK);
    } else if (mission.realm === 'trig') {
      setTVal(mission.initialValue);
    } else {
      setIM2(mission.initialM2 ?? 0);
      setIB2(mission.initialB2 ?? 0);
      setGuessX(null);
      setGuessY(null);
    }
  };

  const toggleHint = () => {
    playClick(muted);
    if (!hintOpen) setUsedHint(true);
    setHintOpen((v) => !v);
  };

  const formatSigned = (val: number, decimals = 2) => {
    const abs = Math.abs(val).toFixed(decimals).replace(/\.?0+$/, '');
    return val >= 0 ? `+ ${abs || '0'}` : `- ${abs || '0'}`;
  };

  const parabolaLatex = `y = ${pA.toFixed(2).replace(/\.?0+$/, '')}(x ${formatSigned(-pH, 1)})^2 ${formatSigned(pK, 2)}`;
  const interceptL2Latex = `y = ${iM2.toFixed(1).replace(/\.0$/, '')}x ${formatSigned(iB2, 1)}`;

  const realmLabel =
    mission.realm === 'parabola'
      ? 'Parabola Cannon'
      : mission.realm === 'trig'
      ? 'Trig Beacon'
      : 'Intercept Grid';

  const actionLabel =
    mission.realm === 'parabola'
      ? isFiring
        ? 'Firing...'
        : 'Fire Cannon'
      : mission.realm === 'trig'
      ? isFiring
        ? 'Locking...'
        : 'Lock Beacon'
      : 'Verify Crossing';

  return (
    <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-6">
      {/* Mission Sub-Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="flex items-center gap-4 min-w-0">
          <button
            onClick={() => {
              playClick(muted);
              onBackToMap();
            }}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Map</span>
          </button>
          <span className="text-slate-300" aria-hidden="true">/</span>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500 whitespace-nowrap">
              <span>{realmLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{isEndless ? 'Endless Practice' : `Mission ${mission.index} of ${realmTotal}`}</span>
              <span aria-hidden="true">·</span>
              <span>{mission.difficulty}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight truncate">
              {mission.title}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-5 shrink-0 text-sm text-slate-600 tabular-nums">
          <span>Attempts: <strong className="font-semibold text-slate-900">{attempts}</strong></span>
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

      {/* Two-Zone Sandbox Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6 items-stretch">
        {/* Left Interactive Stage (~64%) */}
        <div className="lg:col-span-8 flex flex-col min-h-[420px] lg:min-h-[540px]">
          {mission.realm === 'parabola' && (
            <ParabolaStage
              mission={mission}
              a={pA}
              h={pH}
              k={pK}
              showFullPreview={showFullPreview}
              onVertexDrag={(nextH, nextK) => {
                setPH(nextH);
                setPK(nextK);
                setFeedback(null);
              }}
              fireTrigger={fireTrigger}
              onFireResult={handleStageResult}
            />
          )}
          {mission.realm === 'trig' && (
            <TrigStage
              mission={mission}
              playerValue={tVal}
              fireTrigger={fireTrigger}
              onFireResult={handleStageResult}
            />
          )}
          {mission.realm === 'intercept' && (
            <InterceptStage
              mission={mission}
              m2={iM2}
              b2={iB2}
              guessX={guessX}
              guessY={guessY}
              onSelectCoord={(gx, gy) => {
                playClick(muted);
                setGuessX(gx);
                setGuessY(gy);
                setLastInterceptHit(null);
                setFeedback(null);
              }}
              fireTrigger={fireTrigger}
              lastHit={lastInterceptHit}
            />
          )}
        </div>

        {/* Right Control & Concept Deck (~36%) */}
        <div className="lg:col-span-4 flex flex-col gap-5 bg-white border border-slate-200 rounded-xl p-6">
          {/* Mission Brief */}
          <div>
            <p className="text-sm leading-relaxed text-slate-700">{mission.brief}</p>
          </div>

          {/* Live Equation Readout */}
          <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-4 py-3.5">
            {mission.realm === 'parabola' && (
              <div>
                <div className="text-[11px] font-medium text-slate-500 mb-1">Active Trajectory Equation</div>
                <div className="text-base text-slate-900 overflow-x-auto">
                  <MathText latex={parabolaLatex} block />
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono text-slate-500 tabular-nums">
                  <span>y(0) = {(pA * pH * pH + pK).toFixed(2)}</span>
                  <span>Vertex ({pH.toFixed(1)}, {pK.toFixed(1)})</span>
                </div>
              </div>
            )}

            {mission.realm === 'trig' && (
              <div>
                <div className="text-[11px] font-medium text-slate-500 mb-1">Right-Triangle Setup</div>
                <div className="text-sm text-slate-900 overflow-x-auto">
                  <MathText
                    latex={
                      mission.mode === 'find_angle'
                        ? `\\tan\\theta = \\frac{${mission.height}}{${mission.base}} \\implies \\theta = ${tVal.toFixed(1)}^\\circ`
                        : mission.mode === 'find_height'
                        ? `\\tan(${mission.angleDeg}^\\circ) = \\frac{h}{${mission.base}} \\implies h = ${tVal.toFixed(1)}\\text{ m}`
                        : mission.mode === 'find_hypotenuse'
                        ? `\\cos(${mission.angleDeg}^\\circ) = \\frac{${mission.base}}{r} \\implies r = ${tVal.toFixed(1)}\\text{ m}`
                        : `\\tan(${mission.angleDeg}^\\circ) = \\frac{${mission.height}}{d} \\implies d = ${tVal.toFixed(1)}\\text{ m}`
                    }
                    block
                  />
                </div>
              </div>
            )}

            {mission.realm === 'intercept' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-amber-800">Beam L₁ (Fixed)</span>
                  <MathText latex={mission.l1LabelLatex} className="text-sm text-slate-900" />
                </div>
                <div className="h-px bg-slate-200/80" />
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-sky-800">
                    {mission.mode === 'calibrate_line' ? 'Beam L₂ (Yours)' : 'Beam L₂ (Fixed)'}
                  </span>
                  <MathText
                    latex={mission.mode === 'calibrate_line' ? interceptL2Latex : mission.l2LabelLatex}
                    className="text-sm text-slate-900"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Interactive Parameter Controls */}
          <div className="space-y-4">
            {mission.realm === 'parabola' && (
              <>
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <label htmlFor="slider-a" className="font-medium text-slate-700">Curvature (a)</label>
                    <NumberField label="Curvature a" value={pA} min={-0.6} max={-0.05} disabled={mission.lockA || solved} onChange={(v) => { setPA(v); setFeedback(null); }} />
                  </div>
                  <input
                    id="slider-a"
                    type="range"
                    min={-0.6}
                    max={-0.05}
                    step={0.01}
                    value={pA}
                    disabled={mission.lockA || solved}
                    onChange={(e) => {
                      setPA(parseFloat(e.target.value));
                      setFeedback(null);
                    }}
                    className="draft-slider accent-amber"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <label htmlFor="slider-h" className="font-medium text-slate-700">
                      Vertex X (h) {mission.lockH ? '· Locked' : ''}
                    </label>
                    <NumberField label="Vertex h" value={pH} min={1} max={12} disabled={mission.lockH || solved} onChange={(v) => { setPH(v); setFeedback(null); }} />
                  </div>
                  <input
                    id="slider-h"
                    type="range"
                    min={1}
                    max={12}
                    step={0.1}
                    value={pH}
                    disabled={mission.lockH || solved}
                    onChange={(e) => {
                      setPH(parseFloat(e.target.value));
                      setFeedback(null);
                    }}
                    className="draft-slider accent-amber"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <label htmlFor="slider-k" className="font-medium text-slate-700">Peak Height (k)</label>
                    <NumberField label="Vertex k" value={pK} min={1} max={10.5} disabled={mission.lockK || solved} onChange={(v) => { setPK(v); setFeedback(null); }} />
                  </div>
                  <input
                    id="slider-k"
                    type="range"
                    min={1}
                    max={10.5}
                    step={0.05}
                    value={pK}
                    disabled={mission.lockK || solved}
                    onChange={(e) => {
                      setPK(parseFloat(e.target.value));
                      setFeedback(null);
                    }}
                    className="draft-slider accent-amber"
                  />
                </div>
                {!mission.partialPreview && (
                  <button
                    type="button"
                    onClick={() => {
                      playClick(muted);
                      if (!showFullPreview && mission.difficulty !== 'Foundations') setUsedPreview(true);
                      setShowFullPreview((v) => !v);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                  >
                    {showFullPreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{showFullPreview ? 'Hide trajectory preview' : mission.difficulty === 'Foundations' || usedPreview ? 'Show trajectory preview' : 'Show trajectory preview (2 stars at most)'}</span>
                  </button>
                )}
              </>
            )}

            {mission.realm === 'trig' && (
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label htmlFor="slider-trig" className="font-medium text-slate-700">
                    {mission.mode === 'find_angle'
                      ? 'Elevation Angle (θ)'
                      : mission.mode === 'find_height'
                      ? 'Prism Altitude (h)'
                      : mission.mode === 'find_hypotenuse'
                      ? 'Beam Length (r)'
                      : 'Horizontal Span (d)'}
                  </label>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {tVal.toFixed(1)} {mission.unit}
                  </span>
                </div>
                <input
                  id="slider-trig"
                  type="range"
                  min={mission.minValue}
                  max={mission.maxValue}
                  step={mission.step}
                  value={tVal}
                  disabled={solved}
                  onChange={(e) => {
                    setTVal(parseFloat(e.target.value));
                    setFeedback(null);
                  }}
                  className="draft-slider accent-sky"
                />
                <div className="mt-3 flex items-center gap-2">
                  <label htmlFor="num-trig" className="text-xs text-slate-600 whitespace-nowrap">Exact value:</label>
                  <input
                    id="num-trig"
                    type="number"
                    step={mission.step}
                    value={tVal}
                    disabled={solved}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v)) {
                        setTVal(Math.max(mission.minValue, Math.min(mission.maxValue, v)));
                        setFeedback(null);
                      }
                    }}
                    className="w-24 px-2.5 py-1.5 text-sm font-mono tabular-nums rounded-md border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600/30"
                  />
                  <span className="text-xs font-mono text-slate-500">{mission.unit}</span>
                </div>
              </div>
            )}

            {mission.realm === 'intercept' && mission.mode === 'calibrate_line' && (
              <>
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <label htmlFor="slider-m2" className="font-medium text-slate-700">Slope (m₂)</label>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">{iM2.toFixed(1)}</span>
                  </div>
                  <input
                    id="slider-m2"
                    type="range"
                    min={-3}
                    max={3}
                    step={0.1}
                    value={iM2}
                    disabled={solved}
                    onChange={(e) => {
                      setIM2(parseFloat(e.target.value));
                      setFeedback(null);
                      setLastInterceptHit(null);
                    }}
                    className="draft-slider accent-emerald"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <label htmlFor="slider-b2" className="font-medium text-slate-700">Y-Intercept (b₂)</label>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">{iB2.toFixed(1)}</span>
                  </div>
                  <input
                    id="slider-b2"
                    type="range"
                    min={-5}
                    max={8}
                    step={0.2}
                    value={iB2}
                    disabled={solved}
                    onChange={(e) => {
                      setIB2(parseFloat(e.target.value));
                      setFeedback(null);
                      setLastInterceptHit(null);
                    }}
                    className="draft-slider accent-emerald"
                  />
                </div>
              </>
            )}

            {mission.realm === 'intercept' && mission.mode === 'solve_intersection' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="guess-x" className="block text-xs font-medium text-slate-700 mb-1">
                    Coordinate x
                  </label>
                  <input
                    id="guess-x"
                    type="number"
                    step={1}
                    placeholder="x"
                    value={guessX ?? ''}
                    disabled={solved}
                    onChange={(e) => {
                      const val = e.target.value;
                      setGuessX(val === '' ? null : parseFloat(val));
                      setLastInterceptHit(null);
                      setFeedback(null);
                    }}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-md border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
                  />
                </div>
                <div>
                  <label htmlFor="guess-y" className="block text-xs font-medium text-slate-700 mb-1">
                    Coordinate y
                  </label>
                  <input
                    id="guess-y"
                    type="number"
                    step={1}
                    placeholder="y"
                    value={guessY ?? ''}
                    disabled={solved}
                    onChange={(e) => {
                      const val = e.target.value;
                      setGuessY(val === '' ? null : parseFloat(val));
                      setLastInterceptHit(null);
                      setFeedback(null);
                    }}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-md border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Feedback Banner (explicit icon + text, never hue-only) */}
          {feedback && (
            <div
              className={`rounded-lg px-3.5 py-3 text-xs leading-relaxed border flex items-start gap-2.5 ${
                feedback.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              {feedback.ok ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
              )}
              <div>
                <div className="font-semibold mb-0.5">{feedback.ok ? 'Solved' : 'Missed target'}</div>
                <p>{feedback.text}</p>
              </div>
            </div>
          )}

          {/* Stars Earned Row on Completion */}
          {solved && (
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1" aria-label={`Earned ${earnedStars} out of 3 stars`}>
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`w-5 h-5 ${
                        s <= earnedStars ? 'fill-amber-500 text-amber-600' : 'text-slate-300'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-xs font-medium text-slate-600 tabular-nums">
                  {earnedStars === 3 ? 'First-try mastery' : earnedStars === 2 ? 'Great calibration' : 'Mission cleared'}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200/80 space-y-2">
                <div className="text-xs font-semibold text-slate-800">Step-by-step derivation</div>
                {mission.solutionSteps.map((st, idx) => (
                  <div key={idx} className="text-xs text-slate-700">
                    <div className="text-slate-500 mb-0.5">{idx + 1}. {st.label}</div>
                    <MathText latex={st.latex} className="text-slate-900" />
                    {st.note && <p className="text-slate-500 mt-0.5">{st.note}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Primary Actions */}
          <div className="mt-auto pt-2 flex flex-col gap-2.5">
            {!solved ? (
              <div className="flex items-center gap-2.5">
                <button
                  onClick={handleLaunchAction}
                  disabled={isFiring}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {mission.realm === 'parabola' ? (
                    <Target className="w-4 h-4" />
                  ) : (
                    <Compass className="w-4 h-4" />
                  )}
                  <span>{actionLabel}</span>
                </button>
                <button
                  onClick={handleResetInputs}
                  title="Reset parameters"
                  aria-label="Reset parameters"
                  className="p-2.5 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => {
                    playClick(muted);
                    onNextMission();
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>{isEndless ? 'Next Practice Problem' : hasNextMission ? 'Next Mission' : 'Back to Map'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Hint Disclosure */}
            {!solved && (
              <div>
                <button
                  type="button"
                  onClick={toggleHint}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>{hintOpen ? 'Hide formula hint' : 'Show formula hint'}</span>
                </button>
                {hintOpen && (
                  <div className="mt-2 rounded-lg bg-amber-50/70 border border-amber-200/80 px-3.5 py-2.5 text-xs text-slate-700 space-y-1.5">
                    <div className="overflow-x-auto text-slate-900">
                      <MathText latex={mission.hintLatex} />
                    </div>
                    <p>{mission.hintText}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

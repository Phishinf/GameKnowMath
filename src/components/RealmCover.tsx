import type { ReactNode } from 'react';
import type { RealmId, RealmMeta } from '../types/game';

const ART: Partial<Record<RealmId, ReactNode>> = {
  balance: (
    <>
      <rect width={400} height={300} fill="#EDE9FE" />
      <path d="M 196 80 H 204 L 209 240 H 191 Z M 150 238 H 250 V 250 H 150 Z" fill="#4C1D95" />
      <path d="M 90 80 L 45 185 M 90 80 L 135 185 M 310 80 L 265 185 M 310 80 L 355 185" stroke="#A78BFA" strokeWidth={2} />
      <rect x={85} y={75} width={230} height={9} rx={4} fill="#5B21B6" />
      <path d="M 38 185 H 142 Q 130 205 90 205 Q 50 205 38 185 Z M 258 185 H 362 Q 350 205 310 205 Q 270 205 258 185 Z" fill="#5B21B6" />
      <rect x={68} y={141} width={44} height={44} rx={4} fill="#fff" stroke="#6D28D9" strokeWidth={3} />
      <text x={90} y={171} textAnchor="middle" fontSize={24} fontWeight={600} fill="#4C1D95">x</text>
      {[272, 299, 326].map((x) => <rect key={x} x={x} y={161} width={23} height={24} rx={7} fill="#F59E0B" />)}
      <circle cx={200} cy={80} r={11} fill="#F59E0B" />
    </>
  ),
  pythagoras: (
    <>
      <rect width={400} height={300} fill="#FFE4E6" />
      <rect x={0} y={245} width={400} height={55} fill="#FDA4AF" />
      <rect x={60} y={35} width={90} height={210} fill="#9F1239" />
      <rect x={84} y={58} width={42} height={48} fill="#FDE68A" />
      <path d="M 285 245 L 150 65" stroke="#4C0519" strokeWidth={7} strokeLinecap="round" />
      <path d="M 301 245 L 166 65" stroke="#4C0519" strokeWidth={7} strokeLinecap="round" />
      {[0.12, 0.27, 0.42, 0.57, 0.72, 0.87].map((t) => (
        <path key={t} d={`M ${285 - 135 * t} ${245 - 180 * t} h 16`} stroke="#4C0519" strokeWidth={6} />
      ))}
      <path d="M 150 225 h 20 v 20" fill="none" stroke="#4C0519" strokeWidth={3} />
    </>
  ),
  chance: (
    <>
      <rect width={400} height={300} fill="#CCFBF1" />
      <path d="M 145 60 Q 200 80 255 60 L 262 98 Q 325 160 312 215 Q 300 262 200 262 Q 100 262 88 215 Q 75 160 138 98 Z" fill="#fff" stroke="#115E59" strokeWidth={4} />
      <path d="M 138 98 Q 200 116 262 98" fill="none" stroke="#0F766E" strokeWidth={8} strokeLinecap="round" />
      {(
        [[140, 222, '#DC2626'], [180, 230, '#2563EB'], [220, 230, '#FBBF24'], [260, 222, '#2563EB'], [160, 188, '#2563EB'], [200, 192, '#DC2626'], [240, 188, '#FBBF24']] as const
      ).map(([x, y, fill]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={18} fill={fill} stroke="#134E4A" strokeWidth={2} />)}
    </>
  ),
};

/** Photo cover when a realm has one, otherwise drawn art. Fills its container. */
export function RealmCover({ realm, className = '' }: { realm: RealmMeta; className?: string }) {
  const alt = `${realm.title} — ${realm.subtitle}`;
  if (realm.image) {
    return <img src={realm.image} alt={alt} referrerPolicy="no-referrer" className={`w-full h-full object-cover ${className}`} />;
  }
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label={alt} className={`w-full h-full block ${className}`}>
      {ART[realm.id]}
    </svg>
  );
}

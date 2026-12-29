export type RealmId = 'balance' | 'intercept' | 'pythagoras' | 'trig' | 'parabola' | 'chance';

export type GameScreen = 'TITLE' | 'MAP' | 'PLAYING' | 'COMPLETE';

export interface SolutionStep {
  label: string;
  latex: string;
  note?: string;
}

export interface ParabolaObstacle {
  x: number; // left edge
  width: number;
  height: number; // top edge (from y=0)
  label?: string;
}

export interface ParabolaMission {
  id: string;
  realm: 'parabola';
  index: number;
  title: string;
  difficulty: 'Foundations' | 'Intermediate' | 'Mastery';
  brief: string;
  cannonX: number;
  cannonY: number;
  targetX: number;
  targetY: number;
  targetRadius: number;
  obstacles: ParabolaObstacle[];
  /** Vertex form bounds for user tuning: y = a(x - h)^2 + k */
  initialA: number;
  initialH: number;
  initialK: number;
  lockA?: boolean;
  lockH?: boolean;
  lockK?: boolean;
  /** Optional guided mode where full arc preview is off (harder challenge) */
  partialPreview?: boolean;
  hintLatex: string;
  hintText: string;
  targetEquationLatex: string;
  solutionSteps: SolutionStep[];
  xpReward: number;
}

export type TrigMode = 'find_angle' | 'find_height' | 'find_hypotenuse' | 'find_base';

export interface TrigMission {
  id: string;
  realm: 'trig';
  index: number;
  title: string;
  difficulty: 'Foundations' | 'Intermediate' | 'Mastery';
  brief: string;
  mode: TrigMode;
  base: number; // horizontal distance in meters
  height: number; // vertical height in meters
  angleDeg: number; // angle of elevation at origin
  hypotenuse: number; // straight-line sight distance
  /** Which quantity is unknown & controlled by the player */
  initialValue: number;
  minValue: number;
  maxValue: number;
  step: number;
  tolerance: number;
  unit: string;
  /** Angle of depression visual scenario */
  scenario: 'lighthouse' | 'cliff' | 'satellite' | 'canyon';
  hintLatex: string;
  hintText: string;
  solutionSteps: SolutionStep[];
  xpReward: number;
}

export type InterceptMode = 'calibrate_line' | 'solve_intersection';

export interface InterceptMission {
  id: string;
  realm: 'intercept';
  index: number;
  title: string;
  difficulty: 'Foundations' | 'Intermediate' | 'Mastery';
  brief: string;
  mode: InterceptMode;
  /** Fixed line L1: y = m1 * x + b1 */
  m1: number;
  b1: number;
  l1LabelLatex: string;
  /** Target line L2: y = m2 * x + b2 */
  m2: number;
  b2: number;
  l2LabelLatex: string;
  /** Intersection point (target) */
  ix: number;
  iy: number;
  /** Initial slider values for calibrate_line mode */
  initialM2?: number;
  initialB2?: number;
  /** Optional obstacle point the player's line should avoid */
  hazard?: { x: number; y: number; r: number };
  hintLatex: string;
  hintText: string;
  solutionSteps: SolutionStep[];
  xpReward: number;
}

/** x1, x2 are the roots; h, k are the vertex coordinates */
export type QuadraticFieldId = 'x1' | 'x2' | 'h' | 'k';

export interface QuadraticField {
  id: QuadraticFieldId;
  label: string;
  answer: number;
  tolerance: number;
}

/** A hidden flight path that the player works out from its equation */
export interface QuadraticMission {
  id: string;
  realm: 'parabola';
  index: number;
  title: string;
  difficulty: 'Foundations' | 'Intermediate' | 'Mastery';
  brief: string;
  promptLatex: string;
  /** Hidden path in vertex form: y = a(x - h)^2 + k */
  path: { a: number; h: number; k: number };
  fields: QuadraticField[];
  /** Recognised wrong answers and what probably went wrong */
  mistakes: Array<{ answers: Partial<Record<QuadraticFieldId, number>>; message: string }>;
  hintLatex: string;
  hintText: string;
  solutionSteps: SolutionStep[];
  xpReward: number;
}

/** Missions played on the live canvas stages */
export type CanvasMission = ParabolaMission | TrigMission | InterceptMission;

export type Mission = CanvasMission | QuadraticMission | ChallengeMission;

export function isQuadraticMission(mission: Mission): mission is QuadraticMission {
  return 'path' in mission;
}

export function isChallenge(mission: Mission): mission is ChallengeMission {
  return 'visual' in mission;
}

/** Exact fraction, always stored in lowest terms with d > 0 */
export interface Frac {
  n: number;
  d: number;
}

/** One side of a linear equation: (x coefficient)x + c */
export interface LinearSide {
  x: Frac;
  c: Frac;
}

export interface BalanceVisual {
  type: 'balance';
  left: LinearSide;
  right: LinearSide;
  /** Fewest moves needed to isolate x */
  par: number;
}

/** Right triangle: legs a (horizontal) and b (vertical), hypotenuse c */
export interface TriangleVisual {
  type: 'triangle';
  a: number;
  b: number;
  c: number;
  labels: { a: string; b: string; c: string };
}

export type MarbleColor = 'red' | 'blue' | 'gold';

export interface BagVisual {
  type: 'bag';
  counts: Partial<Record<MarbleColor, number>>;
  event: { kind: 'one' | 'not' | 'both' | 'atLeastOne'; color: MarbleColor };
  /** Only relevant for the two-draw events */
  replacement: boolean;
}

export type ChallengeVisual = BalanceVisual | TriangleVisual | BagVisual;

/** For triangles: a, b, c. For bags: p. */
export type FieldId = 'a' | 'b' | 'c' | 'p';

export interface AnswerField {
  id: FieldId;
  label: string;
  answer: number;
  tolerance: number;
  placeholder?: string;
}

/** Balance, Pythagoras and probability missions */
export interface ChallengeMission {
  id: string;
  realm: 'balance' | 'pythagoras' | 'chance';
  index: number;
  title: string;
  difficulty: 'Foundations' | 'Intermediate' | 'Mastery';
  brief: string;
  promptLatex: string;
  visual: ChallengeVisual;
  /** Empty for balance missions, which are solved by applying moves */
  fields: AnswerField[];
  /** Recognised wrong answers and what probably went wrong */
  mistakes?: Array<{ answers: Partial<Record<FieldId, number>>; message: string }>;
  hintLatex: string;
  hintText: string;
  solutionSteps: SolutionStep[];
  xpReward: number;
}

export interface MissionProgress {
  stars: number; // 1 to 3
  bestAttempts: number;
  completedAt: number;
}

export interface PlayerSave {
  xp: number;
  streak: number;
  bestStreak: number;
  totalSolved: number;
  muted: boolean;
  missions: Record<string, MissionProgress>;
  /** Best stars per Number level, keyed by levelKey() */
  numbers: Record<string, number>;
}

export interface StageMeta {
  number: 1 | 2 | 3;
  title: string;
  description: string;
}

export interface RealmMeta {
  id: RealmId;
  stage: StageMeta['number'];
  /** Short topic name for navigation */
  shortName: string;
  title: string;
  subtitle: string;
  topic: string;
  formulaLatex: string;
  /** Omitted for realms that use drawn cover art */
  image?: string;
  accentHex: string;
  description: string;
}

import type {
  InterceptMission,
  Mission,
  ParabolaMission,
  RealmId,
  RealmMeta,
  StageMeta,
  TrigMission,
} from '../types/game';
import { CHALLENGES, generateChallenge } from './challenges';
import { QUADRATIC_MISSIONS, generateQuadraticMission } from './quadratics';

export const HERO_IMAGE = '/src/assets/images/hero_vectoria_observatory_1797822624747.jpg';

export const STAGES: StageMeta[] = [
  {
    number: 1,
    title: 'Equations and Lines',
    description: 'Solve for x, then see what those equations look like as straight lines.',
  },
  {
    number: 2,
    title: 'Right Triangles',
    description: 'Find missing sides with Pythagoras, then bring in angles with SOH CAH TOA.',
  },
  {
    number: 3,
    title: 'Curves and Chance',
    description: 'Take on quadratics from every angle, then test your predictions with probability.',
  },
];

export const REALMS: RealmMeta[] = [
  {
    id: 'balance',
    stage: 1,
    shortName: 'Equations',
    title: 'Balance Scale',
    subtitle: 'Linear Equations',
    topic: 'Inverse Operations · Brackets',
    formulaLatex: 'ax + b = cx + d',
    accentHex: '#6D28D9',
    description:
      'Do the same thing to both pans until x stands alone. Fewer moves earn more stars.',
  },
  {
    id: 'intercept',
    stage: 1,
    shortName: 'Straight Lines',
    title: 'Intercept Grid',
    subtitle: 'Straight Lines',
    topic: 'y = mx + c · Crossing Points',
    formulaLatex: 'm_1 x + b_1 = m_2 x + b_2',
    image: '/src/assets/images/realm_intercept_grid_1797822628424.jpg',
    accentHex: '#047857',
    description:
      'Route dual signal vectors across mountain relays and pinpoint exact intersections of simultaneous equations.',
  },
  {
    id: 'pythagoras',
    stage: 2,
    shortName: 'Pythagoras',
    title: 'Rescue Ladder',
    subtitle: 'Pythagoras',
    topic: 'Hypotenuse · Missing Leg · 3D',
    formulaLatex: 'a^2 + b^2 = c^2',
    accentHex: '#BE123C',
    description:
      'Work out the exact length you need, then see whether your ladder, path or cable really reaches.',
  },
  {
    id: 'trig',
    stage: 2,
    shortName: 'SOH CAH TOA',
    title: 'Trig Beacon',
    subtitle: 'Right-Triangle Trigonometry',
    topic: 'Sine · Cosine · Tangent Ratios',
    formulaLatex: '\\tan\\theta = \\frac{\\text{opp}}{\\text{adj}}',
    image: '/src/assets/images/realm_trig_beacon_1797822626320.jpg',
    accentHex: '#0369A1',
    description:
      'Aim coastal lighthouse beams and lock prism relays by solving missing angles, heights, and sight distances.',
  },
  {
    id: 'parabola',
    stage: 3,
    shortName: 'Quadratics',
    title: 'Parabola Cannon',
    subtitle: 'Quadratic Equations',
    topic: 'Factorising · Vertex · Formula',
    formulaLatex: 'y = a(x - h)^2 + k',
    image: '/src/assets/images/realm_parabola_cannon_1797822626017.jpg',
    accentHex: '#B45309',
    description:
      'Shape launch arcs in vertex form, then factorise, complete the square and use the quadratic formula to predict where a shot lands.',
  },
  {
    id: 'chance',
    stage: 3,
    shortName: 'Probability',
    title: 'Marble Lab',
    subtitle: 'Probability',
    topic: 'Single Draws · Tree Diagrams',
    formulaLatex: 'P(A) = \\frac{\\text{favourable}}{\\text{total}}',
    accentHex: '#0F766E',
    description:
      'Predict the chance of a draw as a fraction, then run 500 experiments to test your prediction.',
  },
];

const CANVAS_MISSIONS: Mission[] = [
  // ===================== PARABOLA CANNON (5) =====================
  {
    id: 'p-1',
    realm: 'parabola',
    index: 1,
    title: 'First Arc',
    difficulty: 'Foundations',
    brief: 'Launch from the origin (0, 0) and strike the valley beacon at (10, 0). Adjust the vertex height k and opening a.',
    cannonX: 0,
    cannonY: 0,
    targetX: 10,
    targetY: 0,
    targetRadius: 0.65,
    obstacles: [],
    initialA: -0.25,
    initialH: 5,
    initialK: 4.5,
    lockH: true,
    hintLatex: '0 = a(0 - 5)^2 + k \\implies k = -25a',
    hintText: 'With symmetry axis h = 5 fixed halfway between (0, 0) and (10, 0), plug x = 0, y = 0 into vertex form to balance a and k.',
    targetEquationLatex: 'y = -0.1(x - 5)^2 + 2.5',
    solutionSteps: [
      { label: 'Identify symmetry axis', latex: 'h = \\frac{0 + 10}{2} = 5' },
      { label: 'Substitute launch point (0, 0)', latex: '0 = a(0 - 5)^2 + k = 25a + k' },
      { label: 'One valid arc (for a = -0.1)', latex: 'y = -0.1(x - 5)^2 + 2.5', note: 'Peak reaches y = 2.5 at x = 5 and lands cleanly at x = 10.' },
    ],
    xpReward: 100,
  },
  {
    id: 'p-2',
    realm: 'parabola',
    index: 2,
    title: 'Viaduct Clearance',
    difficulty: 'Foundations',
    brief: 'A limestone wall blocks the straight path at x = 6 (height 5.5 m). Arc cleanly over it to hit (12, 0).',
    cannonX: 0,
    cannonY: 0,
    targetX: 12,
    targetY: 0,
    targetRadius: 0.65,
    obstacles: [{ x: 5.55, width: 0.9, height: 5.5, label: '5.5 m' }],
    initialA: -0.1,
    initialH: 4,
    initialK: 4.0,
    hintLatex: 'h = 6,\\; k > 5.5,\\; a = -\\frac{k}{36}',
    hintText: 'Center the vertex at h = 6 directly above the wall, lift k above 5.5, then steepen a until the curve lands at (12, 0).',
    targetEquationLatex: 'y = -0.2(x - 6)^2 + 7.2',
    solutionSteps: [
      { label: 'Center vertex over the roots', latex: 'h = \\frac{0 + 12}{2} = 6' },
      { label: 'Clear wall height at x = 6', latex: 'k > 5.5 \\quad (\\text{choose } k = 7.2)' },
      { label: 'Solve for a using (0, 0)', latex: '0 = a(0 - 6)^2 + 7.2 \\implies a = -0.2' },
    ],
    xpReward: 130,
  },
  {
    id: 'p-3',
    realm: 'parabola',
    index: 5,
    title: 'Elevated Beacon',
    difficulty: 'Intermediate',
    brief: 'Hit the cliffside prism mounted at (10, 4) while clearing the central spire at x = 5 (height 5.0 m).',
    cannonX: 0,
    cannonY: 0,
    targetX: 10,
    targetY: 4,
    targetRadius: 0.65,
    obstacles: [{ x: 4.6, width: 0.8, height: 5.0, label: '5.0 m' }],
    initialA: -0.15,
    initialH: 5,
    initialK: 6.0,
    hintLatex: '\\begin{cases} 36a + k = 0 \\\\ 16a + k = 4 \\end{cases}',
    hintText: 'Because the target is higher than the cannon, the vertex sits to the right of x = 5. Try h = 6 and solve for a and k.',
    targetEquationLatex: 'y = -0.2(x - 6)^2 + 7.2',
    solutionSteps: [
      { label: 'Pick vertex right of midpoint', latex: 'h = 6' },
      { label: 'Substitute (0, 0) and (10, 4)', latex: '0 = 36a + k,\\quad 4 = 16a + k' },
      { label: 'Subtract equations', latex: '-4 = 20a \\implies a = -0.2,\\; k = 7.2' },
    ],
    xpReward: 160,
  },
  {
    id: 'p-4',
    realm: 'parabola',
    index: 6,
    title: 'High Ridge Drop',
    difficulty: 'Intermediate',
    brief: 'Fire downward from the limestone terrace at (0, 5) over a 7.2 m arch to reach the basin beacon at (10, 0).',
    cannonX: 0,
    cannonY: 5,
    targetX: 10,
    targetY: 0,
    targetRadius: 0.62,
    obstacles: [{ x: 3.6, width: 0.8, height: 7.2, label: '7.2 m' }],
    initialA: -0.1,
    initialH: 6,
    initialK: 8.0,
    hintLatex: '5 = a(0 - h)^2 + k,\\quad 0 = a(10 - h)^2 + k',
    hintText: 'Place the vertex above the arch at h = 4. Substitute both points to get two equations in a and k, then subtract them to find a.',
    targetEquationLatex: 'y = -0.25(x - 4)^2 + 9',
    solutionSteps: [
      { label: 'Set vertex above the arch', latex: 'h = 4,\\quad k = 9' },
      { label: 'Check cannon point (0, 5)', latex: '5 = a(-4)^2 + 9 \\implies 16a = -4 \\implies a = -0.25' },
      { label: 'Verify target (10, 0)', latex: 'y(10) = -0.25(6)^2 + 9 = -9 + 9 = 0' },
    ],
    xpReward: 190,
  },
  {
    id: 'p-5',
    realm: 'parabola',
    index: 9,
    title: 'Twin Arch Blind Shot',
    difficulty: 'Mastery',
    brief: 'Full trajectory preview is disabled! Calculate the exact parabola from (0, 0) through both arches to hit (10, 5).',
    cannonX: 0,
    cannonY: 0,
    targetX: 10,
    targetY: 5,
    targetRadius: 0.62,
    obstacles: [
      { x: 3.2, width: 0.7, height: 4.5, label: '4.5 m' },
      { x: 7.2, width: 0.7, height: 6.2, label: '6.2 m' },
    ],
    initialA: -0.15,
    initialH: 5,
    initialK: 7.0,
    partialPreview: true,
    hintLatex: 'y = -0.25(x - 6)^2 + k',
    hintText: 'Try vertex x = 6 so the parabola passes through both (0, 0) and (10, 5) using 36a + k = 0 and 16a + k = 5.',
    targetEquationLatex: 'y = -0.25(x - 6)^2 + 9',
    solutionSteps: [
      { label: 'System from (0, 0) and (10, 5) at h = 6', latex: '36a + k = 0,\\quad 16a + k = 5' },
      { label: 'Subtract to isolate a', latex: '20a = -5 \\implies a = -0.25' },
      { label: 'Substitute back for k', latex: 'k = -36(-0.25) = 9' },
      { label: 'Verify clearance at x = 3.55 & 7.55', latex: 'y(3.55) = 7.50 > 4.5,\\quad y(7.55) = 8.40 > 6.2' },
    ],
    xpReward: 250,
  },

  // ===================== TRIG BEACON (5) =====================
  {
    id: 't-1',
    realm: 'trig',
    index: 1,
    title: 'Equal Leg Bearing',
    difficulty: 'Foundations',
    brief: 'The prism hovers 20 m above the water and 20 m east of the lighthouse. Find the elevation angle θ to lock the beam.',
    mode: 'find_angle',
    base: 20,
    height: 20,
    angleDeg: 45,
    hypotenuse: Number((Math.sqrt(2) * 20).toFixed(2)),
    initialValue: 25,
    minValue: 10,
    maxValue: 80,
    step: 0.5,
    tolerance: 1.0,
    unit: '°',
    scenario: 'lighthouse',
    hintLatex: '\\tan\\theta = \\frac{\\text{Opposite}}{\\text{Adjacent}} = \\frac{20}{20} = 1',
    hintText: 'When opposite and adjacent sides are equal, the triangle is isosceles right (45°-45°-90°).',
    solutionSteps: [
      { label: 'Select tangent ratio', latex: '\\tan\\theta = \\frac{20}{20} = 1' },
      { label: 'Apply inverse tangent', latex: '\\theta = \\tan^{-1}(1) = 45^\\circ' },
    ],
    xpReward: 100,
  },
  {
    id: 't-2',
    realm: 'trig',
    index: 2,
    title: 'Prism Altitude',
    difficulty: 'Foundations',
    brief: 'A beacon beam rises at 30° across a 30 m horizontal span. Compute the exact altitude h of the floating prism.',
    mode: 'find_height',
    base: 30,
    height: Number((30 * Math.tan((30 * Math.PI) / 180)).toFixed(1)),
    angleDeg: 30,
    hypotenuse: Number((30 / Math.cos((30 * Math.PI) / 180)).toFixed(1)),
    initialValue: 28,
    minValue: 5,
    maxValue: 50,
    step: 0.1,
    tolerance: 0.6,
    unit: 'm',
    scenario: 'cliff',
    hintLatex: '\\tan(30^\\circ) = \\frac{h}{30} \\implies h = 30 \\cdot \\frac{\\sqrt{3}}{3}',
    hintText: 'Multiply the adjacent distance (30 m) by tan(30°) ≈ 0.577 to find the vertical height.',
    solutionSteps: [
      { label: 'Write tangent equation', latex: '\\tan(30^\\circ) = \\frac{h}{30}' },
      { label: 'Solve for height h', latex: 'h = 30 \\tan(30^\\circ) = 10\\sqrt{3} \\approx 17.3\\text{ m}' },
    ],
    xpReward: 130,
  },
  {
    id: 't-3',
    realm: 'trig',
    index: 3,
    title: 'Laser Range Line',
    difficulty: 'Intermediate',
    brief: 'The lighthouse beam angles up at 60° toward a prism 25 m horizontally away. Calculate the direct beam length r.',
    mode: 'find_hypotenuse',
    base: 25,
    height: Number((25 * Math.tan((60 * Math.PI) / 180)).toFixed(1)),
    angleDeg: 60,
    hypotenuse: 50,
    initialValue: 34,
    minValue: 25,
    maxValue: 75,
    step: 0.5,
    tolerance: 1.0,
    unit: 'm',
    scenario: 'satellite',
    hintLatex: '\\cos(60^\\circ) = \\frac{\\text{adj}}{\\text{hyp}} = \\frac{25}{r}',
    hintText: 'Since cos(60°) = 0.5, the hypotenuse is exactly double the adjacent base.',
    solutionSteps: [
      { label: 'Select cosine ratio', latex: '\\cos(60^\\circ) = \\frac{25}{r}' },
      { label: 'Rearrange for r', latex: 'r = \\frac{25}{\\cos(60^\\circ)} = \\frac{25}{0.5} = 50\\text{ m}' },
    ],
    xpReward: 160,
  },
  {
    id: 't-4',
    realm: 'trig',
    index: 4,
    title: 'Canyon Anchor Span',
    difficulty: 'Intermediate',
    brief: 'A rescue tower stands 42 m tall above a canyon floor. If the beam locks at 35°, how far horizontally is the anchor?',
    mode: 'find_base',
    base: 60,
    height: 42,
    angleDeg: 35,
    hypotenuse: Number((42 / Math.sin((35 * Math.PI) / 180)).toFixed(1)),
    initialValue: 35,
    minValue: 20,
    maxValue: 90,
    step: 0.5,
    tolerance: 1.2,
    unit: 'm',
    scenario: 'canyon',
    hintLatex: '\\tan(35^\\circ) = \\frac{42}{d} \\implies d = \\frac{42}{\\tan(35^\\circ)}',
    hintText: 'Divide the opposite side (42 m) by tan(35°) ≈ 0.700 to get the horizontal span.',
    solutionSteps: [
      { label: 'Set up tangent equation', latex: '\\tan(35^\\circ) = \\frac{42}{d}' },
      { label: 'Isolate horizontal distance d', latex: 'd = \\frac{42}{\\tan(35^\\circ)} \\approx \\frac{42}{0.7002} \\approx 60.0\\text{ m}' },
    ],
    xpReward: 190,
  },
  {
    id: 't-5',
    realm: 'trig',
    index: 5,
    title: 'Orbital Uplink Bearing',
    difficulty: 'Mastery',
    brief: 'The telemetry relay sits 35 m east and 50 m above the ground station. Determine the precise elevation angle θ.',
    mode: 'find_angle',
    base: 35,
    height: 50,
    angleDeg: Number(((Math.atan(50 / 35) * 180) / Math.PI).toFixed(1)),
    hypotenuse: Number(Math.hypot(35, 50).toFixed(1)),
    initialValue: 30,
    minValue: 15,
    maxValue: 80,
    step: 0.2,
    tolerance: 0.9,
    unit: '°',
    scenario: 'satellite',
    hintLatex: '\\theta = \\tan^{-1}\\left(\\frac{50}{35}\\right)',
    hintText: 'Simplify 50 / 35 to 10 / 7 (≈ 1.429), then take the inverse tangent.',
    solutionSteps: [
      { label: 'Compute ratio', latex: '\\tan\\theta = \\frac{50}{35} = \\frac{10}{7} \\approx 1.4286' },
      { label: 'Apply inverse tangent', latex: '\\theta = \\tan^{-1}(1.4286) \\approx 55.0^\\circ' },
    ],
    xpReward: 240,
  },

  // ===================== INTERCEPT GRID (5) =====================
  {
    id: 'i-1',
    realm: 'intercept',
    index: 1,
    title: 'Relay Alignment',
    difficulty: 'Foundations',
    brief: 'Beam L₁ is already online along y = x − 2. Tune Beam L₂ so both paths intersect right at the crystal hub (4, 2).',
    mode: 'calibrate_line',
    m1: 1,
    b1: -2,
    l1LabelLatex: 'y = x - 2',
    m2: -0.5,
    b2: 4,
    l2LabelLatex: 'y = -0.5x + 4',
    ix: 4,
    iy: 2,
    initialM2: 0.5,
    initialB2: 5,
    hazard: { x: 0, y: 1, r: 0.7 },
    hintLatex: '2 = m_2(4) + b_2',
    hintText: 'Adjust slope m₂ and y-intercept b₂ so your cerulean line passes directly through (4, 2) while steering clear of the rock pillar at (0, 1).',
    solutionSteps: [
      { label: 'Target intersection point', latex: '(x, y) = (4, 2)' },
      { label: 'Verify on Beam L₁', latex: 'y = 4 - 2 = 2 \\;\\checkmark' },
      { label: 'Example calibration for Beam L₂', latex: 'y = -0.5x + 4 \\implies y(4) = -2 + 4 = 2' },
    ],
    xpReward: 100,
  },
  {
    id: 'i-2',
    realm: 'intercept',
    index: 2,
    title: 'Twin Signal Lock',
    difficulty: 'Foundations',
    brief: 'Solve the linear system to find the exact coordinates (x, y) where the two incoming drone vectors cross.',
    mode: 'solve_intersection',
    m1: 2,
    b1: -1,
    l1LabelLatex: 'y = 2x - 1',
    m2: -1,
    b2: 5,
    l2LabelLatex: 'y = -x + 5',
    ix: 2,
    iy: 3,
    hintLatex: '2x - 1 = -x + 5',
    hintText: 'Set both expressions for y equal to each other, solve for x, then substitute back to find y.',
    solutionSteps: [
      { label: 'Equate both right-hand sides', latex: '2x - 1 = -x + 5' },
      { label: 'Solve for x', latex: '3x = 6 \\implies x = 2' },
      { label: 'Substitute x = 2 into L₁', latex: 'y = 2(2) - 1 = 3 \\implies (2, 3)' },
    ],
    xpReward: 130,
  },
  {
    id: 'i-3',
    realm: 'intercept',
    index: 3,
    title: 'Anchor Pass',
    difficulty: 'Intermediate',
    brief: 'Route Beam L₂ through the northern ridge relay (-2, 6) AND intersect Beam L₁: y = 0.5x + 1 at the hub (4, 3).',
    mode: 'calibrate_line',
    m1: 0.5,
    b1: 1,
    l1LabelLatex: 'y = 0.5x + 1',
    m2: -0.5,
    b2: 5,
    l2LabelLatex: 'y = -0.5x + 5',
    ix: 4,
    iy: 3,
    initialM2: 0.5,
    initialB2: 2,
    hazard: { x: -2, y: 6, r: -1 }, // negative radius signals required waypoint anchor!
    hintLatex: 'm = \\frac{3 - 6}{4 - (-2)} = \\frac{-3}{6} = -0.5',
    hintText: 'Use the slope formula between (-2, 6) and (4, 3) to get m₂ = -0.5, then solve 3 = -0.5(4) + b₂.',
    solutionSteps: [
      { label: 'Compute slope m₂', latex: 'm_2 = \\frac{3 - 6}{4 - (-2)} = -0.5' },
      { label: 'Find y-intercept b₂', latex: '3 = -0.5(4) + b_2 \\implies b_2 = 5' },
      { label: 'Confirm unique line', latex: 'y = -0.5x + 5' },
    ],
    xpReward: 170,
  },
  {
    id: 'i-4',
    realm: 'intercept',
    index: 4,
    title: 'Standard Form Crossing',
    difficulty: 'Intermediate',
    brief: 'Both relay beams are given in standard form. Use elimination to pinpoint the locked hub coordinates (x, y).',
    mode: 'solve_intersection',
    m1: -2,
    b1: 8,
    l1LabelLatex: '2x + y = 8',
    m2: 1,
    b2: -1,
    l2LabelLatex: 'x - y = 1',
    ix: 3,
    iy: 2,
    hintLatex: '(2x + y) + (x - y) = 8 + 1',
    hintText: 'Adding the two equations directly eliminates +y and −y!',
    solutionSteps: [
      { label: 'Add equations to eliminate y', latex: '3x = 9 \\implies x = 3' },
      { label: 'Substitute x = 3 into x − y = 1', latex: '3 - y = 1 \\implies y = 2' },
      { label: 'Intersection point', latex: '(3, 2)' },
    ],
    xpReward: 190,
  },
  {
    id: 'i-5',
    realm: 'intercept',
    index: 5,
    title: 'Dual Ridge Convergence',
    difficulty: 'Mastery',
    brief: 'Solve this balanced linear system in standard form to activate the valley central core.',
    mode: 'solve_intersection',
    m1: 1.5,
    b1: -3,
    l1LabelLatex: '3x - 2y = 6',
    m2: -0.5,
    b2: 5,
    l2LabelLatex: 'x + 2y = 10',
    ix: 4,
    iy: 3,
    hintLatex: '(3x - 2y) + (x + 2y) = 6 + 10',
    hintText: 'Notice the −2y and +2y terms cancel immediately when you add both equations.',
    solutionSteps: [
      { label: 'Add both equations', latex: '4x = 16 \\implies x = 4' },
      { label: 'Substitute into x + 2y = 10', latex: '4 + 2y = 10 \\implies 2y = 6 \\implies y = 3' },
      { label: 'Verified intersection hub', latex: '(4, 3)' },
    ],
    xpReward: 250,
  },
];

/** Every mission in play order: stage by stage, then by index within each realm */
export const MISSIONS: Mission[] = REALMS.flatMap((realm) =>
  [...CANVAS_MISSIONS, ...QUADRATIC_MISSIONS, ...CHALLENGES]
    .filter((m) => m.realm === realm.id)
    .sort((a, b) => a.index - b.index)
);

/** Stars for a solved mission. Hints and full previews count as assistance. */
export function missionStars(attempts: number, assisted: boolean): number {
  return attempts === 1 && !assisted ? 3 : attempts <= 2 ? 2 : 1;
}

export const STAR_BONUS: Record<number, number> = { 1: 0, 2: 10, 3: 25 };

export function getMissionsByRealm(realm: RealmId): Mission[] {
  return MISSIONS.filter((m) => m.realm === realm);
}

// Helper for exact random integers in [min, max]
function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** Endless procedural challenge generators */
export function generateEndlessMission(realm: RealmId, seedIndex: number): Mission {
  const stamp = `endless-${realm}-${seedIndex}-${Date.now()}`;

  if (realm === 'balance' || realm === 'pythagoras' || realm === 'chance') {
    return generateChallenge(realm, stamp, seedIndex);
  }

  if (realm === 'parabola') {
    // Alternate between solving an equation and shaping a launch arc
    if (seedIndex % 2 === 1) return generateQuadraticMission(stamp, seedIndex);

    // Re-roll until the arc stays on screen and lands above ground, so the
    // worked solution always hits the target.
    let h, a, cannonY, k, targetX, targetY;
    do {
      h = randInt(4, 7);
      a = [-0.15, -0.2, -0.25][randInt(0, 2)];
      cannonY = randInt(0, 2);
      k = Number((cannonY - a * h * h).toFixed(2));
      targetX = randInt(9, 13);
      targetY = Number((a * (targetX - h) ** 2 + k).toFixed(2));
    } while (k > 10 || targetY < 0);
    const wallH = Number(Math.max(2, k - 1.8).toFixed(1));

    const mission: ParabolaMission = {
      id: stamp,
      realm: 'parabola',
      index: seedIndex,
      title: `Practice Range #${seedIndex}`,
      difficulty: 'Intermediate',
      brief: `Strike the target at (${targetX}, ${targetY}) from (0, ${cannonY}) while clearing the ${wallH} m viaduct.`,
      cannonX: 0,
      cannonY,
      targetX,
      targetY,
      targetRadius: 0.72,
      obstacles: [{ x: h - 0.4, width: 0.8, height: wallH, label: `${wallH} m` }],
      initialA: -0.1,
      initialH: 5,
      initialK: 4.5,
      hintLatex: `${cannonY} = a(0 - ${h})^2 + k,\\quad ${targetY} = a(${targetX} - ${h})^2 + k`,
      hintText: `Put the vertex above the viaduct at h = ${h}, then subtract the two equations to eliminate k.`,
      targetEquationLatex: `y = ${a}(x - ${h})^2 + ${k}`,
      solutionSteps: [
        { label: 'Vertex coordinates', latex: `(h, k) = (${h},\\; ${k})` },
        { label: 'Subtract the two point equations', latex: `${Number((targetY - cannonY).toFixed(2))} = ${(targetX - h) ** 2 - h * h}a \\implies a = ${a}` },
        { label: 'Verify target', latex: `y(${targetX}) = ${targetY}` },
      ],
      xpReward: 90,
    };
    return mission;
  }

  if (realm === 'trig') {
    const base = randInt(16, 48);
    const height = randInt(14, 42);
    const angleDeg = Number(((Math.atan(height / base) * 180) / Math.PI).toFixed(1));
    const hyp = Number(Math.hypot(base, height).toFixed(1));
    const modes = ['find_angle', 'find_height', 'find_hypotenuse'] as const;
    const mode = modes[randInt(0, modes.length - 1)];

    const scenarios = ['lighthouse', 'cliff', 'satellite', 'canyon'] as const;
    const scenario = scenarios[randInt(0, scenarios.length - 1)];

    const mission: TrigMission = {
      id: stamp,
      realm: 'trig',
      index: seedIndex,
      title: `Practice Beacon #${seedIndex}`,
      difficulty: 'Intermediate',
      brief:
        mode === 'find_angle'
          ? `Prism sits ${base} m horizontally and ${height} m vertically away. Solve the elevation angle θ.`
          : mode === 'find_height'
          ? `Beam locks at ${angleDeg}° across a ${base} m span. Compute the prism height h.`
          : `Beam angles at ${angleDeg}° over a ${base} m base. Find the direct beam length r.`,
      mode,
      base,
      height,
      angleDeg,
      hypotenuse: hyp,
      initialValue:
        mode === 'find_angle' ? 30 : mode === 'find_height' ? Math.round(height * 0.65) : Math.round(hyp * 0.72),
      minValue: mode === 'find_angle' ? 10 : Math.max(5, Math.floor((mode === 'find_height' ? height : base) * 0.4)),
      maxValue: mode === 'find_angle' ? 80 : Math.ceil((mode === 'find_height' ? height : hyp) * 1.6),
      step: mode === 'find_angle' ? 0.2 : 0.2,
      tolerance: mode === 'find_angle' ? 1.0 : 1.0,
      unit: mode === 'find_angle' ? '°' : 'm',
      scenario,
      hintLatex:
        mode === 'find_angle'
          ? `\\tan\\theta = \\frac{${height}}{${base}}`
          : mode === 'find_height'
          ? `h = ${base} \\tan(${angleDeg}^\\circ)`
          : `r = \\frac{${base}}{\\cos(${angleDeg}^\\circ)}`,
      hintText: 'Use SOH-CAH-TOA to match the known side with the unknown side.',
      solutionSteps:
        mode === 'find_angle'
          ? [
              { label: 'Ratio', latex: `\\tan\\theta = \\frac{${height}}{${base}}` },
              { label: 'Inverse tangent', latex: `\\theta \\approx ${angleDeg}^\\circ` },
            ]
          : mode === 'find_height'
          ? [
              { label: 'Tangent equation', latex: `\\tan(${angleDeg}^\\circ) = \\frac{h}{${base}}` },
              { label: 'Height', latex: `h \\approx ${height}\\text{ m}` },
            ]
          : [
              { label: 'Cosine equation', latex: `\\cos(${angleDeg}^\\circ) = \\frac{${base}}{r}` },
              { label: 'Beam length', latex: `r \\approx ${hyp}\\text{ m}` },
            ],
      xpReward: 90,
    };
    return mission;
  }

  // Intercept endless generator with guaranteed integer intersection!
  const ix = randInt(-3, 5);
  const iy = randInt(-2, 5);
  const m1Choices = [1, 2, -1, 0.5, -2];
  const m1 = m1Choices[randInt(0, m1Choices.length - 1)];
  let m2 = m1Choices[randInt(0, m1Choices.length - 1)];
  if (m2 === m1) m2 = -m1;
  const b1 = Number((iy - m1 * ix).toFixed(1));
  const b2 = Number((iy - m2 * ix).toFixed(1));
  const fmt = (m: number, b: number) => {
    const mStr = m === 1 ? 'x' : m === -1 ? '-x' : `${m}x`;
    const bStr = b === 0 ? '' : b > 0 ? ` + ${b}` : ` - ${Math.abs(b)}`;
    return `y = ${mStr}${bStr}`;
  };

  const mission: InterceptMission = {
    id: stamp,
    realm: 'intercept',
    index: seedIndex,
    title: `Practice Grid #${seedIndex}`,
    difficulty: 'Intermediate',
    brief: 'Calculate the exact intersection point (x, y) where these two signal vectors cross.',
    mode: 'solve_intersection',
    m1,
    b1,
    l1LabelLatex: fmt(m1, b1),
    m2,
    b2,
    l2LabelLatex: fmt(m2, b2),
    ix,
    iy,
    hintLatex: `${m1}x ${b1 >= 0 ? '+' : '-'} ${Math.abs(b1)} = ${m2}x ${b2 >= 0 ? '+' : '-'} ${Math.abs(b2)}`,
    hintText: 'Set both expressions for y equal, solve for x, and plug back in to find y.',
    solutionSteps: [
      { label: 'Equate y expressions', latex: `${m1}x + (${b1}) = ${m2}x + (${b2})` },
      { label: 'Solve for x', latex: `x = ${ix}` },
      { label: 'Substitute for y', latex: `y = ${iy} \\implies (${ix}, ${iy})` },
    ],
    xpReward: 90,
  };
  return mission;
}

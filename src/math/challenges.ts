import type {
  AnswerField,
  BagVisual,
  ChallengeMission,
  FieldId,
  Frac,
  LinearSide,
  MarbleColor,
} from '../types/game';

// ===================== Shared maths helpers =====================

function gcd(a: number, b: number): number {
  return b === 0 ? Math.abs(a) : gcd(b, a % b);
}

export function frac(n: number, d = 1): Frac {
  const g = gcd(n, d) || 1;
  const sign = d < 0 ? -1 : 1;
  return { n: (sign * n) / g, d: (sign * d) / g };
}

export function addFrac(a: Frac, b: Frac): Frac {
  return frac(a.n * b.d + b.n * a.d, a.d * b.d);
}

export function mulFrac(a: Frac, b: Frac): Frac {
  return frac(a.n * b.n, a.d * b.d);
}

export function fracLatex({ n, d }: Frac): string {
  if (d === 1) return String(n);
  return `${n < 0 ? '-' : ''}\\frac{${Math.abs(n)}}{${d}}`;
}

const side = (x: number, c: number): LinearSide => ({ x: frac(x), c: frac(c) });

export function sideLatex({ x, c }: LinearSide): string {
  if (x.n === 0) return fracLatex(c);
  const xPart = x.d === 1 && Math.abs(x.n) === 1 ? (x.n < 0 ? '-x' : 'x') : `${fracLatex(x)}x`;
  if (c.n === 0) return xPart;
  return `${xPart} ${c.n < 0 ? '-' : '+'} ${fracLatex(frac(Math.abs(c.n), c.d))}`;
}

/** The value of x once it is alone on one side, otherwise null */
export function isolatedX(left: LinearSide, right: LinearSide): Frac | null {
  const alone = (s: LinearSide) => s.x.n === 1 && s.x.d === 1 && s.c.n === 0;
  if (alone(left) && right.x.n === 0) return right.c;
  if (alone(right) && left.x.n === 0) return left.c;
  return null;
}

export type MoveOp = 'add' | 'subtract' | 'multiply' | 'divide';

export interface Move {
  op: MoveOp;
  amount: Frac;
  /** Whether the amount is a plain number or a multiple of x. Always 'number' for × and ÷. */
  unit: 'number' | 'x';
}

/** Applies a move to one side of the equation. The amount must not be 0. */
export function applyMove({ x, c }: LinearSide, { op, amount, unit }: Move): LinearSide {
  if (op === 'multiply' || op === 'divide') {
    const factor = op === 'multiply' ? amount : frac(amount.d, amount.n);
    return { x: mulFrac(x, factor), c: mulFrac(c, factor) };
  }
  const change = op === 'add' ? amount : frac(-amount.n, amount.d);
  return unit === 'x' ? { x: addFrac(x, change), c } : { x, c: addFrac(c, change) };
}

/** Accepts whole numbers, fractions such as 5/2 and short decimals, kept exact */
export function parseFrac(raw: string): Frac | null {
  const text = raw.replace(/\s+/g, '').replace(/−/g, '-');
  const match = text.match(/^(-?\d{1,4})(?:\/(\d{1,4})|\.(\d{1,2}))?$/);
  if (!match) return null;
  const [, whole, bottom, decimals] = match;
  if (bottom) return Number(bottom) === 0 ? null : frac(Number(whole), Number(bottom));
  if (decimals) return frac(Number(whole + decimals), 10 ** decimals.length);
  return frac(Number(whole));
}

/** Runs the bag's event repeatedly. Entry i is the fraction of successes after i + 1 tries. */
export function simulateDraws(v: BagVisual, tries: number): number[] {
  const { total, wanted } = bagTotals(v);
  let hits = 0;
  return Array.from({ length: tries }, (_, i) => {
    const first = Math.random() * total < wanted;
    const taken = v.replacement ? 0 : 1;
    const second = Math.random() * (total - taken) < wanted - (first ? taken : 0);
    const hit = { one: first, not: !first, both: first && second, atLeastOne: first || second }[v.event.kind];
    if (hit) hits += 1;
    return hits / (i + 1);
  });
}

/** Returns null when every field is right, otherwise feedback about what went wrong */
export function explainChallengeMiss(mission: ChallengeMission, values: Partial<Record<FieldId, number>>): string | null {
  const near = (id: FieldId, target: number, tolerance: number) => Math.abs((values[id] ?? NaN) - target) <= tolerance;
  const wrong = mission.fields.find((f) => !near(f.id, f.answer, f.tolerance));
  if (!wrong) return null;

  const known = mission.mistakes?.find(({ answers }) =>
    mission.fields.every((f) => answers[f.id] === undefined || near(f.id, answers[f.id] as number, f.tolerance))
  );
  if (known) return known.message;

  const value = values[wrong.id] ?? 0;
  if (mission.visual.type === 'bag') {
    return value < 0 || value > 1
      ? 'A probability is always between 0 and 1, or 0% and 100%.'
      : 'Not quite. Compare your prediction with what really happens over 500 tries.';
  }
  if (value <= 0) return 'A length has to be more than 0.';
  if (mission.visual.type === 'triangle') {
    const { a, b, c } = mission.visual;
    if (wrong.id === 'c' && value <= Math.max(a, b)) return 'Too short. The hypotenuse is always the longest side of a right triangle.';
    if (wrong.id === 'b' && value >= c) return 'Too long. The hypotenuse is always the longest side, so this side must be shorter.';
  }
  if (Math.abs(value - wrong.answer) <= 0.5) return 'Very close. Check your rounding.';
  return `${wrong.label.replace(/ \(.*\)$/, '')}: that is too ${value < wrong.answer ? 'short' : 'long'}. Check your squares and the square root.`;
}

export function bagTotals(v: BagVisual) {
  const total = Object.values(v.counts).reduce((sum, c) => sum + c, 0);
  const wanted = v.counts[v.event.color] ?? 0;
  return { total, wanted, other: total - wanted, secondTotal: v.replacement ? total : total - 1 };
}

/** Exact probability of the bag's event */
export function bagProbability(v: BagVisual): Frac {
  const { total, wanted, other, secondTotal } = bagTotals(v);
  const taken = v.replacement ? 0 : 1;
  switch (v.event.kind) {
    case 'one':
      return frac(wanted, total);
    case 'not':
      return frac(other, total);
    case 'both':
      return frac(wanted * (wanted - taken), total * secondTotal);
    case 'atLeastOne':
      return frac(total * secondTotal - other * (other - taken), total * secondTotal);
  }
}

/** Accepts "3/10", "0.3", "30%" and a typed minus sign. Returns null if it is not a number. */
export function parseAnswer(raw: string): number | null {
  const text = raw.trim().replace(/\s+/g, '').replace(/−/g, '-');
  const number = '-?(?:\\d+\\.?\\d*|\\.\\d+)';
  const fraction = text.match(new RegExp(`^(${number})/(${number})$`));
  if (fraction) {
    const d = parseFloat(fraction[2]);
    return d === 0 ? null : parseFloat(fraction[1]) / d;
  }
  const simple = text.match(new RegExp(`^(${number})(%?)$`));
  if (!simple) return null;
  return parseFloat(simple[1]) / (simple[2] ? 100 : 1);
}

const field = (id: FieldId, label: string, answer: number, tolerance = 0.001, placeholder?: string): AnswerField => ({
  id,
  label,
  answer,
  tolerance,
  placeholder,
});

const chanceField = (answer: number) => [field('p', 'Probability', answer, 0.005, 'e.g. 1/4')];

// ===================== Handcrafted missions =====================

export const CHALLENGES: ChallengeMission[] = [
  // ---------- Balance Scale: linear equations ----------
  {
    id: 'b-1',
    realm: 'balance',
    index: 1,
    title: 'First Balance',
    difficulty: 'Foundations',
    brief: 'The pans are level. Choose one move that leaves x alone. Every move happens to both sides.',
    promptLatex: 'x + 5 = 12',
    visual: { type: 'balance', left: side(1, 5), right: side(0, 12), par: 1 },
    fields: [],
    hintLatex: '+5 \\;\\longleftrightarrow\\; -5',
    hintText: 'Undo an addition by subtracting the same amount.',
    solutionSteps: [{ label: 'Subtract 5 from both sides', latex: 'x + 5 - 5 = 12 - 5 \\implies x = 7' }],
    xpReward: 80,
  },
  {
    id: 'b-2',
    realm: 'balance',
    index: 2,
    title: 'Triple Crate',
    difficulty: 'Foundations',
    brief: 'Three identical crates, with 7 taken away, balance 11. What does one crate weigh?',
    promptLatex: '3x - 7 = 11',
    visual: { type: 'balance', left: side(3, -7), right: side(0, 11), par: 2 },
    fields: [],
    hintLatex: '3x - 7 + 7 = 11 + 7',
    hintText: 'Clear the plain number first, then deal with the 3 multiplying x.',
    solutionSteps: [
      { label: 'Add 7 to both sides', latex: '3x = 18' },
      { label: 'Divide both sides by 3', latex: 'x = 6' },
    ],
    xpReward: 110,
  },
  {
    id: 'b-3',
    realm: 'balance',
    index: 3,
    title: 'Half a Crate',
    difficulty: 'Intermediate',
    brief: 'This time the crate has been cut in half. Rebuild the whole crate on its own.',
    promptLatex: '\\frac{x}{2} + 3 = 8',
    visual: { type: 'balance', left: { x: frac(1, 2), c: frac(3) }, right: side(0, 8), par: 2 },
    fields: [],
    hintLatex: '\\frac{x}{2} \\times 2 = x',
    hintText: 'Remove the 3 first. The opposite of dividing by 2 is multiplying by 2.',
    solutionSteps: [
      { label: 'Subtract 3 from both sides', latex: '\\frac{x}{2} = 5' },
      { label: 'Multiply both sides by 2', latex: 'x = 10' },
    ],
    xpReward: 140,
  },
  {
    id: 'b-4',
    realm: 'balance',
    index: 4,
    title: 'Crates on Both Sides',
    difficulty: 'Intermediate',
    brief: 'There are crates in both pans now. Collect the x terms on one side.',
    promptLatex: '5x - 4 = 2x + 11',
    visual: { type: 'balance', left: side(5, -4), right: side(2, 11), par: 3 },
    fields: [],
    hintLatex: '5x - 2x = 3x',
    hintText: 'Switch the move to "x" and take 2x away from both sides.',
    solutionSteps: [
      { label: 'Subtract 2x from both sides', latex: '3x - 4 = 11' },
      { label: 'Add 4 to both sides', latex: '3x = 15' },
      { label: 'Divide both sides by 3', latex: 'x = 5' },
    ],
    xpReward: 170,
  },
  {
    id: 'b-5',
    realm: 'balance',
    index: 5,
    title: 'Sealed Brackets',
    difficulty: 'Mastery',
    brief: 'The left pan holds 3 lots of (x − 2). The scale shows it already expanded. Isolate x in three moves.',
    promptLatex: '3(x - 2) = x + 8',
    visual: { type: 'balance', left: side(3, -6), right: side(1, 8), par: 3 },
    fields: [],
    hintLatex: '3(x - 2) = 3x - 6',
    hintText: 'After expanding, collect the x terms on the left and the numbers on the right.',
    solutionSteps: [
      { label: 'Expand the bracket', latex: '3x - 6 = x + 8' },
      { label: 'Subtract x from both sides', latex: '2x - 6 = 8' },
      { label: 'Add 6 to both sides', latex: '2x = 14' },
      { label: 'Divide both sides by 2', latex: 'x = 7' },
    ],
    xpReward: 220,
  },

  // ---------- Rescue Ladder: Pythagoras ----------
  {
    id: 'y-1',
    realm: 'pythagoras',
    index: 1,
    title: 'Window Rescue',
    difficulty: 'Foundations',
    brief: 'A window is 12 m up. The ladder must stand 5 m from the wall. How long does the ladder need to be?',
    promptLatex: 'c^2 = 5^2 + 12^2',
    visual: { type: 'triangle', a: 5, b: 12, c: 13, labels: { a: '5 m', b: '12 m', c: '?' } },
    fields: [field('c', 'Ladder length (m)', 13, 0.05)],
    mistakes: [
      { answers: { c: 17 }, message: 'You added 5 and 12. Square each side first, then add, then take the square root.' },
      { answers: { c: 169 }, message: '169 is c². Take the square root to get the length.' },
    ],
    hintLatex: 'c = \\sqrt{a^2 + b^2}',
    hintText: 'The ladder faces the right angle, so it is the hypotenuse, the longest side.',
    solutionSteps: [
      { label: 'Square and add the short sides', latex: 'c^2 = 25 + 144 = 169' },
      { label: 'Take the square root', latex: 'c = \\sqrt{169} = 13\\text{ m}' },
    ],
    xpReward: 90,
  },
  {
    id: 'y-2',
    realm: 'pythagoras',
    index: 2,
    title: 'Field Shortcut',
    difficulty: 'Foundations',
    brief: 'A field is 15 m wide and 8 m deep. How long is the straight path from corner to corner?',
    promptLatex: 'c^2 = 15^2 + 8^2',
    visual: { type: 'triangle', a: 15, b: 8, c: 17, labels: { a: '15 m', b: '8 m', c: '?' } },
    fields: [field('c', 'Diagonal path (m)', 17, 0.05)],
    mistakes: [
      { answers: { c: 23 }, message: '23 m is the walk around the edge. The shortcut has to be shorter: square, add, then square root.' },
      { answers: { c: 289 }, message: '289 is c². Take the square root to get the length.' },
    ],
    hintLatex: 'c = \\sqrt{15^2 + 8^2}',
    hintText: 'The diagonal splits the rectangle into two right triangles.',
    solutionSteps: [
      { label: 'Square and add', latex: 'c^2 = 225 + 64 = 289' },
      { label: 'Take the square root', latex: 'c = \\sqrt{289} = 17\\text{ m}' },
    ],
    xpReward: 110,
  },
  {
    id: 'y-3',
    realm: 'pythagoras',
    index: 3,
    title: 'Kite Height',
    difficulty: 'Intermediate',
    brief: 'A tight 25 m kite string is pinned to the ground, 7 m from the point directly below the kite. How high is the kite?',
    promptLatex: '7^2 + b^2 = 25^2',
    visual: { type: 'triangle', a: 7, b: 24, c: 25, labels: { a: '7 m', b: '?', c: '25 m' } },
    fields: [field('b', 'Kite height (m)', 24, 0.05)],
    mistakes: [
      { answers: { b: 18 }, message: 'You subtracted the lengths. Subtract their squares instead: 25² − 7².' },
      { answers: { b: 25.96 }, message: 'You added the squares. The string is the longest side, so subtract to find a shorter one.' },
      { answers: { b: 26 }, message: 'The height cannot be longer than the string. Subtract the squares instead of adding.' },
      { answers: { b: 576 }, message: '576 is b². Take the square root to get the height.' },
    ],
    hintLatex: 'b = \\sqrt{c^2 - a^2}',
    hintText: 'You already know the hypotenuse, so subtract instead of adding.',
    solutionSteps: [
      { label: 'Rearrange for b²', latex: 'b^2 = 25^2 - 7^2 = 625 - 49 = 576' },
      { label: 'Take the square root', latex: 'b = \\sqrt{576} = 24\\text{ m}' },
    ],
    xpReward: 150,
  },
  {
    id: 'y-4',
    realm: 'pythagoras',
    index: 4,
    title: 'Straight Home',
    difficulty: 'Intermediate',
    brief: 'A boat sails 9 km east, then 6 km north. How far is it from the harbour in a straight line? Answer to 1 decimal place.',
    promptLatex: 'c^2 = 9^2 + 6^2',
    visual: { type: 'triangle', a: 9, b: 6, c: Math.sqrt(117), labels: { a: '9 km', b: '6 km', c: '?' } },
    fields: [field('c', 'Distance home (km)', Math.sqrt(117), 0.05)],
    mistakes: [
      { answers: { c: 15 }, message: '15 km is the distance sailed. The straight line home is the hypotenuse.' },
      { answers: { c: 117 }, message: '117 is c². Take the square root to get the distance.' },
    ],
    hintLatex: 'c = \\sqrt{81 + 36}',
    hintText: 'Not every answer is a whole number. Round only at the end.',
    solutionSteps: [
      { label: 'Square and add', latex: 'c^2 = 81 + 36 = 117' },
      { label: 'Square root, then round', latex: 'c = \\sqrt{117} = 3\\sqrt{13} \\approx 10.8\\text{ km}' },
    ],
    xpReward: 170,
  },
  {
    id: 'y-5',
    realm: 'pythagoras',
    index: 5,
    title: 'Cable Through the Box',
    difficulty: 'Mastery',
    brief: 'A box has a 4 m by 3 m floor and is 12 m tall. Find the floor diagonal d, then the cable from a bottom corner to the opposite top corner.',
    promptLatex: 'd^2 = 4^2 + 3^2, \\quad c^2 = d^2 + 12^2',
    visual: { type: 'triangle', a: 5, b: 12, c: 13, labels: { a: 'd = ?', b: '12 m', c: 'c = ?' } },
    fields: [field('a', 'Floor diagonal d (m)', 5, 0.05), field('c', 'Cable length c (m)', 13, 0.05)],
    mistakes: [{ answers: { a: 7 }, message: 'You added 4 and 3. The floor diagonal needs Pythagoras too: √(4² + 3²).' }],
    hintLatex: 'c^2 = 4^2 + 3^2 + 12^2',
    hintText: 'Use Pythagoras twice. The floor diagonal is the base of the upright triangle.',
    solutionSteps: [
      { label: 'Floor diagonal', latex: 'd = \\sqrt{16 + 9} = 5\\text{ m}' },
      { label: 'Upright triangle', latex: 'c = \\sqrt{5^2 + 12^2} = \\sqrt{169} = 13\\text{ m}' },
    ],
    xpReward: 240,
  },

  // ---------- Marble Lab: probability ----------
  {
    id: 'c-1',
    realm: 'chance',
    index: 1,
    title: 'One Red Marble',
    difficulty: 'Foundations',
    brief: 'You draw one marble without looking. What is the probability that it is red?',
    promptLatex: 'P(\\text{red}) = \\;?',
    visual: { type: 'bag', counts: { red: 3, blue: 5, gold: 2 }, event: { kind: 'one', color: 'red' }, replacement: true },
    fields: chanceField(3 / 10),
    mistakes: [{ answers: { p: 3 / 7 }, message: 'You compared red with the other marbles. Divide by all the marbles, including the red ones.' }],
    hintLatex: 'P(\\text{red}) = \\frac{\\text{red marbles}}{\\text{all marbles}}',
    hintText: 'Count every marble in the bag for the bottom of the fraction.',
    solutionSteps: [
      { label: 'Count all marbles', latex: '3 + 5 + 2 = 10' },
      { label: 'Red out of the total', latex: 'P(\\text{red}) = \\frac{3}{10}' },
    ],
    xpReward: 90,
  },
  {
    id: 'c-2',
    realm: 'chance',
    index: 2,
    title: 'Anything But Blue',
    difficulty: 'Foundations',
    brief: 'You draw one marble. What is the probability that it is not blue?',
    promptLatex: 'P(\\text{not blue}) = \\;?',
    visual: { type: 'bag', counts: { red: 4, blue: 5, gold: 3 }, event: { kind: 'not', color: 'blue' }, replacement: true },
    fields: chanceField(7 / 12),
    mistakes: [{ answers: { p: 5 / 12 }, message: 'That is the probability of drawing blue. Subtract it from 1.' }],
    hintLatex: "P(A') = 1 - P(A)",
    hintText: 'A marble is either blue or not blue, so the two probabilities add up to 1.',
    solutionSteps: [
      { label: 'Probability of blue', latex: 'P(\\text{blue}) = \\frac{5}{12}' },
      { label: 'Use the complement', latex: 'P(\\text{not blue}) = 1 - \\frac{5}{12} = \\frac{7}{12}' },
    ],
    xpReward: 110,
  },
  {
    id: 'c-3',
    realm: 'chance',
    index: 3,
    title: 'Put It Back',
    difficulty: 'Intermediate',
    brief: 'Draw a marble, put it back, then draw again. What is the probability that both are red?',
    promptLatex: 'P(\\text{red, red}) = \\;?',
    visual: { type: 'bag', counts: { red: 2, blue: 3 }, event: { kind: 'both', color: 'red' }, replacement: true },
    fields: chanceField(4 / 25),
    mistakes: [
      { answers: { p: 4 / 5 }, message: 'You added the two probabilities. Along the branches of a tree you multiply.' },
      { answers: { p: 1 / 10 }, message: 'That is the answer without replacement. Here the first marble goes back, so the bag does not change.' },
      { answers: { p: 2 / 5 }, message: 'That is the chance for one draw. You need red twice in a row.' },
    ],
    hintLatex: 'P(A \\text{ and } B) = P(A) \\times P(B)',
    hintText: 'The marble goes back, so the second draw has the same probability as the first.',
    solutionSteps: [
      { label: 'Each draw', latex: 'P(\\text{red}) = \\frac{2}{5}' },
      { label: 'Multiply along the branches', latex: '\\frac{2}{5} \\times \\frac{2}{5} = \\frac{4}{25}' },
    ],
    xpReward: 150,
  },
  {
    id: 'c-4',
    realm: 'chance',
    index: 4,
    title: 'Keep the First',
    difficulty: 'Intermediate',
    brief: 'Draw two marbles and keep both out of the bag. What is the probability that both are red?',
    promptLatex: 'P(\\text{red, red}) = \\;?',
    visual: { type: 'bag', counts: { red: 4, blue: 3 }, event: { kind: 'both', color: 'red' }, replacement: false },
    fields: chanceField(2 / 7),
    mistakes: [
      { answers: { p: 16 / 49 }, message: 'That puts the first marble back. After one red leaves, 3 reds remain out of 6.' },
      { answers: { p: 4 / 7 }, message: 'That is only the first draw. Multiply by the chance that the second is red too.' },
    ],
    hintLatex: '\\frac{4}{7} \\times \\frac{?}{6}',
    hintText: 'After the first red is gone there is one fewer red and one fewer marble overall.',
    solutionSteps: [
      { label: 'First draw', latex: 'P(\\text{red}) = \\frac{4}{7}' },
      { label: 'Second draw, one red gone', latex: 'P(\\text{red}) = \\frac{3}{6}' },
      { label: 'Multiply along the branches', latex: '\\frac{4}{7} \\times \\frac{3}{6} = \\frac{12}{42} = \\frac{2}{7}' },
    ],
    xpReward: 180,
  },
  {
    id: 'c-5',
    realm: 'chance',
    index: 5,
    title: 'At Least One Gold',
    difficulty: 'Mastery',
    brief: 'Draw two marbles and keep both out. What is the probability that at least one is gold?',
    promptLatex: 'P(\\text{at least one gold}) = \\;?',
    visual: { type: 'bag', counts: { blue: 5, gold: 3 }, event: { kind: 'atLeastOne', color: 'gold' }, replacement: false },
    fields: chanceField(9 / 14),
    mistakes: [
      { answers: { p: 5 / 14 }, message: 'That is the probability of no gold at all. Subtract it from 1.' },
      { answers: { p: 3 / 28 }, message: 'That is the probability that both are gold. "At least one" also includes exactly one gold.' },
      { answers: { p: 15 / 28 }, message: 'That is exactly one gold. Add the case where both are gold.' },
      { answers: { p: 39 / 64 }, message: 'That puts the first marble back. Here it stays out, so the second draw is out of 7.' },
    ],
    hintLatex: 'P(\\text{at least one}) = 1 - P(\\text{none})',
    hintText: 'It is quicker to find the chance of no gold and subtract it from 1.',
    solutionSteps: [
      { label: 'No gold in two draws', latex: '\\frac{5}{8} \\times \\frac{4}{7} = \\frac{20}{56} = \\frac{5}{14}' },
      { label: 'Use the complement', latex: '1 - \\frac{5}{14} = \\frac{9}{14}' },
    ],
    xpReward: 240,
  },
];

// ===================== Endless practice =====================

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(items: readonly T[]): T {
  return items[randInt(0, items.length - 1)];
}

function generateBalance(id: string, index: number): ChallengeMission {
  const x = randInt(2, 9);
  const rightX = pick([0, 1, 2]);
  const leftX = rightX + randInt(2, 4);
  const leftC = pick([-1, 1]) * randInt(1, 9);
  const rightC = (leftX - rightX) * x + leftC;
  const left = side(leftX, leftC);
  const right = side(rightX, rightC);
  const diff = leftX - rightX;
  const steps = [
    ...(rightX > 0
      ? [{ label: `Subtract ${rightX === 1 ? '' : rightX}x from both sides`, latex: `${sideLatex(side(diff, leftC))} = ${rightC}` }]
      : []),
    { label: `${leftC < 0 ? 'Add' : 'Subtract'} ${Math.abs(leftC)} ${leftC < 0 ? 'to' : 'from'} both sides`, latex: `${diff}x = ${diff * x}` },
    { label: `Divide both sides by ${diff}`, latex: `x = ${x}` },
  ];
  return {
    id,
    realm: 'balance',
    index,
    title: `Practice Scale #${index}`,
    difficulty: 'Intermediate',
    brief: 'Keep the scale level and isolate x in as few moves as you can.',
    promptLatex: `${sideLatex(left)} = ${sideLatex(right)}`,
    visual: { type: 'balance', left, right, par: steps.length },
    fields: [],
    hintLatex: 'x \\text{ terms} \\to \\text{numbers} \\to \\text{divide}',
    hintText: 'Collect the x terms first, then the plain numbers, then divide by whatever multiplies x.',
    solutionSteps: steps,
    xpReward: 90,
  };
}

function generateTriangle(id: string, index: number): ChallengeMission {
  const a = randInt(4, 15);
  const b = randInt(4, 15);
  const square = a * a + b * b;
  const findHypotenuse = Math.random() < 0.5;
  // For a missing leg, use a whole-number hypotenuse so the question itself is exact
  const c = findHypotenuse ? Math.sqrt(square) : Math.ceil(Math.sqrt(square));
  const legSquare = c * c - a * a;
  const answer = findHypotenuse ? c : Math.sqrt(legSquare);
  const rounded = Number(answer.toFixed(1));
  const relation = Number.isInteger(answer) ? '=' : '\\approx';
  return {
    id,
    realm: 'pythagoras',
    index,
    title: `Practice Triangle #${index}`,
    difficulty: 'Intermediate',
    brief: `Find the missing ${findHypotenuse ? 'hypotenuse' : 'vertical side'}. Answer to 1 decimal place.`,
    promptLatex: findHypotenuse ? `c^2 = ${a}^2 + ${b}^2` : `${a}^2 + b^2 = ${c}^2`,
    visual: {
      type: 'triangle',
      a,
      b: findHypotenuse ? b : answer,
      c,
      labels: { a: `${a} m`, b: findHypotenuse ? `${b} m` : '?', c: findHypotenuse ? '?' : `${c} m` },
    },
    fields: [field(findHypotenuse ? 'c' : 'b', findHypotenuse ? 'Hypotenuse (m)' : 'Vertical side (m)', answer, 0.0501)],
    mistakes: findHypotenuse
      ? [
          { answers: { c: a + b }, message: 'You added the sides. Square them first, then add, then take the square root.' },
          { answers: { c: square }, message: 'That is c². Take the square root to get the length.' },
        ]
      : [
          { answers: { b: legSquare }, message: 'That is b². Take the square root to get the length.' },
          { answers: { b: c - a }, message: 'You subtracted the lengths. Subtract their squares instead.' },
        ],
    hintLatex: findHypotenuse ? 'c = \\sqrt{a^2 + b^2}' : 'b = \\sqrt{c^2 - a^2}',
    hintText: findHypotenuse ? 'You need the longest side, so add the squares.' : 'You know the longest side, so subtract the squares.',
    solutionSteps: [
      findHypotenuse
        ? { label: 'Square and add', latex: `c^2 = ${a * a} + ${b * b} = ${square}` }
        : { label: 'Square and subtract', latex: `b^2 = ${c * c} - ${a * a} = ${legSquare}` },
      {
        label: 'Take the square root',
        latex: `${findHypotenuse ? 'c' : 'b'} = \\sqrt{${findHypotenuse ? square : legSquare}} ${relation} ${rounded}\\text{ m}`,
      },
    ],
    xpReward: 90,
  };
}

function generateBag(id: string, index: number): ChallengeMission {
  const color: MarbleColor = pick(['red', 'blue', 'gold'] as const);
  const kind = pick(['one', 'not', 'both', 'atLeastOne'] as const);
  const twoDraws = kind === 'both' || kind === 'atLeastOne';
  const replacement = twoDraws ? Math.random() < 0.4 : true;
  const visual: BagVisual = {
    type: 'bag',
    counts: { red: randInt(2, 5), blue: randInt(2, 5), gold: randInt(2, 4) },
    event: { kind, color },
    replacement,
  };
  const answer = bagProbability(visual);
  const { total, wanted, other, secondTotal } = bagTotals(visual);
  const taken = replacement ? 0 : 1;
  const question = {
    one: `it is ${color}`,
    not: `it is not ${color}`,
    both: `both are ${color}`,
    atLeastOne: `at least one is ${color}`,
  }[kind];
  const event = { one: color, not: `not ${color}`, both: `both ${color}`, atLeastOne: `at least one ${color}` }[kind];
  const draw = !twoDraws
    ? 'Draw one marble.'
    : replacement
    ? 'Draw a marble, put it back, then draw again.'
    : 'Draw two marbles and keep both out.';
  const steps =
    kind === 'one'
      ? [{ label: `${color} out of the total`, latex: `\\frac{${wanted}}{${total}} = ${fracLatex(answer)}` }]
      : kind === 'not'
      ? [{ label: 'Use the complement', latex: `1 - \\frac{${wanted}}{${total}} = ${fracLatex(answer)}` }]
      : kind === 'both'
      ? [
          {
            label: 'Multiply along the branches',
            latex: `\\frac{${wanted}}{${total}} \\times \\frac{${wanted - taken}}{${secondTotal}} = ${fracLatex(answer)}`,
          },
        ]
      : [
          {
            label: `No ${color} in two draws`,
            latex: `\\frac{${other}}{${total}} \\times \\frac{${other - taken}}{${secondTotal}} = ${fracLatex(
              frac(other * (other - taken), total * secondTotal)
            )}`,
          },
          { label: 'Subtract from 1', latex: `P = ${fracLatex(answer)}` },
        ];
  return {
    id,
    realm: 'chance',
    index,
    title: `Practice Bag #${index}`,
    difficulty: 'Intermediate',
    brief: `${draw} What is the probability that ${question}?`,
    promptLatex: `P(\\text{${event}}) = \\;?`,
    visual,
    fields: chanceField(answer.n / answer.d),
    hintLatex:
      kind === 'one'
        ? 'P = \\frac{\\text{favourable}}{\\text{total}}'
        : kind === 'both'
        ? 'P(A \\text{ and } B) = P(A) \\times P(B)'
        : `P = 1 - P(\\text{${kind === 'not' ? color : `no ${color}`}})`,
    hintText: twoDraws
      ? replacement
        ? 'The marble goes back, so both draws have the same probabilities.'
        : 'The first marble stays out, so the second draw is from one fewer marble.'
      : 'Divide by the total number of marbles in the bag.',
    solutionSteps: steps,
    xpReward: 90,
  };
}

export function generateChallenge(realm: 'balance' | 'pythagoras' | 'chance', id: string, index: number): ChallengeMission {
  if (realm === 'balance') return generateBalance(id, index);
  if (realm === 'pythagoras') return generateTriangle(id, index);
  return generateBag(id, index);
}

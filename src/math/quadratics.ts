import type { QuadraticField, QuadraticFieldId, QuadraticMission } from '../types/game';

const field = (id: QuadraticFieldId, label: string, answer: number, tolerance = 0.001): QuadraticField => ({
  id,
  label,
  answer,
  tolerance,
});

const rootFields = (x1: number, x2: number, tolerance?: number) => [
  field('x1', 'Launch x₁', x1, tolerance),
  field('x2', 'Landing x₂', x2, tolerance),
];

const SIGN_SLIP = 'Those have the wrong signs. If (x − 2) = 0 then x = +2, so each root has the opposite sign to the number in its bracket.';

export const heightAt = ({ a, h, k }: QuadraticMission['path'], x: number) => a * (x - h) ** 2 + k;

export type QuadraticValues = Partial<Record<QuadraticFieldId, number>>;

/** Accepts decimals, fractions such as 5/2, and a typed minus sign. Returns null if it is not a number. */
export function parseAnswer(raw: string): number | null {
  const text = raw.replace(/\s+/g, '').replace(/−/g, '-');
  const match = text.match(/^(-?(?:\d+\.?\d*|\.\d+))(?:\/(\d+\.?\d*))?$/);
  if (!match) return null;
  const value = parseFloat(match[1]) / (match[2] ? parseFloat(match[2]) : 1);
  return Number.isFinite(value) ? value : null;
}

/** Roots can be typed in either order, so put the smaller one first */
export function orderRoots(values: QuadraticValues): QuadraticValues {
  const { x1, x2 } = values;
  return x1 !== undefined && x2 !== undefined && x1 > x2 ? { ...values, x1: x2, x2: x1 } : values;
}

/** Returns null when every field is right, otherwise feedback about what went wrong */
export function explainMiss(mission: QuadraticMission, values: QuadraticValues): string | null {
  const wrong = mission.fields.filter((f) => Math.abs((values[f.id] ?? NaN) - f.answer) > f.tolerance || values[f.id] === undefined);
  if (wrong.length === 0) return null;

  const known = mission.mistakes.find(({ answers }) =>
    Object.entries(answers).every(([id, v]) => Math.abs((values[id as QuadraticFieldId] ?? NaN) - v) < 0.0101)
  );
  if (known) return known.message;

  const { id } = wrong[0];
  const value = values[id] ?? 0;
  const tidy = (n: number) => String(Number(n.toFixed(2))).replace('-', '−');
  if (id === 'x1' || id === 'x2') {
    if (values.x1 === values.x2) return 'Both pads are in the same place. This path crosses the ground at two different points.';
    const y = heightAt(mission.path, value);
    return Math.abs(y) < 0.05
      ? `Very close. Work out x = ${tidy(value)} more precisely.`
      : `At x = ${tidy(value)} the height is ${tidy(y)}, not 0. A pad must be where y = 0.`;
  }
  if (id === 'h') return `The path is not symmetrical about x = ${tidy(value)}. Use h = −b / 2a.`;
  return `The peak is not at height ${tidy(value)}. Substitute the x value of the peak into the equation.`;
}

export const QUADRATIC_MISSIONS: QuadraticMission[] = [
  {
    id: 'q-1',
    realm: 'parabola',
    index: 3,
    title: 'Landing Pads',
    difficulty: 'Foundations',
    brief: 'The flight path is hidden. Factorise to find where the height y is 0, and place the launch and landing pads there.',
    promptLatex: 'y = -x^2 + 9x - 14',
    path: { a: -1, h: 4.5, k: 6.25 },
    fields: rootFields(2, 7),
    mistakes: [{ answers: { x1: -7, x2: -2 }, message: SIGN_SLIP }],
    hintLatex: 'x^2 - 9x + 14 = 0',
    hintText: 'Set y = 0 and multiply by −1. Then find two numbers that multiply to 14 and add to −9.',
    solutionSteps: [
      { label: 'Set y = 0 and multiply by −1', latex: 'x^2 - 9x + 14 = 0' },
      { label: 'Factorise', latex: '(x - 2)(x - 7) = 0' },
      { label: 'Solve each bracket', latex: 'x = 2 \\;\\text{ or }\\; x = 7' },
    ],
    xpReward: 140,
  },
  {
    id: 'q-2',
    realm: 'parabola',
    index: 4,
    title: 'Peak Ring',
    difficulty: 'Intermediate',
    brief: 'Hang the ring exactly at the highest point of the hidden path. Complete the square to find the vertex (h, k).',
    promptLatex: 'y = -x^2 + 8x - 7',
    path: { a: -1, h: 4, k: 9 },
    fields: [field('h', 'Peak x (h)', 4), field('k', 'Peak height (k)', 9)],
    mistakes: [
      { answers: { h: -4 }, message: 'Check the sign of h. In y = a(x − h)² + k, the bracket (x − 4) means h = +4.' },
      { answers: { h: 8 }, message: 'You are using the whole x coefficient. Halve it: h = −b / 2a.' },
      { answers: { h: 4, k: -7 }, message: '−7 is the height at x = 0. Substitute x = 4 to get the peak height.' },
    ],
    hintLatex: 'h = \\frac{-b}{2a}, \\quad k = y(h)',
    hintText: 'The peak is on the axis of symmetry. Find h first, then substitute it to get k.',
    solutionSteps: [
      { label: 'Take out −1', latex: 'y = -(x^2 - 8x) - 7' },
      { label: 'Complete the square', latex: 'y = -\\left[(x - 4)^2 - 16\\right] - 7' },
      { label: 'Simplify to vertex form', latex: 'y = -(x - 4)^2 + 9 \\implies (4, 9)' },
    ],
    xpReward: 160,
  },
  {
    id: 'q-3',
    realm: 'parabola',
    index: 7,
    title: 'Double Charge',
    difficulty: 'Intermediate',
    brief: 'The x² coefficient is no longer 1. Factorise to place both pads. One of them is not on a whole number.',
    promptLatex: 'y = -2x^2 + 17x - 30',
    path: { a: -2, h: 4.25, k: 6.125 },
    fields: rootFields(2.5, 6),
    mistakes: [
      { answers: { x1: -6, x2: -2.5 }, message: SIGN_SLIP },
      { answers: { x1: 5, x2: 6 }, message: 'Nearly. (2x − 5) = 0 gives 2x = 5, so you still need to divide by 2.' },
    ],
    hintLatex: '2 \\times 30 = 60, \\quad -12 + (-5) = -17',
    hintText: 'For 2x² − 17x + 30, split the middle term using two numbers that multiply to 60 and add to −17.',
    solutionSteps: [
      { label: 'Set y = 0 and split the middle term', latex: '2x^2 - 12x - 5x + 30 = 0' },
      { label: 'Factorise in pairs', latex: '2x(x - 6) - 5(x - 6) = 0' },
      { label: 'Solve each bracket', latex: '(2x - 5)(x - 6) = 0 \\implies x = 2.5 \\;\\text{ or }\\; 6' },
    ],
    xpReward: 190,
  },
  {
    id: 'q-4',
    realm: 'parabola',
    index: 8,
    title: 'Formula Shot',
    difficulty: 'Intermediate',
    brief: 'This one will not factorise neatly. Use the quadratic formula and give both pad positions to 2 decimal places.',
    promptLatex: 'y = -x^2 + 8x - 10',
    path: { a: -1, h: 4, k: 6 },
    fields: rootFields(4 - Math.sqrt(6), 4 + Math.sqrt(6), 0.0101),
    mistakes: [
      { answers: { x1: -6.45, x2: -1.55 }, message: 'The signs are flipped. The formula starts with −b, and here b = −8, so −b = +8.' },
      { answers: { x1: 3.1, x2: 12.9 }, message: 'You divided only the square root by 2a. The whole numerator, including −b, is divided by 2a.' },
    ],
    hintLatex: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}',
    hintText: 'Rewrite as x² − 8x + 10 = 0, so a = 1, b = −8 and c = 10.',
    solutionSteps: [
      { label: 'Set y = 0 and multiply by −1', latex: 'x^2 - 8x + 10 = 0' },
      { label: 'Find the discriminant', latex: 'b^2 - 4ac = 64 - 40 = 24', note: 'Positive, so there are two real roots.' },
      { label: 'Apply the formula', latex: 'x = \\frac{8 \\pm \\sqrt{24}}{2} = 4 \\pm \\sqrt{6}' },
      { label: 'Round', latex: 'x \\approx 1.55 \\;\\text{ or }\\; 6.45' },
    ],
    xpReward: 210,
  },
  {
    id: 'q-5',
    realm: 'parabola',
    index: 10,
    title: 'Full Flight Plan',
    difficulty: 'Mastery',
    brief: 'Plan the whole shot from its equation: launch point, landing point and peak height.',
    promptLatex: 'y = -\\tfrac{1}{2}x^2 + 6x - 10',
    path: { a: -0.5, h: 6, k: 8 },
    fields: [...rootFields(2, 10), field('k', 'Peak height (k)', 8)],
    mistakes: [
      { answers: { x1: -10, x2: -2 }, message: SIGN_SLIP },
      { answers: { x1: 2, x2: 10, k: 6 }, message: 'Both pads are right. 6 is the x position of the peak, so substitute x = 6 to get its height.' },
    ],
    hintLatex: 'h = \\frac{x_1 + x_2}{2}, \\quad k = y(h)',
    hintText: 'Multiply by −2 to clear the fraction and factorise. The peak is halfway between the two roots.',
    solutionSteps: [
      { label: 'Set y = 0 and multiply by −2', latex: 'x^2 - 12x + 20 = 0' },
      { label: 'Factorise', latex: '(x - 2)(x - 10) = 0 \\implies x = 2 \\;\\text{ or }\\; 10' },
      { label: 'Midpoint of the roots', latex: 'h = \\frac{2 + 10}{2} = 6' },
      { label: 'Height at the midpoint', latex: 'k = -\\tfrac{1}{2}(36) + 36 - 10 = 8' },
    ],
    xpReward: 280,
  },
];

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function generateQuadraticMission(id: string, index: number): QuadraticMission {
  const askVertex = Math.random() < 0.4;
  const x1 = randInt(1, 6);
  // An even gap keeps the vertex on whole numbers when it is the question
  const x2 = x1 + (askVertex ? 2 * randInt(1, 3) : randInt(2, 6));
  const sum = x1 + x2;
  const product = x1 * x2;
  const h = sum / 2;
  const k = ((x2 - x1) / 2) ** 2;
  const common = {
    id,
    realm: 'parabola' as const,
    index,
    difficulty: 'Intermediate' as const,
    promptLatex: `y = -x^2 + ${sum}x - ${product}`,
    path: { a: -1, h, k },
    xpReward: 100,
  };
  if (askVertex) {
    return {
      ...common,
      title: `Practice Peak #${index}`,
      brief: 'Hang the ring at the highest point of the hidden path. Find the vertex (h, k).',
      fields: [field('h', 'Peak x (h)', h), field('k', 'Peak height (k)', k)],
      mistakes: [{ answers: { h: -h }, message: `Check the sign of h. The bracket (x − ${h}) means h = +${h}.` }],
      hintLatex: 'h = \\frac{-b}{2a}, \\quad k = y(h)',
      hintText: 'Find the axis of symmetry first, then substitute it to get the height.',
      solutionSteps: [
        { label: 'Axis of symmetry', latex: `h = \\frac{-${sum}}{2(-1)} = ${h}` },
        { label: 'Height at the peak', latex: `k = -(${h})^2 + ${sum}(${h}) - ${product} = ${k}` },
      ],
    };
  }
  return {
    ...common,
    title: `Practice Pads #${index}`,
    brief: 'Factorise to find where y = 0, then place the launch and landing pads.',
    fields: rootFields(x1, x2),
    mistakes: [{ answers: { x1: -x2, x2: -x1 }, message: SIGN_SLIP }],
    hintLatex: `x^2 - ${sum}x + ${product} = 0`,
    hintText: `Find two numbers that multiply to ${product} and add to −${sum}.`,
    solutionSteps: [
      { label: 'Set y = 0 and multiply by −1', latex: `x^2 - ${sum}x + ${product} = 0` },
      { label: 'Factorise', latex: `(x - ${x1})(x - ${x2}) = 0` },
      { label: 'Solve each bracket', latex: `x = ${x1} \\;\\text{ or }\\; x = ${x2}` },
    ],
  };
}

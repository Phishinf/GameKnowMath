import type { SolutionStep } from '../types/game';

// ===================== Types =====================

export type NumberTopicId = 'exponents' | 'standard' | 'surds' | 'interest' | 'ratio' | 'sets' | 'logs';
export type Level = 1 | 2 | 3;

export const QUESTIONS_PER_ROUND = 5;
export const LEVELS: Array<{ level: Level; name: string }> = [
  { level: 1, name: 'Foundations' },
  { level: 2, name: 'Intermediate' },
  { level: 3, name: 'Mastery' },
];

export interface NumberTopic {
  id: NumberTopicId;
  game: string;
  topic: string;
  formulaLatex: string;
  description: string;
  levels: Record<Level, string>;
}

/** Bit flags for the four regions of a two-set Venn diagram */
export const VENN = { onlyA: 1, both: 2, onlyB: 4, outside: 8 } as const;

export type Play =
  /** Turn a dial to a whole-number power. Tiles show the factors; the ladder shows powers climbing. */
  | { type: 'dial'; base: number; answer: number; tiles?: { top: number[]; bottom: number }; ladder?: boolean; showValue?: boolean }
  /** Hop the decimal point. The number shown is digits with the point after `point` digits, times 10^givenPower. */
  | { type: 'decimal'; digits: string; startPoint: number; givenPower: number }
  /** Pull matching pairs of prime factors out of a root */
  | { type: 'pairs'; primes: number[] }
  /** Type a√b */
  | { type: 'surd'; a: number; b: number }
  /** Type one number. Balances, when present, are drawn as a year-by-year chart. */
  | { type: 'number'; answer: number; tolerance: number; prefix?: string; balances?: number[] }
  | { type: 'share'; names: string[]; parts: number[]; amounts: number[]; total: number | null }
  | { type: 'venn'; mask: number };

export type Answer =
  | { type: 'dial'; n: number | null }
  | { type: 'decimal'; point: number; power: number }
  | { type: 'pairs'; outside: number; inside: number[] }
  | { type: 'surd'; a: string; b: string }
  | { type: 'number'; text: string }
  | { type: 'share'; texts: string[] }
  | { type: 'venn'; mask: number };

export interface NumberQuestion {
  instruction: string;
  promptLatex: string;
  play: Play;
  /** Recognised wrong values for dial and number questions */
  mistakes?: Array<{ value: number; message: string }>;
  hint: string;
  steps: SolutionStep[];
}

export type CheckResult = { status: 'right' } | { status: 'wrong' | 'incomplete'; message: string };

// ===================== Topics =====================

export const NUMBER_TOPICS: NumberTopic[] = [
  {
    id: 'exponents',
    game: 'Power Forge',
    topic: 'Exponents',
    formulaLatex: 'a^m \\times a^n = a^{m+n}',
    description: 'Fuse powers together and turn the dial to the single power they make.',
    levels: { 1: 'Multiply and divide powers', 2: 'Powers of powers, negative results', 3: 'Changing the base, roots' },
  },
  {
    id: 'standard',
    game: 'Decimal Hopper',
    topic: 'Standard Form',
    formulaLatex: 'a \\times 10^n,\\; 1 \\le a < 10',
    description: 'Hop the decimal point into place, then set the power of ten that keeps the value the same.',
    levels: { 1: 'Large numbers', 2: 'Small numbers', 3: 'Fixing almost-standard form' },
  },
  {
    id: 'surds',
    game: 'Root Breaker',
    topic: 'Surds',
    formulaLatex: '\\sqrt{50} = 5\\sqrt{2}',
    description: 'Break numbers into prime factors and free matching pairs from under the root.',
    levels: { 1: 'Free the pairs', 2: 'Simplify on your own', 3: 'Add, subtract and multiply surds' },
  },
  {
    id: 'interest',
    game: 'Vault Growth',
    topic: 'Percentages and Compound Interest',
    formulaLatex: 'A = P\\left(1 + \\tfrac{r}{100}\\right)^n',
    description: 'Predict the balance, then watch the vault grow or shrink year by year.',
    levels: { 1: 'Percentage increase and decrease', 2: 'Compound interest', 3: 'Depreciation and interest earned' },
  },
  {
    id: 'ratio',
    game: 'Treasure Split',
    topic: 'Ratio and Proportion',
    formulaLatex: 'a : b \\to \\tfrac{a}{a+b},\\; \\tfrac{b}{a+b}',
    description: 'Divide the gold fairly so that every share matches the ratio.',
    levels: { 1: 'Two shares', 2: 'Three shares', 3: 'Only the difference is known' },
  },
  {
    id: 'sets',
    game: 'Venn Zones',
    topic: 'Sets and Venn Diagrams',
    formulaLatex: 'A \\cap B,\\; A \\cup B,\\; A\'',
    description: 'Read the set notation and light up exactly the right zones.',
    levels: { 1: 'Union, intersection, complement', 2: 'Combining with complements', 3: 'Longer expressions' },
  },
  {
    id: 'logs',
    game: 'Log Ladder',
    topic: 'Logarithms',
    formulaLatex: '\\log_a b = n \\iff a^n = b',
    description: 'Climb to the power that turns the base into the target number.',
    levels: { 1: 'Evaluate logarithms', 2: 'Zero, negatives and solving for x', 3: 'Laws of logarithms' },
  },
];

// ===================== Helpers =====================

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(items: readonly T[]): T {
  return items[randInt(0, items.length - 1)];
}

const money = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));
const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function primeFactors(n: number): number[] {
  const out: number[] = [];
  for (let p = 2; n > 1; p++) {
    while (n % p === 0) {
      out.push(p);
      n /= p;
    }
  }
  return out;
}

const isSquareFree = (n: number) => new Set(primeFactors(n)).size === primeFactors(n).length;

export const surdLatex = (a: number, b: number) =>
  b === 1 ? String(a) : `${a === 1 ? '' : a}\\sqrt{${b}}`;

/** Writes digits with the decimal point after `point` digits, padding with zeros */
export function placeDecimal(digits: string, point: number): string {
  if (point <= 0) return `0.${'0'.repeat(-point)}${digits}`;
  if (point >= digits.length) return digits + '0'.repeat(point - digits.length);
  return `${digits.slice(0, point)}.${digits.slice(point)}`;
}

function parseNumber(raw: string): number | null {
  const text = raw.trim().replace(/[\s,$]/g, '').replace(/−/g, '-');
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(text)) return null;
  return parseFloat(text);
}

// ===================== Answer checking =====================

export function initialAnswer(play: Play): Answer {
  switch (play.type) {
    case 'dial':
      return { type: 'dial', n: null };
    case 'decimal':
      return { type: 'decimal', point: play.startPoint, power: play.givenPower };
    case 'pairs':
      return { type: 'pairs', outside: 1, inside: play.primes };
    case 'surd':
      return { type: 'surd', a: '', b: '' };
    case 'number':
      return { type: 'number', text: '' };
    case 'share':
      return { type: 'share', texts: play.names.map(() => '') };
    case 'venn':
      return { type: 'venn', mask: 0 };
  }
}

export function checkAnswer({ play, mistakes }: NumberQuestion, answer: Answer): CheckResult {
  const right: CheckResult = { status: 'right' };
  const wrong = (message: string): CheckResult => ({ status: 'wrong', message });
  const incomplete = (message: string): CheckResult => ({ status: 'incomplete', message });
  const spotted = (value: number) => mistakes?.find((m) => Math.abs(m.value - value) < 0.006)?.message;

  if (play.type === 'dial' && answer.type === 'dial') {
    if (answer.n === null) return incomplete('Set the power first.');
    if (answer.n === play.answer) return right;
    return wrong(spotted(answer.n) ?? `The power should be ${answer.n < play.answer ? 'higher' : 'lower'} than ${answer.n}.`);
  }

  if (play.type === 'decimal' && answer.type === 'decimal') {
    const power = play.givenPower + play.startPoint - 1;
    if (answer.point !== 1) {
      return wrong(`${placeDecimal(play.digits, answer.point)} is not between 1 and 10. Leave exactly one non-zero digit in front of the point.`);
    }
    if (answer.power === power) return right;
    if (answer.power === -power) return wrong('Right size, wrong sign. Large numbers need a positive power and small numbers a negative one.');
    return wrong('The point is in the right place. Now count how many places it moved, and in which direction.');
  }

  if (play.type === 'pairs' && answer.type === 'pairs') {
    return new Set(answer.inside).size === answer.inside.length
      ? right
      : wrong('There is still a matching pair under the root. Tap both to free it.');
  }

  if (play.type === 'surd' && answer.type === 'surd') {
    const a = parseNumber(answer.a);
    const b = parseNumber(answer.b);
    if (a === null || b === null) return incomplete('Fill in both boxes. If nothing is left under the root, use 1.');
    if (a === play.a && b === play.b) return right;
    if (a > 0 && a * a * b === play.a * play.a * play.b) {
      return wrong(`That has the right value, but ${b} still contains a square factor. Simplify further.`);
    }
    return wrong('Not equal yet. Look for the largest square number that divides the number under the root.');
  }

  if (play.type === 'number' && answer.type === 'number') {
    const value = parseNumber(answer.text);
    if (value === null) return incomplete('Type a number first.');
    if (Math.abs(value - play.answer) <= play.tolerance) return right;
    return wrong(spotted(value) ?? `Too ${value < play.answer ? 'low' : 'high'}. Check each step again.`);
  }

  if (play.type === 'share' && answer.type === 'share') {
    const values = answer.texts.map(parseNumber);
    if (values.some((v) => v === null)) return incomplete('Fill in every share first.');
    const amounts = values as number[];
    if (amounts.every((v, i) => v === play.amounts[i])) return right;
    const sum = round2(amounts.reduce((t, v) => t + v, 0));
    if (play.total !== null && sum !== play.total) {
      return wrong(`Your shares add up to ${sum}, but there are ${play.total} coins to share.`);
    }
    const inRatio = amounts.every((v, i) => v * play.parts[0] === amounts[0] * play.parts[i]);
    if (inRatio && amounts[0] > 0) return wrong('Those shares fit the ratio, but the difference between them is not right.');
    return wrong(`Those shares are not in the ratio ${play.parts.join(' : ')}. Find the value of one part first.`);
  }

  if (play.type === 'venn' && answer.type === 'venn') {
    if (answer.mask === play.mask) return right;
    const missing = (play.mask & ~answer.mask) !== 0;
    const extra = (answer.mask & ~play.mask) !== 0;
    return wrong(
      missing && extra
        ? 'Some lit zones do not belong, and some that belong are dark.'
        : missing
        ? 'Everything you lit is correct, but at least one zone is missing.'
        : 'You have all the right zones, but at least one extra.'
    );
  }

  return incomplete('Answer the question first.');
}

// ===================== Question generators =====================

function exponents(level: Level): NumberQuestion {
  const base = pick([2, 3, 5, 7]);
  const instruction = `Turn the dial to write this as a single power of ${base}.`;

  if (level === 1) {
    if (Math.random() < 0.5) {
      const m = randInt(2, 6);
      const n = randInt(2, 5);
      return {
        instruction,
        promptLatex: `${base}^{${m}} \\times ${base}^{${n}}`,
        play: { type: 'dial', base, answer: m + n, tiles: { top: [m, n], bottom: 0 } },
        mistakes: m * n === m + n ? [] : [{ value: m * n, message: 'You multiplied the powers. When you multiply terms with the same base, add the powers.' }],
        hint: `Count how many ${base}s are being multiplied altogether.`,
        steps: [{ label: 'Same base, so add the powers', latex: `${base}^{${m}+${n}} = ${base}^{${m + n}}` }],
      };
    }
    const n = randInt(2, 4);
    const m = n + randInt(1, 5);
    return {
      instruction,
      promptLatex: `${base}^{${m}} \\div ${base}^{${n}}`,
      play: { type: 'dial', base, answer: m - n, tiles: { top: [m], bottom: n } },
      mistakes: [{ value: m + n, message: 'You added the powers. Dividing cancels factors, so subtract.' }],
      hint: `Each ${base} on the bottom cancels one ${base} on the top.`,
      steps: [{ label: 'Same base, so subtract the powers', latex: `${base}^{${m}-${n}} = ${base}^{${m - n}}` }],
    };
  }

  if (level === 2) {
    const kind = randInt(1, 3);
    if (kind === 1) {
      const m = randInt(2, 5);
      const n = randInt(2, 4);
      return {
        instruction,
        promptLatex: `\\left(${base}^{${m}}\\right)^{${n}}`,
        play: { type: 'dial', base, answer: m * n },
        mistakes: m * n === m + n ? [] : [{ value: m + n, message: 'You added the powers. A power of a power means repeated multiplication, so multiply them.' }],
        hint: `This is ${n} copies of ${base}^${m} multiplied together.`,
        steps: [{ label: 'Power of a power, so multiply', latex: `${base}^{${m} \\times ${n}} = ${base}^{${m * n}}` }],
      };
    }
    if (kind === 2) {
      const m = randInt(1, 4);
      const n = m + randInt(1, 5);
      return {
        instruction,
        promptLatex: `${base}^{${m}} \\div ${base}^{${n}}`,
        play: { type: 'dial', base, answer: m - n },
        mistakes: [{ value: n - m, message: 'Right size, wrong sign. Work out top minus bottom.' }],
        hint: 'There are more factors on the bottom, so the power will be negative.',
        steps: [
          { label: 'Subtract the powers', latex: `${base}^{${m}-${n}} = ${base}^{${m - n}}` },
          { label: 'What a negative power means', latex: `${base}^{${m - n}} = \\frac{1}{${base}^{${n - m}}}` },
        ],
      };
    }
    const m = randInt(2, 6);
    const n = randInt(2, 6);
    const p = randInt(2, 6);
    return {
      instruction,
      promptLatex: `\\frac{${base}^{${m}} \\times ${base}^{${n}}}{${base}^{${p}}}`,
      play: { type: 'dial', base, answer: m + n - p },
      mistakes: [{ value: m + n + p, message: 'The power on the bottom should be subtracted, not added.' }],
      hint: 'Add the powers on the top, then subtract the one on the bottom.',
      steps: [
        { label: 'Combine the top', latex: `${base}^{${m + n}}` },
        { label: 'Divide', latex: `${base}^{${m + n}-${p}} = ${base}^{${m + n - p}}` },
      ],
    };
  }

  const inner = randInt(2, 3);
  const b = pick([2, 3, 5]);
  const big = b ** inner;
  const n = randInt(2, 5);
  const l3 = `Turn the dial to write this as a single power of ${b}.`;
  const rewrite = { label: `Write ${big} as a power of ${b}`, latex: `${big} = ${b}^{${inner}}` };
  const kind = randInt(1, 3);
  if (kind === 1) {
    return {
      instruction: l3,
      promptLatex: `${big}^{${n}}`,
      play: { type: 'dial', base: b, answer: inner * n },
      mistakes: [{ value: n, message: `That is the power of ${big}. Rewrite ${big} as a power of ${b} first.` }],
      hint: `Which power of ${b} equals ${big}?`,
      steps: [rewrite, { label: 'Multiply the powers', latex: `\\left(${b}^{${inner}}\\right)^{${n}} = ${b}^{${inner * n}}` }],
    };
  }
  if (kind === 2) {
    return {
      instruction: l3,
      promptLatex: `\\frac{1}{${big}^{${n}}}`,
      play: { type: 'dial', base: b, answer: -inner * n },
      mistakes: [{ value: inner * n, message: 'The size is right, but one over a power gives a negative power.' }],
      hint: `Rewrite ${big} as a power of ${b}. One over it makes the power negative.`,
      steps: [rewrite, { label: 'One over a power is negative', latex: `\\frac{1}{${b}^{${inner * n}}} = ${b}^{${-inner * n}}` }],
    };
  }
  const top = pick([1, 2, 3, 4, 5]);
  const root = inner === 2 ? `\\sqrt{${big}}` : `\\sqrt[3]{${big}}`;
  return {
    instruction: l3,
    promptLatex: `${big}^{\\frac{${top}}{${inner}}}`,
    play: { type: 'dial', base: b, answer: top },
    hint: `The bottom of the fraction is a root: start with the ${inner === 2 ? 'square' : 'cube'} root of ${big}.`,
    steps: [
      { label: 'The denominator is a root', latex: `${root} = ${b}` },
      { label: 'The numerator is a power', latex: `${big}^{\\frac{${top}}{${inner}}} = ${b}^{${top}}` },
    ],
  };
}

function standardForm(level: Level): NumberQuestion {
  const length = randInt(1, 3);
  let digits = String(randInt(1, 9));
  for (let i = 1; i < length; i++) digits += i === length - 1 ? randInt(1, 9) : randInt(0, 9);

  let startPoint: number;
  let givenPower = 0;
  if (level === 1) startPoint = randInt(4, 8);
  else if (level === 2) startPoint = -randInt(0, 5);
  else {
    startPoint = pick([-2, -1, 0, 2, 3, 4]);
    givenPower = pick([-6, -5, -4, 3, 4, 5, 6]);
  }
  const shown = placeDecimal(digits, startPoint);
  const coefficient = placeDecimal(digits, 1);
  const hops = startPoint - 1;
  const power = givenPower + hops;
  const promptLatex = level === 3 ? `${shown} \\times 10^{${givenPower}}` : shown;
  const direction = hops > 0 ? 'left' : 'right';
  return {
    instruction: level === 3 ? 'This is not quite standard form. Fix it.' : 'Write this number in standard form.',
    promptLatex,
    play: { type: 'decimal', digits, startPoint, givenPower },
    hint: `Move the point ${direction} until one non-zero digit is in front of it. Each hop ${direction} ${hops > 0 ? 'raises' : 'lowers'} the power by 1.`,
    steps: [
      { label: `Move the point ${Math.abs(hops)} place${Math.abs(hops) === 1 ? '' : 's'} ${direction}`, latex: `${shown} = ${coefficient} \\times 10^{${hops}}` },
      ...(level === 3 ? [{ label: 'Add the powers of ten', latex: `10^{${hops}} \\times 10^{${givenPower}} = 10^{${power}}` }] : []),
      { label: 'Standard form', latex: `${coefficient} \\times 10^{${power}}` },
    ],
  };
}

function surds(level: Level): NumberQuestion {
  const splitStep = (a: number, b: number) => ({
    label: 'Take out the largest square factor',
    latex: `\\sqrt{${a * a * b}} = \\sqrt{${a * a} \\times ${b}} = ${surdLatex(a, b)}`,
  });

  if (level < 3) {
    const a = level === 1 ? pick([2, 3, 4, 5, 6]) : pick([3, 4, 5, 6, 7, 8, 10]);
    const b = pick(level === 1 ? [2, 3, 5] : [2, 3, 5, 6, 7]);
    const n = a * a * b;
    return {
      instruction:
        level === 1
          ? 'Tap two matching factors to free one of them from the root. Stop when no pairs are left.'
          : 'Write this in its simplest form.',
      promptLatex: `\\sqrt{${n}}`,
      play: level === 1 ? { type: 'pairs', primes: primeFactors(n) } : { type: 'surd', a, b },
      hint: level === 1 ? 'A pair like √(3 × 3) equals 3, so it leaves the root as a single 3.' : `Try dividing ${n} by the square numbers 4, 9, 16, 25, 36, 49, 64 and 100.`,
      steps: [splitStep(a, b)],
    };
  }

  if (Math.random() < 0.6) {
    const b = pick([2, 3, 5]);
    const p = randInt(2, 5);
    let q = randInt(2, 5);
    if (q === p) q = p === 5 ? 2 : p + 1;
    const add = p < q || Math.random() < 0.5;
    const a = add ? p + q : p - q;
    return {
      instruction: 'Simplify each surd, then combine them.',
      promptLatex: `\\sqrt{${p * p * b}} ${add ? '+' : '-'} \\sqrt{${q * q * b}}`,
      play: { type: 'surd', a, b },
      hint: `Both surds can be written as a number times √${b}. Never ${add ? 'add' : 'subtract'} the numbers under the roots.`,
      steps: [
        splitStep(p, b),
        splitStep(q, b),
        { label: `${add ? 'Add' : 'Subtract'} like surds`, latex: `${surdLatex(p, b)} ${add ? '+' : '-'} ${surdLatex(q, b)} = ${surdLatex(a, b)}` },
      ],
    };
  }
  const [m, n] = pick([[6, 10], [6, 15], [10, 15], [6, 14], [2, 10], [3, 15], [5, 10], [6, 8], [3, 6]] as const);
  let a = 1;
  for (let i = 2; i * i <= m * n; i++) if ((m * n) % (i * i) === 0) a = i;
  const b = (m * n) / (a * a);
  return {
    instruction: 'Multiply, then write the answer in its simplest form.',
    promptLatex: `\\sqrt{${m}} \\times \\sqrt{${n}}`,
    play: { type: 'surd', a, b },
    hint: 'Multiply the numbers under the roots first, then look for a square factor.',
    steps: [{ label: 'Multiply under one root', latex: `\\sqrt{${m} \\times ${n}} = \\sqrt{${m * n}}` }, splitStep(a, b)],
  };
}

function interest(level: Level): NumberQuestion {
  if (level === 1) {
    const start = randInt(2, 20) * 20;
    const rate = pick([5, 10, 15, 20, 25, 30]);
    const up = Math.random() < 0.6;
    const multiplier = (100 + (up ? rate : -rate)) / 100;
    const answer = round2(start * multiplier);
    const change = round2((start * rate) / 100);
    return {
      instruction: up
        ? `A vault holds $${start}. The balance rises by ${rate}%. What is the new balance?`
        : `A $${start} telescope is reduced by ${rate}%. What is the new price?`,
      promptLatex: `\\$${start} \\;${up ? '+' : '-'}\\; ${rate}\\%`,
      play: { type: 'number', answer, tolerance: 0.001, prefix: '$', balances: [start, answer] },
      mistakes: [
        { value: change, message: `$${money(change)} is only the change. ${up ? 'Add it to' : 'Subtract it from'} the starting amount.` },
        { value: start + (up ? rate : -rate), message: `You ${up ? 'added' : 'subtracted'} ${rate} dollars. Work out ${rate}% of $${start} instead.` },
      ],
      hint: `After the change you have ${100 + (up ? rate : -rate)}% of the starting amount.`,
      steps: [
        { label: 'Find the multiplier', latex: `${100 + (up ? rate : -rate)}\\% = ${multiplier}` },
        { label: 'Multiply', latex: `${start} \\times ${multiplier} = ${money(answer)}` },
      ],
    };
  }

  const start = randInt(2, 20) * 100;
  const years = randInt(2, level === 2 ? 4 : 5);
  const falling = level === 3 && Math.random() < 0.5;
  const rate = falling ? pick([10, 15, 20, 25]) : pick([2, 3, 4, 5, 6, 8, 10]);
  const multiplier = (100 + (falling ? -rate : rate)) / 100;
  const balances = Array.from({ length: years + 1 }, (_, i) => round2(start * multiplier ** i));
  const final = balances[years];
  const simple = round2(start * (1 + ((falling ? -rate : rate) * years) / 100));
  const interestOnly = level === 3 && !falling;
  const answer = interestOnly ? round2(final - start) : final;
  const earnedSimple = round2(simple - start);
  return {
    instruction: falling
      ? `A drone costs $${start} and loses ${rate}% of its value each year. What is it worth after ${years} years? Answer to the nearest cent.`
      : `$${start} earns ${rate}% compound interest per year for ${years} years. ${
          interestOnly ? 'How much interest is earned?' : 'What is the final balance?'
        } Answer to the nearest cent.`,
    promptLatex: `P = ${start},\\quad r = ${falling ? '-' : ''}${rate}\\%,\\quad n = ${years}`,
    play: { type: 'number', answer, tolerance: 0.0101, prefix: '$', balances },
    mistakes: [
      ...(interestOnly
        ? [
            { value: final, message: 'That is the final balance. Subtract the starting amount to get the interest.' },
            { value: earnedSimple, message: 'That is simple interest. With compound interest, each year also earns interest on earlier interest.' },
          ]
        : [
            {
              value: simple,
              message: falling
                ? `You took off ${rate}% of the original price every time. Each year's loss is ${rate}% of what is left.`
                : 'That is simple interest. With compound interest, each year also earns interest on earlier interest.',
            },
          ]),
    ],
    hint: `Multiply by ${multiplier} once for each year. A calculator is fine.`,
    steps: [
      { label: 'Yearly multiplier', latex: `1 ${falling ? '-' : '+'} \\frac{${rate}}{100} = ${multiplier}` },
      { label: `Apply it ${years} times`, latex: `${start} \\times ${multiplier}^{${years}} ${Math.abs(start * multiplier ** years - final) < 1e-9 ? '=' : '\\approx'} ${money(final)}` },
      ...(interestOnly ? [{ label: 'Subtract the starting amount', latex: `${money(final)} - ${start} = ${money(answer)}` }] : []),
    ],
  };
}

const COPRIME_PAIRS = [[2, 3], [1, 4], [3, 5], [3, 4], [2, 5], [5, 3], [4, 1], [7, 3], [5, 4]] as const;
const COPRIME_TRIPLES = [[1, 2, 3], [2, 3, 5], [3, 4, 5], [1, 3, 4], [2, 2, 3], [5, 3, 1]] as const;

function ratio(level: Level): NumberQuestion {
  const parts: number[] = level === 2 ? [...pick(COPRIME_TRIPLES)] : [...pick(COPRIME_PAIRS)];
  const names = ['Ana', 'Ben', 'Cal'].slice(0, parts.length);
  const unit = randInt(3, 12);
  const amounts = parts.map((p) => p * unit);
  const totalParts = parts.reduce((t, p) => t + p, 0);
  const total = totalParts * unit;
  const ratioText = parts.join(' : ');
  const shareStep = { label: 'Multiply each part', latex: parts.map((p) => `${p} \\times ${unit} = ${p * unit}`).join(',\\quad ') };

  if (level === 3) {
    const [more, less] = parts[0] > parts[1] ? [0, 1] : [1, 0];
    const partGap = parts[more] - parts[less];
    return {
      instruction: `Ana and Ben share some coins in the ratio ${ratioText}. ${names[more]} gets ${partGap * unit} more than ${names[less]}. How many does each get?`,
      promptLatex: `\\text{Ana} : \\text{Ben} = ${ratioText}`,
      play: { type: 'share', names, parts, amounts, total: null },
      hint: `The gap between them is ${partGap} part${partGap === 1 ? '' : 's'}, not ${totalParts}.`,
      steps: [
        { label: 'Difference in parts', latex: `${parts[more]} - ${parts[less]} = ${partGap}` },
        { label: 'Value of one part', latex: `${partGap * unit} \\div ${partGap} = ${unit}` },
        shareStep,
      ],
    };
  }
  return {
    instruction: `Share ${total} gold coins between ${names.length === 2 ? 'Ana and Ben' : 'Ana, Ben and Cal'} in the ratio ${ratioText}.`,
    promptLatex: `${total} \\;\\to\\; ${ratioText}`,
    play: { type: 'share', names, parts, amounts, total },
    hint: `There are ${totalParts} equal parts altogether. Find what one part is worth.`,
    steps: [
      { label: 'Add the parts', latex: `${parts.join(' + ')} = ${totalParts}` },
      { label: 'Value of one part', latex: `${total} \\div ${totalParts} = ${unit}` },
      shareStep,
    ],
  };
}

const SET_EXPRESSIONS: Record<Level, Array<{ latex: string; mask: number; words: string }>> = {
  1: [
    { latex: 'A \\cap B', mask: 2, words: 'in A and in B at the same time' },
    { latex: 'A \\cup B', mask: 7, words: 'in A, or in B, or in both' },
    { latex: 'A', mask: 3, words: 'everything in A, including the overlap' },
    { latex: 'B', mask: 6, words: 'everything in B, including the overlap' },
    { latex: "A'", mask: 12, words: 'everything that is not in A' },
    { latex: "B'", mask: 9, words: 'everything that is not in B' },
  ],
  2: [
    { latex: "(A \\cup B)'", mask: 8, words: 'everything outside both circles' },
    { latex: "(A \\cap B)'", mask: 13, words: 'everything except the overlap' },
    { latex: "A \\cap B'", mask: 1, words: 'in A but not in B' },
    { latex: "A' \\cap B", mask: 4, words: 'in B but not in A' },
    { latex: "A' \\cap B'", mask: 8, words: 'not in A and also not in B' },
    { latex: "A' \\cup B'", mask: 13, words: 'missing from at least one of A and B' },
  ],
  3: [
    { latex: "A' \\cup B", mask: 14, words: 'not in A, or in B, so only "A but not B" is left out' },
    { latex: "A \\cup B'", mask: 11, words: 'in A, or not in B, so only "B but not A" is left out' },
    { latex: "(A' \\cap B)'", mask: 11, words: 'everything except "B but not A"' },
    { latex: "(A \\cup B) \\cap (A \\cap B)'", mask: 5, words: 'in one circle but not in the overlap' },
    { latex: "(A \\cap B) \\cup (A \\cup B)'", mask: 10, words: 'in both circles, or in neither' },
    { latex: "(A \\cup B')'", mask: 4, words: 'everything except "in A or not in B", which leaves "B but not A"' },
  ],
};

const ZONE_NAMES: Array<[number, string]> = [
  [VENN.onlyA, '\\text{A only}'],
  [VENN.both, '\\text{overlap}'],
  [VENN.onlyB, '\\text{B only}'],
  [VENN.outside, '\\text{outside}'],
];

function sets(level: Level): NumberQuestion {
  const { latex, mask, words } = pick(SET_EXPRESSIONS[level]);
  return {
    instruction: 'Tap the zones that belong to this set.',
    promptLatex: latex,
    play: { type: 'venn', mask },
    hint: "∩ means \"and\", ∪ means \"or\", and ′ means \"not\". Work out brackets first.",
    steps: [
      { label: `In words: ${words}`, latex: `${latex} = \\{${ZONE_NAMES.filter(([bit]) => mask & bit).map(([, name]) => name).join(',\\; ')}\\}` },
    ],
  };
}

function logs(level: Level): NumberQuestion {
  const base = pick([2, 3, 4, 5, 10]);
  const maxPower = base === 2 ? 7 : base === 3 ? 5 : 4;

  if (level === 1) {
    const n = randInt(1, maxPower);
    const target = base ** n;
    return {
      instruction: `Climb to the power of ${base} that makes ${target}.`,
      promptLatex: `\\log_{${base}} ${target}`,
      play: { type: 'dial', base, answer: n, ladder: true, showValue: true },
      mistakes: target / base === n ? [] : [{ value: target / base, message: `You divided ${target} by ${base}. Ask instead: ${base} to what power is ${target}?` }],
      hint: `Keep multiplying by ${base} and count the steps until you reach ${target}.`,
      steps: [{ label: 'Rewrite as a power', latex: `${base}^{${n}} = ${target} \\implies \\log_{${base}} ${target} = ${n}` }],
    };
  }

  if (level === 2) {
    if (Math.random() < 0.5) {
      const n = randInt(2, maxPower);
      const x = base ** n;
      return {
        instruction: 'Solve for x.',
        promptLatex: `\\log_{${base}} x = ${n}`,
        play: { type: 'number', answer: x, tolerance: 0.001 },
        mistakes: base * n === x ? [] : [{ value: base * n, message: `You multiplied ${base} by ${n}. The logarithm is a power, so work out ${base} to the power ${n}.` }],
        hint: 'Rewrite the logarithm as a power: the base stays the base.',
        steps: [{ label: 'Rewrite as a power', latex: `x = ${base}^{${n}} = ${x}` }],
      };
    }
    const n = randInt(0, 3);
    const target = n === 0 ? '1' : `\\frac{1}{${base ** n}}`;
    return {
      instruction: 'Find the value of this logarithm.',
      promptLatex: `\\log_{${base}} ${target}`,
      play: { type: 'dial', base, answer: n === 0 ? 0 : -n, ladder: true },
      mistakes: n === 0 ? [{ value: 1, message: `${base} to the power 1 is ${base}, not 1.` }] : [{ value: n, message: `That makes ${base ** n}. One over it needs a negative power.` }],
      hint: n === 0 ? 'Which power turns any number into 1?' : 'Fractions smaller than 1 sit below zero on the ladder.',
      steps: [{ label: 'Rewrite as a power', latex: `${base}^{${n === 0 ? 0 : -n}} = ${target}` }],
    };
  }

  // Laws: split a whole power of the base into a product, quotient or repeated power
  const b = pick([2, 3, 6, 10, 12]);
  const kind = randInt(1, 3);
  if (kind === 1) {
    const n = b === 2 ? randInt(3, 5) : b === 3 ? 3 : 2;
    const total = b ** n;
    const options = Array.from({ length: total }, (_, i) => i).filter((p) => p >= 2 && total % p === 0 && total / p >= 2 && p <= total / p);
    const p = pick(options);
    const q = total / p;
    return {
      instruction: 'Use the laws of logarithms to find the value.',
      promptLatex: `\\log_{${b}} ${p} + \\log_{${b}} ${q}`,
      play: { type: 'dial', base: b, answer: n, ladder: true },
      hint: 'Adding logs with the same base multiplies the numbers inside.',
      steps: [
        { label: 'Combine into one log', latex: `\\log_{${b}} (${p} \\times ${q}) = \\log_{${b}} ${total}` },
        { label: 'Rewrite as a power', latex: `${b}^{${n}} = ${total} \\implies ${n}` },
      ],
    };
  }
  if (kind === 2) {
    const n = b === 2 ? randInt(2, 4) : b === 3 ? randInt(1, 3) : randInt(1, 2);
    const q = pick([2, 3, 4, 5, 7]);
    const p = b ** n * q;
    return {
      instruction: 'Use the laws of logarithms to find the value.',
      promptLatex: `\\log_{${b}} ${p} - \\log_{${b}} ${q}`,
      play: { type: 'dial', base: b, answer: n, ladder: true },
      hint: 'Subtracting logs with the same base divides the numbers inside.',
      steps: [
        { label: 'Combine into one log', latex: `\\log_{${b}} \\frac{${p}}{${q}} = \\log_{${b}} ${b ** n}` },
        { label: 'Rewrite as a power', latex: `${b}^{${n}} = ${b ** n} \\implies ${n}` },
      ],
    };
  }
  const inner = randInt(1, 2);
  const m = randInt(2, 4);
  return {
    instruction: 'Use the laws of logarithms to find the value.',
    promptLatex: `\\log_{${b}} \\left(${b ** inner}^{${m}}\\right)`,
    play: { type: 'dial', base: b, answer: inner * m, ladder: true },
    hint: 'A power inside a log can move to the front as a multiplier.',
    steps: [
      { label: 'Bring the power to the front', latex: `${m} \\log_{${b}} ${b ** inner}` },
      { label: 'Evaluate', latex: `${m} \\times ${inner} = ${inner * m}` },
    ],
  };
}

const GENERATORS: Record<NumberTopicId, (level: Level) => NumberQuestion> = {
  exponents,
  standard: standardForm,
  surds,
  interest,
  ratio,
  sets,
  logs,
};

/** One round of questions with no repeated prompts */
export function generateRound(topic: NumberTopicId, level: Level): NumberQuestion[] {
  const round = new Map<string, NumberQuestion>();
  while (round.size < QUESTIONS_PER_ROUND) {
    const q = GENERATORS[topic](level);
    round.set(q.instruction + q.promptLatex, q);
  }
  return [...round.values()];
}

/** Stars from questions answered correctly first time without a hint */
export function roundStars(clean: number): number {
  return clean === QUESTIONS_PER_ROUND ? 3 : clean >= 4 ? 2 : clean >= 3 ? 1 : 0;
}

export const levelKey = (topic: NumberTopicId, level: Level) => `${topic}-${level}`;

/** The value of base^n as plain text, using a fraction for negative powers */
export const powerText = (base: number, n: number) => (n < 0 ? `1/${base ** -n}` : String(base ** n));

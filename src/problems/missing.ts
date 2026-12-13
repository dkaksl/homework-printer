import { Difficulty, DIFFICULTIES } from '../difficulty'
import { pick, randInt, Rng, shuffle } from '../util/random'
import { COLUMN_OPERATORS, ColumnOperator } from './column'
import { generateMatching } from './generate'

export type BoxPosition = 'first' | 'second' | 'result'

/** `a operator b = c`, with the number at `box` hidden. */
export interface MissingNumberProblem {
  operator: ColumnOperator
  a: number
  b: number
  c: number
  box: BoxPosition
}

/**
 * A box after the equals sign is an ordinary sum, so only easy has it; from
 * medium on the child always works out a number before the equals sign.
 */
export const BOX_POSITIONS: Record<Difficulty, BoxPosition[]> = {
  easy: ['result', 'second'],
  medium: ['second', 'first'],
  hard: ['second', 'first'],
  advanced: ['second', 'first']
}

/** + and −, by the whole: within 10, within 20, within 100, within 1000. */
const ADDITIVE_TIERS = [
  [2, 10],
  [11, 20],
  [21, 100],
  [101, 1000]
] as const

const additiveTier = (whole: number) => {
  const tier = ADDITIVE_TIERS.findIndex(([min, max]) => whole >= min && whole <= max)
  return tier < 0 ? undefined : tier
}

/**
 * × and ÷, by the two factors: the 2–5 tables, the 2–10 tables, a bigger
 * number times one digit up to 100, then up to 1000.
 */
const multiplicativeTier = (x: number, y: number) => {
  const big = Math.max(x, y)
  const small = Math.min(x, y)
  if (big <= 5) return 0
  if (big <= 10) return 1
  if (small > 10) return undefined
  if (x * y <= 100) return 2
  if (x * y <= 1000) return 3
  return undefined
}

const isWhole = (...ns: number[]) => ns.every(Number.isInteger)

/** The tier of the numbers, or undefined when the problem isn't a valid one with a single whole-number answer. */
const numberTier = ({ operator, a, b, c }: MissingNumberProblem) => {
  if (!isWhole(a, b, c)) return undefined
  switch (operator) {
    case '+':
      return a >= 1 && b >= 1 && a + b === c ? additiveTier(c) : undefined
    case '-':
      return b >= 1 && c >= 1 && a - b === c ? additiveTier(a) : undefined
    // Factors of at least 2 keep 0 × □ = 0 and 1 × □ out, so the box has one answer.
    case '×':
      return a >= 2 && b >= 2 && a * b === c ? multiplicativeTier(a, b) : undefined
    case '÷':
      return b >= 2 && c >= 2 && b * c === a ? multiplicativeTier(b, c) : undefined
  }
}

/** The level the numbers and the box position put the problem at, or undefined when they match none. */
export const classifyMissing = (problem: MissingNumberProblem): Difficulty | undefined => {
  const tier = numberTier(problem)
  if (tier === undefined) return undefined
  const difficulty = DIFFICULTIES[tier]
  return BOX_POSITIONS[difficulty].includes(problem.box) ? difficulty : undefined
}

export const missingAnswer = (problem: MissingNumberProblem) =>
  problem.box === 'first' ? problem.a : problem.box === 'second' ? problem.b : problem.c

const FACTOR_RANGES: Record<Difficulty, [[number, number], [number, number]]> = {
  easy: [
    [2, 5],
    [2, 5]
  ],
  medium: [
    [2, 10],
    [2, 10]
  ],
  hard: [
    [11, 50],
    [2, 9]
  ],
  advanced: [
    [11, 200],
    [2, 10]
  ]
}

const factors = (rng: Rng, difficulty: Difficulty) =>
  shuffle(
    rng,
    FACTOR_RANGES[difficulty].map(([min, max]) => randInt(rng, min, max))
  )

const candidate = (rng: Rng, operator: ColumnOperator, difficulty: Difficulty): MissingNumberProblem => {
  const box = pick(rng, BOX_POSITIONS[difficulty])
  const [min, max] = ADDITIVE_TIERS[DIFFICULTIES.indexOf(difficulty)]
  switch (operator) {
    case '+': {
      const c = randInt(rng, min, max)
      const a = randInt(rng, 1, c - 1)
      return { operator, a, b: c - a, c, box }
    }
    case '-': {
      const a = randInt(rng, min, max)
      const b = randInt(rng, 1, a - 1)
      return { operator, a, b, c: a - b, box }
    }
    case '×': {
      const [a, b] = factors(rng, difficulty)
      return { operator, a, b, c: a * b, box }
    }
    case '÷': {
      const [b, c] = factors(rng, difficulty)
      return { operator, a: b * c, b, c, box }
    }
  }
}

const keyOf = ({ operator, a, b, box }: MissingNumberProblem) => `${a}${operator}${b}@${box}`

/** Spreads operators evenly over the problems, grouped in the order given, with no problem repeated. */
export const generateMissingProblems = (
  rng: Rng,
  count: number,
  operators: ColumnOperator[],
  difficulty: Difficulty
): MissingNumberProblem[] => {
  const ordered = COLUMN_OPERATORS.filter((op) => operators.includes(op))
  const seen = new Set<string>()
  return ordered.flatMap((operator, i) => {
    const share = Math.floor(count / ordered.length) + (i < count % ordered.length ? 1 : 0)
    return Array.from({ length: share }, () => {
      const problem = generateMatching(
        rng,
        (r) => candidate(r, operator, difficulty),
        (p) => classifyMissing(p) === difficulty && !seen.has(keyOf(p))
      )
      seen.add(keyOf(problem))
      return problem
    })
  })
}

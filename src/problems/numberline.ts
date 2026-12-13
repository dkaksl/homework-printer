import { Difficulty } from '../difficulty'
import { pick, randInt, Rng, shuffle } from '../util/random'
import { generateMatching } from './generate'

export const TICKS = 11

/** Evenly spaced ticks from `start` in steps of `step`; the child fills in the unlabelled ones. */
export interface NumberLine {
  start: number
  step: number
  labelled: boolean[]
}

export const tickValues = ({ start, step }: NumberLine) =>
  Array.from({ length: TICKS }, (_, i) => start + i * step)

const labelCount = (line: NumberLine) => line.labelled.filter(Boolean).length

/**
 * easy: 1s from 0, four ticks labelled (0 among them).
 * medium: 2s, 5s or 10s from 0, three labelled (0 among them).
 * hard: 100s from 0, or 2s, 5s or 10s from further along the line, two labelled.
 * advanced: 1s, 2s, 5s or 10s across zero, two labelled and 0 not one of them.
 *
 * Two labelled ticks always give away the step, so every box has one answer.
 */
export const classifyNumberLine = (line: NumberLine): Difficulty | undefined => {
  const { start, step, labelled } = line
  if (labelled.length !== TICKS || !Number.isInteger(start) || start % step !== 0) return undefined
  const labels = labelCount(line)
  const end = start + (TICKS - 1) * step
  if (start === 0) {
    if (!labelled[0]) return undefined
    if (step === 1 && labels === 4) return 'easy'
    if ([2, 5, 10].includes(step) && labels === 3) return 'medium'
    if (step === 100 && labels === 2) return 'hard'
    return undefined
  }
  if (start > 0) return [2, 5, 10, 100].includes(step) && labels === 2 ? 'hard' : undefined
  const zeroLabelled = labelled[-start / step]
  return end > 0 && [1, 2, 5, 10].includes(step) && labels === 2 && !zeroLabelled ? 'advanced' : undefined
}

const withLabels = (rng: Rng, start: number, step: number, labels: number, fromZero: boolean): NumberLine => {
  const others = shuffle(
    rng,
    Array.from({ length: TICKS - 1 }, (_, i) => i + 1)
  ).slice(0, fromZero ? labels - 1 : labels)
  const chosen = new Set(fromZero ? [0, ...others] : others)
  return { start, step, labelled: Array.from({ length: TICKS }, (_, i) => chosen.has(i)) }
}

const candidate = (rng: Rng, difficulty: Difficulty): NumberLine => {
  switch (difficulty) {
    case 'easy':
      return withLabels(rng, 0, 1, 4, true)
    case 'medium':
      return withLabels(rng, 0, pick(rng, [2, 5, 10]), 3, true)
    case 'hard': {
      if (rng() < 0.3) return withLabels(rng, 0, 100, 2, true)
      const step = pick(rng, [2, 5, 10])
      return withLabels(rng, step * randInt(rng, 1, 20), step, 2, false)
    }
    case 'advanced': {
      const step = pick(rng, [1, 2, 5, 10])
      return withLabels(rng, -step * randInt(rng, 1, TICKS - 2), step, 2, false)
    }
  }
}

export const generateNumberLine = (rng: Rng, difficulty: Difficulty): NumberLine =>
  generateMatching(
    rng,
    (r) => candidate(r, difficulty),
    (line) => classifyNumberLine(line) === difficulty
  )

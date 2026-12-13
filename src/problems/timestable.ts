import { Difficulty, DIFFICULTIES } from '../difficulty'
import { Rng, shuffle } from '../util/random'
import { generateMatching } from './generate'

export const TABLES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const
export const COLUMN_FACTORS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

/** One row per table along the side, the factors 1–10 along the top; cell (r, c) is rows[r] × columns[c]. */
export interface TimesTable {
  rows: number[]
  columns: number[]
  blank: boolean[][]
}

interface Level {
  /** The share of the grid the child fills in. */
  blankShare: number
  shuffled: boolean
}

/** More of the grid left blank, then the rows and columns out of order so the child can't count on. */
export const TIMES_TABLE_LEVELS: Record<Difficulty, Level> = {
  easy: { blankShare: 0.5, shuffled: false },
  medium: { blankShare: 0.75, shuffled: false },
  hard: { blankShare: 1, shuffled: false },
  advanced: { blankShare: 1, shuffled: true }
}

const blankCount = (cells: number, level: Level) => Math.round(cells * level.blankShare)

const inOrder = (ns: number[]) => ns.every((n, i) => i === 0 || ns[i - 1] < n)

export const classifyTimesTable = ({ rows, columns, blank }: TimesTable): Difficulty | undefined => {
  const cells = rows.length * columns.length
  const blanks = blank.flat().filter(Boolean).length
  const shuffled = !(inOrder(rows) && inOrder(columns))
  return DIFFICULTIES.find((d) => {
    const level = TIMES_TABLE_LEVELS[d]
    return level.shuffled === shuffled && blankCount(cells, level) === blanks
  })
}

const candidate = (rng: Rng, tables: number[], difficulty: Difficulty): TimesTable => {
  const level = TIMES_TABLE_LEVELS[difficulty]
  const sorted = [...tables].sort((a, b) => a - b)
  const rows = level.shuffled ? shuffle(rng, sorted) : sorted
  const columns = level.shuffled ? shuffle(rng, COLUMN_FACTORS) : COLUMN_FACTORS
  const cells = rows.flatMap((_, r) => columns.map((_, c) => `${r},${c}`))
  const blanks = new Set(shuffle(rng, cells).slice(0, blankCount(cells.length, level)))
  return { rows, columns, blank: rows.map((_, r) => columns.map((_, c) => blanks.has(`${r},${c}`))) }
}

export const generateTimesTable = (rng: Rng, tables: number[], difficulty: Difficulty): TimesTable =>
  generateMatching(
    rng,
    (r) => candidate(r, tables, difficulty),
    (table) => classifyTimesTable(table) === difficulty
  )

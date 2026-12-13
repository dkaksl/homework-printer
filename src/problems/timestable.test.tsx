import { renderToStaticMarkup } from 'react-dom/server'
import { timesTableBlock } from '../blocks/timestable'
import { DIFFICULTIES } from '../difficulty'
import { createRng } from '../util/random'
import { classifyTimesTable, generateTimesTable, TIMES_TABLE_LEVELS } from './timestable'

const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1)
const sorted = (ns: number[]) => [...ns].sort((a, b) => a - b)

describe('multiplication table difficulty', () => {
  test.each(DIFFICULTIES)('%s leaves its share of the grid blank, in order or shuffled as the level says', (difficulty) => {
    const level = TIMES_TABLE_LEVELS[difficulty]
    for (const seed of SEEDS) {
      const table = generateTimesTable(createRng(seed), [10, 2, 5], difficulty)
      expect(classifyTimesTable(table)).toBe(difficulty)
      expect(sorted(table.rows)).toEqual([2, 5, 10])
      expect(sorted(table.columns)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
      expect(table.blank.flat().filter(Boolean)).toHaveLength(Math.round(30 * level.blankShare))
      const ordered = JSON.stringify(table.rows) === '[2,5,10]' && JSON.stringify(table.columns) === JSON.stringify(sorted(table.columns))
      expect(ordered).toBe(!level.shuffled)
    }
  })
})

describe('multiplication table block', () => {
  test('only the chosen tables are rows, and blank cells hold the products only in the answer key', () => {
    const t = (key: string) => key
    const config = { tables: [7, 3] }
    const table = timesTableBlock.generate(config, { difficulty: 'medium', rng: createRng(4), t, lang: 'se' })
    const units = timesTableBlock.layout(config, table, { sectionNumber: 1, firstProblemNumber: 1, t })
    const render = (showAnswers: boolean) =>
      units.map((u) => renderToStaticMarkup(<>{u.render({ showAnswers, mode: 'print' })}</>)).join('')
    const blanks = table.rows.flatMap((row, r) => table.columns.filter((_, c) => table.blank[r][c]).map((col) => row * col))

    expect(table.rows).toEqual([3, 7])
    expect(render(false).match(/data-testid="times-table-blank"/g)).toHaveLength(15)
    expect(render(false)).not.toContain('class="answer"')
    const answers = Array.from(render(true).matchAll(/class="answer">(\d+)</g), (m) => Number(m[1]))
    expect(answers).toEqual(blanks)
  })
})

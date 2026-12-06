import { renderToStaticMarkup } from 'react-dom/server'
import { clockBlock, ClockConfig } from '../blocks/clock'
import { DIFFICULTIES } from '../difficulty'
import { createRng } from '../util/random'
import { CLOCK_STEP_MINUTES, classifyTime, formatTime, generateClockTimes, timeInWords } from './clock'

const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1)

describe('clock times', () => {
  test.each(DIFFICULTIES)('%s gives different times, as precise as the level and mostly needing it', (difficulty) => {
    for (const seed of SEEDS) {
      const times = generateClockTimes(createRng(seed), difficulty, 9)
      expect(new Set(times.map((t) => `${t.hour}:${t.minute}`)).size).toBe(9)
      expect(times.every((t) => t.minute % CLOCK_STEP_MINUTES[difficulty] === 0)).toBe(true)
      expect(times.filter((t) => classifyTime(t) === difficulty).length).toBeGreaterThanOrEqual(5)
      expect(times.every((t) => t.hour >= 6 && t.hour <= 21)).toBe(true)
    }
  })

  test('times are written the way the issue gives them', () => {
    const quarterPastThree = { hour: 15, minute: 15 }
    expect(timeInWords(quarterPastThree, 'se')).toBe('kvart över tre')
    expect(formatTime(quarterPastThree, 'digital-12', 'se')).toBe('03:15')
    expect(formatTime(quarterPastThree, 'digital-24', 'se')).toBe('15:15')
    expect(timeInWords({ hour: 15, minute: 25 }, 'se')).toBe('fem i halv fyra')
    expect(timeInWords({ hour: 15, minute: 30 }, 'se')).toBe('halv fyra')
    expect(timeInWords({ hour: 11, minute: 45 }, 'se')).toBe('kvart i tolv')
    expect(timeInWords({ hour: 12, minute: 55 }, 'se')).toBe('fem i ett')
    expect(formatTime({ hour: 12, minute: 5 }, 'digital-12', 'se')).toBe('12:05')
    expect(timeInWords({ hour: 15, minute: 35 }, 'en')).toBe('twenty-five to four')
    expect(timeInWords({ hour: 14, minute: 30 }, 'cn')).toBe('兩點半')
  })
})

describe('clock block', () => {
  const sheetFor = (config: ClockConfig, showAnswers: boolean) => {
    const t = (key: string) => key
    const data = clockBlock.generate(config, { difficulty: 'hard', rng: createRng(7), t, lang: 'se' })
    const units = clockBlock.layout(config, data, { sectionNumber: 1, firstProblemNumber: 1, t })
    return { data, html: units.map((u) => renderToStaticMarkup(<>{u.render({ showAnswers, mode: 'print' })}</>)).join('') }
  }

  test('reading the clock shows the hands and puts the times in the answer key only', () => {
    const config: ClockConfig = { task: 'read', formats: ['words', 'digital-24'], count: 4, withExample: false }
    const sheet = sheetFor(config, false)
    const key = sheetFor(config, true)
    expect(sheet.html.match(/data-testid="clock-hands"/g)).toHaveLength(4)
    for (const problem of sheet.data.problems) {
      expect(sheet.html).not.toContain(problem.text.words)
      expect(sheet.html).not.toContain(problem.text['digital-24'])
      expect(key.html).toContain(problem.text.words)
      expect(key.html).toContain(problem.text['digital-24'])
    }
  })

  test('drawing the hands gives the times and draws the hands only in the answer key', () => {
    const config: ClockConfig = { task: 'draw', formats: ['digital-12'], count: 4, withExample: false }
    const sheet = sheetFor(config, false)
    const key = sheetFor(config, true)
    expect(sheet.html).not.toContain('clock-hands')
    expect(key.html.match(/data-testid="clock-hands"/g)).toHaveLength(4)
    for (const problem of sheet.data.problems) expect(sheet.html).toContain(problem.text['digital-12'])
  })

  test.each(['read', 'draw'] as const)(
    'the %s example is filled in on the sheet, unnumbered, and leaves the problems as they were',
    (task) => {
      const config: ClockConfig = { task, formats: ['words', 'digital-24'], count: 4, withExample: true }
      const withExample = sheetFor(config, false)
      const without = sheetFor({ ...config, withExample: false }, false)
      const example = withExample.data.example
      expect(example).toBeDefined()
      expect(withExample.data.problems).toEqual(without.data.problems)
      expect(withExample.data.problems.map((p) => p.time)).not.toContainEqual(example?.time)
      expect(withExample.html).toContain('clock-example')
      expect(withExample.html).toContain(example?.text.words)
      expect(withExample.html).toContain(example?.text['digital-24'])
      expect(withExample.html.includes(`clock-${example?.period}`)).toBe(task === 'read')
      expect(withExample.html.match(/data-testid="clock-hands"/g)).toHaveLength(task === 'read' ? 5 : 1)
      expect(withExample.html.match(/class="problem-number">\d+\)/g)).toHaveLength(4)
    }
  )
})

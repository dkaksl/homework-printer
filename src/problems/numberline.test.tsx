import { renderToStaticMarkup } from 'react-dom/server'
import { numberLineBlock } from '../blocks/numberline'
import { DIFFICULTIES } from '../difficulty'
import { createRng } from '../util/random'
import { classifyNumberLine, generateNumberLine, NumberLine, tickValues } from './numberline'

const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1)

describe('number line difficulty', () => {
  test.each(DIFFICULTIES)(
    '%s gives only lines of that level, with at least two labels so every box has one answer',
    (difficulty) => {
      for (const seed of SEEDS) {
        const line = generateNumberLine(createRng(seed), difficulty)
        expect(classifyNumberLine(line)).toBe(difficulty)
        const labelled = tickValues(line).flatMap((v, i) => (line.labelled[i] ? [{ v, i }] : []))
        expect(labelled.length).toBeGreaterThanOrEqual(2)
        // The step a child reads off the first two labels is the line's step.
        const [first, second] = labelled
        expect((second.v - first.v) / (second.i - first.i)).toBe(line.step)
      }
    }
  )

  test('levels move from 1s at 0 through 2s, 5s and 10s and 100s to numbers below zero', () => {
    const lines = (difficulty: (typeof DIFFICULTIES)[number]) =>
      SEEDS.map((seed) => generateNumberLine(createRng(seed), difficulty))

    expect(lines('easy').every((l) => l.step === 1 && l.start === 0 && l.labelled[0])).toBe(true)
    expect(lines('medium').every((l) => [2, 5, 10].includes(l.step) && l.start === 0)).toBe(true)
    expect(lines('hard').every((l) => l.start >= 0 && (l.step === 100 || l.start > 0))).toBe(true)
    expect(lines('hard').some((l) => l.step === 100)).toBe(true)
    expect(lines('advanced').every((l) => tickValues(l).some((v) => v < 0) && tickValues(l).some((v) => v > 0))).toBe(true)
    expect(Math.max(...DIFFICULTIES.flatMap((d) => lines(d).flatMap(tickValues)))).toBeLessThanOrEqual(1000)
  })

  test('a line with one label has no single answer and is rejected', () => {
    const line: NumberLine = { start: 0, step: 5, labelled: [true, ...Array(10).fill(false)] }
    expect(classifyNumberLine(line)).toBeUndefined()
  })
})

describe('number line block', () => {
  test('unlabelled ticks are empty boxes on the sheet and hold their values in the answer key', () => {
    const t = (key: string) => key
    const config = { count: 3 }
    const lines = numberLineBlock.generate(config, { difficulty: 'advanced', rng: createRng(9), t, lang: 'se' })
    const units = numberLineBlock.layout(config, lines, { sectionNumber: 1, firstProblemNumber: 1, t })
    const render = (showAnswers: boolean) =>
      units.map((u) => renderToStaticMarkup(<>{u.render({ showAnswers, mode: 'print' })}</>)).join('')
    const blanks = lines.flatMap((line) => tickValues(line).filter((_, i) => !line.labelled[i]))

    expect(render(false).match(/data-testid="number-line-box"/g)).toHaveLength(blanks.length)
    expect(render(false)).not.toContain('class="answer"')
    const answers = Array.from(render(true).matchAll(/class="answer">([^<]+)</g), (m) => m[1])
    expect(answers).toEqual(blanks.map((v) => (v < 0 ? `−${-v}` : String(v))))
  })
})

import { renderToStaticMarkup } from 'react-dom/server'
import { missingNumberBlock, MissingNumberConfig } from '../blocks/missing'
import { DIFFICULTIES } from '../difficulty'
import { createRng } from '../util/random'
import { COLUMN_OPERATORS } from './column'
import { BOX_POSITIONS, classifyMissing, generateMissingProblems, MissingNumberProblem, missingAnswer } from './missing'

const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1)

/** Every whole number up to a bound that makes the equation true with it in the box. */
const wholeAnswers = (problem: MissingNumberProblem) => {
  const holds = (x: number) => {
    const a = problem.box === 'first' ? x : problem.a
    const b = problem.box === 'second' ? x : problem.b
    const c = problem.box === 'result' ? x : problem.c
    switch (problem.operator) {
      case '+':
        return a + b === c
      case '-':
        return a - b === c
      case '×':
        return a * b === c
      case '÷':
        return b !== 0 && a / b === c
    }
  }
  return Array.from({ length: 2001 }, (_, x) => x).filter(holds)
}

describe('missing number difficulty', () => {
  test.each(DIFFICULTIES)(
    '%s gives only problems of that level, with the box where the level allows and exactly one whole-number answer',
    (difficulty) => {
      for (const seed of SEEDS) {
        const problems = generateMissingProblems(createRng(seed), 24, [...COLUMN_OPERATORS], difficulty)
        expect(problems).toHaveLength(24)
        expect(new Set(problems.map((p) => JSON.stringify(p))).size).toBe(24)
        for (const problem of problems) {
          expect(classifyMissing(problem)).toBe(difficulty)
          expect(BOX_POSITIONS[difficulty]).toContain(problem.box)
          expect(wholeAnswers(problem)).toEqual([missingAnswer(problem)])
        }
      }
    }
  )

  test('only the chosen operators are used, spread evenly', () => {
    const problems = generateMissingProblems(createRng(3), 10, ['×', '÷'], 'medium')
    expect(problems.filter((p) => p.operator === '×')).toHaveLength(5)
    expect(problems.filter((p) => p.operator === '÷')).toHaveLength(5)
  })

  test('the issue’s examples land on levels that grow with the numbers and the box position', () => {
    expect(classifyMissing({ operator: '+', a: 7, b: 8, c: 15, box: 'second' })).toBe('medium')
    expect(classifyMissing({ operator: '-', a: 17, b: 8, c: 9, box: 'first' })).toBe('medium')
    expect(classifyMissing({ operator: '×', a: 4, b: 7, c: 28, box: 'second' })).toBe('medium')
    expect(classifyMissing({ operator: '+', a: 3, b: 4, c: 7, box: 'result' })).toBe('easy')
    // A box after the equals sign is just a sum, so it's never above easy.
    expect(classifyMissing({ operator: '+', a: 7, b: 8, c: 15, box: 'result' })).toBeUndefined()
    // 0 × □ = 0 has every number as an answer.
    expect(classifyMissing({ operator: '×', a: 0, b: 7, c: 0, box: 'second' })).toBeUndefined()
  })
})

describe('missing number block', () => {
  const sheetFor = (config: MissingNumberConfig, showAnswers: boolean) => {
    const t = (key: string) => key
    const data = missingNumberBlock.generate(config, { difficulty: 'hard', rng: createRng(5), t, lang: 'se' })
    const units = missingNumberBlock.layout(config, data, { sectionNumber: 1, firstProblemNumber: 1, t })
    return {
      data,
      html: units.map((u) => renderToStaticMarkup(<>{u.render({ showAnswers, mode: 'print' })}</>)).join('')
    }
  }

  test('each problem has one empty box on the sheet, filled in only in the answer key', () => {
    const config: MissingNumberConfig = { operators: ['+', '-', '×', '÷'], count: 8 }
    const sheet = sheetFor(config, false)
    const key = sheetFor(config, true)
    expect(sheet.html.match(/data-testid="missing-box"/g)).toHaveLength(8)
    expect(sheet.html).not.toContain('class="answer"')
    const answers = Array.from(key.html.matchAll(/class="answer">(\d+)</g), (m) => Number(m[1]))
    expect(answers).toEqual(sheet.data.map(missingAnswer))
  })
})

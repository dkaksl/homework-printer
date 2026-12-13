import { useT } from '../i18n/useT'
import { CONTENT_WIDTH_MM, LayoutUnit } from '../layout/page'
import { COLUMN_OPERATORS, ColumnOperator } from '../problems/column'
import { generateMissingProblems, MissingNumberProblem, missingAnswer } from '../problems/missing'
import { CheckboxGroup, NumberField } from './controls'
import { sectionHeadingUnit } from './section'
import { defineBlock, SettingsProps } from './types'
import { operatorSymbol } from './uppstallning'

export interface MissingNumberConfig {
  operators: ColumnOperator[]
  count: number
}

export const MAX_PROBLEMS = 24
const PER_ROW = 3
const ROW_MM = 15
const BOX_WIDTH_MM = 14
const BOX_HEIGHT_MM = 9

const selectedOperators = (config: MissingNumberConfig): ColumnOperator[] =>
  config.operators.length > 0 ? config.operators : ['+']

const Box = ({ answer }: { answer?: number }) => (
  <span
    className="mn-box"
    data-testid="missing-box"
    style={{ width: `${BOX_WIDTH_MM}mm`, height: `${BOX_HEIGHT_MM}mm` }}
  >
    {answer !== undefined && <span className="answer">{answer}</span>}
  </span>
)

const MissingNumberView = ({
  problem,
  number,
  showAnswers
}: {
  problem: MissingNumberProblem
  number: number
  showAnswers: boolean
}) => {
  const answer = showAnswers ? missingAnswer(problem) : undefined
  const term = (position: MissingNumberProblem['box'], value: number) =>
    problem.box === position ? <Box answer={answer} /> : <span>{value}</span>
  return (
    <div className="mn-problem" style={{ width: `${CONTENT_WIDTH_MM / PER_ROW}mm` }}>
      <span className="problem-number">{number})</span>
      {term('first', problem.a)}
      <span>{operatorSymbol(problem.operator)}</span>
      {term('second', problem.b)}
      <span>=</span>
      {term('result', problem.c)}
    </div>
  )
}

const Settings = ({ config, onChange }: SettingsProps<MissingNumberConfig>) => {
  const { t } = useT()
  return (
    <>
      <CheckboxGroup
        label={t('Included Operators')}
        options={COLUMN_OPERATORS.map((op) => ({ value: op, label: operatorSymbol(op) }))}
        selected={config.operators}
        onChange={(operators) => onChange({ ...config, operators })}
      />
      <NumberField
        label={t('Problems')}
        min={1}
        max={MAX_PROBLEMS}
        value={config.count}
        onChange={(count) => onChange({ ...config, count })}
      />
    </>
  )
}

export const missingNumberBlock = defineBlock<MissingNumberConfig, MissingNumberProblem[]>({
  type: 'missing-number',
  kind: 'flow',
  titleKey: 'Missing Number',
  icon: '⬜',
  hasDifficulty: true,
  defaultConfig: () => ({ operators: ['+', '-'], count: 12 }),
  sampleConfigs: () => [
    ...COLUMN_OPERATORS.map((op) => ({ operators: [op], count: MAX_PROBLEMS })),
    { operators: [...COLUMN_OPERATORS], count: MAX_PROBLEMS },
    { operators: ['+'], count: 1 }
  ],
  generate: (config, { rng, difficulty }) =>
    generateMissingProblems(rng, config.count, selectedOperators(config), difficulty),
  problemCount: (problems) => problems.length,
  layout: (_config, problems, { sectionNumber, firstProblemNumber, t }) => {
    const heading = sectionHeadingUnit(
      'heading',
      `${sectionNumber}. ${t('Missing Number')}`,
      t('missing-number-instruction')
    )
    const rows: LayoutUnit[] = []
    for (let start = 0; start < problems.length; start += PER_ROW) {
      const row = problems.slice(start, start + PER_ROW)
      rows.push({
        key: `row-${start}`,
        heightMm: ROW_MM,
        render: ({ showAnswers }) => (
          <div className="mn-row">
            {row.map((problem, i) => (
              <MissingNumberView
                key={i}
                problem={problem}
                number={firstProblemNumber + start + i}
                showAnswers={showAnswers}
              />
            ))}
          </div>
        )
      })
    }
    return [heading, ...rows]
  },
  Settings
})

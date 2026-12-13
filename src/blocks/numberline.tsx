import { useT } from '../i18n/useT'
import { CONTENT_WIDTH_MM, LayoutUnit } from '../layout/page'
import { generateNumberLine, NumberLine, tickValues, TICKS } from '../problems/numberline'
import { NumberField } from './controls'
import { sectionHeadingUnit } from './section'
import { defineBlock, SettingsProps } from './types'

export interface NumberLineConfig {
  count: number
}

export const MAX_LINES = 8

const NUMBER_GUTTER_MM = 10
const LINE_WIDTH_MM = CONTENT_WIDTH_MM - NUMBER_GUTTER_MM
/** Room at each end of the line so the end boxes stay inside it. */
const END_MM = 8
export const TICK_SPACING_MM = (LINE_WIDTH_MM - 2 * END_MM) / (TICKS - 1)
export const BOX_WIDTH_MM = 13
const TOP_PADDING_MM = 4
const LINE_AREA_MM = 8
const LABEL_GAP_MM = 1.5
const BOX_HEIGHT_MM = 8
const BOTTOM_GAP_MM = 5
export const NUMBER_LINE_HEIGHT_MM = TOP_PADDING_MM + LINE_AREA_MM + LABEL_GAP_MM + BOX_HEIGHT_MM + BOTTOM_GAP_MM

/** Typographic minus, as on printed worksheets. */
const formatValue = (n: number) => (n < 0 ? `−${-n}` : String(n))

const NumberLineView = ({
  line,
  number,
  showAnswers
}: {
  line: NumberLine
  number: number
  showAnswers: boolean
}) => {
  const values = tickValues(line)
  const x = (i: number) => END_MM + i * TICK_SPACING_MM
  const mid = LINE_AREA_MM / 2
  return (
    <div
      className="nl-problem"
      style={{ paddingTop: `${TOP_PADDING_MM}mm`, paddingLeft: `${NUMBER_GUTTER_MM}mm` }}
    >
      <span className="problem-number">{number})</span>
      <div className="nl-line" style={{ width: `${LINE_WIDTH_MM}mm` }}>
        <svg
          width={`${LINE_WIDTH_MM}mm`}
          height={`${LINE_AREA_MM}mm`}
          viewBox={`0 0 ${LINE_WIDTH_MM} ${LINE_AREA_MM}`}
          aria-hidden="true"
        >
          <line x1="1" y1={mid} x2={LINE_WIDTH_MM - 1} y2={mid} stroke="#000" strokeWidth="0.4" />
          <path d={`M ${LINE_WIDTH_MM - 3} ${mid - 1.5} L ${LINE_WIDTH_MM - 0.6} ${mid} L ${LINE_WIDTH_MM - 3} ${mid + 1.5}`} fill="none" stroke="#000" strokeWidth="0.4" />
          {values.map((_, i) => (
            <line key={i} x1={x(i)} y1={mid - 2.5} x2={x(i)} y2={mid + 2.5} stroke="#000" strokeWidth="0.4" />
          ))}
        </svg>
        {values.map((value, i) => (
          <span
            key={i}
            className={line.labelled[i] ? 'nl-label' : 'nl-box'}
            data-testid={line.labelled[i] ? undefined : 'number-line-box'}
            style={{
              left: `${x(i) - BOX_WIDTH_MM / 2}mm`,
              top: `${LINE_AREA_MM + LABEL_GAP_MM}mm`,
              width: `${BOX_WIDTH_MM}mm`,
              height: `${BOX_HEIGHT_MM}mm`
            }}
          >
            {line.labelled[i] ? (
              formatValue(value)
            ) : (
              showAnswers && <span className="answer">{formatValue(value)}</span>
            )}
          </span>
        ))}
      </div>
    </div>
  )
}

const Settings = ({ config, onChange }: SettingsProps<NumberLineConfig>) => {
  const { t } = useT()
  return (
    <NumberField
      label={t('Problems')}
      min={1}
      max={MAX_LINES}
      value={config.count}
      onChange={(count) => onChange({ ...config, count })}
    />
  )
}

export const numberLineBlock = defineBlock<NumberLineConfig, NumberLine[]>({
  type: 'number-line',
  kind: 'flow',
  titleKey: 'Number Line',
  icon: '📏',
  hasDifficulty: true,
  defaultConfig: () => ({ count: 4 }),
  sampleConfigs: () => [{ count: MAX_LINES }, { count: 1 }],
  generate: (config, { rng, difficulty }) =>
    Array.from({ length: config.count }, () => generateNumberLine(rng, difficulty)),
  problemCount: (lines) => lines.length,
  layout: (_config, lines, { sectionNumber, firstProblemNumber, t }) => {
    const heading = sectionHeadingUnit(
      'heading',
      `${sectionNumber}. ${t('Number Line')}`,
      t('number-line-instruction')
    )
    const units: LayoutUnit[] = lines.map((line, i) => ({
      key: `line-${i}`,
      heightMm: NUMBER_LINE_HEIGHT_MM,
      render: ({ showAnswers }) => (
        <NumberLineView line={line} number={firstProblemNumber + i} showAnswers={showAnswers} />
      )
    }))
    return [heading, ...units]
  },
  Settings
})

import { useT } from '../i18n/useT'
import { LayoutUnit } from '../layout/page'
import {
  ClockTime,
  dayPeriod,
  DayPeriod,
  formatTime,
  generateClockTimes,
  generateExampleTime,
  TIME_FORMATS,
  TimeFormat
} from '../problems/clock'
import { CheckboxGroup, NumberField, SelectField } from './controls'
import { sectionHeadingUnit } from './section'
import { defineBlock, SettingsProps, Translate } from './types'

export type ClockTask = 'read' | 'draw'

export interface ClockConfig {
  task: ClockTask
  formats: TimeFormat[]
  /** Every clock in the block, the example included. */
  count: number
  /** A filled-in first clock that shows what an answer looks like. */
  withExample: boolean
}

/** The example takes one of the block's clocks, but there's always at least one problem. */
const problemCount = (config: ClockConfig) => Math.max(1, config.count - (config.withExample ? 1 : 0))

export interface ClockProblem {
  time: ClockTime
  period: DayPeriod
  /** Each format's text, made in the sheet's language when it's generated. */
  text: Record<TimeFormat, string>
}

export interface ClockData {
  example?: ClockProblem
  problems: ClockProblem[]
}

export const MAX_CLOCKS = 9
export const CLOCKS_PER_ROW = 3

const TOP_PADDING_MM = 3
const FACE_MM = 40
const LINES_GAP_MM = 2
const LINE_MM = 9
const BOTTOM_GAP_MM = 3

const ANSWER_COLOR = '#c62828'

const TASK_OPTIONS: { value: ClockTask; key: string }[] = [
  { value: 'read', key: 'clock-task-read' },
  { value: 'draw', key: 'clock-task-draw' }
]

const FORMAT_LABEL_KEYS: Record<TimeFormat, string> = {
  words: 'clock-format-words',
  'digital-12': 'clock-format-12',
  'digital-24': 'clock-format-24'
}

const PERIOD_KEYS: Record<DayPeriod, string> = {
  morning: 'clock-morning',
  afternoon: 'clock-afternoon',
  evening: 'clock-evening'
}

const selectedFormats = (config: ClockConfig): TimeFormat[] =>
  config.formats.length > 0 ? config.formats : ['words']

export const clockRowHeightMm = (config: ClockConfig) =>
  TOP_PADDING_MM + FACE_MM + LINES_GAP_MM + selectedFormats(config).length * LINE_MM + BOTTOM_GAP_MM

const Hands = ({ time, color }: { time: ClockTime; color: string }) => {
  const minuteAngle = time.minute * 6
  const hourAngle = ((time.hour % 12) + time.minute / 60) * 30
  return (
    <g stroke={color} strokeLinecap="round" data-testid="clock-hands">
      <line x1="0" y1="0" x2="0" y2="-24" strokeWidth="4" transform={`rotate(${hourAngle})`} />
      <line x1="0" y1="0" x2="0" y2="-37" strokeWidth="2.2" transform={`rotate(${minuteAngle})`} />
    </g>
  )
}

/** Black on white with a tick for every minute, so it prints clearly in black and white. */
const ClockFace = ({ hands }: { hands?: { time: ClockTime; color: string } }) => (
  <svg
    className="clock-face"
    viewBox="-50 -50 100 100"
    width={`${FACE_MM}mm`}
    height={`${FACE_MM}mm`}
    role="img"
    aria-hidden="true"
  >
    <circle r="48" fill="#fff" stroke="#000" strokeWidth="1.8" />
    {Array.from({ length: 60 }, (_, i) => (
      <line
        key={i}
        x1="0"
        y1={i % 5 === 0 ? -41 : -44}
        x2="0"
        y2="-47"
        stroke="#000"
        strokeWidth={i % 5 === 0 ? 1.8 : 0.7}
        transform={`rotate(${i * 6})`}
      />
    ))}
    {Array.from({ length: 12 }, (_, i) => {
      const angle = ((i + 1) * Math.PI) / 6
      return (
        <text
          key={i}
          x={33 * Math.sin(angle)}
          y={-33 * Math.cos(angle)}
          fontSize="11"
          textAnchor="middle"
          dominantBaseline="central"
        >
          {i + 1}
        </text>
      )
    })}
    {hands && <Hands time={hands.time} color={hands.color} />}
    <circle r="2.5" fill="#000" />
  </svg>
)

const AnswerLine = ({
  format,
  problem,
  showAnswers,
  filledIn,
  t
}: {
  format: TimeFormat
  problem: ClockProblem
  showAnswers: boolean
  filledIn: boolean
  t: Translate
}) => (
  <div className={`clock-line clock-line-${format}`} style={{ height: `${LINE_MM}mm` }}>
    {format === 'digital-24' && <span className="clock-hint">{t(PERIOD_KEYS[problem.period])}</span>}
    <span className="clock-blank">
      {filledIn ? (
        <span className="clock-example-answer">{problem.text[format]}</span>
      ) : showAnswers ? (
        <span className="answer">{problem.text[format]}</span>
      ) : (
        format !== 'words' && <span className="clock-colon">:</span>
      )}
    </span>
  </div>
)

/** A numbered problem, or with number undefined the filled-in example. */
const ClockView = ({
  config,
  problem,
  number,
  showAnswers,
  t
}: {
  config: ClockConfig
  problem: ClockProblem
  number?: number
  showAnswers: boolean
  t: Translate
}) => {
  const formats = selectedFormats(config)
  const isExample = number === undefined
  const hands =
    config.task === 'read' || isExample
      ? { time: problem.time, color: '#000' }
      : showAnswers
        ? { time: problem.time, color: ANSWER_COLOR }
        : undefined
  return (
    <div className={isExample ? 'clock-problem clock-example' : 'clock-problem'}>
      <span className="problem-number">{isExample ? t('clock-example') : `${number})`}</span>
      <ClockFace hands={hands} />
      <div className="clock-lines" style={{ marginTop: `${LINES_GAP_MM}mm` }}>
        {formats.map((format) =>
          config.task === 'read' ? (
            <AnswerLine
              key={format}
              format={format}
              problem={problem}
              showAnswers={showAnswers}
              filledIn={isExample}
              t={t}
            />
          ) : (
            <div key={format} className="clock-line clock-given" style={{ height: `${LINE_MM}mm` }}>
              {problem.text[format]}
            </div>
          )
        )}
      </div>
    </div>
  )
}

const Settings = ({ config, onChange }: SettingsProps<ClockConfig>) => {
  const { t } = useT()
  return (
    <>
      <SelectField<ClockTask>
        label={t('clock-task')}
        options={TASK_OPTIONS.map((o) => ({ value: o.value, label: t(o.key) }))}
        value={config.task}
        onChange={(task) => onChange({ ...config, task })}
      />
      <CheckboxGroup
        label={t('clock-formats')}
        options={TIME_FORMATS.map((f) => ({ value: f, label: t(FORMAT_LABEL_KEYS[f]) }))}
        selected={config.formats}
        onChange={(formats) => onChange({ ...config, formats })}
      />
      <div className="field">
        <label className="checkbox">
          <input
            type="checkbox"
            checked={!!config.withExample}
            onChange={(e) =>
              onChange({
                ...config,
                withExample: e.target.checked,
                count: e.target.checked ? Math.max(2, config.count) : config.count
              })
            }
          />
          {t('clock-with-example')}
        </label>
      </div>
      <NumberField
        label={t('Problems')}
        min={config.withExample ? 2 : 1}
        max={MAX_CLOCKS}
        value={config.count}
        onChange={(count) => onChange({ ...config, count })}
      />
    </>
  )
}

const toProblem = (time: ClockTime, lang: string): ClockProblem => ({
  time,
  period: dayPeriod(time),
  text: Object.fromEntries(TIME_FORMATS.map((f) => [f, formatTime(time, f, lang)])) as Record<TimeFormat, string>
})

export const clockBlock = defineBlock<ClockConfig, ClockData>({
  type: 'clock',
  kind: 'flow',
  titleKey: 'Clock',
  icon: '🕒',
  hasDifficulty: true,
  defaultConfig: () => ({ task: 'read', formats: ['words'], count: 6, withExample: true }),
  sampleConfigs: () => [
    { task: 'read', formats: [...TIME_FORMATS], count: MAX_CLOCKS, withExample: true },
    { task: 'draw', formats: [...TIME_FORMATS], count: MAX_CLOCKS, withExample: true },
    { task: 'draw', formats: ['digital-24'], count: 1, withExample: false }
  ],
  generate: (config, { rng, difficulty, lang }) => {
    const times = generateClockTimes(rng, difficulty, problemCount(config))
    const example = config.withExample
      ? generateExampleTime(rng, difficulty, times)
      : undefined
    return {
      example: example && toProblem(example, lang),
      problems: times.map((time) => toProblem(time, lang))
    }
  },
  problemCount: ({ problems }) => problems.length,
  layout: (config, { example, problems }, { sectionNumber, firstProblemNumber, t }) => {
    const heading = sectionHeadingUnit(
      'heading',
      `${sectionNumber}. ${t('Clock')}`,
      t(config.task === 'read' ? 'clock-read-instruction' : 'clock-draw-instruction')
    )
    const clocks = [
      ...(example ? [{ problem: example, number: undefined }] : []),
      ...problems.map((problem, i) => ({ problem, number: firstProblemNumber + i }))
    ]
    const rows: LayoutUnit[] = []
    for (let start = 0; start < clocks.length; start += CLOCKS_PER_ROW) {
      const row = clocks.slice(start, start + CLOCKS_PER_ROW)
      rows.push({
        key: `clocks-${start}`,
        heightMm: clockRowHeightMm(config),
        render: ({ showAnswers }) => (
          <div className="clock-row" style={{ paddingTop: `${TOP_PADDING_MM}mm` }}>
            {row.map(({ problem, number }, i) => (
              <ClockView
                key={i}
                config={config}
                problem={problem}
                number={number}
                showAnswers={showAnswers}
                t={t}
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

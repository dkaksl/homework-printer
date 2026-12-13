import { useT } from '../i18n/useT'
import { generateTimesTable, TABLES, TimesTable } from '../problems/timestable'
import { CheckboxGroup } from './controls'
import { sectionHeadingUnit } from './section'
import { defineBlock, SettingsProps } from './types'

export interface TimesTableConfig {
  /** The tables down the side, e.g. [2, 5, 10]. */
  tables: number[]
}

const TOP_PADDING_MM = 3
const NUMBER_GUTTER_MM = 10
const CELL_WIDTH_MM = 15
const CELL_HEIGHT_MM = 10
const BOTTOM_GAP_MM = 4

export const timesTableHeightMm = (table: TimesTable) =>
  TOP_PADDING_MM + (table.rows.length + 1) * CELL_HEIGHT_MM + BOTTOM_GAP_MM

const selectedTables = (config: TimesTableConfig): number[] => {
  const tables = TABLES.filter((n) => config.tables.includes(n))
  return tables.length > 0 ? tables : [2]
}

const TimesTableView = ({
  table,
  number,
  showAnswers
}: {
  table: TimesTable
  number: number
  showAnswers: boolean
}) => (
  <div
    className="tt-problem"
    style={{ paddingTop: `${TOP_PADDING_MM}mm`, paddingLeft: `${NUMBER_GUTTER_MM}mm` }}
  >
    <span className="problem-number">{number})</span>
    <div
      className="tt-grid"
      style={{
        gridTemplateColumns: `repeat(${table.columns.length + 1}, ${CELL_WIDTH_MM}mm)`,
        gridAutoRows: `${CELL_HEIGHT_MM}mm`
      }}
    >
      <span className="tt-cell tt-header">×</span>
      {table.columns.map((column, c) => (
        <span key={`top-${c}`} className="tt-cell tt-header">
          {column}
        </span>
      ))}
      {table.rows.flatMap((row, r) => [
        <span key={`side-${r}`} className="tt-cell tt-header">
          {row}
        </span>,
        ...table.columns.map((column, c) => (
          <span
            key={`${r}-${c}`}
            className="tt-cell"
            data-testid={table.blank[r][c] ? 'times-table-blank' : undefined}
          >
            {!table.blank[r][c] ? (
              row * column
            ) : (
              showAnswers && <span className="answer">{row * column}</span>
            )}
          </span>
        ))
      ])}
    </div>
  </div>
)

const Settings = ({ config, onChange }: SettingsProps<TimesTableConfig>) => {
  const { t } = useT()
  return (
    <CheckboxGroup
      label={t('times-table-tables')}
      options={TABLES.map((n) => ({ value: String(n), label: String(n) }))}
      selected={config.tables.map(String)}
      onChange={(tables) => onChange({ ...config, tables: tables.map(Number) })}
    />
  )
}

export const timesTableBlock = defineBlock<TimesTableConfig, TimesTable>({
  type: 'times-table',
  kind: 'flow',
  titleKey: 'Multiplication Table',
  icon: '✖️',
  hasDifficulty: true,
  defaultConfig: () => ({ tables: [2, 5, 10] }),
  sampleConfigs: () => [{ tables: [...TABLES] }, { tables: [7] }],
  generate: (config, { rng, difficulty }) => generateTimesTable(rng, selectedTables(config), difficulty),
  problemCount: () => 1,
  layout: (_config, table, { sectionNumber, firstProblemNumber, t }) => [
    sectionHeadingUnit(
      'heading',
      `${sectionNumber}. ${t('Multiplication Table')}`,
      t('times-table-instruction')
    ),
    {
      key: 'grid',
      heightMm: timesTableHeightMm(table),
      render: ({ showAnswers }) => (
        <TimesTableView table={table} number={firstProblemNumber} showAnswers={showAnswers} />
      )
    }
  ],
  Settings
})

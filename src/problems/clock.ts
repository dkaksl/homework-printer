import { Difficulty, DIFFICULTIES } from '../difficulty'
import { pick, Rng, shuffle } from '../util/random'
import { generateMatching } from './generate'

export interface ClockTime {
  /** 0–23, so a 24-hour answer can tell the morning from the afternoon. */
  hour: number
  minute: number
}

export const TIME_FORMATS = ['words', 'digital-12', 'digital-24'] as const
export type TimeFormat = (typeof TIME_FORMATS)[number]

export type DayPeriod = 'morning' | 'afternoon' | 'evening'

/** Whole hours, then half hours, then quarters, then five-minute steps. */
export const CLOCK_STEP_MINUTES: Record<Difficulty, number> = {
  easy: 60,
  medium: 30,
  hard: 15,
  advanced: 5
}

/** Daytime only, so no sheet asks a child about 00:15. */
const FIRST_HOUR = 6
const LAST_HOUR = 21

/** The easiest level whose step the minute falls on. */
export const classifyTime = ({ minute }: ClockTime): Difficulty | undefined =>
  DIFFICULTIES.find((d) => minute % CLOCK_STEP_MINUTES[d] === 0)

const timesAtStep = (step: number): ClockTime[] =>
  Array.from({ length: LAST_HOUR - FIRST_HOUR + 1 }, (_, i) => FIRST_HOUR + i).flatMap((hour) =>
    Array.from({ length: 60 / step }, (_, j) => ({ hour, minute: j * step }))
  )

/**
 * Different times on every clock, at most as precise as the level allows, and
 * at least half of them needing the level's own step so a harder level never
 * comes out as easy as the one below it.
 */
export const generateClockTimes = (rng: Rng, difficulty: Difficulty, count: number): ClockTime[] => {
  const all = timesAtStep(CLOCK_STEP_MINUTES[difficulty])
  return generateMatching(
    rng,
    (r) => shuffle(r, all).slice(0, count),
    (times) => times.filter((t) => classifyTime(t) === difficulty).length >= Math.ceil(count / 2)
  )
}

/** A time for the filled-in example, at the level's step and different from every problem. */
export const generateExampleTime = (rng: Rng, difficulty: Difficulty, problems: ClockTime[]): ClockTime => {
  const taken = new Set(problems.map((t) => `${t.hour}:${t.minute}`))
  return pick(
    rng,
    timesAtStep(CLOCK_STEP_MINUTES[difficulty]).filter((t) => !taken.has(`${t.hour}:${t.minute}`))
  )
}

export const dayPeriod = ({ hour }: ClockTime): DayPeriod =>
  hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'

const hour12 = (hour: number) => hour % 12 || 12

const pad = (n: number) => String(n).padStart(2, '0')

const SWEDISH_HOURS = ['', 'ett', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio', 'elva', 'tolv']
const ENGLISH_HOURS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const CHINESE_HOURS = ['', '一', '兩', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
const CHINESE_MINUTES = ['', '零五', '十', '十五', '二十', '二十五', '三十', '三十五', '四十', '四十五', '五十', '五十五']

/** Indexed by minute / 5; `h` is the hour shown, `n` the next hour. */
const SWEDISH_PHRASES: ((h: string, n: string) => string)[] = [
  (h) => `klockan ${h}`,
  (h) => `fem över ${h}`,
  (h) => `tio över ${h}`,
  (h) => `kvart över ${h}`,
  (h) => `tjugo över ${h}`,
  (_, n) => `fem i halv ${n}`,
  (_, n) => `halv ${n}`,
  (_, n) => `fem över halv ${n}`,
  (_, n) => `tjugo i ${n}`,
  (_, n) => `kvart i ${n}`,
  (_, n) => `tio i ${n}`,
  (_, n) => `fem i ${n}`
]

const ENGLISH_PHRASES: ((h: string, n: string) => string)[] = [
  (h) => `${h} o'clock`,
  (h) => `five past ${h}`,
  (h) => `ten past ${h}`,
  (h) => `quarter past ${h}`,
  (h) => `twenty past ${h}`,
  (h) => `twenty-five past ${h}`,
  (h) => `half past ${h}`,
  (_, n) => `twenty-five to ${n}`,
  (_, n) => `twenty to ${n}`,
  (_, n) => `quarter to ${n}`,
  (_, n) => `ten to ${n}`,
  (_, n) => `five to ${n}`
]

/** How the time is said aloud, the way a clock face is read: always 12-hour. */
export const timeInWords = ({ hour, minute }: ClockTime, lang: string): string => {
  const h = hour12(hour)
  const n = hour12(hour + 1)
  const slot = minute / 5
  switch (lang) {
    case 'se':
      return SWEDISH_PHRASES[slot](SWEDISH_HOURS[h], SWEDISH_HOURS[n])
    case 'cn':
      return minute === 0
        ? `${CHINESE_HOURS[h]}點`
        : minute === 30
          ? `${CHINESE_HOURS[h]}點半`
          : `${CHINESE_HOURS[h]}點${CHINESE_MINUTES[slot]}分`
    default:
      return ENGLISH_PHRASES[slot](ENGLISH_HOURS[h], ENGLISH_HOURS[n])
  }
}

export const formatTime = (time: ClockTime, format: TimeFormat, lang: string): string => {
  switch (format) {
    case 'words':
      return timeInWords(time, lang)
    case 'digital-12':
      return `${pad(hour12(time.hour))}:${pad(time.minute)}`
    case 'digital-24':
      return `${pad(time.hour)}:${pad(time.minute)}`
  }
}

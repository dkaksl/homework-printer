import { backwardsBlock } from './backwards'
import { clockBlock } from './clock'
import { abcsBlock, zhuyinBlock } from './full-page/letters'
import { mathsBlock } from './full-page/maths'
import { wordProblemsBlock } from './full-page/word-problems'
import { nounsBlock, verbsBlock } from './full-page/words'
import { missingNumberBlock } from './missing'
import { numberLineBlock } from './numberline'
import { pageBreakBlock } from './page-break'
import { picturePuzzleBlock } from './pictures'
import { numberPyramidBlock } from './pyramid'
import { timesTableBlock } from './timestable'
import { AnyBlockDefinition } from './types'
import { uppstallningBlock } from './uppstallning'

/** Palette order. New block types only need to be added here to be covered by the layout contract tests. */
export const BLOCKS: AnyBlockDefinition[] = [
  uppstallningBlock,
  backwardsBlock,
  picturePuzzleBlock,
  numberPyramidBlock,
  clockBlock,
  missingNumberBlock,
  numberLineBlock,
  timesTableBlock,
  pageBreakBlock,
  mathsBlock,
  abcsBlock,
  zhuyinBlock,
  nounsBlock,
  verbsBlock,
  wordProblemsBlock
]

const BY_TYPE = new Map(BLOCKS.map((b) => [b.type, b]))

export const getBlockDefinition = (type: string): AnyBlockDefinition | undefined =>
  BY_TYPE.get(type)

import { describe, expect, it } from 'vitest'
import { goldDeprels, type GoldBunsetsu } from '../../scripts/gold-deprels'

// four gold bunsetsu of two characters each; 0→1, 1→3, 2→3, 3 = root
const GOLD: GoldBunsetsu[] = [
  { start: 0, end: 2, head: 1, deprel: 'nmod' },
  { start: 2, end: 4, head: 3, deprel: 'obj' },
  { start: 4, end: 6, head: 3, deprel: 'advmod' },
  { start: 6, end: 8, head: null, deprel: 'root' },
]

describe('goldDeprels', () => {
  it('keeps the labels when no bunsetsu were merged', () => {
    expect(goldDeprels(GOLD, [2, 2, 2, 2])).toEqual(['nmod', 'obj', 'advmod', 'root'])
  })
  it('keeps later labels in place after a merge', () => {
    expect(goldDeprels(GOLD, [4, 2, 2])).toEqual(['obj', 'advmod', 'root'])
  })
  it('takes the label of the last part whose head is outside the merged bunsetsu', () => {
    // the last part (1) points back into the merged span, so part 0 supplies the label
    const gold: GoldBunsetsu[] = [
      { start: 0, end: 2, head: 2, deprel: 'nsubj' },
      { start: 2, end: 4, head: 0, deprel: 'conj' },
      { start: 4, end: 6, head: null, deprel: 'root' },
    ]
    expect(goldDeprels(gold, [4, 2])).toEqual(['nsubj', 'root'])
  })
  it('throws when a boundary falls inside a gold bunsetsu', () => {
    expect(() => goldDeprels(GOLD, [3, 1, 2, 2])).toThrow(/gold bunsetsu/)
  })
  it('throws when the bunsetsu do not cover the whole sentence', () => {
    expect(() => goldDeprels(GOLD, [2, 2, 2])).toThrow(/gold bunsetsu/)
  })
})

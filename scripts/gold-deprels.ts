export interface GoldBunsetsu { start: number; end: number; head: number | null; deprel: string }

/**
 * Relation of each aligned bunsetsu, looked up by character position. Since
 * 0.3.0 sasara's alignment may merge gold bunsetsu to fit IPAdic token
 * boundaries, so indices into the gold list no longer line up. A merged
 * bunsetsu takes the relation of its last part whose head lies outside it,
 * the same part sasara takes the head from.
 *
 * @param lengths character length of each aligned bunsetsu, in order
 */
export function goldDeprels(gold: GoldBunsetsu[], lengths: number[]): string[] {
  let next = 0
  let end = 0
  const deprels = lengths.map((length) => {
    const first = next
    end += length
    while (next < gold.length && gold[next].end <= end) next++
    const parts = gold.slice(first, next)
    const exit = parts.filter((p) => p.head === null || p.head < first || p.head >= next).at(-1)
    if (exit === undefined || parts[parts.length - 1].end !== end) {
      throw new Error(`aligned bunsetsu ending at ${end} does not match the gold bunsetsu`)
    }
    return exit.deprel
  })
  if (next !== gold.length) throw new Error(`aligned bunsetsu cover ${next} of ${gold.length} gold bunsetsu`)
  return deprels
}

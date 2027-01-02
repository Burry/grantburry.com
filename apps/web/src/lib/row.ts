const ARROWS = new Map([
  ['ArrowLeft', -1],
  ['ArrowRight', 1]
])

/** Which way a key leads through a row, or 0 if it means something else. */
export const arrowOf = ({ key, altKey, ctrlKey, metaKey }: KeyboardEvent) =>
  altKey || ctrlKey || metaKey ? 0 : (ARROWS.get(key) ?? 0)

/** So many steps from an item, and round the ends of the row. */
export const neighbor = <T>(
  row: readonly T[],
  item: T | undefined,
  by: number
) => row.at(((item === undefined ? -1 : row.indexOf(item)) + by) % row.length)

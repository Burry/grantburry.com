/** Which column the light goes to next. */
const TURNS = [0, 3, 1, 4, 2]
/** How long a route takes, and how long until the light is on the next part. */
const ROUTE = 2.4
const PART = 0.3

const TRUNK = { top: 0, left: '50%', width: '1px', height: 'var(--half)' }
const starts = (seconds: number) => ({ '--start': `${seconds}s` })

/** The route to one column: down the trunk, along the bus and down again. */
function Route({ index, count }: { index: number; count: number }) {
  const at = ((index + 0.5) * 100) / count
  const away = at - 50
  const start = TURNS.indexOf(index) * ROUTE
  const drop = { ...TRUNK, top: 'var(--half)', left: `${at}%` }
  return (
    <>
      <span class="wire" style={drop} />
      <span
        data-way="down"
        class="light"
        style={{ ...TRUNK, ...starts(start) }}
      />
      {away !== 0 && (
        <span
          data-way={away < 0 ? 'left' : 'right'}
          class="light h-px"
          style={{
            top: 'var(--half)',
            left: `${Math.min(at, 50)}%`,
            width: `${Math.abs(away)}%`,
            ...starts(start + PART)
          }}
        />
      )}
      <span
        data-way="down"
        class="light"
        style={{ ...drop, ...starts(start + PART * (away ? 2 : 1)) }}
      />
    </>
  )
}

/** Lines from one tool to the columns below it, and a light that uses them. */
export function Wires({ count }: { count: number }) {
  const edge = `${50 / count}%`
  return (
    <div aria-hidden="true" class="wires">
      <span class="wire" style={TRUNK} />
      <span
        class="wire h-px"
        style={{ top: 'var(--half)', left: edge, right: edge }}
      />
      {Array.from({ length: count }, (_, index) => (
        <Route index={index} count={count} />
      ))}
    </div>
  )
}

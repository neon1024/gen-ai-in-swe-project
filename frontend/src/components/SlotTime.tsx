const time = (date: Date) => date.toLocaleTimeString(undefined, { timeStyle: 'short' })
const day = (date: Date) => date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

/** When an activity runs: the day, then the hours. An end on another day also names that day. */
export function SlotTime({ start, end }: { start: string | null; end: string | null }) {
  if (start === null) return <p className="slot-day">Not scheduled</p>
  const from = new Date(start)
  const to = end === null ? null : new Date(end)
  const sameDay = to !== null && from.toDateString() === to.toDateString()
  return (
    <div>
      <p className="slot-time">{time(from)}{sameDay && ` – ${time(to)}`}</p>
      <p className="slot-day">{day(from)}</p>
      {to && !sameDay && <p>until {day(to)}, {time(to)}</p>}
    </div>
  )
}

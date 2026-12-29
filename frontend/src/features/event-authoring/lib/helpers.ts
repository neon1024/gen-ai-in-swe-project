import { useState } from 'react'
import { AuthoringError } from '../api/authoring'

export function messageOf(e: unknown): AuthoringError | string {
  return e instanceof AuthoringError ? e : 'Something went wrong. Please try again.'
}

export function useRun() {
  const [error, setError] = useState<AuthoringError | string | null>(null)
  const [busy, setBusy] = useState(false)
  async function run(action: () => Promise<void>) {
    setBusy(true)
    try {
      await action()
      setError(null)
    } catch (e) {
      setError(messageOf(e))
    } finally {
      setBusy(false)
    }
  }
  return { error, busy, run }
}

/** ISO instant -> value for <input type="datetime-local"> in the browser's zone. */
export function toLocalInput(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export function fromLocalInput(v: string): string | null {
  return v ? new Date(v).toISOString() : null
}

/** Local datetime-input value shifted by some minutes. */
export function addMinutes(local: string, minutes: number): string {
  return toLocalInput(new Date(new Date(local).getTime() + minutes * 60000).toISOString())
}

/** The current local time rounded up to the next quarter hour, as a datetime-input value. */
export function nextQuarterHour(now: Date = new Date()): string {
  const quarter = 15 * 60000
  return toLocalInput(new Date(Math.ceil(now.getTime() / quarter) * quarter).toISOString())
}

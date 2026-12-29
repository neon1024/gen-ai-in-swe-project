import { useEffect, useRef } from 'react'
import { Notice } from '../../../components/ui/notice'
import type { AuthoringError } from '../api/authoring'

/** Moves focus to itself when an error appears, because the button that caused it may be far down the page. */
export function ErrorBox({ error }: { error: AuthoringError | string | null }) {
  const boxRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (error) boxRef.current?.focus()
  }, [error])

  if (!error) return null
  const text = typeof error === 'string' ? error : error.message
  const violations = typeof error === 'string' ? [] : error.violations
  return (
    <Notice tone="error" ref={boxRef} tabIndex={-1}>
      <p>{text}</p>
      {violations.length > 0 && (
        <ul className="list-disc pl-5">
          {violations.map((v, i) => <li key={i}>{v.message}</li>)}
        </ul>
      )}
    </Notice>
  )
}

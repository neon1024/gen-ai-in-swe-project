import { Notice } from '../../../components/ui/notice'
import type { AuthoringError } from '../api/authoring'

export function ErrorBox({ error }: { error: AuthoringError | string | null }) {
  if (!error) return null
  const text = typeof error === 'string' ? error : error.message
  const violations = typeof error === 'string' ? [] : error.violations
  return (
    <Notice tone="error">
      <p>{text}</p>
      {violations.length > 0 && (
        <ul className="list-disc pl-5">
          {violations.map((v, i) => <li key={i}>{v.message}</li>)}
        </ul>
      )}
    </Notice>
  )
}

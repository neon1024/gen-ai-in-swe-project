import { useId, type ReactNode } from 'react'

/** A ruled form block: what it is about on the left, the fields on the right. */
export function FormSection({ title, hint, level: Heading = 'h2', children }: { title: ReactNode; hint?: ReactNode; level?: 'h2' | 'h3' | 'h4'; children: ReactNode }) {
  const headingId = useId()
  return (
    <section className="form-section" aria-labelledby={headingId}>
      <div>
        <Heading id={headingId}>{title}</Heading>
        {hint && <p className="form-section-hint">{hint}</p>}
      </div>
      <div className="form-section-fields">{children}</div>
    </section>
  )
}

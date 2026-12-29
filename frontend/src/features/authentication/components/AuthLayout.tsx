import type { ReactNode } from 'react'

const WHATS_ON = ['Workshops', 'Competitions', 'Trainings', 'Socials', 'Conferences']

/** Sign-in screens: a poster of what is on, next to the form. */
export function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="auth-page">
      <div className="auth-poster">
        <p className="brand">UBB / together</p>
        <ul aria-hidden="true">
          {WHATS_ON.map((name) => <li key={name}>{name}</li>)}
        </ul>
      </div>
      <main className="auth-panel">
        <div className="auth-content">
          <h1>{title}</h1>
          {children}
        </div>
      </main>
    </div>
  )
}

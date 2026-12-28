import type { ReactNode } from 'react'
import { GraduationCap, Mic, PartyPopper, Shapes, Trophy, Wrench } from 'lucide-react'

const BOARD = [
  { category: 'workshop', label: 'Workshops', icon: Wrench },
  { category: 'competition', label: 'Competitions', icon: Trophy },
  { category: 'social', label: 'Socials', icon: PartyPopper },
  { category: 'training', label: 'Trainings', icon: GraduationCap },
  { category: 'conference', label: 'Conferences', icon: Mic },
  { category: 'other', label: 'And the rest', icon: Shapes },
]

/** Sign-in screens: the event categories as a color board, next to the form. */
export function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="auth-page">
      <div className="auth-board" aria-hidden="true">
        {BOARD.map(({ category, label, icon: Icon }) => (
          <div key={category} className="category-fill" data-category={category}>
            <Icon size={28} />
            <span>{label}</span>
          </div>
        ))}
      </div>
      <main className="auth-panel">
        <div className="auth-content">
          <p className="brand"><img src="/favicon.svg" alt="" />UBB / together</p>
          <h1>{title}</h1>
          {children}
        </div>
      </main>
    </div>
  )
}

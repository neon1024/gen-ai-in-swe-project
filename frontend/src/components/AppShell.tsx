import { NavLink, Outlet } from 'react-router'
import { CalendarDays, Compass, PlusCircle, Users } from 'lucide-react'
import { Button } from './ui/button'
import { useAuth } from '../features/authentication/context/AuthContext'

const links = [
  { to: '/events', label: 'Discover', icon: Compass },
  // shortcut: My activities and Notifications are hidden until the registration backend (US-27–US-31) exists.
  { to: '/organizations', label: 'Organizations', icon: Users },
  { to: '/authoring/events', label: 'My events', icon: CalendarDays, end: true },
  { to: '/authoring/events/new', label: 'New event', icon: PlusCircle },
]

export function AppShell() {
  const { user, logout } = useAuth()
  return (
    <div className="app-shell">
      <a href="#content" className="skip-link">Skip to content</a>
      <header className="topbar">
        <NavLink to="/events" className="brand">
          <img src="/favicon.svg" alt="" />
          <span>UBB / together</span>
        </NavLink>
        {user && (
          <div className="account-menu">
            <span className="account-name">{user.displayName}</span>
            <Button type="button" variant="ghost" size="sm" onClick={logout}>Log out</Button>
          </div>
        )}
      </header>
      {/* A sidebar on wide screens, a bottom bar on phones. */}
      <div className="sidebar">
        <nav className="nav-list" aria-label="Main navigation">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
              <link.icon size={20} aria-hidden="true" />
              {link.label}
            </NavLink>
          ))}
        </nav>
      </div>
      <div id="content" tabIndex={-1}><Outlet /></div>
    </div>
  )
}

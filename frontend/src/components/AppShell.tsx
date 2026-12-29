import { NavLink, Outlet } from 'react-router'
import { CalendarDays, Compass, PlusCircle, Sparkles, Users } from 'lucide-react'
import { Separator } from './ui/separator'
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
      <header className="topbar">
        <NavLink to="/events" className="brand">
          <span className="brand-mark" aria-hidden="true"><Sparkles size={16} /></span>
          <span>UBB / together</span>
        </NavLink>
        <span className="topbar-note">A better way to show up</span>
        {user && (
          <div className="account-menu">
            <span className="account-name">{user.displayName}</span>
            <Button type="button" variant="ghost" size="sm" onClick={logout}>Log out</Button>
          </div>
        )}
      </header>
      <div className="shell-body">
        <aside className="sidebar" aria-label="Main navigation">
          <p className="sidebar-caption">Your campus</p>
          <nav className="nav-list">
            {links.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
                <link.icon size={17} aria-hidden="true" />
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="sidebar-footer">
            <Separator />
            <p>Find your next room full of people.</p>
            <NavLink to="/events">Browse events</NavLink>
          </div>
        </aside>
        <div className="content"><Outlet /></div>
      </div>
    </div>
  )
}

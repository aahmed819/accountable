import { useState } from 'react'
import { BrowserRouter, Link, NavLink, Route, Routes } from 'react-router-dom'
import { Dashboard } from './dashboard/Dashboard'
import { Pipeline } from './pipeline/Pipeline'
import { RecordDetail } from './records/RecordDetail'
import { RecordTable } from './records/RecordTable'
import type { Kind } from './types'
import { Icon, PageHeader } from './ui'

const navigation = [
  ['/', 'Dashboard', 'dashboard'],
  ['/organizations', 'Organizations', 'apartment'],
  ['/contacts', 'Contacts', 'contacts'],
  ['/deals', 'Deals', 'sell'],
  ['/pipeline', 'Pipeline', 'view_kanban'],
] as const

function Sidebar() {
  const [darkMode, setDarkMode] = useState(() => document.documentElement.dataset.theme === 'dark')

  function toggleTheme() {
    const nextDarkMode = !darkMode
    const theme = nextDarkMode ? 'dark' : 'light'
    document.documentElement.dataset.theme = theme
    setDarkMode(nextDarkMode)
    try {
      window.localStorage.setItem('accountable-theme', theme)
    } catch {
      // Keep the current session usable when storage is blocked.
    }
  }

  return (
    <aside className="sidebar">
      <Link to="/" className="brand" aria-label="Accountable home">
        <span className="brand-mark" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span>Accountable</span>
      </Link>
      <nav aria-label="Main navigation">
        {navigation.map(([path, label, icon]) => (
          <NavLink key={path} to={path} end={path === '/'} className="nav-item" aria-label={label}>
            <Icon name={icon} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-tools">
        <button
          type="button"
          className="nav-item theme-toggle"
          aria-label="Dark mode"
          aria-pressed={darkMode}
          onClick={toggleTheme}
        >
          <span className="icon theme-icon" aria-hidden="true" />
          <span>Dark mode</span>
        </button>
        <div className="sidebar-footer">
          <i aria-hidden="true" />
          Local workspace
        </div>
      </div>
    </aside>
  )
}

const kinds: Kind[] = ['organizations', 'contacts', 'deals']

export function App() {
  return (
    <BrowserRouter>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Sidebar />
      <main id="main" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/pipeline" element={<Pipeline />} />
          {kinds.map((kind) => (
            <Route key={kind} path={kind}>
              <Route index element={<RecordTable key={kind} kind={kind} />} />
              <Route path=":id" element={<RecordDetail key={kind} kind={kind} />} />
            </Route>
          ))}
          <Route
            path="*"
            element={
              <>
                <PageHeader title="Page unavailable" />
                <Link to="/">Back to Dashboard</Link>
              </>
            }
          />
        </Routes>
      </main>
    </BrowserRouter>
  )
}

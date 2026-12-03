import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, ListChecks, PlusCircle, Moon, Sun, LogOut, Menu, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import Logo from '../components/Logo'

const NAV = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/polls', label: 'My Polls', icon: ListChecks },
  { to: '/create', label: 'Create Poll', icon: PlusCircle },
]

export default function AppLayout({ children }) {
  const { user, logout } = useAuth()
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  const navItem = ({ isActive }) =>
    `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive
        ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300'
        : 'text-slate-600 hover:bg-slate-100 dark:text-zinc-400 dark:hover:bg-zinc-800'
    }`

  return (
    <div className="flex h-screen bg-canvas dark:bg-canvas-dark">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white p-4 lg:flex dark:border-zinc-800 dark:bg-zinc-900">
        <NavLink to="/dashboard" className="mb-6"><Logo className="text-brand-600 dark:text-brand-400" /></NavLink>
        <nav className="flex flex-col gap-1">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} className={navItem} end={n.to === '/dashboard'}>
              <n.icon className="h-4 w-4" /> {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-2">
          <button onClick={toggle} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 dark:text-zinc-400 dark:hover:bg-zinc-800">
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />} Theme
          </button>
          <div className="rounded-lg border border-slate-200 p-3 dark:border-zinc-800">
            <p className="truncate text-sm font-medium">{user?.name}</p>
            <p className="truncate text-xs text-slate-500 dark:text-zinc-400">{user?.email}</p>
            <button onClick={handleLogout} className="mt-2 inline-flex items-center gap-1 text-xs text-slate-500 hover:text-danger dark:text-zinc-400">
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="animate-fade-in absolute left-0 top-0 h-full w-64 bg-white p-4 shadow-pop dark:bg-zinc-900">
            <div className="mb-6 flex items-center justify-between">
              <Logo className="text-brand-600 dark:text-brand-400" />
              <button onClick={() => setOpen(false)} aria-label="Close menu"><X className="h-5 w-5" /></button>
            </div>
            <nav className="flex flex-col gap-1">
              {NAV.map((n) => (
                <NavLink key={n.to} to={n.to} className={navItem} end={n.to === '/dashboard'} onClick={() => setOpen(false)}>
                  <n.icon className="h-4 w-4" /> {n.label}
                </NavLink>
              ))}
            </nav>
            <button onClick={handleLogout} className="mt-4 inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm text-slate-500 dark:text-zinc-400">
              <LogOut className="h-4 w-4" /> Logout
            </button>
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden dark:border-zinc-800 dark:bg-zinc-900">
          <button onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="h-5 w-5" /></button>
          <Logo className="text-brand-600 dark:text-brand-400" />
          <button onClick={toggle} aria-label="Toggle theme">
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
        </header>
        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  )
}
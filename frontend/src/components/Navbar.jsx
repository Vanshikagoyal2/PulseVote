import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Moon, Sun, LogOut, LayoutDashboard, Plus, Menu, X } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import Logo from './Logo'
import Button from './Button'

export default function Navbar() {
  const { user, logout } = useAuth()
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  const linkClass = ({ isActive }) =>
    `rounded-md px-3 py-2 text-sm hover:bg-slate-100 dark:hover:bg-zinc-800 ${
      isActive ? 'text-brand-600 dark:text-brand-400' : ''
    }`

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link to={user ? '/dashboard' : '/'} aria-label="PulseVote home"><Logo className="text-brand-600 dark:text-brand-400" /></Link>

        <nav className="hidden items-center gap-1 sm:flex">
          {user ? (
            <>
              <NavLink to="/dashboard" className={linkClass}><span className="inline-flex items-center gap-1"><LayoutDashboard className="h-4 w-4" /> Dashboard</span></NavLink>
              <NavLink to="/create" className={linkClass}><span className="inline-flex items-center gap-1"><Plus className="h-4 w-4" /> Create</span></NavLink>
              <button onClick={handleLogout} className="inline-flex items-center gap-1 rounded-md px-3 py-2 text-sm hover:bg-slate-100 dark:hover:bg-zinc-800">
                <LogOut className="h-4 w-4" /> Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={linkClass}>Log in</NavLink>
              <Link to="/signup"><Button size="sm">Sign up</Button></Link>
            </>
          )}
          <button onClick={toggle} aria-label="Toggle theme" className="ml-1 rounded-md p-2 hover:bg-slate-100 dark:hover:bg-zinc-800">
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
        </nav>

        <button className="rounded-md p-2 sm:hidden" onClick={() => setOpen((o) => !o)} aria-label="Menu">
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-slate-200 px-4 py-2 sm:hidden dark:border-zinc-800">
          {user ? (
            <div className="flex flex-col gap-1">
              <NavLink to="/dashboard" className={linkClass}>Dashboard</NavLink>
              <NavLink to="/create" className={linkClass}>Create poll</NavLink>
              <button onClick={handleLogout} className="rounded-md px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-zinc-800">Logout</button>
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              <NavLink to="/login" className={linkClass}>Log in</NavLink>
              <NavLink to="/signup" className={linkClass}>Sign up</NavLink>
            </div>
          )}
          <button onClick={toggle} className="mt-1 inline-flex items-center gap-1 rounded-md px-3 py-2 text-sm hover:bg-slate-100 dark:hover:bg-zinc-800">
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />} Theme
          </button>
        </div>
      )}
    </header>
  )
}
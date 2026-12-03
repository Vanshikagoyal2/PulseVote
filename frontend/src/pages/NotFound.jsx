import { Link } from 'react-router-dom'
import { FileQuestion } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <FileQuestion className="h-16 w-16 text-slate-300 dark:text-slate-600" />
      <h1 className="mt-4 text-3xl font-bold">404 — Page not found</h1>
      <p className="mt-2 text-slate-500 dark:text-slate-400">
        The page you are looking for does not exist.
      </p>
      <Link
        to="/"
        className="mt-6 rounded-lg bg-brand-600 px-5 py-2 font-medium text-white hover:bg-brand-700"
      >
        Go home
      </Link>
    </div>
  )
}
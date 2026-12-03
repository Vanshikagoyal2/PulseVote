const STATUS = {
  active: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
  closed: 'bg-slate-200 text-slate-600 dark:bg-zinc-700 dark:text-zinc-300',
  expired: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
}

export default function Badge({ status, children }) {
  const key = (status || '').toLowerCase()
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${STATUS[key] || STATUS.closed}`}>
      {children || status}
    </span>
  )
}
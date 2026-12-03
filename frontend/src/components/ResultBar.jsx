import { Trophy } from 'lucide-react'

export default function ResultBar({ option, total, leading }) {
  const pct = total > 0 ? (option.votes / total) * 100 : 0
  return (
    <div className="mb-4">
      <div className="mb-1 flex items-center justify-between text-sm">
        <span className="flex items-center gap-1 font-medium">
          {leading && total > 0 && <Trophy className="h-4 w-4 text-amber-500" />}
          {option.text}
        </span>
        <span className="tabular-nums text-zinc-500 dark:text-zinc-400">
          {option.votes} ({pct.toFixed(1)}%)
        </span>
      </div>
      <div className="h-3 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
        <div
          className={`bar-fill h-full rounded-full ${
            leading && total > 0 ? 'bg-brand-600' : 'bg-zinc-400'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}
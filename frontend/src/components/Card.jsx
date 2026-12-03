export default function Card({ className = '', children, ...props }) {
  return (
    <div
      {...props}
      className={`rounded-xl border border-slate-200 bg-white shadow-card dark:border-zinc-800 dark:bg-zinc-900 ${className}`}
    >
      {children}
    </div>
  )
}
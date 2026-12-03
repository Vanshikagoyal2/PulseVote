import { forwardRef } from 'react'

const Input = forwardRef(function Input({ label, error, hint, className = '', id, ...props }, ref) {
  const inputId = id || props.name
  return (
    <div className={className}>
      {label && (
        <label htmlFor={inputId} className="mb-1 block text-sm font-medium text-slate-700 dark:text-zinc-300">
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        {...props}
        className={`w-full rounded-lg border bg-white px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500 ${
          error ? 'border-danger' : 'border-slate-300 dark:border-zinc-700'
        }`}
      />
      {error ? (
        <p className="mt-1 text-xs text-danger">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">{hint}</p>
      ) : null}
    </div>
  )
})

export default Input
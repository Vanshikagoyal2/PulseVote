export default function Logo({ className = '', mark = 'auto' }) {
  return (
    <span className={`inline-flex items-center gap-2 font-extrabold tracking-tight ${className}`}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className={mark === 'dark' ? 'text-white' : 'text-brand-600'}
      >
        <rect width="32" height="32" rx="8" fill="currentColor" />
        <path
          d="M6 18h3.5l2-6 3 12 2.5-8 2 4H26"
          stroke="#fff"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span>PulseVote</span>
    </span>
  )
}
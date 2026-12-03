import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Maximize, Minimize, Copy, Wifi, WifiOff, ArrowLeft, Trophy } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import api from '../services/api'
import { useSSE } from '../hooks/useSSE'
import { useToast } from '../context/ToastContext'
import { pollUrl } from '../utils/url'
import { copyText } from '../utils/clipboard'
import { getVoterId } from '../services/sse'

function fromPoll(poll) {
  if (!poll) return null
  const total = poll.options.reduce((s, o) => s + o.votes, 0)
  return {
    question: poll.question,
    status: poll.status,
    totalVotes: total,
    options: poll.options.map((o) => ({
      id: o.id,
      text: o.text,
      votes: o.votes,
      percent: total > 0 ? (o.votes / total) * 100 : 0,
    })),
  }
}

export default function Presentation() {
  const { slug } = useParams()
  const toast = useToast()
  const [poll, setPoll] = useState(null)
  const [full, setFull] = useState(false)
  const { data, connected } = useSSE(slug, getVoterId())

  useEffect(() => {
    api.get(`/polls/${slug}`).then((res) => setPoll(res.data.data)).catch(() => {})
  }, [slug])

  useEffect(() => {
    const onChange = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  const toggleFull = async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen()
      else await document.exitFullscreen()
    } catch {
      toast.info('Fullscreen is not available in this browser')
    }
  }

  const url = pollUrl(slug)
  const copy = async () => {
    const ok = await copyText(url)
    if (ok) toast.success('Voting link copied')
    else toast.error('Could not copy link — select and copy manually')
  }

  const snapshot = data || fromPoll(poll)
  if (!snapshot) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-900 text-zinc-400">
        Loading presentation…
      </div>
    )
  }

  const maxVotes = Math.max(...snapshot.options.map((o) => o.votes), 0)
  const leading = snapshot.options.filter((o) => o.votes === maxVotes && maxVotes > 0)
  const isTie = leading.length > 1
  const expired = poll?.expiresAt && new Date(poll.expiresAt) < new Date()

  return (
    <div className="flex min-h-screen flex-col bg-zinc-900 text-zinc-100">
      <div className="flex items-center justify-between p-6">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded bg-white p-1 flex items-center justify-center">
            <svg width="20" height="20" viewBox="0 0 32 32" fill="none" className="text-zinc-900">
              <rect width="32" height="32" rx="8" fill="currentColor" />
              <path d="M6 18h3.5l2-6 3 12 2.5-8 2 4H26" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <span className="text-xl font-extrabold tracking-tight">PulseVote</span>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium border ${
              connected ? 'border-green-500/30 text-green-400 bg-green-500/10' : 'border-amber-500/30 text-amber-400 bg-amber-500/10'
            }`}
          >
            {connected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            {connected ? 'Live' : 'Reconnecting…'}
          </span>
          <button onClick={toggleFull} aria-label={full ? 'Exit fullscreen' : 'Enter fullscreen'} className="rounded-lg p-2 hover:bg-zinc-800/50">
            {full ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-8 px-6 py-8 lg:grid-cols-[1fr_360px]">
        <div>
          <p className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium border border-white/10 bg-white/5">
            {snapshot.status === 'active' ? (expired ? 'Expired' : 'Live poll') : 'Closed'}
            {poll?.expiresAt && snapshot.status === 'active' && !expired && ` · ends ${new Date(poll.expiresAt).toLocaleString()}`}
          </p>
          <h1 className="mt-4 text-4xl font-bold leading-tight sm:text-5xl md:text-6xl">{snapshot.question}</h1>
          <p className="mt-5 text-xl text-zinc-400">
            {snapshot.hidden ? 'Results are hidden until the poll closes.' : `${snapshot.totalVotes} total votes`}
            {!snapshot.hidden && isTie && ' · It’s a tie!'}
          </p>

          <div className="mt-10 space-y-6">
            {snapshot.options.map((o) => {
              const pct = snapshot.hidden ? 0 : snapshot.totalVotes > 0 ? (o.votes / snapshot.totalVotes) * 100 : 0
              const isLeading = !snapshot.hidden && o.votes === maxVotes && maxVotes > 0
              return (
                <div key={o.id}>
                  <div className="mb-2 flex items-center justify-between text-lg font-medium text-zinc-100">
                    <span>{o.text}</span>
                    <span className="tabular-nums text-zinc-300">
                      {snapshot.hidden ? '—' : `${o.votes} (${pct.toFixed(1)}%)`}
                    </span>
                  </div>
                  <div className="h-4 w-full overflow-hidden rounded-full bg-zinc-800">
                    <div
                      className={`bar-fill h-full rounded-full ${isLeading ? 'bg-brand-500' : 'bg-zinc-700'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="flex flex-col items-center gap-4 rounded-2xl border border-white/10 bg-white p-8 shadow-pop">
          <div className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-zinc-500">
            <span className="h-2 w-2 rounded-full bg-brand-500 animate-pulse" /> Scan to vote
          </div>
          <div className="rounded-lg p-3 bg-zinc-900 border border-white/10">
            <QRCodeSVG value={url} size={200} bgColor="#ffffff" fgColor="#1e1b4b" level="H" marginSize={3} />
          </div>
          <p className="max-w-[220px] break-all text-center text-xs text-zinc-500">{url}</p>
          <button onClick={copy} className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-5 py-3 text-sm font-medium text-white hover:bg-brand-700 shadow-pop transition">
            <Copy className="h-4 w-4" /> Copy link
          </button>
        </div>
      </div>
    </div>
  )
}
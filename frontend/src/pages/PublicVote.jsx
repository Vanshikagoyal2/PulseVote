import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { BarChart3, Share2, Maximize, CheckCircle2 } from 'lucide-react'
import api from '../services/api'
import { getVoterId } from '../services/sse'
import { useToast } from '../context/ToastContext'
import { Spinner } from '../components/UI'
import Button from '../components/Button'
import Card from '../components/Card'
import Badge from '../components/Badge'
import ConnectionStatus from '../components/ConnectionStatus'
import ShareModal from '../components/ShareModal'
import { pollUrl } from '../utils/url'
import LiveResults from './LiveResults'

export default function PublicVote() {
  const { slug } = useParams()
  const toast = useToast()
  const [poll, setPoll] = useState(null)
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [shareOpen, setShareOpen] = useState(false)

  useEffect(() => {
    api.get(`/polls/${slug}`, { params: { voterId: getVoterId() } })
      .then((res) => setPoll(res.data.data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [slug])

  const vote = async () => {
    if (!selected) return
    setSubmitting(true)
    try {
      await api.post(`/polls/${slug}/vote`, { optionId: selected }, { headers: { 'X-Voter-Id': getVoterId() } })
      toast.success('Vote recorded. Thanks for voting!')
      setPoll((p) => ({ ...p, voted: true }))
    } catch (e) {
      toast.error(e.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <Spinner label="Loading poll…" />
  if (error) return <div className="mx-auto max-w-md px-4 py-20 text-center text-danger">{error}</div>
  if (!poll) return null

  const active = poll.status === 'active' && (!poll.expiresAt || new Date(poll.expiresAt) > new Date())
  const url = pollUrl(slug)

  if (poll.voted || !active) {
    return <LiveResults slug={slug} initialPoll={poll} justVoted={poll.voted} />
  }

  return (
    <div className="mx-auto max-w-md px-4 py-8">
      <div className="mb-4 flex items-center justify-between">
        <span className="text-sm font-semibold text-brand-600 dark:text-brand-400">PulseVote</span>
        <ConnectionStatus connected />
      </div>

      <Card className="p-6">
        <div className="flex items-center gap-2">
          <Badge status={poll.status} />
          {!active && <span className="text-xs text-warning">This poll is not accepting votes</span>}
        </div>
        <h1 className="mt-3 text-xl font-bold leading-snug">{poll.question}</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">Select one option, then submit.</p>

        <div className="mt-5 space-y-3" role="radiogroup" aria-label="Voting options">
          {poll.options.map((o) => {
            const isSel = selected === o.id
            return (
              <button
                key={o.id}
                role="radio"
                aria-checked={isSel}
                disabled={submitting}
                onClick={() => setSelected(o.id)}
                className={`flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left font-medium transition disabled:opacity-60 ${
                  isSel
                    ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20'
                    : 'border-slate-300 hover:border-brand-400 dark:border-zinc-700'
                }`}
              >
                <span className={`flex h-5 w-5 items-center justify-center rounded-full border ${isSel ? 'border-brand-600' : 'border-slate-400'}`}>
                  {isSel && <span className="h-2.5 w-2.5 rounded-full bg-brand-600" />}
                </span>
                <span className="flex-1">{o.text}</span>
              </button>
            )
          })}
        </div>

        <Button onClick={vote} loading={submitting} disabled={!selected || !active} fullWidth className="mt-6">
          Submit vote
        </Button>

        <div className="mt-5 flex flex-wrap items-center gap-3 text-sm">
          <Link to={`/p/${slug}/results`} className="inline-flex items-center gap-1 text-brand-600 hover:underline dark:text-brand-400"><BarChart3 className="h-4 w-4" /> Live results</Link>
          <Link to={`/p/${slug}/present`} className="inline-flex items-center gap-1 text-brand-600 hover:underline dark:text-brand-400"><Maximize className="h-4 w-4" /> Present</Link>
          <button onClick={() => setShareOpen(true)} className="inline-flex items-center gap-1 text-brand-600 hover:underline dark:text-brand-400"><Share2 className="h-4 w-4" /> Share</button>
        </div>
      </Card>

      <ShareModal open={shareOpen} url={url} question={poll.question} onClose={() => setShareOpen(false)} />
    </div>
  )
}
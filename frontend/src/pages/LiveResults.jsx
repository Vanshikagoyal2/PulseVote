import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Maximize, Trophy } from 'lucide-react'
import { useSSE } from '../hooks/useSSE'
import { getVoterId } from '../services/sse'
import ResultBar from '../components/ResultBar'
import { Spinner } from '../components/UI'
import Card from '../components/Card'
import Badge from '../components/Badge'
import ConnectionStatus from '../components/ConnectionStatus'

function fromPoll(poll) {
  if (!poll) return null
  const total = poll.options.reduce((s, o) => s + o.votes, 0)
  return {
    question: poll.question,
    status: poll.status,
    totalVotes: total,
    options: poll.options.map((o) => ({ id: o.id, text: o.text, votes: o.votes, percent: total > 0 ? (o.votes / total) * 100 : 0 })),
  }
}

export default function LiveResults({ slug: slugProp, initialPoll, justVoted }) {
  const params = useParams()
  const slug = slugProp || params.slug
  const { data, connected } = useSSE(slug, getVoterId())

  const snapshot = data || fromPoll(initialPoll)
  if (!snapshot) return <Spinner label="Loading results…" />

  const maxVotes = Math.max(...snapshot.options.map((o) => o.votes), 0)
  const leaders = snapshot.options.filter((o) => o.votes === maxVotes && maxVotes > 0)
  const isTie = leaders.length > 1

  return (
    <div className="mx-auto max-w-md px-4 py-8">
      {justVoted && (
        <div className="mb-4 flex items-center gap-2 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700 dark:bg-green-900/30 dark:text-green-300">
          <CheckIcon /> Your vote has been recorded.
        </div>
      )}

      <Card className="p-6">
        <div className="flex items-center justify-between">
          <Link to={`/p/${slug}`} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:underline dark:text-zinc-400">
            <ArrowLeft className="h-4 w-4" /> Back
          </Link>
          <div className="flex items-center gap-2">
            <Link to={`/p/${slug}/present`} className="inline-flex items-center gap-1 text-sm text-brand-600 hover:underline dark:text-brand-400">
              <Maximize className="h-4 w-4" /> Present
            </Link>
            <ConnectionStatus connected={connected} />
          </div>
        </div>

        <h1 className="mt-4 text-xl font-bold leading-snug">{snapshot.question}</h1>
        <div className="mt-1 flex items-center gap-2 text-sm text-slate-500 dark:text-zinc-400">
          <Badge status={snapshot.status} />
          {snapshot.hidden ? (
            <span>Results are hidden until voting / poll close.</span>
          ) : (
            <span>
              {snapshot.totalVotes} total {snapshot.totalVotes === 1 ? 'vote' : 'votes'}
              {isTie && <span className="ml-1 inline-flex items-center gap-1 text-warning"><Trophy className="h-3.5 w-3.5" /> Tie</span>}
            </span>
          )}
        </div>

        <div className="mt-6">
          {snapshot.options.map((o) => (
            <ResultBar key={o.id} option={snapshot.hidden ? { ...o, votes: 0 } : o} total={snapshot.hidden ? 0 : snapshot.totalVotes} leading={!snapshot.hidden && o.votes === maxVotes && maxVotes > 0} />
          ))}
        </div>

        {!snapshot.hidden && snapshot.totalVotes === 0 && (
          <p className="mt-4 text-center text-sm text-slate-400">No votes yet — be the first to vote!</p>
        )}
      </Card>
    </div>
  )
}

function CheckIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  )
}
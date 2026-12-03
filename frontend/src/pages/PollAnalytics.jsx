import { useEffect, useMemo, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Download, Share2, Maximize, Trophy, Clock, Activity } from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts'
import api from '../services/api'
import { useToast } from '../context/ToastContext'
import { Spinner } from '../components/UI'
import Card from '../components/Card'
import Button from '../components/Button'
import Badge from '../components/Badge'
import ShareModal from '../components/ShareModal'
import { pollUrl } from '../utils/url'
import { useSSE } from '../hooks/useSSE'

function duration(created, expires) {
  const end = expires ? new Date(expires) : new Date()
  const ms = end - new Date(created)
  if (ms <= 0) return '0m'
  const mins = Math.floor(ms / 60000)
  if (mins < 60) return `${mins}m`
  const hrs = Math.floor(mins / 60)
  return `${hrs}h ${mins % 60}m`
}

export default function PollAnalytics() {
  const { slug } = useParams()
  const toast = useToast()
  const [poll, setPoll] = useState(null)
  const [timeline, setTimeline] = useState([])
  const [loading, setLoading] = useState(true)
  const [shareOpen, setShareOpen] = useState(false)
  const { data } = useSSE(slug)

  useEffect(() => {
    api.get(`/polls/${slug}`)
      .then((res) => setPoll(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [slug])

  useEffect(() => {
    if (poll?.id) {
      api.get(`/me/polls/${poll.id}/timeline`).then((res) => setTimeline(res.data.data || [])).catch(() => {})
    }
  }, [poll?.id])

  const chartData = useMemo(() => {
    if (!timeline.length) return []
    let running = 0
    return timeline.map((v) => {
      running += 1
      return { time: new Date(v.createdAt).toLocaleTimeString(), votes: running }
    })
  }, [timeline])

  if (loading) return <Spinner label="Loading analytics…" />
  if (!poll) return <div className="py-20 text-center text-danger">Poll not found</div>

  const live = data
  const total = live && !live.hidden ? live.totalVotes : poll.options.reduce((s, o) => s + o.votes, 0)
  const options = live && !live.hidden
    ? live.options.map((o) => ({ name: o.text, votes: o.votes }))
    : poll.options.map((o) => ({ name: o.text, votes: o.votes }))

  const maxVotes = Math.max(...options.map((o) => o.votes), 0)
  const leaders = options.filter((o) => o.votes === maxVotes && maxVotes > 0)
  const isTie = leaders.length > 1
  const expired = poll.expiresAt && new Date(poll.expiresAt) < new Date()
  const status = poll.status === 'closed' ? 'closed' : expired ? 'expired' : 'active'

  const shareUrl = pollUrl(slug)

  const exportCsv = async () => {
    try {
      const res = await api.get(`/me/polls/${poll.id}/export`, { responseType: 'blob' })
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const a = document.createElement('a')
      a.href = url
      a.download = `poll-${slug}.csv`
      a.click()
      window.URL.revokeObjectURL(url)
    } catch (e) {
      toast.error(e.message)
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{poll.question}</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            {total} total votes · <Badge status={status} /> · {duration(poll.createdAt, poll.expiresAt)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`/p/${slug}/present`}><Button variant="secondary"><Maximize className="h-4 w-4" /> Present</Button></Link>
          <Button variant="secondary" onClick={exportCsv}><Download className="h-4 w-4" /> Export CSV</Button>
          <Button onClick={() => setShareOpen(true)}><Share2 className="h-4 w-4" /> Share</Button>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400"><Trophy className="h-4 w-4" /> Leading option</div>
          <div className="mt-1 font-semibold">{maxVotes > 0 ? (isTie ? 'Tie' : leaders[0].name) : '—'}</div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400"><Activity className="h-4 w-4" /> Status</div>
          <div className="mt-1 font-semibold">{status}{isTie ? ' · tie' : ''}</div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400"><Clock className="h-4 w-4" /> Duration</div>
          <div className="mt-1 font-semibold">{duration(poll.createdAt, poll.expiresAt)}</div>
        </Card>
      </div>

      <div className="mt-6">
        <Card className="p-6">
          <h2 className="mb-4 text-sm font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-tighter">Vote distribution</h2>
          <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer>
              <BarChart data={options} layout="vertical" margin={{ left: 20, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" />
                <XAxis type="number" allowDecimals={false} />
                <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 12 }} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', color: '#0f172a' }} />
                <Bar dataKey="votes" fill="#4F46E5" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="mt-6">
        <Card className="p-6">
          <h2 className="mb-4 text-sm font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-tighter">Vote activity over time</h2>
          {chartData.length === 0 ? (
            <p className="py-8 text-center text-sm text-zinc-400">No votes recorded yet.</p>
          ) : (
            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer>
                <AreaChart data={chartData} margin={{ left: 0, right: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" />
                  <XAxis dataKey="time" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', color: '#0f172a' }} />
                  <Area type="monotone" dataKey="votes" stroke="#4F46E5" fill="#eef2ff" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      <div className="mt-6 text-center">
        <Link to="/polls" className="text-sm text-brand-600 hover:underline dark:text-brand-400">Back to my polls</Link>
      </div>

      <ShareModal open={shareOpen} url={shareUrl} question={poll.question} onClose={() => setShareOpen(false)} />
    </div>
  )
}
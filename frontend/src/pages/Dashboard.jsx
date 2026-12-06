import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Vote, Activity, Lock, BarChart3, Share2, Maximize, Trash2, ExternalLink } from 'lucide-react'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { EmptyState, SkeletonCard } from '../components/UI'
import Button from '../components/Button'
import Card from '../components/Card'
import Badge from '../components/Badge'
import ShareModal from '../components/ShareModal'
import ConfirmDialog from '../components/ConfirmDialog'
import { pollUrl } from '../utils/url'

function pollVotes(poll) {
  return (poll.options || []).reduce((sum, o) => sum + o.votes, 0)
}

export default function Dashboard() {
  const { user } = useAuth()
  const toast = useToast()
  const [polls, setPolls] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [share, setShare] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)

  const load = async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const res = await api.get('/me/polls', { timeout: 120000 })
      const data = res.data.data
      if (data != null && !Array.isArray(data)) {
        throw new Error('Unexpected poll response. Please try again.')
      }
      setPolls(data ?? [])
    } catch (e) {
      setLoadError(e.message || 'Could not load polls. Please try again.')
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { void load() }, [])

  const closePoll = async (id) => {
    try {
      await api.patch(`/me/polls/${id}/close`)
      toast.success('Poll closed')
      load()
    } catch (e) {
      toast.error(e.message)
    }
  }
  const deletePoll = async () => {
    try {
      await api.delete(`/me/polls/${confirmDelete}`)
      toast.success('Poll deleted')
      setConfirmDelete(null)
      load()
    } catch (e) {
      toast.error(e.message)
    }
  }

  const totalVotes = polls.reduce((s, p) => s + pollVotes(p), 0)
  const active = polls.filter((p) => p.status === 'active').length
  const closed = polls.filter((p) => p.status === 'closed').length
  const stats = [
    { label: 'Total polls', value: polls.length, icon: Vote },
    { label: 'Active polls', value: active, icon: Activity },
    { label: 'Closed polls', value: closed, icon: Lock },
    { label: 'Total votes', value: totalVotes, icon: BarChart3 },
  ]

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Overview</h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400">Welcome, {user?.name?.split(' ')[0] || 'there'}.</p>
        </div>
        <Link to="/create"><Button><Plus className="h-4 w-4" /> Create poll</Button></Link>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-500 dark:text-zinc-400">{s.label}</span>
              <s.icon className="h-5 w-5 text-brand-500" />
            </div>
            <div className="mt-2 text-3xl font-bold tabular-nums">{s.value}</div>
          </Card>
        ))}
      </div>

      <h2 className="mb-4 mt-8 text-lg font-semibold">Recent polls</h2>
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <SkeletonCard key={i} />)}</div>
      ) : loadError ? (
        <EmptyState
          title="Could not load polls"
          message={loadError}
          action={<Button onClick={load}>Retry</Button>}
        />
      ) : polls.length === 0 ? (
        <EmptyState
          title="No polls yet"
          message="Create your first poll and share it with the world."
          action={<Link to="/create"><Button>Create your first poll</Button></Link>}
        />
      ) : (
        <>
          {/* Desktop table */}
          <Card className="hidden overflow-hidden md:block">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500 dark:bg-zinc-800/50 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Question</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Votes</th>
                  <th className="px-4 py-3 font-medium">Created</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {polls.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-zinc-800/40">
                    <td className="max-w-xs truncate px-4 py-3 font-medium">{p.question}</td>
                    <td className="px-4 py-3"><Badge status={p.status} /></td>
                    <td className="px-4 py-3 tabular-nums">{pollVotes(p)}</td>
                    <td className="px-4 py-3 text-slate-500 dark:text-zinc-400">{new Date(p.createdAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <a href={pollUrl(p.slug)} target="_blank" rel="noreferrer" className="rounded-md p-2 hover:bg-slate-100 dark:hover:bg-zinc-700" title="Open"><ExternalLink className="h-4 w-4" /></a>
                        <button onClick={() => setShare({ slug: p.slug, question: p.question })} className="rounded-md p-2 hover:bg-slate-100 dark:hover:bg-zinc-700" title="Share"><Share2 className="h-4 w-4" /></button>
                        <Link to={`/polls/${p.slug}/analytics`} className="rounded-md p-2 hover:bg-slate-100 dark:hover:bg-zinc-700" title="Analytics"><BarChart3 className="h-4 w-4" /></Link>
                        <Link to={`/p/${p.slug}/present`} className="rounded-md p-2 hover:bg-slate-100 dark:hover:bg-zinc-700" title="Present"><Maximize className="h-4 w-4" /></Link>
                        {p.status === 'active' && (
                          <button onClick={() => closePoll(p.id)} className="rounded-md p-2 hover:bg-slate-100 dark:hover:bg-zinc-700" title="Close"><Lock className="h-4 w-4" /></button>
                        )}
                        <button onClick={() => setConfirmDelete(p.id)} className="rounded-md p-2 text-danger hover:bg-red-50 dark:hover:bg-red-900/20" title="Delete"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {polls.map((p) => (
              <Card key={p.id} className="p-4">
                <div className="flex items-center justify-between">
                  <Badge status={p.status} />
                  <span className="text-xs text-slate-400">{pollVotes(p)} votes</span>
                </div>
                <p className="mt-2 font-medium">{p.question}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  <Link to={`/polls/${p.slug}/analytics`} className="rounded-md border border-slate-300 px-2 py-1 dark:border-zinc-700">Analytics</Link>
                  <button onClick={() => setShare({ slug: p.slug, question: p.question })} className="rounded-md border border-slate-300 px-2 py-1 dark:border-zinc-700">Share</button>
                  <Link to={`/p/${p.slug}/present`} className="rounded-md border border-slate-300 px-2 py-1 dark:border-zinc-700">Present</Link>
                  {p.status === 'active' && <button onClick={() => closePoll(p.id)} className="rounded-md border border-slate-300 px-2 py-1 dark:border-zinc-700">Close</button>}
                  <button onClick={() => setConfirmDelete(p.id)} className="rounded-md border border-slate-300 px-2 py-1 text-danger dark:border-zinc-700">Delete</button>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      <ShareModal open={!!share} url={share ? pollUrl(share.slug) : ''} question={share?.question} onClose={() => setShare(null)} />
      <ConfirmDialog open={!!confirmDelete} onClose={() => setConfirmDelete(null)} onConfirm={deletePoll} title="Delete poll?" message="This permanently removes the poll and its votes. This cannot be undone." />
    </div>
  )
}
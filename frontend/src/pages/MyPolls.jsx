import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, Share2, BarChart3, Lock, Trash2, Download, Plus } from 'lucide-react'
import api from '../services/api'
import { useToast } from '../context/ToastContext'
import { EmptyState, SkeletonCard } from '../components/UI'
import ShareModal from '../components/ShareModal'
import { pollUrl } from '../utils/url'
import ConfirmDialog from '../components/ConfirmDialog'

const FILTERS = ['all', 'active', 'closed']

export default function MyPolls() {
  const toast = useToast()
  const [polls, setPolls] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [share, setShare] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)

  const load = () => {
    setLoading(true)
    api
      .get('/me/polls')
      .then((res) => setPolls(res.data.data || []))
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  const filtered = useMemo(
    () =>
      polls.filter(
        (p) =>
          (filter === 'all' || p.status === filter) &&
          p.question.toLowerCase().includes(search.toLowerCase()),
      ),
    [polls, filter, search],
  )

  const sharePoll = (p) => setShare({ slug: p.slug, question: p.question })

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

  const exportCsv = async (id) => {
    try {
      const res = await api.get(`/me/polls/${id}/export`, { responseType: 'blob' })
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const a = document.createElement('a')
      a.href = url
      a.download = `poll-${id}.csv`
      a.click()
      window.URL.revokeObjectURL(url)
    } catch (e) {
      toast.error(e.message)
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">My polls</h1>
        <Link
          to="/create"
          className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" /> New poll
        </Link>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search polls…"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 dark:border-slate-600 dark:bg-slate-800"
          />
        </div>
        <div className="flex gap-1">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-lg px-3 py-2 text-sm capitalize ${
                filter === f
                  ? 'bg-brand-600 text-white'
                  : 'border border-slate-300 dark:border-slate-600'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 space-y-3">
        {loading ? (
          [0, 1, 2].map((i) => <SkeletonCard key={i} />)
        ) : filtered.length === 0 ? (
          <EmptyState title="No polls found" message="Try a different search or create a new poll." />
        ) : (
          filtered.map((p) => (
            <div
              key={p.id}
              className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      p.status === 'active'
                        ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300'
                        : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {p.status}
                  </span>
                </div>
                <h3 className="mt-1 truncate font-medium">{p.question}</h3>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <Link
                  to={`/polls/${p.slug}/analytics`}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-1.5 dark:border-slate-600"
                >
                  <BarChart3 className="h-4 w-4" /> Analytics
                </Link>
                <button onClick={() => sharePoll(p)} className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-1.5 dark:border-slate-600">
                  <Share2 className="h-4 w-4" /> Share
                </button>
                <button onClick={() => exportCsv(p.id)} className="rounded-md border border-slate-300 p-2 dark:border-slate-600" title="Export CSV">
                  <Download className="h-4 w-4" />
                </button>
                {p.status === 'active' && (
                  <button onClick={() => closePoll(p.id)} className="rounded-md border border-slate-300 p-2 dark:border-slate-600" title="Close poll">
                    <Lock className="h-4 w-4" />
                  </button>
                )}
                <button onClick={() => setConfirmDelete(p.id)} className="rounded-md border border-slate-300 p-2 text-red-500 dark:border-slate-600" title="Delete poll">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <ShareModal
        open={!!share}
        url={share ? pollUrl(share.slug) : ''}
        question={share?.question}
        onClose={() => setShare(null)}
      />
      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={deletePoll}
        title="Delete poll?"
        message="This permanently removes the poll and its votes. This cannot be undone."
      />
    </div>
  )
}
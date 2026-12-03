import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Trash2, Eye } from 'lucide-react'
import api from '../services/api'
import { useToast } from '../context/ToastContext'
import Button from '../components/Button'
import Card from '../components/Card'
import ShareModal from '../components/ShareModal'
import { pollUrl } from '../utils/url'

const VISIBILITY = [
  { value: 'always', label: 'Show results immediately' },
  { value: 'after_vote', label: 'Show results after voting' },
  { value: 'after_close', label: 'Show results after poll closes' },
]

export default function CreatePoll() {
  const toast = useToast()
  const navigate = useNavigate()
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState(['', ''])
  const [expiresAt, setExpiresAt] = useState('')
  const [visibility, setVisibility] = useState('always')
  const [loading, setLoading] = useState(false)
  const [shareSlug, setShareSlug] = useState(null)

  const setOption = (i, val) => setOptions((prev) => prev.map((o, idx) => (idx === i ? val : o)))
  const addOption = () => setOptions((prev) => [...prev, ''])
  const removeOption = (i) => setOptions((prev) => (prev.length > 2 ? prev.filter((_, idx) => idx !== i) : prev))

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const payload = {
        question,
        options,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        resultsVisibility: visibility,
      }
      const res = await api.post('/me/polls', payload)
      toast.success('Poll created — share it to collect votes')
      setShareSlug(res.data.data.slug)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  const closeShare = () => {
    const slug = shareSlug
    setShareSlug(null)
    if (slug) navigate(`/polls/${slug}/analytics`)
  }

  const previewOptions = options.map((o, i) => o || `Option ${i + 1}`)

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-bold">Create a poll</h1>
      <p className="text-sm text-slate-500 dark:text-zinc-400">Ask a question, add options, then share.</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card className="p-6">
          <form onSubmit={submit} className="space-y-5">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-zinc-300">Question</label>
              <input
                required
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="What would you like to ask?"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30 dark:border-zinc-700 dark:bg-zinc-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-zinc-300">Options</label>
              <div className="space-y-2">
                {options.map((opt, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      required
                      value={opt}
                      onChange={(e) => setOption(i, e.target.value)}
                      placeholder={`Option ${i + 1}`}
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30 dark:border-zinc-700 dark:bg-zinc-900"
                    />
                    <button type="button" onClick={() => removeOption(i)} disabled={options.length <= 2} className="rounded-lg p-2 text-slate-400 hover:text-danger disabled:opacity-40">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
              <button type="button" onClick={addOption} className="mt-2 inline-flex items-center gap-1 text-sm text-brand-600 hover:underline dark:text-brand-400">
                <Plus className="h-4 w-4" /> Add option
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-zinc-300">Expiry (optional)</label>
                <input
                  type="datetime-local"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-zinc-300">Result visibility</label>
                <select
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900"
                >
                  {VISIBILITY.map((v) => <option key={v.value} value={v.value}>{v.label}</option>)}
                </select>
              </div>
            </div>

            <Button type="submit" loading={loading} fullWidth>Create poll</Button>
          </form>
        </Card>

        <div className="lg:sticky lg:top-6 lg:self-start">
          <Card className="p-5">
            <p className="mb-3 inline-flex items-center gap-1 text-xs font-medium uppercase text-slate-400"><Eye className="h-3.5 w-3.5" /> Audience preview</p>
            <h3 className="text-lg font-bold">{question || 'Your question will appear here'}</h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400">Choose one option to vote.</p>
            <div className="mt-4 space-y-2">
              {previewOptions.map((o, i) => (
                <div key={i} className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-zinc-700">{o}</div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <ShareModal open={!!shareSlug} url={shareSlug ? pollUrl(shareSlug) : ''} question={question} onClose={closeShare} />
    </div>
  )
}
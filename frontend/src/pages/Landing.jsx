import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Zap, ShieldCheck, BarChart3, QrCode, Vote, Share2, LineChart, Radio, ArrowRight } from 'lucide-react'
import Button from '../components/Button'
import Card from '../components/Card'
import Badge from '../components/Badge'
import ConnectionStatus from '../components/ConnectionStatus'

const steps = [
  { icon: Vote, title: '1. Create a poll', text: 'Ask a question and add your options in seconds.' },
  { icon: Share2, title: '2. Share the link', text: 'Copy the link or let the audience scan the QR code.' },
  { icon: LineChart, title: '3. Watch live', text: 'See votes and results update instantly, with no refresh.' },
]

const features = [
  { icon: Zap, title: 'Instant live results', text: 'Counts update in real time over Server-Sent Events.' },
  { icon: QrCode, title: 'QR code sharing', text: 'Anyone can scan and vote — no account needed.' },
  { icon: ShieldCheck, title: 'Anonymous participation', text: 'Server-enforced duplicate-vote prevention.' },
  { icon: BarChart3, title: 'Presentation mode', text: 'Projector-ready full-screen live results.' },
  { icon: LineChart, title: 'Real-time analytics', text: 'Vote timelines and distribution from real data.' },
  { icon: Radio, title: 'Visibility controls', text: 'Choose when results appear to the audience.' },
]

const useCases = ['Classrooms & education', 'Team meetings', 'Conferences & events', 'Community engagement']

function HeroDemo() {
  const [options, setOptions] = useState([
    { id: 'a', text: 'Design', votes: 12 },
    { id: 'b', text: 'Engineering', votes: 18 },
    { id: 'c', text: 'Product', votes: 7 },
  ])
  const [selected, setSelected] = useState(null)
  const total = options.reduce((s, o) => s + o.votes, 0)
  const max = Math.max(...options.map((o) => o.votes))

  const vote = (id) => {
    if (selected) return
    setSelected(id)
    setOptions((prev) => prev.map((o) => (o.id === id ? { ...o, votes: o.votes + 1 } : o)))
  }

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between">
        <Badge status="active">Live demo</Badge>
        <ConnectionStatus connected />
      </div>
      <h3 className="mt-4 text-lg font-bold">Which team should lead the project?</h3>
      <p className="text-sm text-slate-500 dark:text-zinc-400">{total} votes · click an option to try it</p>
      <div className="mt-5 space-y-4">
        {options.map((o) => {
          const pct = total > 0 ? (o.votes / total) * 100 : 0
          const leading = o.votes === max && max > 0
          return (
            <button key={o.id} onClick={() => vote(o.id)} className="block w-full text-left">
              <div className="mb-1 flex items-center justify-between text-sm">
                <span className="font-medium">{o.text}</span>
                <span className="tabular-nums text-slate-500 dark:text-zinc-400">{o.votes} ({pct.toFixed(0)}%)</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-800">
                <div className={`bar-fill h-full rounded-full ${leading ? 'bg-brand-600' : 'bg-brand-400'}`} style={{ width: `${pct}%` }} />
              </div>
            </button>
          )
        })}
      </div>
    </Card>
  )
}

export default function Landing() {
  return (
    <div>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 lg:grid-cols-2">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-brand-100 px-3 py-1 text-xs font-medium text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
            <Radio className="h-3.5 w-3.5" /> Real-time audience engagement
          </span>
          <h1 className="mt-6 text-4xl font-extrabold tracking-tight sm:text-5xl">
            Make every voice count.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-slate-600 dark:text-zinc-300">
            Create interactive polls, share them instantly, and watch responses come to life in real time. No downloads. No audience accounts. Just participation.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/signup">
              <Button size="lg">Create your first poll <ArrowRight className="h-4 w-4" /></Button>
            </Link>
            <a href="#how-it-works">
              <Button size="lg" variant="secondary">See how it works</Button>
            </a>
          </div>
          <p className="mt-3 text-sm text-slate-500 dark:text-zinc-400">Audiences vote without creating an account.</p>
        </div>
        <HeroDemo />
      </section>

      <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-center text-2xl font-bold">How it works</h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-3">
          {steps.map((s) => (
            <Card key={s.title} className="p-6 text-center">
              <s.icon className="mx-auto h-6 w-6 text-brand-600 dark:text-brand-400" />
              <h3 className="mt-3 font-semibold">{s.title}</h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">{s.text}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-center text-2xl font-bold">Everything you need</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <Card key={f.title} className="p-5">
              <f.icon className="h-5 w-5 text-brand-600 dark:text-brand-400" />
              <h3 className="mt-3 font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">{f.text}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-center text-2xl font-bold">Built for any audience</h2>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {useCases.map((u) => (
            <span key={u} className="rounded-full border border-slate-300 px-4 py-1.5 text-sm dark:border-zinc-700">{u}</span>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 text-center">
        <h2 className="text-2xl font-bold">Ready to make every voice count?</h2>
        <p className="mt-2 text-slate-600 dark:text-zinc-300">Create your first poll in seconds — it’s free.</p>
        <div className="mt-6 flex justify-center">
          <Link to="/signup"><Button size="lg">Create your first poll <ArrowRight className="h-4 w-4" /></Button></Link>
        </div>
      </section>

      <footer className="border-t border-slate-200 py-8 dark:border-zinc-800">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-sm text-slate-500 dark:text-zinc-400 sm:flex-row">
          <span className="font-semibold text-brand-600 dark:text-brand-400">PulseVote · Every Voice Counts</span>
          <span>Built with React, Go, MongoDB & Redis</span>
        </div>
      </footer>
    </div>
  )
}
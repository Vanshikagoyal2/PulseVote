import { Copy, Check, Download, ExternalLink, Share2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { useToast } from '../context/ToastContext'
import { copyText } from '../utils/clipboard'

export default function ShareModal({ open, onClose, url, question }) {
  const [copied, setCopied] = useState(false)
  const qrRef = useRef(null)
  const toast = useToast()

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    if (open) document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const copy = async () => {
    const ok = await copyText(url)
    if (ok) {
      setCopied(true)
      toast.success('Link copied to clipboard')
      setTimeout(() => setCopied(false), 2000)
    } else {
      toast.error('Could not copy link — select and copy manually')
    }
  }

  const downloadQR = () => {
    const svg = qrRef.current
    if (!svg) return
    const data = new XMLSerializer().serializeToString(svg)
    const img = new Image()
    img.onload = () => {
      const size = 1024
      const canvas = document.createElement('canvas')
      canvas.width = size
      canvas.height = size
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, size, size)
      ctx.drawImage(img, 0, 0, size, size)
      canvas.toBlob((blob) => {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = 'pulsevote-qr.png'
        a.click()
        URL.revokeObjectURL(a.href)
      }, 'image/png')
    }
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(data)))
  }

  const nativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Vote on PulseVote', text: question || 'Cast your vote', url })
      } catch {
        /* user cancelled */
      }
    } else {
      copy()
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Share this poll"
    >
      <div className="animate-fade-in w-full max-w-sm rounded-xl bg-white p-6 text-center shadow-xl dark:bg-slate-800">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-lg font-semibold">Share this poll</h3>
          <button onClick={onClose} aria-label="Close" className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
            <X className="h-5 w-5" />
          </button>
        </div>
        {question && <p className="mb-4 line-clamp-2 text-sm text-slate-500 dark:text-slate-400">{question}</p>}

        <div className="flex justify-center">
          <div className="rounded-lg bg-white p-3">
            <QRCodeSVG ref={qrRef} value={url} size={180} bgColor="#ffffff" fgColor="#1e1b4b" level="H" marginSize={2} />
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">Scan this QR code with your phone to vote.</p>

        <div className="mt-4 flex items-center gap-2">
          <input
            readOnly
            value={url}
            onFocus={(e) => e.target.select()}
            className="flex-1 rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
          />
          <button onClick={copy} className="rounded-md bg-brand-600 p-2 text-white hover:bg-brand-700" aria-label="Copy link">
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          </button>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button onClick={downloadQR} className="inline-flex items-center justify-center gap-1 rounded-md border border-slate-300 py-2 text-sm dark:border-slate-600">
            <Download className="h-4 w-4" /> QR PNG
          </button>
          <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-1 rounded-md border border-slate-300 py-2 text-sm dark:border-slate-600">
            <ExternalLink className="h-4 w-4" /> Open
          </a>
        </div>
        <button onClick={nativeShare} className="mt-2 inline-flex w-full items-center justify-center gap-1 rounded-md bg-brand-600 py-2 text-sm font-medium text-white hover:bg-brand-700">
          <Share2 className="h-4 w-4" /> Share…
        </button>
      </div>
    </div>
  )
}
const API_BASE = import.meta.env.VITE_API_URL || '/api'

// UUID v4 fallback for browsers without crypto.randomUUID (e.g. older Edge).
function uuid4() {
  return ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, (c) =>
    (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16),
  )
}

export function publicOrigin() {
  return import.meta.env.VITE_PUBLIC_URL || window.location.origin
}

export function pollUrl(slug) {
  return `${publicOrigin()}/p/${slug}`
}

// Copy text to clipboard, with a legacy fallback for non-secure contexts (e.g. http://LAN-IP).
export async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // fall through
  }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.left = '-9999px'
    document.body.appendChild(ta)
    ta.focus()
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}

export function getVoterId() {
  let id = localStorage.getItem('voter_id')
  if (!id) {
    const random = typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : uuid4()
    id = random
    localStorage.setItem('voter_id', id)
  }
  return id
}

// Returns an unsubscribe function. voterId is appended so the backend can apply
// per-voter result visibility (e.g. "after_vote").
export function subscribeResults(slug, onData, onError, voterId) {
  const query = voterId ? `?voterId=${encodeURIComponent(voterId)}` : ''
  const source = new EventSource(`${API_BASE}/polls/${slug}/stream${query}`)

  source.onmessage = (event) => {
    try {
      onData(JSON.parse(event.data))
    } catch {
      // ignore malformed payloads
    }
  }

  source.onerror = () => {
    onError?.()
  }

  return () => source.close()
}
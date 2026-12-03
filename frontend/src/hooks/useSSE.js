import { useEffect, useRef, useState } from 'react'
import { subscribeResults } from '../services/sse'

// useSSE subscribes to a poll's live results and tracks connection status.
// It uses an exponential backoff reconnect because EventSource reconnects on
// its own, but we surface the status and re-establish cleanly on close.
export function useSSE(slug, voterId) {
  const [data, setData] = useState(null)
  const [connected, setConnected] = useState(false)
  const retryRef = useRef(0)

  useEffect(() => {
    if (!slug) return
    let closed = false
    let unsubscribe = null

    const connect = () => {
      unsubscribe = subscribeResults(
        slug,
        (snapshot) => {
          retryRef.current = 0
          setConnected(true)
          setData(snapshot)
        },
        () => {
          if (closed) return
          setConnected(false)
          const delay = Math.min(1000 * 2 ** retryRef.current, 10000)
          retryRef.current += 1
          setTimeout(connect, delay)
        },
        voterId,
      )
    }

    connect()
    return () => {
      closed = true
      unsubscribe?.()
    }
  }, [slug, voterId])

  return { data, connected }
}
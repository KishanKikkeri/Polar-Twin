import { useEffect, useState, useCallback, useRef } from 'react'
import { apiClient } from '../services/api/client.js'
import { loadStationTwin, mergeRefresh } from '../services/twin/loadStationTwin.js'

export function useStationTwin(stationId, { client = apiClient, pollMs = 30000 } = {}) {
  const [state, setState] = useState(null)
  const refreshRef = useRef(null)
  const refresh = useCallback(() => refreshRef.current?.(), [])
  useEffect(() => {
    setState(null)
    if (!stationId) return
    const controller = new AbortController()
    const { signal } = controller
    let timer, pending
    let failures = 0
    function run() {
      if (pending || signal.aborted) return pending
      clearTimeout(timer)
      pending = loadStationTwin(client, stationId, { signal }).then(next => {
        if (signal.aborted) return
        setState(prev => mergeRefresh(prev?.stationId === stationId ? prev : null, next))
        failures = next.connection === 'connected' ? 0 : failures + 1
        const delay = failures ? Math.min(pollMs, 2000 * 2 ** Math.min(4, failures - 1)) : pollMs
        timer = setTimeout(run, delay)
      }).finally(() => { pending = null })
      return pending
    }
    refreshRef.current = run
    run()
    return () => {
      refreshRef.current = null
      controller.abort()
      clearTimeout(timer)
    }
  }, [stationId, client, pollMs])
  const twin = state?.stationId === stationId ? state : null
  return { twin, loading: Boolean(stationId) && !twin, refresh }
}

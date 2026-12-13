import { useLayoutEffect } from 'react'
import { setupReveals } from '../lib/reveal.js'
import { useApp } from '../lib/app.jsx'

/** Attach scroll reveals once the loader is gone. */
export function useReveals(ref, deps = []) {
  const { loaded } = useApp()
  useLayoutEffect(() => {
    if (!loaded) return
    return setupReveals(ref.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, ...deps])
}

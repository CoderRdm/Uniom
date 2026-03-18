import { useEffect, useRef } from 'react'

/**
 * usePolling — Calls a callback function every `interval` ms.
 * Also calls immediately on mount.
 *
 * Usage (Session 2 style — pass a callback):
 *   usePolling(fetchData, 6000)
 *
 * @param {Function} callback  - async function to call on each tick
 * @param {number}   interval  - milliseconds between polls (default 6000)
 */
export default function usePolling(callback, interval = 6000) {
  const savedCallback = useRef(callback)

  // Keep ref current so interval always calls latest version
  useEffect(() => {
    savedCallback.current = callback
  }, [callback])

  useEffect(() => {
    // Call immediately on mount
    savedCallback.current()

    const id = setInterval(() => {
      savedCallback.current()
    }, interval)

    return () => clearInterval(id)
  }, [interval])
}

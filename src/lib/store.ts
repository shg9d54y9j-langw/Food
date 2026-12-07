/** Kleine Persistenz im Browser (localStorage): Merkliste, zuletzt gesucht, Farbschema. */
import { useCallback, useEffect, useSyncExternalStore } from 'react'

// Gemeinsamer Zustand je Schlüssel, damit alle Komponenten (Karten, Kopfzeile, Merkliste) synchron bleiben
const cache = new Map<string, unknown>()
const listeners = new Map<string, Set<() => void>>()

function read<T>(key: string, initial: T): T {
  if (!cache.has(key)) {
    try {
      const raw = localStorage.getItem(key)
      cache.set(key, raw ? JSON.parse(raw) : initial)
    } catch {
      cache.set(key, initial)
    }
  }
  return cache.get(key) as T
}

function useStored<T>(key: string, initial: T) {
  const subscribe = useCallback(
    (cb: () => void) => {
      if (!listeners.has(key)) listeners.set(key, new Set())
      listeners.get(key)!.add(cb)
      return () => listeners.get(key)!.delete(cb)
    },
    [key],
  )
  const value = useSyncExternalStore(subscribe, () => read(key, initial))
  const setValue = useCallback(
    (next: T | ((prev: T) => T)) => {
      const prev = read(key, initial)
      const v = typeof next === 'function' ? (next as (p: T) => T)(prev) : next
      cache.set(key, v)
      try {
        localStorage.setItem(key, JSON.stringify(v))
      } catch {
        /* privater Modus o. Ä. – ohne Speicherung weiter */
      }
      listeners.get(key)?.forEach((cb) => cb())
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  )
  return [value, setValue] as const
}

export function useMerkliste() {
  const [liste, setListe] = useStored<string[]>('fp-merkliste', [])
  const key = (a: string, b: string) => [a, b].sort().join('|')
  const hat = useCallback((a: string, b: string) => liste.includes(key(a, b)), [liste])
  const umschalten = useCallback(
    (a: string, b: string) => setListe((l) => (l.includes(key(a, b)) ? l.filter((x) => x !== key(a, b)) : [key(a, b), ...l])),
    [setListe],
  )
  return { liste, hat, umschalten }
}

export function useZuletzt() {
  const [liste, setListe] = useStored<string[]>('fp-zuletzt', [])
  const merken = useCallback((slug: string) => setListe((l) => [slug, ...l.filter((s) => s !== slug)].slice(0, 6)), [setListe])
  return { liste, merken }
}

/** Zutaten, die man nicht mag oder nicht verwendet – werden in Listen und Vorschlägen ausgeblendet. */
export function useAusgeblendet() {
  const [liste, setListe] = useStored<string[]>('fp-ausgeblendet', [])
  const umschalten = useCallback((slug: string) => setListe((l) => (l.includes(slug) ? l.filter((x) => x !== slug) : [...l, slug])), [setListe])
  const leeren = useCallback(() => setListe([]), [setListe])
  return { liste, umschalten, leeren }
}

export type Theme = 'hell' | 'dunkel' | 'system'

export function useTheme() {
  const [theme, setTheme] = useStored<Theme>('fp-theme', 'system')
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = theme === 'dunkel' || (theme === 'system' && mq.matches)
      document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    }
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [theme])
  return { theme, setTheme }
}

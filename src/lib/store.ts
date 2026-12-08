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

/** Gemerkte Kombinationen (3–5 Zutaten), je als sortierte Slug-Liste. */
export function useKombis() {
  const [liste, setListe] = useStored<string[][]>('fp-kombis', [])
  const key = (z: string[]) => [...z].sort().join('|')
  const hat = useCallback((z: string[]) => liste.some((k) => key(k) === key(z)), [liste])
  const umschalten = useCallback(
    (z: string[]) => setListe((l) => (l.some((k) => key(k) === key(z)) ? l.filter((k) => key(k) !== key(z)) : [z, ...l])),
    [setListe],
  )
  return { liste, hat, umschalten }
}

/** Eigene Bewertung ausprobierter Paare: 1 = hat geschmeckt, -1 = nicht meins. Nur in diesem Browser. */
export function useBewertungen() {
  const [map, setMap] = useStored<Record<string, 1 | -1>>('fp-bewertung', {})
  const key = (a: string, b: string) => [a, b].sort().join('|')
  const von = useCallback((a: string, b: string): 1 | -1 | 0 => map[key(a, b)] ?? 0, [map])
  const setze = useCallback(
    (a: string, b: string, v: 1 | -1) =>
      setMap((m) => {
        const n = { ...m }
        if (n[key(a, b)] === v) delete n[key(a, b)]
        else n[key(a, b)] = v
        return n
      }),
    [setMap],
  )
  return { map, von, setze }
}

/** Einführung beim ersten Besuch (einmal ausblendbar). */
export function useIntro() {
  const [gesehen, setGesehen] = useStored<boolean>('fp-intro', false)
  return { gesehen, fertig: useCallback(() => setGesehen(true), [setGesehen]) }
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

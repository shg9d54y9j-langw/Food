/** Minimaler Hash-Router (funktioniert auf jedem statischen Hosting ohne Server-Konfiguration). */
import { useEffect, useState } from 'react'

export const MODI = ['beste', 'harmonie', 'kontrast', 'ueberraschend'] as const
export type Modus = (typeof MODI)[number]

export type Route =
  | { name: 'start' }
  | { name: 'zutat'; slug: string; modus: Modus }
  | { name: 'paar'; a: string; b: string }
  /** 0–5 Zutaten: 2 = Paar-Detail, ab 3 = Kombination */
  | { name: 'vergleich'; z: string[] }
  /** „Was habe ich da?“: bis zu 12 vorhandene Zutaten */
  | { name: 'vorhanden'; z: string[] }
  | { name: 'methodik' }
  | { name: 'merkliste' }

export const MAX_KOMBI = 5
export const MAX_VORHANDEN = 12

export function parse(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent)
  switch (parts[0]) {
    case 'zutat':
      return parts[1] ? { name: 'zutat', slug: parts[1], modus: (MODI as readonly string[]).includes(parts[2]) ? (parts[2] as Modus) : 'beste' } : { name: 'start' }
    case 'paar':
      return parts[1] && parts[2] ? { name: 'paar', a: parts[1], b: parts[2] } : { name: 'vergleich', z: [] }
    case 'vergleich':
      return { name: 'vergleich', z: [...new Set(parts.slice(1))].slice(0, MAX_KOMBI) }
    case 'vorhanden':
      return { name: 'vorhanden', z: [...new Set(parts.slice(1))].slice(0, MAX_VORHANDEN) }
    case 'methodik':
      return { name: 'methodik' }
    case 'merkliste':
      return { name: 'merkliste' }
    default:
      return { name: 'start' }
  }
}

export function href(r: Route): string {
  switch (r.name) {
    case 'start':
      return '#/'
    case 'zutat':
      return `#/zutat/${r.slug}${r.modus !== 'beste' ? '/' + r.modus : ''}`
    case 'paar':
      return `#/paar/${r.a}/${r.b}`
    case 'vergleich':
      return `#/vergleich${r.z.map((s) => `/${s}`).join('')}`
    case 'vorhanden':
      return `#/vorhanden${r.z.map((s) => `/${s}`).join('')}`
    case 'methodik':
      return '#/methodik'
    case 'merkliste':
      return '#/merkliste'
  }
}

export const navigate = (r: Route) => {
  window.location.hash = href(r)
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parse(window.location.hash))
  useEffect(() => {
    const on = () => {
      setRoute(parse(window.location.hash))
      window.scrollTo({ top: 0 })
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}

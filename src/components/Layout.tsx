import { SkizzenFilter } from './Skizze'
import type { ReactNode } from 'react'
import { href, type Route } from '../lib/router'
import { useMerkliste, useTheme } from '../lib/store'
import { IconBook, IconCompass, IconHeart, IconMoon, IconScale, IconSun } from './Icons'

const NAV = [
  { name: 'start', label: 'Entdecken', icon: IconCompass, to: { name: 'start' } as Route },
  { name: 'vergleich', label: 'Kombinieren', icon: IconScale, to: { name: 'vergleich', z: [] } as Route },
  { name: 'merkliste', label: 'Merkliste', icon: IconHeart, to: { name: 'merkliste' } as Route },
  { name: 'methodik', label: 'Methodik', icon: IconBook, to: { name: 'methodik' } as Route },
] as const

function aktivFuer(route: Route): string {
  if (route.name === 'zutat' || route.name === 'start') return 'start'
  if (route.name === 'paar' || route.name === 'vorhanden') return 'vergleich'
  return route.name
}

export function Layout({ route, children }: { route: Route; children: ReactNode }) {
  const { theme, setTheme } = useTheme()
  const { liste } = useMerkliste()
  const aktiv = aktivFuer(route)
  const dunkel = document.documentElement.dataset.theme === 'dark'

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-ink">
        Zum Inhalt springen
      </a>
      <header className="sticky top-0 z-20 border-b border-line/70 bg-bg/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <a href={href({ name: 'start' })} className="flex items-center gap-2.5 rounded-full font-bold" aria-label="Aromapaare – Startseite">
            <svg width="30" height="30" viewBox="0 0 64 64" aria-hidden>
              <circle cx="26" cy="34" r="18" fill="var(--series-a)" />
              <circle cx="40" cy="28" r="18" fill="var(--series-b)" fillOpacity=".85" />
            </svg>
            <span className="text-lg tracking-tight">Aromapaare</span>
          </a>
          <nav className="hidden items-center gap-1 sm:flex" aria-label="Hauptnavigation">
            {NAV.map((n) => (
              <a
                key={n.name}
                href={href(n.to)}
                aria-current={aktiv === n.name ? 'page' : undefined}
                className={`relative rounded-full px-4 py-2 text-sm font-semibold transition ${aktiv === n.name ? 'bg-surface-2 text-ink' : 'text-ink-2 hover:bg-surface-2'}`}
              >
                {n.label}
                {n.name === 'merkliste' && liste.length > 0 && <span className="ml-1.5 rounded-full bg-accent px-1.5 text-xs text-accent-ink">{liste.length}</span>}
              </a>
            ))}
          </nav>
          <button
            type="button"
            onClick={() => setTheme(dunkel ? 'hell' : 'dunkel')}
            className="rounded-full p-2.5 text-ink-2 hover:bg-surface-2"
            aria-label={dunkel ? 'Helles Design aktivieren' : 'Dunkles Design aktivieren'}
            title={theme === 'system' ? 'Folgt der Systemeinstellung' : undefined}
          >
            {dunkel ? <IconSun /> : <IconMoon />}
          </button>
        </div>
      </header>

      <SkizzenFilter />
      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 pt-6 pb-28 sm:px-6 sm:pb-16">
        {children}
      </main>

      <footer className="mx-auto hidden w-full max-w-5xl px-6 pb-10 text-xs text-ink-3 sm:block">
        Daten: FlavorDB, Ahn et al. 2011 (CC BY-NC-SA 3.0), USDA FoodData Central (CC0). Nur nichtkommerzielle Nutzung.
        Keine Gesundheits- oder Allergieaussagen. <a className="underline" href={href({ name: 'methodik' })}>Methodik & Quellen</a>
      </footer>

      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden" aria-label="Hauptnavigation">
        <ul className="grid grid-cols-4">
          {NAV.map((n) => {
            const Icon = n.icon
            const on = aktiv === n.name
            return (
              <li key={n.name}>
                <a href={href(n.to)} aria-current={on ? 'page' : undefined} className={`relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold ${on ? 'text-accent' : 'text-ink-2'}`}>
                  <span className={`rounded-full px-4 py-1 transition ${on ? 'bg-accent-soft' : ''}`}>
                    <Icon width={22} height={22} />
                  </span>
                  {n.label}
                  {n.name === 'merkliste' && liste.length > 0 && (
                    <span className="absolute top-1.5 right-[calc(50%-22px)] min-w-4 rounded-full bg-accent px-1 text-center text-[10px] leading-4 text-accent-ink">{liste.length}</span>
                  )}
                </a>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}

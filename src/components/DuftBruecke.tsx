import { useState } from 'react'
import type { FamilienProfil } from '../lib/scoring/families'
import { FAMILIE_SKIZZE, RAD_REIHENFOLGE, weltVon } from '../lib/sensorik'
import { Skizze } from './Skizze'
import type { Familie } from '../lib/types'

const pct = (v: number) => `${Math.round(v * 100)} %`

/**
 * Duft-Brücke: Schmetterlingsdiagramm der Aromafamilien zweier Zutaten (links A, rechts B, gemeinsame Mitte).
 * Kräftig zur Mitte hin: der gemeinsame Anteil (Minimum beider) – die „Brücke“. Blass nach außen: was nur eine
 * der beiden Zutaten mitbringt. Gleiche Skala auf beiden Seiten, Familien mit gemeinsamem Anteil zuerst.
 */
export function DuftBruecke({ a, b }: { a: { name: string; profil: FamilienProfil }; b: { name: string; profil: FamilienProfil } }) {
  const [aktiv, setAktiv] = useState<Familie | null>(null)
  const zeilen = RAD_REIHENFOLGE.map((f) => ({ f, va: a.profil[f], vb: b.profil[f], gem: Math.min(a.profil[f], b.profil[f]) }))
    .filter((z) => Math.max(z.va, z.vb) >= 0.01)
    .sort((x, y) => y.gem - x.gem || Math.max(y.va, y.vb) - Math.max(x.va, x.vb))
  const max = Math.max(0.05, ...zeilen.map((z) => Math.max(z.va, z.vb)))
  const bruecke = zeilen.reduce((s, z) => s + z.gem, 0)
  const info = aktiv ? zeilen.find((z) => z.f === aktiv) : null

  return (
    <figure>
      <div className="mb-3 grid grid-cols-[1fr_7.5rem_1fr] items-end gap-2 text-sm font-bold sm:grid-cols-[1fr_9.5rem_1fr]">
        <span className="truncate text-right">{a.name}</span>
        <span className="text-center text-xs font-semibold text-ink-3">gemeinsam {pct(bruecke)}</span>
        <span className="truncate">{b.name}</span>
      </div>
      <ul className="space-y-1.5" onMouseLeave={() => setAktiv(null)}>
        {zeilen.map((z) => {
          const farbe = weltVon(z.f).farbe
          const blass = aktiv && aktiv !== z.f
          return (
            <li
              key={z.f}
              tabIndex={0}
              onMouseEnter={() => setAktiv(z.f)}
              onFocus={() => setAktiv(z.f)}
              onBlur={() => setAktiv(null)}
              aria-label={`${z.f}: ${a.name} ${pct(z.va)}, ${b.name} ${pct(z.vb)}, gemeinsam ${pct(z.gem)}`}
              className={`grid grid-cols-[1fr_7.5rem_1fr] items-center gap-2 rounded-lg py-0.5 outline-none focus-visible:ring-2 focus-visible:ring-ink sm:grid-cols-[1fr_9.5rem_1fr] ${blass ? 'opacity-45' : ''}`}
            >
              <Balken v={z.va} gem={z.gem} max={max} farbe={farbe} links />
              <span className="flex items-center justify-center gap-1.5 truncate text-center text-xs font-semibold text-ink-2">
                <Skizze name={FAMILIE_SKIZZE[z.f]} size={18} className="shrink-0 text-ink" />
                {z.f}
              </span>
              <Balken v={z.vb} gem={z.gem} max={max} farbe={farbe} />
            </li>
          )
        })}
      </ul>
      <figcaption className="mt-3 min-h-10 text-xs text-ink-3" aria-live="polite">
        {info ? (
          <span className="text-ink-2">
            <b>{info.f}</b>: {a.name} {pct(info.va)} · {b.name} {pct(info.vb)} · gemeinsam {pct(info.gem)}
          </span>
        ) : (
          'Kräftig zur Mitte: gemeinsamer Anteil der Duftfamilie. Blass nach außen: nur in einer Zutat. Zeile antippen für Werte.'
        )}
      </figcaption>
    </figure>
  )
}

function Balken({ v, gem, max, farbe, links = false }: { v: number; gem: number; max: number; farbe: string; links?: boolean }) {
  return (
    <span className={`flex h-3.5 ${links ? 'justify-end' : ''}`} aria-hidden>
      <span className={`flex h-full overflow-hidden ${links ? 'flex-row-reverse rounded-l-full' : 'rounded-r-full'}`} style={{ width: `${(v / max) * 100}%` }}>
        <span className="h-full" style={{ width: `${v > 0 ? (gem / v) * 100 : 0}%`, background: farbe }} />
        <span className="h-full flex-1" style={{ background: `color-mix(in srgb, ${farbe} 30%, transparent)` }} />
      </span>
    </span>
  )
}

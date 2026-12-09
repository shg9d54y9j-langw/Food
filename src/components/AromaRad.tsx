import { useState } from 'react'
import type { FamilienProfil } from '../lib/scoring/families'
import { FAMILIE_SKIZZE, RAD_REIHENFOLGE, weltProfil, weltVon } from '../lib/sensorik'
import { Skizze } from './Skizze'
import type { Familie } from '../lib/types'

const S = 300
const C = S / 2
const R = 112
const R0 = 34

const pt = (ang: number, r: number) => [C + Math.cos(ang) * r, C + Math.sin(ang) * r] as const

function sektor(a0: number, a1: number, r0: number, r1: number) {
  const [x0, y0] = pt(a0, r1)
  const [x1, y1] = pt(a1, r1)
  const [x2, y2] = pt(a1, r0)
  const [x3, y3] = pt(a0, r0)
  const gross = a1 - a0 > Math.PI ? 1 : 0
  return `M${x0},${y0} A${r1},${r1} 0 ${gross} 1 ${x1},${y1} L${x2},${y2} A${r0},${r0} 0 ${gross} 0 ${x3},${y3} Z`
}

const pct = (v: number) => `${Math.round(v * 100)} %`

/**
 * Aromarad einer Zutat (Nightingale-Rose): ein Blütenblatt je Aromafamilie, nach Duftwelten gruppiert und gefärbt.
 * Fläche ∝ Anteil (Radius über Wurzel), damit kleine Anteile nicht überbetont werden. Darunter die Duftwelten als
 * beschriftete Balken – sie tragen dieselben Zahlen und dienen zugleich als Legende und Textalternative.
 */
export function AromaRad({ name, profil, kompakt = false }: { name: string; profil: FamilienProfil; kompakt?: boolean }) {
  const [aktiv, setAktiv] = useState<Familie | null>(null)
  const n = RAD_REIHENFOLGE.length
  const max = Math.max(0.01, ...RAD_REIHENFOLGE.map((f) => profil[f]))
  const schritt = (Math.PI * 2) / n
  const welten = weltProfil(profil).filter((w) => w.anteil > 0.005)
  const top = welten[0]

  return (
    <figure className="w-full">
      <div className={`mx-auto ${kompakt ? 'max-w-[15rem]' : 'max-w-[19rem]'}`}>
        <svg viewBox={`0 0 ${S} ${S}`} className="h-auto w-full overflow-visible" role="group" aria-label={`Aromarad von ${name}`}>
          {[0.5, 1].map((t) => (
            <circle key={t} cx={C} cy={C} r={R0 + (R - R0) * Math.sqrt(t)} fill="none" stroke="var(--line)" strokeDasharray="2 4" />
          ))}
          {RAD_REIHENFOLGE.map((f, i) => {
            const a0 = -Math.PI / 2 + i * schritt
            const a1 = a0 + schritt
            const v = profil[f]
            const r1 = R0 + (R - R0) * Math.sqrt(v / max)
            const welt = weltVon(f)
            const [lx, ly] = pt((a0 + a1) / 2, R + 17)
            const an = aktiv === f
            return (
              <g key={f}>
                <path
                  d={sektor(a0, a1, R0, Math.max(R0 + 3, r1))}
                  fill={welt.farbe}
                  fillOpacity={aktiv && !an ? 0.35 : v > 0 ? 0.92 : 0.15}
                  stroke="var(--surface)"
                  strokeWidth={2}
                  strokeLinejoin="round"
                  tabIndex={0}
                  role="img"
                  aria-label={`${f}: ${pct(v)}`}
                  onMouseEnter={() => setAktiv(f)}
                  onMouseLeave={() => setAktiv(null)}
                  onFocus={() => setAktiv(f)}
                  onBlur={() => setAktiv(null)}
                  className="cursor-pointer outline-none transition-[fill-opacity] focus-visible:stroke-[var(--ink)]"
                />
                <Skizze name={FAMILIE_SKIZZE[f]} x={lx - 11} y={ly - 11} size={22} className="text-ink" opacity={aktiv && !an ? 0.35 : 1} />
              </g>
            )
          })}
          <circle cx={C} cy={C} r={R0 - 3} fill="var(--surface)" stroke="var(--line)" />
          {aktiv ? (
            <text x={C} y={C - 4} textAnchor="middle" fontSize={10} fill="var(--ink)" fontWeight={700} aria-hidden>
              {aktiv.split('/')[0]}
            </text>
          ) : (
            top && <Skizze name={top.welt.skizze} x={C - 11} y={C - 20} size={22} className="text-ink" />
          )}
          <text x={C} y={C + 12} textAnchor="middle" fontSize={10} fill="var(--ink-2)" aria-hidden>
            {aktiv ? pct(profil[aktiv]) : top ? pct(top.anteil) : ''}
          </text>
        </svg>
      </div>
      <figcaption className="sr-only">Anteile der Duftwelten am Aromaprofil von {name}</figcaption>
      <ul className={`mt-3 grid gap-x-5 gap-y-2 ${kompakt ? '' : 'sm:grid-cols-2'}`}>
        {welten.map(({ welt, anteil }) => (
          <li key={welt.key} className="grid grid-cols-[1.75rem_1fr_auto] items-center gap-2 text-sm">
            <Skizze name={welt.skizze} size={24} className="text-ink" />
            <span className="min-w-0">
              <span className="block truncate font-semibold">{welt.name}</span>
              <span className="mt-1 block h-1.5 rounded-full bg-surface-3" aria-hidden>
                <span className="block h-full rounded-full" style={{ width: `${Math.max(4, (anteil / top.anteil) * 100)}%`, background: welt.farbe }} />
              </span>
            </span>
            <span className="text-ink-2 tabular-nums">{pct(anteil)}</span>
          </li>
        ))}
      </ul>
    </figure>
  )
}

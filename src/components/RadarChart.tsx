import { useId, useState } from 'react'
import type { FamilienProfil } from '../lib/scoring/families'
import { FAMILIEN, type Familie } from '../lib/types'

interface Props {
  a: { name: string; profil: FamilienProfil }
  b: { name: string; profil: FamilienProfil }
}

const SIZE = 340
const C = SIZE / 2
const R = 112

const point = (i: number, v: number, n: number) => {
  const ang = (Math.PI * 2 * i) / n - Math.PI / 2
  return [C + Math.cos(ang) * R * v, C + Math.sin(ang) * R * v] as const
}

/**
 * Aroma-Radar: Anteil jeder Aromafamilie am (spezifitätsgewichteten) Duftprofil.
 * Serie A durchgezogen + Terrakotta, Serie B gestrichelt + Blau (Identität nie nur über Farbe).
 */
export function RadarChart({ a, b }: Props) {
  const id = useId()
  const [aktiv, setAktiv] = useState<number | null>(null)
  const [tabelle, setTabelle] = useState(false)
  const n = FAMILIEN.length
  const max = Math.max(0.05, ...FAMILIEN.map((f) => Math.max(a.profil[f], b.profil[f])))
  const scale = Math.ceil(max * 20) / 20 // auf 5-%-Schritte runden
  const poly = (p: FamilienProfil) => FAMILIEN.map((f, i) => point(i, p[f] / scale, n).join(',')).join(' ')
  const pct = (v: number) => `${Math.round(v * 100)} %`

  return (
    <figure className="w-full">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <figcaption className="text-sm text-ink-2">Anteil jeder Duftfamilie am Aromaprofil</figcaption>
        <button type="button" onClick={() => setTabelle((t) => !t)} className="rounded-full border border-line px-3 py-1 text-xs font-semibold hover:bg-surface-2" aria-pressed={tabelle}>
          {tabelle ? 'Diagramm zeigen' : 'Als Tabelle'}
        </button>
      </div>

      <ul className="mb-2 flex flex-wrap gap-4 text-sm" aria-label="Legende">
        <li className="flex items-center gap-2">
          <svg width="28" height="10" aria-hidden>
            <line x1="2" y1="5" x2="26" y2="5" stroke="var(--series-a)" strokeWidth="3" strokeLinecap="round" />
          </svg>
          <span className="font-semibold">{a.name}</span>
        </li>
        <li className="flex items-center gap-2">
          <svg width="28" height="10" aria-hidden>
            <line x1="2" y1="5" x2="26" y2="5" stroke="var(--series-b)" strokeWidth="3" strokeDasharray="5 4" strokeLinecap="round" />
          </svg>
          <span className="font-semibold">{b.name}</span>
        </li>
      </ul>

      {tabelle ? (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-ink-2">
              <th className="py-1.5 font-semibold">Duftfamilie</th>
              <th className="py-1.5 text-right font-semibold">{a.name}</th>
              <th className="py-1.5 text-right font-semibold">{b.name}</th>
            </tr>
          </thead>
          <tbody>
            {FAMILIEN.map((f) => (
              <tr key={f} className="border-t border-line">
                <td className="py-1.5">{f}</td>
                <td className="py-1.5 text-right tabular-nums">{pct(a.profil[f])}</td>
                <td className="py-1.5 text-right tabular-nums">{pct(b.profil[f])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="relative mx-auto max-w-[480px]">
          <svg viewBox={`-70 0 ${SIZE + 140} ${SIZE}`} className="w-full overflow-visible" role="img" aria-labelledby={`${id}-t`} onMouseLeave={() => setAktiv(null)}>
            <title id={`${id}-t`}>
              Aroma-Radar {a.name} und {b.name}. Stärkste Familien: {a.name} {top(a.profil)}, {b.name} {top(b.profil)}. Tabellenansicht über die Schaltfläche.
            </title>
            {[0.25, 0.5, 0.75, 1].map((s) => (
              <polygon key={s} points={FAMILIEN.map((_, i) => point(i, s, n).join(',')).join(' ')} fill="none" stroke="var(--line)" strokeWidth={1} />
            ))}
            {FAMILIEN.map((f, i) => {
              const [x, y] = point(i, 1, n)
              const [lx, ly] = point(i, 1.2, n)
              const anchor = Math.abs(lx - C) < 8 ? 'middle' : lx > C ? 'start' : 'end'
              return (
                <g key={f}>
                  <line x1={C} y1={C} x2={x} y2={y} stroke="var(--line)" strokeWidth={1} />
                  <text x={lx} y={ly} textAnchor={anchor} dominantBaseline="middle" fontSize={14} fill={aktiv === i ? 'var(--ink)' : 'var(--ink-2)'} fontWeight={aktiv === i ? 700 : 500}>
                    {f}
                  </text>
                </g>
              )
            })}
            <text x={C + 4} y={C - R - 4} fontSize={9} fill="var(--ink-3)">
              {pct(scale)}
            </text>
            <polygon points={poly(a.profil)} fill="var(--series-a)" fillOpacity={0.14} stroke="var(--series-a)" strokeWidth={2} strokeLinejoin="round" />
            <polygon points={poly(b.profil)} fill="var(--series-b)" fillOpacity={0.1} stroke="var(--series-b)" strokeWidth={2} strokeDasharray="6 4" strokeLinejoin="round" />
            {aktiv != null &&
              [a.profil, b.profil].map((p, k) => {
                const [x, y] = point(aktiv, p[FAMILIEN[aktiv]] / scale, n)
                return <circle key={k} cx={x} cy={y} r={5} fill={k ? 'var(--series-b)' : 'var(--series-a)'} stroke="var(--surface)" strokeWidth={2} />
              })}
            {/* großzügige, unsichtbare Trefferflächen je Achse (Keile) */}
            {FAMILIEN.map((f, i) => {
              const [x1, y1] = point(i - 0.5, 1.35, n)
              const [x2, y2] = point(i + 0.5, 1.35, n)
              return (
                <path
                  key={f}
                  d={`M${C},${C} L${x1},${y1} L${x2},${y2} Z`}
                  fill="transparent"
                  onMouseEnter={() => setAktiv(i)}
                  onClick={() => setAktiv(i)}
                  onFocus={() => setAktiv(i)}
                  tabIndex={0}
                  aria-label={`${f}: ${a.name} ${pct(a.profil[f])}, ${b.name} ${pct(b.profil[f])}`}
                  style={{ outline: 'none' }}
                />
              )
            })}
          </svg>
          {aktiv != null && (
            <div className="pointer-events-none absolute top-2 left-2 rounded-2xl border border-line bg-surface px-3 py-2 text-xs shadow-soft" role="status">
              <p className="mb-1 font-bold">{FAMILIEN[aktiv]}</p>
              <p className="flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-3" style={{ background: 'var(--series-a)' }} aria-hidden /> {a.name}: <b className="tabular-nums">{pct(a.profil[FAMILIEN[aktiv]])}</b>
              </p>
              <p className="flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-3 border-t-2 border-dashed" style={{ borderColor: 'var(--series-b)' }} aria-hidden /> {b.name}:{' '}
                <b className="tabular-nums">{pct(b.profil[FAMILIEN[aktiv]])}</b>
              </p>
            </div>
          )}
        </div>
      )}
    </figure>
  )
}

function top(p: FamilienProfil): string {
  return (Object.entries(p) as [Familie, number][])
    .sort((x, y) => y[1] - x[1])
    .slice(0, 2)
    .map(([f]) => f)
    .join(' und ')
}

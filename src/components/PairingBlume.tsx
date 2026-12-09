import { useState } from 'react'
import { href } from '../lib/router'
import type { PairResult } from '../lib/scoring'
import { hauptwelt, kategorieEmoji } from '../lib/sensorik'
import { useEngine } from '../lib/useEngine'

const S = 340
const C = S / 2

/**
 * Pairing-Blume (nach dem Vorbild von Foodpairing-Netzen): die Zutat in der Mitte, die besten Partner im Kreis.
 * Nähe zur Mitte = höherer Score, Farbe = stärkste Duftwelt des Partners (mit Legende), Emoji = Kategorie.
 * Jede Blüte ist ein Link zum Paar.
 */
export function PairingBlume({ zentrum, partner }: { zentrum: string; partner: PairResult[] }) {
  const engine = useEngine()
  const [aktiv, setAktiv] = useState<string | null>(null)
  const z = engine.bySlug.get(zentrum)!
  const liste = partner.slice(0, 8)
  const welten = new Map(liste.map((r) => [r.b, hauptwelt(engine.profile.get(r.b))]))
  // Abstand relativ zur gezeigten Spanne (mind. 10 Punkte), damit Unterschiede sichtbar werden
  const hoch = Math.max(...liste.map((r) => r.score), 0)
  const spanne = Math.max(10, hoch - Math.min(...liste.map((r) => r.score), hoch))
  const pos = (i: number, score: number) => {
    const ang = -Math.PI / 2 + (i * Math.PI * 2) / liste.length
    const dist = 82 + ((hoch - score) / spanne) * 50
    const cos = Math.cos(ang)
    return { x: C + cos * dist, y: C + Math.sin(ang) * dist, unten: Math.sin(ang) > 0.3, seite: Math.abs(cos) > 0.5 ? Math.sign(cos) : 0 }
  }
  const legende = [...new Map([...welten.values()].filter(Boolean).map((w) => [w!.key, w!])).values()]

  return (
    <figure>
      <svg viewBox={`0 0 ${S} ${S}`} className="mx-auto h-auto w-full max-w-[22rem] overflow-visible" role="group" aria-label={`Die besten Partner von ${z.name}`}>
        {[82, 132].map((rr) => (
          <circle key={rr} cx={C} cy={C} r={rr} fill="none" stroke="var(--line)" strokeDasharray="2 5" />
        ))}
        {liste.map((r, i) => {
          const { x, y } = pos(i, r.score)
          const w = welten.get(r.b)
          const b = engine.bySlug.get(r.b)!
          const an = aktiv === r.b
          return (
            <line key={`l-${r.b}`} x1={C} y1={C} x2={x} y2={y} stroke={w?.farbe ?? 'var(--ink-3)'} strokeOpacity={an ? 0.9 : 0.35} strokeWidth={1 + (r.score / 100) * 4} strokeLinecap="round" aria-hidden>
              <title>{b.name}</title>
            </line>
          )
        })}
        {liste.map((r, i) => {
          const { x, y, unten, seite } = pos(i, r.score)
          const w = welten.get(r.b)
          const b = engine.bySlug.get(r.b)!
          return (
            <a
              key={r.b}
              href={href({ name: 'paar', a: zentrum, b: r.b })}
              aria-label={`${b.name}: Score ${r.score}${w ? `, vor allem ${w.name}` : ''}`}
              onMouseEnter={() => setAktiv(r.b)}
              onMouseLeave={() => setAktiv(null)}
              onFocus={() => setAktiv(r.b)}
              onBlur={() => setAktiv(null)}
              className="group outline-none"
            >
              <circle cx={x} cy={y} r={30} fill="transparent" />
              <circle cx={x} cy={y} r={21} fill="var(--surface)" stroke={w?.farbe ?? 'var(--line)'} strokeWidth={4} className="transition group-hover:stroke-[6] group-focus-visible:stroke-[var(--ink)]" />
              <text x={x} y={y + 1} textAnchor="middle" dominantBaseline="central" fontSize={18} aria-hidden>{kategorieEmoji(b.kategorie)}</text>
              <text x={seite ? x + seite * 27 : x} y={seite ? y + 4 : unten ? y + 37 : y - 29} textAnchor={seite > 0 ? 'start' : seite < 0 ? 'end' : 'middle'} fontSize={11.5} fontWeight={700} fill="var(--ink)" aria-hidden>
                {b.name.length > 14 ? b.name.slice(0, 13) + '…' : b.name}
                <tspan fontWeight={500} fill="var(--ink-2)"> {r.score}</tspan>
              </text>
            </a>
          )
        })}
        <circle cx={C} cy={C} r={38} fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth={2} />
        <text x={C} y={C - 6} textAnchor="middle" dominantBaseline="central" fontSize={22} aria-hidden>{kategorieEmoji(z.kategorie)}</text>
        <text x={C} y={C + 16} textAnchor="middle" fontSize={11} fontWeight={800} fill="var(--ink)" aria-hidden>
          {z.name.length > 12 ? z.name.slice(0, 11) + '…' : z.name}
        </text>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-ink-3">
        Näher an der Mitte = höherer Score · Ring = stärkste Duftwelt des Partners
        {legende.length > 0 && (
          <span className="mt-1.5 flex flex-wrap justify-center gap-x-3 gap-y-1 text-ink-2">
            {legende.map((w) => (
              <span key={w.key} className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full" style={{ background: w.farbe }} aria-hidden />{w.emoji} {w.name}</span>
            ))}
          </span>
        )}
      </figcaption>
    </figure>
  )
}

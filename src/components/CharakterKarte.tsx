import type { PairResult } from '../lib/scoring'
import { charakter, HARMONIE_AB, KONTRAST_AB, TYP_INFO } from '../lib/sensorik'
import { Skizze } from './Skizze'

/** Harmonie oder Kontrast? Zwei Messleisten aus den Teilscores, dazu die tragenden Gegensätze. */
export function CharakterKarte({ r }: { r: PairResult }) {
  const c = charakter(r)
  const t = TYP_INFO[c.typ]
  return (
    <div className="rounded-3xl bg-surface-2 p-4 sm:p-5">
      <p className="flex items-center gap-2.5">
        <Skizze name={c.typ} size={40} className="shrink-0 text-ink" />
        <span>
          <b className="block">{t.titel}</b>
          <span className="text-sm text-ink-2">{t.text}</span>
        </span>
      </p>
      <dl className="mt-4 space-y-3">
        <Leiste titel="Ähnlichkeit" wert={c.harmonie} schwelle={HARMONIE_AB} leer="keine Aromadaten" />
        <Leiste titel="Gegensätze" wert={c.kontrast} schwelle={KONTRAST_AB} />
      </dl>
      {c.gegensaetze.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Gegensätze, die sich ausgleichen">
          {c.gegensaetze.slice(0, 4).map((g) => (
            <li key={g} className="rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-ink-2">{g}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Leiste({ titel, wert, schwelle, leer }: { titel: string; wert: number | null; schwelle: number; leer?: string }) {
  const p = wert === null ? null : Math.round(wert * 100)
  return (
    <div className="grid grid-cols-[7.5rem_1fr_2.5rem] items-center gap-3 text-sm">
      <dt className="truncate">{titel}</dt>
      <dd className="relative h-2.5 rounded-full bg-surface-3" aria-hidden>
        {p !== null && <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.max(3, p)}%` }} />}
        <span className="absolute -top-1 h-4.5 w-0.5 rounded bg-ink-3" style={{ left: `${schwelle * 100}%` }} title="ab hier deutlich" />
      </dd>
      <dd className="text-right text-ink-2 tabular-nums">{p === null ? <span className="text-xs text-ink-3">{leer}</span> : p}</dd>
    </div>
  )
}

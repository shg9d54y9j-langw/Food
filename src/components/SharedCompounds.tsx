import { useState } from 'react'
import type { SharedCompound } from '../lib/scoring/aroma'
import type { LiteraturBeleg } from '../lib/types'
import { useEngine } from '../lib/useEngine'

/** Geteilte Aromastoffe, nach Beitrag sortiert; Geruchsbeschreibung aus FlavorDB (übersetzt). */
export function SharedCompounds({ geteilt, literatur = [] }: { geteilt: SharedCompound[]; literatur?: (LiteraturBeleg & { zutat: string })[] }) {
  const engine = useEngine()
  const [alle, setAlle] = useState(false)
  if (geteilt.length === 0)
    return <p className="text-sm text-ink-2">Laut FlavorDB teilen beide keine spezifischen, geruchsaktiven Aromastoffe. Ähnliche Duftnoten können trotzdem verbinden – siehe Radar.</p>
  const liste = [...geteilt].sort((x, y) => y.anteil - x.anteil)
  const zeigen = alle ? liste : liste.slice(0, 6)
  const max = liste[0].anteil
  return (
    <div>
      <ul className="divide-y divide-line">
        {zeigen.map((s) => {
          const c = engine.compoundById.get(s.id)
          if (!c) return null
          return (
            <li key={s.id} className="py-3">
              <div className="flex items-baseline justify-between gap-3">
                <a href={`https://pubchem.ncbi.nlm.nih.gov/compound/${c.id}`} target="_blank" rel="noreferrer" className="font-semibold break-words hover:underline">
                  {c.name}
                </a>
                <span className="shrink-0 text-xs text-ink-3 tabular-nums">{Math.round(s.anteil * 100)} % Anteil</span>
              </div>
              <div className="mt-1.5 h-1.5 rounded-full bg-surface-3" aria-hidden>
                <div className="h-full rounded-full bg-accent" style={{ width: `${Math.max(4, (s.anteil / max) * 100)}%` }} />
              </div>
              {literatur
                .filter((l) => l.cid === s.id)
                .map((l) => (
                  <details key={l.zutat} className="mt-2 rounded-xl border border-dashed border-mol/50 bg-mol-soft/40 px-3 py-1.5 text-xs">
                    <summary className="cursor-pointer font-semibold text-mol">Literatur-Ergänzung für {l.zutat}</summary>
                    <p className="mt-1 text-ink-2">In FlavorDB für {l.zutat} nicht geführt; belegt durch {l.quelle}, <a className="underline" href={`https://doi.org/${l.doi}`} target="_blank" rel="noreferrer">doi:{l.doi}</a>.{l.hinweis ? ` Hinweis: ${l.hinweis}.` : ''}</p>
                    <blockquote className="mt-1 border-l-2 border-line pl-2 text-ink-3 italic" lang="en">„{l.beleg}“</blockquote>
                  </details>
                ))}
              {c.schwelle && (
                <p className="mt-1 text-xs text-ink-3">Geruchsschwelle in Wasser: {c.schwelle.ppb.toLocaleString('de-DE', { maximumSignificantDigits: 3 })} ppb ({c.schwelle.quelle})</p>
              )}
              {c.deskriptoren_de.length > 0 && (
                <p className="mt-2 flex flex-wrap gap-1.5">
                  {c.deskriptoren_de.slice(0, 6).map((d) => (
                    <span key={d} className="rounded-full bg-surface-2 px-2 py-0.5 text-xs text-ink-2">{d}</span>
                  ))}
                </p>
              )}
            </li>
          )
        })}
      </ul>
      {liste.length > 6 && (
        <button type="button" onClick={() => setAlle((x) => !x)} className="mt-2 rounded-full border border-line px-4 py-2 text-sm font-semibold hover:bg-surface-2" aria-expanded={alle}>
          {alle ? 'Weniger zeigen' : `Alle ${liste.length} Stoffe zeigen`}
        </button>
      )}
      <p className="mt-3 text-xs text-ink-3">„Anteil“: Beitrag des Stoffs zur gewichteten Überlappung (seltene Stoffe zählen mehr). Name verlinkt zu PubChem.</p>
    </div>
  )
}

import { useState } from 'react'
import { href } from '../lib/router'
import type { PairResult } from '../lib/scoring'
import { belastbarkeit } from '../lib/insight'
import { charakter, TYP_INFO } from '../lib/sensorik'
import { Skizze } from './Skizze'
import { useAusgeblendet, useBewertungen, useMerkliste } from '../lib/store'
import { useEngine } from '../lib/useEngine'
import { EvidenzBadge, UeberraschungBadge } from './Badges'
import { Breakdown } from './Breakdown'
import { IconChevron, IconEyeOff, IconHeart, IconPlus } from './Icons'
import { ScoreRing } from './ScoreRing'

/** Ein Satz, warum das Paar passt – das Wichtigste zuerst. */
export function kurzgrund(r: PairResult, nameB: string): string {
  const teile: string[] = []
  if (r.aroma && r.aroma.geteilt.length > 0) teile.push(`${r.aroma.geteilt.length} gemeinsame Aromastoffe`)
  if (r.kulinarisch && r.kulinarisch.gemeinsam > 0) teile.push(`${r.kulinarisch.gemeinsam.toLocaleString('de-DE')} Rezepte`)
  const regel = [...r.geschmack.beitraege, ...r.textur.beitraege].find((b) => b.delta > 0.03)
  if (regel) teile.push(regel.text.toLowerCase())
  return teile.length ? teile.join(' · ') : `Wenig bekannt über ${nameB}`
}

export function PartnerCard({ r, rang, titel }: { r: PairResult; rang: number; titel?: string }) {
  const engine = useEngine()
  const [offen, setOffen] = useState(false)
  const { hat, umschalten } = useMerkliste()
  const ausgeblendet = useAusgeblendet()
  const bewertung = useBewertungen().von(r.a, r.b)
  const wenig = belastbarkeit(r).stufe === 'gering'
  const typ = charakter(r).typ
  const b = engine.bySlug.get(r.b)!
  const a = engine.bySlug.get(r.a)!
  const gemerkt = hat(r.a, r.b)
  const detailId = `detail-${r.a}-${r.b}`

  return (
    <article className="fade-in rounded-3xl border border-line bg-surface shadow-soft transition hover:-translate-y-0.5">
      <div className="flex items-center gap-4 p-4 sm:p-5">
        <ScoreRing score={r.score} size={60} />
        <a href={href({ name: 'paar', a: r.a, b: r.b })} className="min-w-0 flex-1 rounded-xl">
          <div className="flex items-center gap-2">
            {!titel && <span className="text-xs font-semibold text-ink-3 tabular-nums">#{rang}</span>}
            <h3 className="truncate text-lg font-bold">{titel ?? b.name}</h3>
          </div>
          <p className="mt-0.5 line-clamp-2 text-sm text-ink-2">{kurzgrund(r, b.name)}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <EvidenzBadge label={r.label} kurz />
            {r.abzeichen.includes('Molekular belegt') && r.label !== 'Molekular belegt' && <EvidenzBadge label="Molekular belegt" kurz />}
            {r.ueberraschung && <UeberraschungBadge />}
            {typ !== 'offen' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2.5 py-1 text-xs font-semibold text-ink-2" title={TYP_INFO[typ].text}>
                <Skizze name={typ} size={16} /> {TYP_INFO[typ].titel}
              </span>
            )}
            {wenig && (
              <span className="inline-flex items-center rounded-full border border-dashed border-line px-2.5 py-1 text-xs font-semibold text-ink-3" title="Wenige Aroma- und Rezeptdaten – der Score ist unsicher">
                wenig belastbar
              </span>
            )}
            {bewertung !== 0 && (
              <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${bewertung === 1 ? 'bg-ok-soft text-ok' : 'bg-hyp-soft text-hyp'}`}>
                {bewertung === 1 ? 'Hat dir geschmeckt' : 'Nicht dein Fall'}
              </span>
            )}
          </div>
        </a>
        <div className="flex shrink-0 flex-col items-center gap-1">
          <button
            type="button"
            onClick={() => umschalten(r.a, r.b)}
            aria-pressed={gemerkt}
            aria-label={gemerkt ? `${a.name} & ${b.name} von der Merkliste entfernen` : `${a.name} & ${b.name} merken`}
            className={`rounded-full p-2.5 hover:bg-surface-2 ${gemerkt ? 'text-accent' : 'text-ink-3'}`}
          >
            <IconHeart filled={gemerkt} />
          </button>
          <button
            type="button"
            onClick={() => setOffen((o) => !o)}
            aria-expanded={offen}
            aria-controls={detailId}
            aria-label={offen ? 'Aufschlüsselung schließen' : 'Score aufschlüsseln'}
            className="rounded-full p-2.5 text-ink-3 hover:bg-surface-2"
          >
            <IconChevron className={`transition ${offen ? '-rotate-90' : 'rotate-90'}`} />
          </button>
        </div>
      </div>
      {offen && (
        <div id={detailId} className="border-t border-line px-4 pt-4 pb-5 sm:px-5">
          <Breakdown r={r} kompakt />
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={href({ name: 'paar', a: r.a, b: r.b })} className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-4 py-2 text-sm font-semibold text-accent">
              Alle Details <IconChevron width={16} height={16} />
            </a>
            <a href={href({ name: 'vergleich', z: [r.a, r.b] })} className="inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-sm font-semibold hover:bg-surface-2">
              <IconPlus width={16} height={16} /> Kombinieren
            </a>
            {!titel && (
              <button type="button" onClick={() => ausgeblendet.umschalten(r.b)} className="inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink-2 hover:bg-surface-2">
                <IconEyeOff width={16} height={16} /> {b.name} ausblenden
              </button>
            )}
          </div>
        </div>
      )}
    </article>
  )
}

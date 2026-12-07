import { TEIL_ERKLAERUNG, TEIL_NAME, zahl } from '../lib/format'
import type { PairResult, TeilKey } from '../lib/scoring'

const ORDER: TeilKey[] = ['aroma', 'geschmack', 'textur', 'kulinarisch']

/** Kurzbegründung je Teil – in Alltagssprache. */
function warum(r: PairResult, k: TeilKey): string {
  switch (k) {
    case 'aroma':
      return r.aroma
        ? `${r.aroma.geteilt.length} gemeinsame Aromastoffe · Duftprofil ähnlicher als ${Math.round(r.aroma.qualitaet * 100)} % der Paare`
        : 'Keine spezifischen Aromadaten – neutral angesetzt'
    case 'geschmack':
      return r.geschmack.beitraege[0]?.text ?? 'Keine besonderen Wechselwirkungen'
    case 'textur':
      return r.textur.beitraege[0]?.text ?? 'Keine besonderen Wechselwirkungen'
    case 'kulinarisch':
      return r.kulinarisch
        ? `${zahl(r.kulinarisch.gemeinsam)} gemeinsame Rezepte (zufällig erwartet: ${zahl(Math.round(r.kulinarisch.erwartet))})`
        : 'Keine Rezeptdaten – neutral angesetzt'
  }
}

export function Breakdown({ r, kompakt = false }: { r: PairResult; kompakt?: boolean }) {
  return (
    <dl className="space-y-3">
      {ORDER.map((k) => {
        const t = r.teile[k]
        const pct = Math.round(t.wert * 100)
        return (
          <div key={k}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <dt className="font-semibold">
                {TEIL_NAME[k]} <span className="font-normal text-ink-3">· {Math.round(t.gewicht * 100)} %</span>
              </dt>
              <dd className="tabular-nums font-semibold">{t.verfuegbar ? pct : '–'}</dd>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-3" aria-hidden>
              <div
                className="h-full rounded-full"
                style={{
                  width: `${pct}%`,
                  background: t.verfuegbar ? 'var(--accent)' : 'repeating-linear-gradient(45deg, var(--ink-3) 0 3px, transparent 3px 7px)',
                  opacity: t.verfuegbar ? 1 : 0.5,
                }}
              />
            </div>
            <p className="mt-1 text-xs text-ink-2">{kompakt ? warum(r, k) : `${TEIL_ERKLAERUNG[k]}. ${warum(r, k)}.`}</p>
          </div>
        )
      })}
    </dl>
  )
}

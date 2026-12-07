import { IconHeart, IconX } from '../components/Icons'
import { PartnerCard } from '../components/PartnerCard'
import { href } from '../lib/router'
import { useAusgeblendet, useMerkliste } from '../lib/store'
import { useEngine } from '../lib/useEngine'

export function MerklistePage() {
  const engine = useEngine()
  const { liste } = useMerkliste()
  const versteckt = useAusgeblendet()
  const paare = liste
    .map((k) => k.split('|'))
    .filter(([a, b]) => engine.bySlug.has(a) && engine.bySlug.has(b))
    .map(([a, b]) => engine.pair(a, b))
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Merkliste</h1>
        <p className="mt-1 text-ink-2">Gespeichert nur in diesem Browser.</p>
      </header>
      {paare.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line p-10 text-center">
          <IconHeart className="mx-auto mb-3 text-ink-3" width={32} height={32} />
          <p className="font-semibold">Noch nichts gemerkt</p>
          <p className="mt-1 text-sm text-ink-2">Tippe bei einem Paar auf das Herz, um es hier zu sammeln.</p>
          <a href={href({ name: 'start' })} className="mt-5 inline-block rounded-full bg-accent px-5 py-2.5 font-semibold text-accent-ink">Paare entdecken</a>
        </div>
      ) : (
        <ul className="space-y-3">
          {paare.map((r, i) => (
            <li key={`${r.a}|${r.b}`}><PartnerCard r={r} rang={i + 1} titel={`${engine.bySlug.get(r.a)!.name} & ${engine.bySlug.get(r.b)!.name}`} /></li>
          ))}
        </ul>
      )}
      {versteckt.liste.length > 0 && (
        <section className="rounded-3xl border border-line bg-surface p-5">
          <h2 className="font-bold">Ausgeblendete Zutaten</h2>
          <p className="mt-1 text-sm text-ink-2">Erscheinen nicht in Partnerlisten und Vorschlägen. Antippen zum Wiederherstellen.</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {versteckt.liste.filter((s) => engine.bySlug.has(s)).map((s) => (
              <li key={s}>
                <button type="button" onClick={() => versteckt.umschalten(s)} className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5 text-sm font-semibold hover:bg-surface-3" aria-label={`${engine.bySlug.get(s)!.name} wieder anzeigen`}>
                  {engine.bySlug.get(s)!.name} <IconX width={14} height={14} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

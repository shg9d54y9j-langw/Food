import { IconHeart, IconX } from '../components/Icons'
import { PartnerCard } from '../components/PartnerCard'
import { href } from '../lib/router'
import { useAusgeblendet, useBewertungen, useKombis, useMerkliste } from '../lib/store'
import { kombi } from '../lib/kombi'
import { ScoreRing } from '../components/ScoreRing'
import { href as hrefK } from '../lib/router'
import { useEngine } from '../lib/useEngine'

export function MerklistePage() {
  const engine = useEngine()
  const { liste } = useMerkliste()
  const versteckt = useAusgeblendet()
  const kombis = useKombis()
  const bew = useBewertungen()
  const gueltig = (z: string[]) => z.every((s) => engine.bySlug.has(s))
  const kombiListe = kombis.liste.filter(gueltig).map((z) => ({ z, k: kombi(engine, z) }))
  const bewertet = Object.entries(bew.map)
    .map(([k, v]) => ({ ab: k.split('|'), v }))
    .filter(({ ab }) => gueltig(ab))
    .map(({ ab, v }) => ({ r: engine.pair(ab[0], ab[1]), v }))
  const mittel = (v: 1 | -1) => {
    const l = bewertet.filter((x) => x.v === v)
    return l.length ? Math.round(l.reduce((s, x) => s + x.r.score, 0) / l.length) : null
  }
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
      {paare.length === 0 && kombiListe.length === 0 ? (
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
      {kombiListe.length > 0 && (
        <section className="rounded-3xl border border-line bg-surface p-5">
          <h2 className="font-bold">Gemerkte Kombinationen</h2>
          <ul className="mt-3 space-y-2">
            {kombiListe.map(({ z, k }) => (
              <li key={z.join()} className="flex items-center gap-2">
                <a href={hrefK({ name: 'vergleich', z })} className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl bg-surface-2 px-4 py-3 hover:bg-accent-soft">
                  <ScoreRing score={k.score} size={44} />
                  <span className="min-w-0 font-semibold">{z.map((s) => engine.bySlug.get(s)!.name).join(' + ')}</span>
                </a>
                <button type="button" onClick={() => kombis.umschalten(z)} className="rounded-full p-2.5 text-ink-3 hover:bg-surface-2" aria-label="Kombination entfernen">
                  <IconX width={18} height={18} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {bewertet.length > 0 && (
        <section className="rounded-3xl border border-line bg-surface p-5">
          <h2 className="font-bold">Deine Bewertungen</h2>
          <p className="mt-1 text-sm text-ink-2">
            Deine eigene Erfahrung – nur in diesem Browser gespeichert und <b>nicht</b> Teil des Scores. So siehst du, ob die App deinen Geschmack trifft.
          </p>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-2xl bg-ok-soft p-3">
              <dt className="text-ok">Hat geschmeckt</dt>
              <dd className="text-lg font-bold text-ink">{bewertet.filter((x) => x.v === 1).length} {bewertet.filter((x) => x.v === 1).length === 1 ? 'Paar' : 'Paare'}{mittel(1) != null && <span className="block text-sm font-normal text-ink-2">mittlerer Score {mittel(1)}</span>}</dd>
            </div>
            <div className="rounded-2xl bg-hyp-soft p-3">
              <dt className="text-hyp">Nicht meins</dt>
              <dd className="text-lg font-bold text-ink">{bewertet.filter((x) => x.v === -1).length} {bewertet.filter((x) => x.v === -1).length === 1 ? 'Paar' : 'Paare'}{mittel(-1) != null && <span className="block text-sm font-normal text-ink-2">mittlerer Score {mittel(-1)}</span>}</dd>
            </div>
          </dl>
          {mittel(1) != null && mittel(-1) != null && (
            <p className="mt-3 text-sm text-ink-2">
              {mittel(1)! > mittel(-1)! + 5
                ? 'Paare, die dir geschmeckt haben, hatten im Mittel einen höheren Score – die App liegt bei dir bisher richtig.'
                : 'Bei dir trennt der Score bisher kaum zwischen Treffern und Nieten – dein Geschmack weicht hier vom Durchschnitt der Daten ab.'}
              {bewertet.length < 10 && ' (Noch wenige Bewertungen, also mit Vorsicht.)'}
            </p>
          )}
          <ul className="mt-4 flex flex-wrap gap-2">
            {bewertet.map(({ r, v }) => (
              <li key={r.a + r.b}>
                <a href={hrefK({ name: 'paar', a: r.a, b: r.b })} className={`inline-block rounded-full px-3 py-1.5 text-sm font-semibold ${v === 1 ? 'bg-ok-soft text-ok' : 'bg-hyp-soft text-hyp'}`}>
                  {engine.bySlug.get(r.a)!.name} & {engine.bySlug.get(r.b)!.name} · {r.score}
                </a>
              </li>
            ))}
          </ul>
        </section>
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

import { useMemo } from 'react'
import { IconDice, IconScale, IconSearch, IconSparkle } from '../components/Icons'
import { HypotheseInfo } from '../components/InfoBox'
import { SearchBox } from '../components/SearchBox'
import { zahl } from '../lib/format'
import { href, navigate } from '../lib/router'
import { useIntro, useZuletzt } from '../lib/store'
import { ScoreRing } from '../components/ScoreRing'
import { EvidenzBadge, UeberraschungBadge } from '../components/Badges'
import { useEngine } from '../lib/useEngine'

const BEISPIELE = ['tomate', 'erdbeere', 'kaffee', 'kakao', 'lachs', 'parmesan', 'apfel', 'ingwer']
const KATEGORIE_EMOJI: Record<string, string> = {
  Gemüse: '🥕', Obst: '🍑', Beeren: '🍓', Zitrus: '🍋', Kräuter: '🌿', Gewürze: '🌶️', Käse: '🧀', Milchprodukte: '🥛',
  Fisch: '🐟', Meeresfrüchte: '🦐', Fleisch: '🍗', Getreide: '🌾', 'Nüsse & Samen': '🌰', Hülsenfrüchte: '🫘', Pilze: '🍄',
  Getränke: '☕', Sonstiges: '🫙',
}

export function HomePage() {
  const engine = useEngine()
  const { liste: zuletzt, merken } = useZuletzt()
  const intro = useIntro()
  const geh = (slug: string) => {
    merken(slug)
    navigate({ name: 'zutat', slug, modus: 'beste' })
  }
  const beispiele = BEISPIELE.filter((s) => engine.bySlug.has(s))
  const kategorien = useMemo(() => {
    const m = new Map<string, string[]>()
    for (const i of engine.data.ingredients) m.set(i.kategorie, [...(m.get(i.kategorie) ?? []), i.slug])
    return [...m.entries()].sort((a, b) => b[1].length - a[1].length)
  }, [engine])
  const zufall = () => {
    const pool = engine.data.ingredients.filter((i) => i.aroma_verfuegbar)
    geh(pool[Math.floor(Math.random() * pool.length)].slug)
  }
  const m = engine.data.meta

  return (
    <div className="space-y-14">
      <section className="pt-4 text-center sm:pt-12">
        <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">
          <IconSparkle width={14} height={14} /> {zahl(m.anzahl_zutaten)} Zutaten · {zahl(m.anzahl_aromastoffe)} Aromastoffe · 56 498 Rezepte
        </p>
        <h1 className="mx-auto max-w-2xl text-4xl leading-tight font-extrabold tracking-tight text-balance sm:text-5xl">Was passt zu deiner Zutat?</h1>
        <p className="mx-auto mt-3 max-w-xl text-lg text-ink-2 text-pretty">
          Gib ein Lebensmittel ein und entdecke Partner – vom Klassiker bis zur überraschenden Kombination, jeweils mit nachvollziehbarer Begründung.
        </p>
        <div className="mx-auto mt-8 max-w-2xl text-left">
          <SearchBox
            size="lg"
            label="Zutat suchen"
            placeholder="z. B. Erdbeere, Kaffee, Lachs …"
            onSelect={geh}
            vorschlaege={zuletzt}
            vorschlagTitel="Zuletzt gesucht"
          />
        </div>
        <div className="mx-auto mt-5 flex max-w-2xl flex-wrap justify-center gap-2" aria-label="Beispiele">
          {beispiele.map((s) => (
            <button key={s} type="button" onClick={() => geh(s)} className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold transition hover:border-accent hover:text-accent">
              {engine.bySlug.get(s)!.name}
            </button>
          ))}
          <a href={href({ name: 'vorhanden', z: [] })} className="rounded-full border border-dashed border-ink-3 px-4 py-2 text-sm font-semibold text-ink-2 transition hover:border-accent hover:text-accent">
            Was habe ich da?
          </a>
          <button type="button" onClick={zufall} className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-bg transition hover:opacity-90">
            <IconDice width={16} height={16} /> Zufällig
          </button>
        </div>
      </section>

      {!intro.gesehen && (
        <section aria-labelledby="intro-titel" className="fade-in rounded-[2rem] border border-line bg-surface p-5 shadow-soft sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <h2 id="intro-titel" className="text-xl font-bold">Kurz erklärt: So liest du die Ergebnisse</h2>
            <button type="button" onClick={intro.fertig} className="shrink-0 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-ink">Verstanden</button>
          </div>
          <ul className="mt-5 grid gap-5 sm:grid-cols-3">
            <li className="flex gap-3">
              <ScoreRing score={82} size={52} label={false} />
              <p className="text-sm text-ink-2"><b className="text-ink">Score 0–100:</b> Aroma, Geschmack, Textur und Rezepte zusammen. Antippen zeigt, woraus er sich ergibt.</p>
            </li>
            <li className="space-y-2">
              <div className="flex flex-wrap gap-1.5"><EvidenzBadge label="Kulinarisch etabliert" kurz /><EvidenzBadge label="Molekular belegt" kurz /><EvidenzBadge label="Hypothese" kurz /></div>
              <p className="text-sm text-ink-2"><b className="text-ink">Labels</b> sagen, worauf der Score beruht: häufig in Rezepten, viele gemeinsame Aromastoffe – oder ein Vorschlag.</p>
            </li>
            <li className="space-y-2">
              <UeberraschungBadge />
              <p className="text-sm text-ink-2"><b className="text-ink">Überraschend:</b> ähnliche Aromen, aber in Rezepten selten zusammen – zum Ausprobieren.</p>
            </li>
          </ul>
        </section>
      )}

      <section aria-labelledby="so-gehts" className="grid gap-4 sm:grid-cols-3">
        <h2 id="so-gehts" className="sr-only">So funktioniert’s</h2>
        {[
          { icon: IconSearch, t: '1. Zutat wählen', d: 'Tippfehler und Synonyme wie „Paradeiser“ werden erkannt.' },
          { icon: IconSparkle, t: '2. Partner entdecken', d: 'Score 0–100 aus Aroma, Geschmack, Textur und Rezepten – oder überraschende Paare.' },
          { icon: IconScale, t: '3. Verstehen & kombinieren', d: 'Aromastoffe, Duftradar und Tipps je Paar – oder bis zu fünf Zutaten zu einem Teller kombinieren.' },
        ].map(({ icon: Icon, t, d }) => (
          <div key={t} className="rounded-3xl bg-surface-2 p-5">
            <span className="mb-3 inline-flex rounded-2xl bg-surface p-2.5 text-accent shadow-soft"><Icon /></span>
            <h3 className="font-bold">{t}</h3>
            <p className="mt-1 text-sm text-ink-2">{d}</p>
          </div>
        ))}
      </section>

      <section aria-labelledby="stoebern">
        <div className="mb-4 flex items-end justify-between gap-4">
          <h2 id="stoebern" className="text-2xl font-bold tracking-tight">Nach Kategorie stöbern</h2>
          <a href={href({ name: 'vergleich', z: [] })} className="hidden text-sm font-semibold text-accent sm:inline">Zutaten kombinieren →</a>
        </div>
        <div className="space-y-3">
          {kategorien.map(([k, slugs]) => (
            <details key={k} className="group rounded-3xl border border-line bg-surface">
              <summary className="flex cursor-pointer list-none items-center gap-3 rounded-3xl px-5 py-4 font-semibold [&::-webkit-details-marker]:hidden">
                <span aria-hidden className="text-xl">{KATEGORIE_EMOJI[k] ?? '•'}</span>
                <span className="flex-1">{k}</span>
                <span className="text-sm font-normal text-ink-3">{slugs.length}</span>
                <span aria-hidden className="text-ink-3 transition group-open:rotate-90">›</span>
              </summary>
              <div className="flex flex-wrap gap-2 px-5 pb-5">
                {slugs
                  .map((s) => engine.bySlug.get(s)!)
                  .sort((a, b) => a.name.localeCompare(b.name, 'de'))
                  .map((i) => (
                    <a key={i.slug} href={href({ name: 'zutat', slug: i.slug, modus: 'beste' })} onClick={() => merken(i.slug)} className="rounded-full bg-surface-2 px-3 py-1.5 text-sm hover:bg-accent-soft hover:text-accent">
                      {i.name}
                    </a>
                  ))}
              </div>
            </details>
          ))}
        </div>
      </section>

      <HypotheseInfo />
    </div>
  )
}

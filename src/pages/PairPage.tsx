import { useMemo, useState, type ReactNode } from 'react'
import { EvidenzBadge, UeberraschungBadge } from '../components/Badges'
import { Breakdown } from '../components/Breakdown'
import { IconBack, IconHeart, IconInfo, IconPlus, IconShare, IconSparkle } from '../components/Icons'
import { HypotheseInfo } from '../components/InfoBox'
import { AromaVenn } from '../components/AromaVenn'
import { CharakterKarte } from '../components/CharakterKarte'
import { DuftBruecke } from '../components/DuftBruecke'
import { ScoreRing } from '../components/ScoreRing'
import { SharedCompounds } from '../components/SharedCompounds'
import { TasteCompare } from '../components/TasteCompare'
import { LABEL_INFO, REGION_NAME, zahl } from '../lib/format'
import { href } from '../lib/router'
import { KombiPage } from './KombiPage'
import { belastbarkeit, zusammenfassung } from '../lib/insight'
import { useBewertungen, useMerkliste } from '../lib/store'
import { tipps } from '../lib/tips'
import { pairKey } from '../lib/types'
import { useEngine } from '../lib/useEngine'

export function PairPage({ a, b }: { a: string; b: string }) {
  const engine = useEngine()
  if (!engine.bySlug.has(a) || !engine.bySlug.has(b) || a === b)
    return (
      <div className="space-y-4">
        <p role="status" className="rounded-2xl border border-dashed border-line px-4 py-3 text-sm text-ink-2">Dieses Paar gibt es in unseren Daten nicht – bitte Zutaten auswählen.</p>
        <KombiPage z={[a, b].filter((s, i, l) => engine.bySlug.has(s) && l.indexOf(s) === i)} />
      </div>
    )
  return (
    <div className="space-y-6">
      <a href={href({ name: 'zutat', slug: a, modus: 'beste' })} className="inline-flex items-center gap-1.5 rounded-full py-1 pr-3 text-sm font-semibold text-ink-2 hover:text-ink">
        <IconBack width={18} height={18} /> Alle Partner von {engine.bySlug.get(a)!.name}
      </a>
      <PairView a={a} b={b} />
    </div>
  )
}

export function PairView({ a, b }: { a: string; b: string }) {
  const engine = useEngine()
  const { hat, umschalten } = useMerkliste()
  const [kopiert, setKopiert] = useState(false)
  const r = engine.pair(a, b)
  const ia = engine.bySlug.get(a)!
  const ib = engine.bySlug.get(b)!
  const pa = engine.profile.get(a)
  const pb = engine.profile.get(b)
  const gemerkt = hat(a, b)
  const tp = tipps(r, ia, ib, pa, pb)
  const bel = belastbarkeit(r)
  const bewertung = useBewertungen()
  const meine = bewertung.von(a, b)

  const regionen = useMemo(() => {
    const pr = engine.data.recipes.paar_region[pairKey(a, b)] ?? {}
    return Object.entries(pr)
      .map(([reg, n]) => ({ reg, n, anteil: n / (engine.data.recipes.regionen[reg] || 1) }))
      .filter((x) => x.n > 0)
      .sort((x, y) => y.anteil - x.anteil)
  }, [engine, a, b])

  const dritte = useMemo(() => {
    return engine.data.ingredients
      .filter((c) => c.slug !== a && c.slug !== b)
      .map((c) => {
        const x = engine.pair(a, c.slug).score
        const y = engine.pair(b, c.slug).score
        return { slug: c.slug, wert: Math.min(x, y), x, y }
      })
      .sort((p, q) => q.wert - p.wert)
      .slice(0, 6)
  }, [engine, a, b])

  const teilen = async () => {
    const url = window.location.href.split('#')[0] + href({ name: 'paar', a, b })
    const text = `${ia.name} & ${ib.name}: ${r.score}/100`
    try {
      if (navigator.share) await navigator.share({ title: text, url })
      else {
        await navigator.clipboard.writeText(url)
        setKopiert(true)
        setTimeout(() => setKopiert(false), 2000)
      }
    } catch {
      /* abgebrochen */
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[2rem] border border-line bg-surface p-6 shadow-soft sm:p-8" aria-labelledby="paar-titel">
        <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
          <ScoreRing score={r.score} size={128} />
          <div className="min-w-0 flex-1">
            <h1 id="paar-titel" className="text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">
              <a href={href({ name: 'zutat', slug: a, modus: 'beste' })} className="hover:text-accent">{ia.name}</a>
              <span className="mx-2 text-ink-3">&</span>
              <a href={href({ name: 'zutat', slug: b, modus: 'beste' })} className="hover:text-accent">{ib.name}</a>
            </h1>
            <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
              {r.abzeichen.map((l) => <EvidenzBadge key={l} label={l} />)}
              {r.ueberraschung && <UeberraschungBadge />}
            </div>
            <p className="mt-3 text-pretty text-ink">{zusammenfassung(engine, r)}</p>
            <p className="mt-2 text-sm text-ink-2">{LABEL_INFO[r.label].text}</p>
            <p className="mt-2 text-xs text-ink-3">
              Datenlage: <b className="text-ink-2">{bel.stufe === 'hoch' ? 'gut belegt' : bel.stufe === 'mittel' ? 'teilweise belegt' : 'wenig belastbar'}</b>
              {bel.gruende.length > 0 && ` – ${bel.gruende.join(', ')}`}
            </p>
          </div>
        </div>
        <div className="mt-6">
          <CharakterKarte r={r} />
        </div>
        <div className="mt-5 flex flex-wrap justify-center gap-2 sm:justify-start">
          <button type="button" onClick={() => umschalten(a, b)} aria-pressed={gemerkt} className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold ${gemerkt ? 'bg-accent text-accent-ink' : 'bg-accent-soft text-accent'}`}>
            <IconHeart filled={gemerkt} width={18} height={18} /> {gemerkt ? 'Gemerkt' : 'Merken'}
          </button>
          <button type="button" onClick={teilen} className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2.5 text-sm font-semibold hover:bg-surface-2">
            <IconShare width={18} height={18} /> {kopiert ? 'Link kopiert' : 'Teilen'}
          </button>
          <span className="inline-flex items-center gap-1 rounded-full border border-line p-1" role="group" aria-label="Eigene Bewertung (nur in diesem Browser)">
            <span className="px-2 text-xs text-ink-3">Probiert?</span>
            <button type="button" onClick={() => bewertung.setze(a, b, 1)} aria-pressed={meine === 1} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${meine === 1 ? 'bg-ok-soft text-ok' : 'hover:bg-surface-2'}`}>
              Schmeckt
            </button>
            <button type="button" onClick={() => bewertung.setze(a, b, -1)} aria-pressed={meine === -1} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${meine === -1 ? 'bg-hyp-soft text-hyp' : 'hover:bg-surface-2'}`}>
              Nicht meins
            </button>
          </span>
          <a href={href({ name: 'vergleich', z: [a, b] })} className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2.5 text-sm font-semibold hover:bg-surface-2">
            <IconPlus width={18} height={18} /> Weitere Zutat kombinieren
          </a>
        </div>
      </section>

      <Abschnitt titel="Woraus sich der Score zusammensetzt" untertitel="Gewichtete Summe aus vier Teilen. Gestreifte Balken: keine Daten, neutral mit 50 angesetzt.">
        <Breakdown r={r} />
      </Abschnitt>

      <div className="grid gap-6 lg:grid-cols-2">
        <Abschnitt titel="Was die beiden verbindet" untertitel="Duftfamilien im Vergleich – die kräftige Mitte ist die gemeinsame Duft-Brücke.">
          {pa && pb ? (
            <DuftBruecke a={{ name: ia.name, profil: pa }} b={{ name: ib.name, profil: pb }} />
          ) : (
            <Luecke>Für {!pa ? ia.name : ib.name} fehlen spezifische Aromadaten in FlavorDB.</Luecke>
          )}
        </Abschnitt>
        <Abschnitt titel="Gemeinsame Aromastoffe" untertitel={r.aroma ? 'Geruchsaktive Stoffe laut FlavorDB – antippen für Geruch und Details.' : undefined}>
          {r.aroma ? (
            <div className="space-y-5">
              <AromaVenn a={ia.name} b={ib.name} nA={engine.aromaAnzahl(a)} nB={engine.aromaAnzahl(b)} gemeinsam={r.aroma.geteilt.length} />
              <SharedCompounds geteilt={r.aroma.geteilt} literatur={[ia, ib].flatMap((i) => (i.aromastoffe_literatur ?? []).map((l) => ({ ...l, zutat: i.name })))} />
            </div>
          ) : (
            <Luecke>Ohne Aromadaten beider Zutaten lässt sich keine Überlappung berechnen.</Luecke>
          )}
        </Abschnitt>
      </div>

      {tp.length > 0 && (
        <Abschnitt titel="Tipps für Zubereitung & Textur" untertitel="Abgeleitet aus den Regeln des Modells – Ausgangspunkte zum Ausprobieren.">
          <ul className="grid gap-3 sm:grid-cols-2">
            {tp.map((t) => (
              <li key={t.titel} className={`rounded-2xl p-4 ${t.art === 'achtung' ? 'bg-hyp-soft' : 'bg-surface-2'}`}>
                <p className="flex items-center gap-2 font-semibold">
                  {t.art === 'achtung' ? <IconInfo width={18} height={18} className="text-hyp" /> : <IconSparkle width={18} height={18} className="text-accent" />}
                  {t.titel}
                </p>
                <p className="mt-1 text-sm text-ink-2">{t.text}</p>
              </li>
            ))}
          </ul>
        </Abschnitt>
      )}

      <Abschnitt titel="Wie sie zusammen schmecken" untertitel="Grundgeschmack und Mundgefühl beider Zutaten nebeneinander.">
        <TasteCompare a={ia} b={ib} />
      </Abschnitt>

      <Abschnitt
        titel="Wo man sie zusammen isst"
        untertitel={
          r.kulinarisch
            ? `${zahl(r.kulinarisch.gemeinsam)} gemeinsame Rezepte – bei zufälliger Kombination wären ${zahl(Math.round(r.kulinarisch.erwartet))} zu erwarten.`
            : undefined
        }
      >
        {!r.kulinarisch ? (
          <Luecke>Mindestens eine der Zutaten kommt in den Rezeptdaten von Ahn et al. nicht vor.</Luecke>
        ) : regionen.length === 0 ? (
          <p className="text-sm text-ink-2">Zu wenige gemeinsame Rezepte für eine Aufteilung nach Regionen (erst ab 5 Rezepten).</p>
        ) : (
          <ul className="space-y-2.5">
            {regionen.map(({ reg, n, anteil }) => (
              <li key={reg} className="grid grid-cols-[7.5rem_1fr_auto] items-center gap-3 text-sm">
                <span>{REGION_NAME[reg] ?? reg}</span>
                <span className="h-2.5 rounded-full bg-surface-3" aria-hidden>
                  <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.max(3, (anteil / regionen[0].anteil) * 100)}%` }} />
                </span>
                <span className="text-ink-2 tabular-nums">{zahl(n)} <span className="sr-only">Rezepte, </span><span className="text-ink-3">({(anteil * 100).toLocaleString('de-DE', { maximumFractionDigits: 1 })} %)</span></span>
              </li>
            ))}
            <li className="pt-1 text-xs text-ink-3">Anteil an allen Rezepten der Region; Regionen mit vielen Rezepten (v. a. Nordamerika) dominieren die Absolutzahlen.</li>
          </ul>
        )}
      </Abschnitt>

      <Abschnitt titel="Dritte Zutat gesucht?" untertitel="Zutaten, die zu beiden gut passen (der schwächere Score zählt). Antippen, um eine Kombination aus drei Zutaten zu prüfen.">
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {dritte.map((d) => (
            <li key={d.slug}>
              <a
                href={href({ name: 'vergleich', z: [a, b, d.slug] })}
                className="flex items-center justify-between gap-3 rounded-2xl bg-surface-2 px-4 py-3 hover:bg-accent-soft"
                aria-label={`${engine.bySlug.get(d.slug)!.name} hinzufügen: passt ${d.x} zu ${ia.name} und ${d.y} zu ${ib.name}`}
              >
                <span className="font-semibold">{engine.bySlug.get(d.slug)!.name}</span>
                <span className="flex items-center gap-2 text-xs text-ink-2 tabular-nums">
                  {d.x} · {d.y}
                  <IconPlus width={16} height={16} className="text-accent" />
                </span>
              </a>
            </li>
          ))}
        </ul>
      </Abschnitt>

      <Abschnitt titel="Quellen">
        <ul className="space-y-1.5 text-sm text-ink-2">
          <li>Aromastoffe & Geruchsbeschreibungen: FlavorDB (Garg et al. 2018), CC BY-NC-SA 3.0 – {[ia, ib].map((i) => (i.flavordb ? `„${i.flavordb.name}“` : `kein Eintrag für ${i.name}`)).join(', ')}.</li>
          {[ia, ib].filter((i) => i.foodb && (i.aromastoffe_foodb?.length ?? 0) > 0).map((i) => (
            <li key={`foodb-${i.slug}`}>Ergänzt aus FooDB (foodb.ca, nichtkommerzielle Nutzung): {i.aromastoffe_foodb!.length} Aromastoffe für {i.name} aus „{i.foodb!.name}“ ({i.foodb!.id}).</li>
          ))}
          {[ia, ib].flatMap((i) => (i.aromastoffe_literatur ?? []).map((l) => (
            <li key={i.slug + l.cid}>Ergänzt ({l.stoff} in {i.name}): {l.quelle}, <a className="underline" href={`https://doi.org/${l.doi}`} target="_blank" rel="noreferrer">doi:{l.doi}</a></li>
          )))}
          <li>Rezepte: Ahn et al. (2011), Sci. Rep. 1:196 – 56 498 Rezepte aus 11 Regionen.</li>
          {[ia, ib].map((i) => i.fdc && <li key={i.slug}>Nährwerte {i.name}: USDA FoodData Central, SR Legacy #{i.fdc.fdc_id} „{i.fdc.beschreibung}“ (CC0).</li>)}
          <li>Sauer, bitter, umami und Textur: kuratierte Einschätzung (0–3). <a href={href({ name: 'methodik' })} className="font-semibold text-accent">Methodik ansehen</a></li>
        </ul>
      </Abschnitt>

      <HypotheseInfo />
    </div>
  )
}

function Abschnitt({ titel, untertitel, children }: { titel: string; untertitel?: string; children: ReactNode }) {
  return (
    <section className="rounded-[2rem] border border-line bg-surface p-5 sm:p-7">
      <h2 className="text-xl font-bold tracking-tight">{titel}</h2>
      {untertitel && <p className="mt-1 text-sm text-ink-2">{untertitel}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

function Luecke({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-line px-4 py-3 text-sm text-ink-2">Datenlücke: {children}</p>
}

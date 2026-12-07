import { useMemo, useState, type ReactNode } from 'react'
import { EvidenzBadge, UeberraschungBadge } from '../components/Badges'
import { Breakdown } from '../components/Breakdown'
import { IconBack, IconHeart, IconInfo, IconShare, IconSparkle, IconSwap, IconX } from '../components/Icons'
import { HypotheseInfo } from '../components/InfoBox'
import { RadarChart } from '../components/RadarChart'
import { ScoreRing } from '../components/ScoreRing'
import { SearchBox } from '../components/SearchBox'
import { SharedCompounds } from '../components/SharedCompounds'
import { TasteCompare } from '../components/TasteCompare'
import { LABEL_INFO, REGION_NAME, zahl } from '../lib/format'
import { href, navigate } from '../lib/router'
import { useMerkliste } from '../lib/store'
import { tipps } from '../lib/tips'
import { pairKey } from '../lib/types'
import { useEngine } from '../lib/useEngine'

export function PairPage({ a, b }: { a: string; b: string }) {
  const engine = useEngine()
  if (!engine.bySlug.has(a) || !engine.bySlug.has(b) || a === b)
    return (
      <div className="space-y-4">
        <p role="status" className="rounded-2xl border border-dashed border-line px-4 py-3 text-sm text-ink-2">Dieses Paar gibt es in unseren Daten nicht – bitte zwei Zutaten auswählen.</p>
        <ComparePage a={engine.bySlug.has(a) ? a : undefined} b={engine.bySlug.has(b) && b !== a ? b : undefined} />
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

/** Direktvergleich: zwei Zutaten frei wählen. */
export function ComparePage({ a, b }: { a?: string; b?: string }) {
  const engine = useEngine()
  const va = a && engine.bySlug.has(a) ? a : undefined
  const vb = b && engine.bySlug.has(b) && b !== va ? b : undefined
  const setze = (na?: string, nb?: string) => navigate({ name: 'vergleich', a: na ?? nb, b: na ? nb : undefined })
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Zwei Zutaten vergleichen</h1>
        <p className="mt-1 text-ink-2">Wähle zwei Lebensmittel – wir zeigen, was sie verbindet und wie gut sie zusammenpassen.</p>
      </header>
      <div className="grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
        <Picker slug={va} serie="a" onPick={(s) => setze(s, vb)} onClear={() => setze(undefined, vb)} exclude={vb} />
        <button
          type="button"
          onClick={() => va && vb && setze(vb, va)}
          disabled={!va || !vb}
          className="mx-auto rounded-full border border-line bg-surface p-3 text-ink-2 hover:bg-surface-2 disabled:opacity-40"
          aria-label="Zutaten tauschen"
        >
          <IconSwap className="rotate-90 sm:rotate-0" />
        </button>
        <Picker slug={vb} serie="b" onPick={(s) => setze(va, s)} onClear={() => setze(va, undefined)} exclude={va} />
      </div>
      {va && vb ? (
        <PairView a={va} b={vb} />
      ) : (
        <div className="rounded-3xl border border-dashed border-line p-8 text-center text-ink-2">
          {va ? 'Jetzt eine zweite Zutat wählen.' : 'Beispiele: '}
          {!va && (
            <span className="inline-flex flex-wrap justify-center gap-2">
              {[['erdbeere', 'basilikum'], ['kakao', 'schwarzer_pfeffer'], ['kaffee', 'orange']]
                .filter(([x, y]) => engine.bySlug.has(x) && engine.bySlug.has(y))
                .map(([x, y]) => (
                  <a key={x + y} href={href({ name: 'vergleich', a: x, b: y })} className="rounded-full bg-surface-2 px-3 py-1 font-semibold text-ink hover:text-accent">
                    {engine.bySlug.get(x)!.name} & {engine.bySlug.get(y)!.name}
                  </a>
                ))}
            </span>
          )}
        </div>
      )}
    </div>
  )
}

function Picker({ slug, serie, onPick, onClear, exclude }: { slug?: string; serie: 'a' | 'b'; onPick: (s: string) => void; onClear: () => void; exclude?: string }) {
  const engine = useEngine()
  const label = serie === 'a' ? 'Erste Zutat' : 'Zweite Zutat'
  if (!slug) return <SearchBox label={label} placeholder={`${label} …`} onSelect={onPick} exclude={exclude ? [exclude] : []} />
  const z = engine.bySlug.get(slug)!
  return (
    <div className="flex h-12 items-center gap-3 rounded-full border border-line bg-surface px-4 shadow-soft">
      <span className={`h-2.5 w-6 shrink-0 rounded-full ${serie === 'a' ? 'bg-series-a' : 'border-2 border-dashed border-series-b'}`} aria-hidden />
      <span className="flex-1 truncate font-semibold">{z.name}</span>
      <button type="button" onClick={onClear} className="rounded-full p-1.5 text-ink-3 hover:bg-surface-2" aria-label={`${label} ${z.name} ändern`}>
        <IconX width={18} height={18} />
      </button>
    </div>
  )
}

function PairView({ a, b }: { a: string; b: string }) {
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
            <p className="mt-3 text-sm text-ink-2">{LABEL_INFO[r.label].text}</p>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-2 sm:justify-start">
          <button type="button" onClick={() => umschalten(a, b)} aria-pressed={gemerkt} className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold ${gemerkt ? 'bg-accent text-accent-ink' : 'bg-accent-soft text-accent'}`}>
            <IconHeart filled={gemerkt} width={18} height={18} /> {gemerkt ? 'Gemerkt' : 'Merken'}
          </button>
          <button type="button" onClick={teilen} className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2.5 text-sm font-semibold hover:bg-surface-2">
            <IconShare width={18} height={18} /> {kopiert ? 'Link kopiert' : 'Teilen'}
          </button>
          <a href={href({ name: 'vergleich', a: b, b: a })} className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2.5 text-sm font-semibold hover:bg-surface-2">
            <IconSwap width={18} height={18} /> Im Vergleich öffnen
          </a>
        </div>
      </section>

      <Abschnitt titel="Woraus sich der Score zusammensetzt" untertitel="Gewichtete Summe aus vier Teilen. Gestreifte Balken: keine Daten, neutral mit 50 angesetzt.">
        <Breakdown r={r} />
      </Abschnitt>

      <div className="grid gap-6 lg:grid-cols-2">
        <Abschnitt titel="Duftprofil im Vergleich">
          {pa && pb ? (
            <RadarChart a={{ name: ia.name, profil: pa }} b={{ name: ib.name, profil: pb }} />
          ) : (
            <Luecke>Für {!pa ? ia.name : ib.name} fehlen spezifische Aromadaten in FlavorDB.</Luecke>
          )}
        </Abschnitt>
        <Abschnitt titel="Gemeinsame Aromastoffe" untertitel={r.aroma ? `${r.aroma.geteilt.length} geteilte geruchsaktive Stoffe laut FlavorDB` : undefined}>
          {r.aroma ? <SharedCompounds geteilt={r.aroma.geteilt} /> : <Luecke>Ohne Aromadaten beider Zutaten lässt sich keine Überlappung berechnen.</Luecke>}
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

      <Abschnitt titel="Geschmack & Textur">
        <TasteCompare a={ia} b={ib} />
      </Abschnitt>

      <Abschnitt
        titel="In welchen Küchen?"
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

      <Abschnitt titel="Dritte Zutat gesucht?" untertitel="Zutaten, die zu beiden gut passen (der schwächere der beiden Scores zählt).">
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {dritte.map((d) => (
            <li key={d.slug}>
              <a href={href({ name: 'zutat', slug: d.slug, modus: 'beste' })} className="flex items-center justify-between gap-3 rounded-2xl bg-surface-2 px-4 py-3 hover:bg-accent-soft">
                <span className="font-semibold">{engine.bySlug.get(d.slug)!.name}</span>
                <span className="text-xs text-ink-2 tabular-nums" title={`${ia.name}: ${d.x}, ${ib.name}: ${d.y}`}>{d.x} · {d.y}</span>
              </a>
            </li>
          ))}
        </ul>
      </Abschnitt>

      <Abschnitt titel="Quellen">
        <ul className="space-y-1.5 text-sm text-ink-2">
          <li>Aromastoffe & Geruchsbeschreibungen: FlavorDB (Garg et al. 2018), CC BY-NC-SA 3.0 – Einträge „{ia.flavordb.name}“ und „{ib.flavordb.name}“.</li>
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

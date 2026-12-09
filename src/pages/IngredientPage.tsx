import { useMemo, useState } from 'react'
import { IconBack } from '../components/Icons'
import { AromaRad } from '../components/AromaRad'
import { HypotheseInfo } from '../components/InfoBox'
import { PairingBlume } from '../components/PairingBlume'
import { PartnerCard } from '../components/PartnerCard'
import { SearchBox } from '../components/SearchBox'
import { REGION_NAME } from '../lib/format'
import { href, MODI, navigate, type Modus } from '../lib/router'
import { charakter, FAMILIE_SKIZZE, HARMONIE_AB, KONTRAST_AB, kategorieSkizze } from '../lib/sensorik'
import { Skizze } from '../components/Skizze'
import type { EvidenzLabel } from '../lib/scoring'
import { useAusgeblendet, useZuletzt } from '../lib/store'
import { useEngine } from '../lib/useEngine'
import { FAMILIEN, type Familie } from '../lib/types'

const SCHRITT = 12

const MODUS_NAME: Record<Modus, string> = { beste: 'Beste', harmonie: 'Harmonisch', kontrast: 'Kontrast', ueberraschend: 'Überraschend' }
/** Ab diesem Score kommt ein Partner für Harmonie/Kontrast in Frage – darunter überwiegen Schwächen */
const MIN_SCORE_TYP = 50

export function IngredientPage({ slug, modus }: { slug: string; modus: Modus }) {
  const engine = useEngine()
  const { merken } = useZuletzt()
  const versteckt = useAusgeblendet()
  const z = engine.bySlug.get(slug)
  const [kategorie, setKategorie] = useState<string | null>(null)
  const [evidenz, setEvidenz] = useState<EvidenzLabel | null>(null)
  const [region, setRegion] = useState('')
  const [nurKueche, setNurKueche] = useState(false)
  const [duft, setDuft] = useState<Familie | null>(null)
  const [anzahl, setAnzahl] = useState(SCHRITT)
  const ueber = modus === 'ueberraschend'
  const profil = engine.profile.get(slug)

  const beste = useMemo(() => (z ? engine.partners(slug, { region: region || undefined }) : []), [engine, slug, region, z])
  const alle = useMemo(() => {
    if (!z) return []
    if (ueber) return engine.partners(slug, { ueberraschung: true, region: region || undefined })
    if (modus === 'harmonie')
      return beste.filter((r) => r.score >= MIN_SCORE_TYP && (r.aroma?.wert ?? 0) >= HARMONIE_AB).sort((x, y) => (y.aroma?.wert ?? 0) - (x.aroma?.wert ?? 0) || y.score - x.score)
    if (modus === 'kontrast')
      return beste
        .map((r) => ({ r, k: charakter(r).kontrast }))
        .filter((x) => x.r.score >= MIN_SCORE_TYP && x.k >= KONTRAST_AB)
        .sort((x, y) => y.k - x.k || y.r.score - x.r.score)
        .map((x) => x.r)
    return beste
  }, [engine, slug, ueber, modus, region, z, beste])
  // Duftnote: die Familie gehört zu den drei stärksten im Profil des Partners
  const top3 = (s: string) => {
    const p = engine.profile.get(s)
    return p ? FAMILIEN.filter((f) => p[f] > 0).sort((x, y) => p[y] - p[x]).slice(0, 3) : []
  }
  const gefiltert = alle.filter((r) => !versteckt.liste.includes(r.b) && (!duft || top3(r.b).includes(duft)) && (!region || !nurKueche || (r.kulinarisch?.gemeinsam ?? 0) >= 3) && (!kategorie || engine.bySlug.get(r.b)!.kategorie === kategorie) && (!evidenz || r.abzeichen.includes(evidenz)))
  const kategorien = useMemo(() => [...new Set(alle.map((r) => engine.bySlug.get(r.b)!.kategorie))].sort((a, b) => a.localeCompare(b, 'de')), [alle, engine])

  if (!z)
    return (
      <div className="py-10 text-center">
        <p className="text-lg font-semibold">Diese Zutat kennen wir nicht.</p>
        <a href={href({ name: 'start' })} className="mt-4 inline-block font-semibold text-accent">Zur Suche</a>
      </div>
    )

  const hatRezepte = (engine.data.recipes.zutat[slug] ?? 0) > 0
  const rang = (i: number) => alle.indexOf(gefiltert[i]) + 1

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <a href={href({ name: 'start' })} className="rounded-full p-2 text-ink-2 hover:bg-surface-2" aria-label="Zurück zur Startseite"><IconBack /></a>
        <div className="flex-1">
          <SearchBox label="Andere Zutat suchen" placeholder="Andere Zutat …" onSelect={(s) => { merken(s); navigate({ name: 'zutat', slug: s, modus }) }} />
        </div>
      </div>

      <header>
        <p className="flex items-center gap-2 text-sm font-semibold text-ink-3"><Skizze name={kategorieSkizze(z.kategorie)} size={26} className="text-ink" />{z.kategorie}</p>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Was passt zu {z.name}?</h1>
        {z.synonyme.length > 0 && <p className="mt-1 text-sm text-ink-2">Auch: {z.synonyme.join(', ')}</p>}
        {(!z.aroma_verfuegbar || !hatRezepte) && (
          <p className="mt-3 rounded-2xl border border-dashed border-line px-4 py-2.5 text-sm text-ink-2">
            Datenlücke: {!z.aroma_verfuegbar && (z.flavordb || z.foodb ? `Für diese Zutat gibt es in ${z.foodb ? 'FlavorDB und FooDB' : 'FlavorDB'} zu wenige spezifische Aromastoffe` : 'Für diese Zutat gibt es keinen FlavorDB-Eintrag') + ' – der Aroma-Teil wird neutral angesetzt. '}
            {!hatRezepte && 'Sie kommt in den Rezeptdaten nicht vor – der Rezept-Teil wird neutral angesetzt.'}
          </p>
        )}
      </header>

      {(profil || beste.length > 0) && (
        <section className="grid gap-6 rounded-[2rem] border border-line bg-surface p-5 shadow-soft sm:p-7 md:grid-cols-2" aria-label="Überblick">
          {profil && (
            <div>
              <h2 className="text-lg font-bold">Wonach {z.name} duftet</h2>
              <p className="mb-4 text-sm text-ink-2">Aromarad: ein Blatt je Duftfamilie, gruppiert nach Duftwelten.</p>
              <AromaRad name={z.name} profil={profil} kompakt />
            </div>
          )}
          {beste.length > 0 && (
            <div>
              <h2 className="text-lg font-bold">Die besten Partner auf einen Blick</h2>
              <p className="mb-4 text-sm text-ink-2">Antippen für Details zum Paar.</p>
              <PairingBlume zentrum={slug} partner={beste.filter((r) => !versteckt.liste.includes(r.b))} />
            </div>
          )}
        </section>
      )}

      <div className="sticky top-16 z-10 -mx-4 space-y-3 bg-bg/90 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6">
        <nav aria-label="Ansicht" className="grid grid-cols-2 gap-1 rounded-3xl bg-surface-2 p-1 sm:inline-grid sm:grid-cols-4 sm:rounded-full">
          {MODI.map((m) => (
            <a
              key={m}
              aria-current={modus === m ? 'page' : undefined}
              href={href({ name: 'zutat', slug, modus: m })}
              className={`rounded-full px-4 py-2 text-center text-sm font-semibold whitespace-nowrap transition ${modus === m ? 'bg-surface text-ink shadow-soft' : 'text-ink-2'}`}
            >
              {MODUS_NAME[m]}
            </a>
          ))}
        </nav>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          <Chip an={!kategorie && !evidenz && !duft} onClick={() => { setKategorie(null); setEvidenz(null); setDuft(null); setAnzahl(SCHRITT) }}>Alle</Chip>
          {(['Kulinarisch etabliert', 'Molekular belegt'] as const).map((e) => (
            <Chip key={e} an={evidenz === e} onClick={() => { setEvidenz(evidenz === e ? null : e); setAnzahl(SCHRITT) }}>{e === 'Kulinarisch etabliert' ? '✓ Etabliert' : '⬡ Molekular'}</Chip>
          ))}
          <span className="mx-1 w-px shrink-0 bg-line" aria-hidden />
          {kategorien.map((k) => (
            <Chip key={k} an={kategorie === k} onClick={() => { setKategorie(kategorie === k ? null : k); setAnzahl(SCHRITT) }}>{k}</Chip>
          ))}
        </div>
        {z.aroma_verfuegbar && (
          <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" aria-label="Nach Duftnote filtern">
            <span className="shrink-0 text-xs font-semibold text-ink-3">Duftnote</span>
            {FAMILIEN.map((f) => (
              <Chip key={f} an={duft === f} onClick={() => { setDuft(duft === f ? null : f); setAnzahl(SCHRITT) }}><span className="inline-flex items-center gap-1.5"><Skizze name={FAMILIE_SKIZZE[f]} size={18} />{f}</span></Chip>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-2" aria-live="polite">
          {ueber
            ? `${gefiltert.length} überraschende Partner: viele gemeinsame Aromastoffe, aber selten zusammen in Rezepten.`
            : modus === 'harmonie'
              ? `${gefiltert.length} harmonische Partner: ähnliche Düfte, die sich verstärken (Score ab ${MIN_SCORE_TYP}).`
              : modus === 'kontrast'
                ? `${gefiltert.length} Kontrast-Partner: Gegensätze in Geschmack oder Textur, die sich ausgleichen (Score ab ${MIN_SCORE_TYP}).`
                : `${gefiltert.length} Partner, sortiert nach Score.`}
          {versteckt.liste.length > 0 && (
            <>
              {' '}
              <button type="button" onClick={versteckt.leeren} className="font-semibold text-accent underline underline-offset-2">
                {versteckt.liste.length} ausgeblendete wieder zeigen
              </button>
            </>
          )}
        </p>
        {hatRezepte && (
          <label className="flex items-center gap-2 text-sm">
            <span className="text-ink-2">Rezepte aus</span>
            <select value={region} onChange={(e) => setRegion(e.target.value)} className="rounded-full border border-line bg-surface px-3 py-1.5 font-semibold">
              <option value="">allen Regionen</option>
              {Object.keys(engine.data.recipes.regionen).map((r) => (
                <option key={r} value={r}>{REGION_NAME[r] ?? r}</option>
              ))}
            </select>
          </label>
        )}
        {hatRezepte && region && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={nurKueche} onChange={(e) => setNurKueche(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
            nur Partner, die dort mindestens 3-mal gemeinsam vorkommen
          </label>
        )}
      </div>

      {gefiltert.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line p-8 text-center text-ink-2">
          {ueber && !hatRezepte
            ? 'Der Überraschungs-Modus braucht Rezeptdaten, um „selten kombiniert“ zu erkennen – für diese Zutat fehlen sie.'
            : modus === 'harmonie' && !z.aroma_verfuegbar
              ? 'Harmonie-Partner brauchen Aromadaten – für diese Zutat fehlen sie. Probier „Kontrast“.'
              : 'Keine Partner für diese Auswahl. Filter lockern?'}
        </div>
      ) : (
        <ol className="space-y-3">
          {gefiltert.slice(0, anzahl).map((r, i) => (
            <li key={r.b}><PartnerCard r={r} rang={rang(i)} /></li>
          ))}
        </ol>
      )}
      {gefiltert.length > anzahl && (
        <div className="text-center">
          <button type="button" onClick={() => setAnzahl((n) => n + SCHRITT * 2)} className="rounded-full border border-line bg-surface px-6 py-3 font-semibold hover:bg-surface-2">
            Weitere Partner zeigen ({gefiltert.length - anzahl})
          </button>
        </div>
      )}
      <HypotheseInfo />
    </div>
  )
}

function Chip({ an, onClick, children }: { an: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={an}
      className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap transition ${an ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-ink-2 hover:border-ink-3'}`}
    >
      {children}
    </button>
  )
}

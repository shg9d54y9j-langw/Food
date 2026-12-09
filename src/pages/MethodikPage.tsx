import { HARMONIE_AB, KONTRAST_AB } from '../lib/sensorik'
import { HypotheseInfo } from '../components/InfoBox'
import { GEWICHTE, LABEL_SCHWELLEN } from '../lib/scoring'
import { TEIL_ERKLAERUNG, TEIL_NAME, zahl } from '../lib/format'
import { useEngine } from '../lib/useEngine'

export function MethodikPage() {
  const engine = useEngine()
  const m = engine.data.meta
  const L = LABEL_SCHWELLEN
  const litZahl = engine.data.ingredients.reduce((n, i) => n + (i.aromastoffe_literatur?.length ?? 0), 0)
  return (
    <article className="mx-auto max-w-3xl space-y-10 leading-relaxed">
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Methodik & Quellen</h1>
        <p className="mt-2 text-ink-2">Wie der Score entsteht, woher die Daten kommen – und wo ihre Grenzen liegen. Stand der Daten: {new Date(m.erstellt).toLocaleDateString('de-DE')}.</p>
      </header>

      <section className="space-y-4">
        <h2 className="text-2xl font-bold">Der Score</h2>
        <p className="rounded-2xl bg-surface-2 px-4 py-3 font-semibold">
          Score = {(Object.keys(GEWICHTE) as (keyof typeof GEWICHTE)[]).map((k) => `${Math.round(GEWICHTE[k] * 100)} % ${TEIL_NAME[k]}`).join(' + ')}
        </p>
        <ul className="space-y-3">
          {(Object.keys(GEWICHTE) as (keyof typeof GEWICHTE)[]).map((k) => (
            <li key={k} className="rounded-2xl border border-line bg-surface p-4">
              <p className="font-semibold">{TEIL_NAME[k]} <span className="font-normal text-ink-3">· {Math.round(GEWICHTE[k] * 100)} %</span></p>
              <p className="text-sm text-ink-2">{TEIL_ERKLAERUNG[k]}.</p>
              <p className="mt-1 text-sm text-ink-2">
                {k === 'aroma' && 'Relevanzgewichtete Überlappung identischer Aromastoffe (seltene Stoffe zählen mehr), kombiniert mit der Ähnlichkeit der Duftfamilien; als Rang unter allen Paaren.'}
                {k === 'geschmack' && 'Regeln wie „Süße und Säure gleichen sich aus“, „Umami-Synergie“ oder „Zu viel Bitterkeit zusammen“.'}
                {k === 'textur' && 'Regeln wie „Fett mildert Schärfe“ oder „Knusprig trifft cremig“ (u. a. Hyde & Witherly 1993; Nolden, Lenart & Hayes 2019).'}
                {k === 'kulinarisch' && 'Normierte punktweise Transinformation (NPMI) mit Glättung; wenige Rezepte ziehen den Wert zur Mitte. Als Rang unter allen Paaren.'}
              </p>
            </li>
          ))}
        </ul>
        <p className="text-sm text-ink-2">Fehlen Aroma- oder Rezeptdaten, wird der Teil neutral mit 50 angesetzt und gekennzeichnet.</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold">Evidenz-Labels</h2>
        <dl className="space-y-2 text-sm">
          <div><dt className="inline font-semibold">✓ Kulinarisch etabliert: </dt><dd className="inline text-ink-2">mindestens {L.etabliertMinRezepte} gemeinsame Rezepte und NPMI über {String(L.etabliertMinNpmi).replace('.', ',')}.</dd></div>
          <div><dt className="inline font-semibold">⬡ Molekular belegt: </dt><dd className="inline text-ink-2">obere {Math.round((1 - L.molekularMinPerzentil) * 100)} % der molekularen Überlappung und mindestens {L.molekularMinGeteilt} geteilte Stoffe.</dd></div>
          <div><dt className="inline font-semibold">? Hypothese: </dt><dd className="inline text-ink-2">weder noch – ein begründeter Vorschlag.</dd></div>
          <div><dt className="inline font-semibold">✦ Überraschend: </dt><dd className="inline text-ink-2">Aroma-Teil mindestens {Math.round(L.ueberraschungMinA * 100)}, aber höchstens {L.ueberraschungMaxRezepte} gemeinsame Rezepte oder seltener als zufällig erwartet.</dd></div>
        </dl>
      </section>

      <HypotheseInfo schliessbar={false} />

      <section className="space-y-3">
        <h2 className="text-2xl font-bold">Harmonie, Kontrast und die Grafiken</h2>
        <p className="text-ink-2">
          In der Kulinarik werden Paare entweder über <b className="text-ink">Ähnlichkeit</b> gebildet (gemeinsame Düfte verstärken sich) oder über{' '}
          <b className="text-ink">Gegensätze</b>, die sich ausgleichen – etwa Säure gegen Fett oder Süße gegen Bitterkeit. Die Einordnung leitet sich nur aus den
          Teilscores ab und ist keine eigene Messung:
        </p>
        <dl className="space-y-2 text-sm">
          <div><dt className="inline font-semibold">Harmonie-Paar: </dt><dd className="inline text-ink-2">Aroma-Teil mindestens {Math.round(HARMONIE_AB * 100)}.</dd></div>
          <div><dt className="inline font-semibold">Kontrast-Paar: </dt><dd className="inline text-ink-2">ausgleichende Regeln aus Geschmack und Textur (ohne Umami-Verstärkung, die Ähnlichkeit beschreibt) erreichen mindestens {Math.round(KONTRAST_AB * 100)} von 100.</dd></div>
          <div><dt className="inline font-semibold">Harmonie & Kontrast: </dt><dd className="inline text-ink-2">beides. Sonst: eigenständig.</dd></div>
        </dl>
        <p className="text-sm text-ink-2">
          <b className="text-ink">Aromarad:</b> die 13 Duftfamilien als Blütenblätter, gruppiert in sieben Duftwelten – angelehnt an das Aromarad der Weinsensorik
          (Noble et al. 1987). Die Fläche eines Blatts entspricht seinem Anteil. <b className="text-ink">Duft-Brücke:</b> Duftfamilien beider Zutaten gegenübergestellt;
          kräftig zur Mitte der gemeinsame Anteil. <b className="text-ink">Venn-Diagramm:</b> Zahl der geruchsaktiven Stoffe nur in A, gemeinsam, nur in B (Überlappung
          nur zur Anschauung, nicht flächentreu). <b className="text-ink">Pairing-Blume:</b> die acht besten Partner, näher an der Mitte = höherer Score innerhalb der
          gezeigten Spanne. Farben werden nie allein verwendet – jede Duftwelt trägt eine Skizze und ihren Namen.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold">Grenzen</h2>
        <ul className="list-disc space-y-1.5 pl-5 text-ink-2">
          <li>FlavorDB nennt keine Konzentrationen. Echte Geruchsaktivitätswerte (Konzentration ÷ Schwelle) sind daher nicht möglich; gewichtet wird nach Spezifität{m.schwellen_verfuegbar > 0 ? ' und Geruchsschwelle' : ''}.</li>
          <li>{m.basisset_ausgeschlossen} Moleküle, die in mindestens der Hälfte aller FlavorDB-Einträge stehen, gelten als Datenbank-Artefakt und werden ignoriert.</li>
          <li>
            Datenlücken: Für bekannte Schlüsselaromen fehlen in FlavorDB teils Einträge. Ergänzt wird nur mit begutachteter Literatur (DOI und
            wörtliches Zitat je Eintrag), derzeit {litZahl} {litZahl === 1 ? 'Stoff' : 'Stoffe'}; in der App als „Literatur-Ergänzung“ markiert. Eigene Annahmen füllen keine Lücken.
          </li>
          <li>Geruchsschwellen nur, wenn PubChem sie ausdrücklich für Wasser angibt (derzeit {m.schwellen_verfuegbar} Stoffe); Luftwerte sind nicht vergleichbar und bleiben unberücksichtigt.</li>
          <li>Die Rezepte stammen von ca. 2010 und überwiegend aus nordamerikanischen Quellen.</li>
          <li>Sauer, bitter, umami und Textur sind kuratierte Einschätzungen (0–3), keine Messungen; sie sind in der App als solche markiert.</li>
          <li>Die App trifft keine Aussagen zu Gesundheit, Ernährung oder Allergenen.</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold">Datenquellen & Lizenzen</h2>
        <ul className="space-y-3">
          {m.quellen.map((q) => (
            <li key={q.name} className="rounded-2xl border border-line bg-surface p-4 text-sm">
              <p className="font-semibold"><a href={q.url} target="_blank" rel="noreferrer" className="hover:underline">{q.name}</a> <span className="ml-1 rounded-full bg-surface-2 px-2 py-0.5 text-xs font-semibold text-ink-2">{q.lizenz}</span></p>
              <p className="mt-1 text-ink-2">{q.zitat}</p>
              <p className="mt-1 text-ink-3">Verwendet für: {q.verwendung}</p>
            </li>
          ))}
        </ul>
        <p className="text-sm text-ink-2">{m.lizenz_daten}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold">Datenumfang</h2>
        <p className="text-ink-2">{zahl(m.anzahl_zutaten)} Zutaten, {zahl(m.anzahl_aromastoffe)} geruchsaktive Aromastoffe. Ohne ausreichende Aromadaten ({m.zutaten_ohne_aromadaten.length}): {m.zutaten_ohne_aromadaten.map((s) => engine.bySlug.get(s)?.name ?? s).join(', ')}.</p>
        {m.ausgeschlossen.length > 0 && (
          <details className="rounded-2xl border border-line bg-surface p-4 text-sm">
            <summary className="cursor-pointer font-semibold">{m.ausgeschlossen.length} Zutaten nicht aufgenommen</summary>
            <ul className="mt-3 space-y-1 text-ink-2">
              {m.ausgeschlossen.map((x) => <li key={x.slug}><b>{x.name}</b>: {x.grund}</li>)}
            </ul>
          </details>
        )}
      </section>
    </article>
  )
}

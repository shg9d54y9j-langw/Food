import { GESCHMACK_NAME, TEXTUR_NAME } from '../lib/format'
import { GESCHMACK, TEXTUR, type Ingredient } from '../lib/types'
import { KuratiertHinweis } from './Badges'

/** Daten liegen als 0–1 vor (Stufe/3) → zurück auf Stufen 0–3 */
const st = (v: number) => Math.round(v * 3)

/** Geschmack und Textur beider Zutaten nebeneinander (Stufen 0–3, Quelle je Wert). */
export function TasteCompare({ a, b }: { a: Ingredient; b: Ingredient }) {
  const zeilen = [
    ...GESCHMACK.map((k) => ({ k, name: GESCHMACK_NAME[k], va: st(a.geschmack[k]), vb: st(b.geschmack[k]), ka: a.geschmack_herkunft[k] === 'kuratiert', kb: b.geschmack_herkunft[k] === 'kuratiert', gruppe: 'Geschmack' })),
    ...TEXTUR.map((k) => ({ k, name: TEXTUR_NAME[k], va: st(a.textur[k]), vb: st(b.textur[k]), ka: true, kb: true, gruppe: 'Textur & Reize' })),
  ]
  const fdc = [a, b].filter((i) => Object.values(i.geschmack_herkunft).some((h) => h.startsWith('USDA')))
  return (
    <div>
      <ul className="mb-4 flex flex-wrap gap-4 text-sm" aria-label="Legende">
        <li className="flex items-center gap-2"><span className="h-2.5 w-6 rounded-full bg-series-a" aria-hidden /> <b>{a.name}</b></li>
        <li className="flex items-center gap-2"><span className="h-2.5 w-6 rounded-full border-2 border-dashed border-series-b" aria-hidden /> <b>{b.name}</b></li>
      </ul>
      {['Geschmack', 'Textur & Reize'].map((g) => (
        <div key={g} className="mb-5 last:mb-0">
          <h4 className="mb-2 text-xs font-semibold tracking-wide text-ink-3 uppercase">{g}</h4>
          <dl className="space-y-2.5">
            {zeilen
              .filter((z) => z.gruppe === g)
              .map((z) => (
                <div key={z.k} className="grid grid-cols-[6.5rem_1fr] items-center gap-3 sm:grid-cols-[8rem_1fr]">
                  <dt className="text-sm">{z.name}</dt>
                  <dd className="space-y-1" aria-label={`${z.name}: ${a.name} ${z.va} von 3${z.ka ? ' (kuratiert)' : ''}, ${b.name} ${z.vb} von 3${z.kb ? ' (kuratiert)' : ''}`}>
                    <Balken v={z.va} serie="a" kuratiert={z.ka} />
                    <Balken v={z.vb} serie="b" kuratiert={z.kb} />
                  </dd>
                </div>
              ))}
          </dl>
        </div>
      ))}
      <p className="mt-4 flex flex-wrap items-center gap-2 text-xs text-ink-3">
        Skala 0–3. Helle, gestrichelt umrandete Balken: <KuratiertHinweis />
        {fdc.length > 0 && <span>Volle Balken bei süß/salzig/Fett: USDA FoodData Central (je 100 g).</span>}
      </p>
    </div>
  )
}

function Balken({ v, serie, kuratiert }: { v: number; serie: 'a' | 'b'; kuratiert: boolean }) {
  const farbe = serie === 'a' ? 'var(--series-a)' : 'var(--series-b)'
  return (
    <div className="flex h-2.5 gap-0.5" aria-hidden>
      {[1, 2, 3].map((s) => (
        <span
          key={s}
          className="flex-1 rounded-full"
          style={
            s <= v
              ? kuratiert
                ? { background: `color-mix(in srgb, ${farbe} 45%, transparent)`, outline: `1px dashed ${farbe}`, outlineOffset: -1 }
                : { background: farbe }
              : { background: 'var(--surface-3)' }
          }
        />
      ))}
    </div>
  )
}

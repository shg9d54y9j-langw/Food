/**
 * Kombination aus 3–5 Zutaten: Bewertung über alle Paare (das schwächste Paar zählt besonders)
 * und Hinweise zur Balance, abgeleitet aus denselben Regeln wie G und T.
 */
import type { PairingEngine, PairResult } from './scoring'
import { GESCHMACK, TEXTUR, type GeschmackKey, type TexturKey } from './types'

export interface KombiHinweis {
  titel: string
  text: string
  /** Zutaten-Eigenschaft, deren Ergänzung helfen würde (für Vorschläge) */
  fehlt?: GeschmackKey | TexturKey
}

export interface KombiErgebnis {
  paare: PairResult[]
  mittel: number
  schwaechstes: PairResult
  /** Gesamtwert: Mittel der Paare, zur Hälfte zum schwächsten Paar gezogen */
  score: number
  geschmack: Record<GeschmackKey, number>
  textur: Record<TexturKey, number>
  hinweise: KombiHinweis[]
}

const STARK = 2 / 3 - 1e-9
const SCHWACH = 1 / 3 - 1e-9

export function kombi(engine: PairingEngine, slugs: string[]): KombiErgebnis {
  if (slugs.length < 2) throw new Error('Mindestens zwei Zutaten')
  const paare: PairResult[] = []
  for (let i = 0; i < slugs.length; i++) for (let j = i + 1; j < slugs.length; j++) paare.push(engine.pair(slugs[i], slugs[j]))
  paare.sort((x, y) => y.score - x.score)
  const mittel = paare.reduce((s, r) => s + r.score, 0) / paare.length
  const schwaechstes = paare[paare.length - 1]
  const score = Math.round((mittel + schwaechstes.score) / 2)

  const zs = slugs.map((s) => engine.bySlug.get(s)!)
  const geschmack = Object.fromEntries(GESCHMACK.map((k) => [k, Math.max(...zs.map((z) => z.geschmack[k]))])) as Record<GeschmackKey, number>
  const textur = Object.fromEntries(TEXTUR.map((k) => [k, Math.max(...zs.map((z) => z.textur[k]))])) as Record<TexturKey, number>

  const h: KombiHinweis[] = []
  const g = geschmack
  const t = textur
  if (g.fett > STARK && g.sauer < SCHWACH) h.push({ titel: 'Fett ohne Säure', text: 'Eine saure Zutat würde das Fett „schneiden“ und den Teller leichter machen.', fehlt: 'sauer' })
  if (g.bitter > STARK && g.suess < SCHWACH && g.salzig < SCHWACH && g.fett < SCHWACH)
    h.push({ titel: 'Bitteres ohne Ausgleich', text: 'Süße, Salz oder Fett würden die Bitternoten abfedern.', fehlt: 'suess' })
  if (g.sauer > STARK && g.suess < SCHWACH && g.fett < SCHWACH) h.push({ titel: 'Säure ohne Gegenspieler', text: 'Etwas Süße oder Fett würde die Säure abrunden.', fehlt: 'suess' })
  if (t.scharf > STARK && g.fett < SCHWACH && t.cremig < SCHWACH) h.push({ titel: 'Schärfe ohne Puffer', text: 'Eine fettige oder cremige Zutat würde die Schärfe abmildern.', fehlt: 'cremig' })
  if (t.knusprig < SCHWACH && (t.cremig > STARK || t.saftig > STARK))
    h.push({ titel: 'Kein Biss', text: 'Eine knusprige Komponente würde für Texturkontrast sorgen.', fehlt: 'knusprig' })
  const n = zs.filter((z) => z.geschmack.salzig > SCHWACH).length
  if (n >= 2) h.push({ titel: 'Mehrere salzige Zutaten', text: 'Kein zusätzliches Salz verwenden und vorsichtig abschmecken.' })
  if (g.umami < SCHWACH && g.salzig < SCHWACH && g.suess < SCHWACH) h.push({ titel: 'Wenig Grundgeschmack', text: 'Eine salzige oder umami-reiche Zutat würde Tiefe geben.', fehlt: 'umami' })

  return { paare, mittel, schwaechstes, score, geschmack, textur, hinweise: h }
}

export interface KombiVorschlag {
  slug: string
  /** schwächster Score der neuen Zutat mit den bisherigen */
  min: number
  behebt?: string
}

/** Nächste Zutat: maximiert den schwächsten Score zu allen bisherigen; bevorzugt, was einen Balance-Hinweis behebt. */
export function vorschlaege(engine: PairingEngine, slugs: string[], hinweise: KombiHinweis[], ausschliessen: string[] = [], n = 6): KombiVorschlag[] {
  const fehlt = hinweise.filter((x) => x.fehlt)
  return engine.data.ingredients
    .filter((c) => !slugs.includes(c.slug) && !ausschliessen.includes(c.slug))
    .map((c) => {
      const min = Math.min(...slugs.map((s) => engine.pair(s, c.slug).score))
      const hilft = fehlt.find((x) => (c.geschmack as Record<string, number>)[x.fehlt!] > STARK || (c.textur as Record<string, number>)[x.fehlt!] > STARK)
      return { slug: c.slug, min, behebt: hilft?.titel, rang: min + (hilft ? 4 : 0) }
    })
    .sort((a, b) => b.rang - a.rang)
    .slice(0, n)
    .map(({ slug, min, behebt }) => ({ slug, min, behebt }))
}

/** Beste Teilkombinationen fester Größe aus vorhandenen Zutaten (vollständige Suche; bei ≤ 12 Zutaten schnell). */
export function besteTeilkombis(engine: PairingEngine, slugs: string[], groesse: number, n = 3): (KombiErgebnis & { zutaten: string[] })[] {
  const out: { z: string[]; k: KombiErgebnis }[] = []
  const wahl: string[] = []
  const rek = (start: number) => {
    if (wahl.length === groesse) {
      out.push({ z: [...wahl], k: kombi(engine, wahl) })
      return
    }
    for (let i = start; i < slugs.length; i++) {
      wahl.push(slugs[i])
      rek(i + 1)
      wahl.pop()
    }
  }
  if (groesse >= 2 && groesse <= slugs.length) rek(0)
  return out.sort((x, y) => y.k.score - x.k.score).slice(0, n).map((x) => ({ ...x.k, zutaten: x.z }))
}

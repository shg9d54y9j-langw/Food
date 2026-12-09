/**
 * Hinweise zu Zubereitung und Textur – abgeleitet aus den Regeln des Modells (keine eigenständigen Fakten).
 * Jeder Hinweis nennt die Regel, aus der er stammt.
 */
import type { PairResult } from './scoring'
import type { FamilienProfil } from './scoring/families'
import { FAMILIEN, type Ingredient } from './types'

export interface Tipp {
  titel: string
  text: string
  art: 'tipp' | 'achtung'
}

const REGEL_TIPPS: Record<string, Omit<Tipp, 'titel'> & { titel?: string }> = {
  'Süße und Säure gleichen sich aus': { text: 'Nach und nach abschmecken, bis weder Süße noch Säure dominiert.', art: 'tipp' },
  'Salz hebt Süße hervor': { text: 'Eine Prise Salz lässt die süße Komponente runder wirken.', art: 'tipp' },
  'Salz dämpft Bitterkeit': { text: 'Die salzige Zutat federt Bitternoten ab – gut, um Herbes zugänglicher zu machen.', art: 'tipp' },
  'Süße mildert Bitterkeit': { text: 'Die süße Zutat rundet Bitteres ab, ohne es zu überdecken.', art: 'tipp' },
  'Säure schneidet Fett': { text: 'Die Säure macht Fettes leichter, etwa als Dressing, Marinade oder Spritzer kurz vor dem Servieren.', art: 'tipp' },
  'Umami-Synergie': { text: 'Beide bringen Umami mit; zusammen wirkt das verstärkt herzhaft. Mit Salz sparsam beginnen.', art: 'tipp' },
  'Salz verstärkt Umami': { text: 'Salz und Umami verstärken sich – vorsichtig dosieren.', art: 'tipp' },
  'Zu viel Bitterkeit zusammen': { text: 'Beide sind bitter. Eine Zutat sparsam einsetzen oder mit Süße, Salz oder Fett ausgleichen.', art: 'achtung' },
  'Zu viel Säure zusammen': { text: 'Zusammen sehr sauer. Mit etwas Süße oder Fett abrunden.', art: 'achtung' },
  'Zu viel Salz zusammen': { text: 'Beide sind salzig. Kein zusätzliches Salz verwenden.', art: 'achtung' },
  'Sehr fett und schwer zusammen': { text: 'Zusammen recht schwer. Säure, Frische oder Knuspriges bringen Balance.', art: 'achtung' },
  'Fett und Cremigkeit mildern Schärfe': { text: 'Die cremige oder fettige Komponente fängt die Schärfe ab.', art: 'tipp' },
  'Fett mildert Adstringenz': { text: 'Fett macht das trockene, zusammenziehende Mundgefühl weicher.', art: 'tipp' },
  'Kühle kontrastiert Schärfe': { text: 'Kühlende Frische und Schärfe spielen gut gegeneinander.', art: 'tipp' },
  'Knusprig trifft cremig': { text: 'Den Texturkontrast betonen: Knuspriges erst zum Schluss zugeben, damit es knusprig bleibt.', art: 'tipp' },
  'Knusprig trifft saftig': { text: 'Knackig und saftig ergänzen sich, etwa roh als Salat oder Salsa.', art: 'tipp' },
  'Saftigkeit lockert Cremiges auf': { text: 'Saftige Stücke lockern Cremiges auf.', art: 'tipp' },
  'Doppelte Schärfe': { text: 'Doppelt scharf – Dosierung langsam steigern.', art: 'achtung' },
  'Doppelte Adstringenz': { text: 'Beide wirken adstringierend; ein milder, fetter Begleiter gleicht aus.', art: 'achtung' },
  'Einförmig cremig': { text: 'Beides ist cremig. Eine knusprige oder frische Komponente sorgt für Abwechslung.', art: 'achtung' },
}

const FLUECHTIG = new Set(['fruchtig', 'zitrus', 'blumig', 'grün', 'kräuterig'])

export function tipps(r: PairResult, a: Ingredient, b: Ingredient, pa?: FamilienProfil, pb?: FamilienProfil): Tipp[] {
  const out: Tipp[] = []
  for (const x of [...r.geschmack.beitraege, ...r.textur.beitraege]) {
    const t = REGEL_TIPPS[x.text]
    if (t && Math.abs(x.delta) >= 0.02) out.push({ titel: x.text, text: t.text, art: t.art })
  }
  if (pa && pb) {
    const gemeinsam = FAMILIEN.map((f) => ({ f, v: Math.min(pa[f], pb[f]) }))
      .sort((x, y) => y.v - x.v)
      .slice(0, 2)
      .filter((x) => x.v >= 0.08)
    if (gemeinsam.length) {
      const fl = gemeinsam.some((g) => FLUECHTIG.has(g.f))
      out.push({
        titel: `Gemeinsame Duftnoten: ${gemeinsam.map((g) => g.f).join(' & ')}`,
        text: fl
          ? 'Diese Noten sind leicht flüchtig. Roh, kurz gegart oder zum Schluss zugegeben bleiben sie am besten erhalten.'
          : 'Diese Noten verbinden beide Zutaten; sie tragen auch beim Garen.',
        art: 'tipp',
      })
    }
  }
  for (const i of [a, b])
    if (i.kategorie === 'Kräuter') out.push({ titel: `${i.name} frisch halten`, text: 'Frische Kräuter erst kurz vor dem Servieren zugeben.', art: 'tipp' })
  return out.slice(0, 6)
}

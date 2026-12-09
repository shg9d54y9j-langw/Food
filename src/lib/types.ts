/** Datentypen der statischen JSON-Dateien in public/data (erzeugt von pipeline/build.py). */

export const GESCHMACK = ['suess', 'sauer', 'salzig', 'bitter', 'umami', 'fett'] as const
export const TEXTUR = ['scharf', 'kuehlend', 'adstringierend', 'knusprig', 'cremig', 'saftig'] as const
export type GeschmackKey = (typeof GESCHMACK)[number]
export type TexturKey = (typeof TEXTUR)[number]

export interface Schwelle {
  ppb: number
  text: string
  quelle: string
}

export interface Compound {
  id: number
  name: string
  deskriptoren_en?: string[]
  deskriptoren_de: string[]
  familien: string[]
  geruch_text_en?: string | null
  fema: boolean
  mw: number
  schwelle: Schwelle | null
  /** zusammengeführte Stereoisomere (PubChem-CIDs) */
  isomere?: number[]
}

export interface Ingredient {
  slug: string
  name: string
  synonyme: string[]
  kategorie: string
  /** null: kein FlavorDB-Eintrag (nur Rezept-, Nährwert- und kuratierte Daten) */
  flavordb: { id: number; name: string } | null
  ahn: string[]
  aromastoffe: number[]
  aroma_verfuegbar: boolean
  aroma_aehnlich?: string[]
  geschmack: Record<GeschmackKey, number>
  geschmack_herkunft: Record<GeschmackKey, string>
  textur: Record<TexturKey, number>
  textur_herkunft: string
  trigeminal_molekuele: Partial<Record<TexturKey, string[]>>
  /** aus begutachteter Literatur ergänzte Aromastoffe (in FlavorDB für diese Zutat nicht geführt) */
  aromastoffe_literatur?: LiteraturBeleg[]
  /** FooDB-Lebensmittel, aus dem Aromastoffe ergänzt wurden (null: keine FooDB-Zuordnung) */
  foodb?: { id: string; name: string } | null
  /** aus FooDB ergänzte Aromastoffe (in FlavorDB für diese Zutat nicht geführt) */
  aromastoffe_foodb?: number[]
  fdc: { fdc_id: number; beschreibung: string; [k: string]: number | string } | null
}

export interface LiteraturBeleg {
  cid: number
  stoff: string
  quelle: string
  doi: string
  /** wörtliches Zitat aus dem Abstract */
  beleg: string
  hinweis: string
}

export interface Recipes {
  quelle: string
  rezepte_gesamt: number
  regionen: Record<string, number>
  zutat: Record<string, number>
  zutat_region: Record<string, Record<string, number>>
  /** Schlüssel „a|b“ mit a < b (alphabetisch) */
  paar: Record<string, number>
  paar_region: Record<string, Record<string, number>>
}

export interface Quelle {
  name: string
  zitat: string
  url: string
  lizenz: string
  verwendung: string
}

export interface Meta {
  erstellt: string
  anzahl_zutaten: number
  anzahl_aromastoffe: number
  schwellen_verfuegbar: number
  basisset_ausgeschlossen: number
  zutaten_ohne_aromadaten: string[]
  ausgeschlossen: { slug: string; name: string; grund: string }[]
  lizenz_daten: string
  quellen: Quelle[]
}

export interface Dataset {
  ingredients: Ingredient[]
  compounds: Compound[]
  recipes: Recipes
  meta: Meta
}

export const FAMILIEN = [
  'fruchtig',
  'zitrus',
  'blumig',
  'grün',
  'kräuterig',
  'würzig',
  'süß/karamellig',
  'nussig/geröstet',
  'fettig/milchig',
  'erdig/pilzig',
  'schwefelig/lauchig',
  'fleischig/herzhaft',
  'holzig/harzig',
] as const
export type Familie = (typeof FAMILIEN)[number]

export const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`)

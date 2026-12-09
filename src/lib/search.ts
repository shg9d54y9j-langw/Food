/**
 * Fehlertolerante Zutatensuche: Umlaute/ß/Akzente normalisiert, Synonyme, Präfix- und Teilwort-Treffer,
 * Tippfehler über Damerau-Levenshtein (1 Fehler ab 4, 2 Fehler ab 7 Zeichen).
 */
import type { Ingredient } from './types'

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Optimal-String-Alignment-Distanz (Vertauschung benachbarter Zeichen = 1). */
export function editDistance(a: string, b: string, max = 3): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 0; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    let rowMin = Infinity
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
      rowMin = Math.min(rowMin, d[i][j])
    }
    if (rowMin > max) return max + 1
  }
  return d[a.length][b.length]
}

export interface SearchHit {
  ingredient: Ingredient
  /** Name oder Synonym, das getroffen hat */
  treffer: string
  istSynonym: boolean
  rang: number
}

const erlaubteFehler = (len: number) => (len >= 7 ? 2 : len >= 4 ? 1 : 0)

export function search(ingredients: Ingredient[], query: string, limit = 8): SearchHit[] {
  const q = normalize(query)
  if (!q) return []
  const hits: SearchHit[] = []
  for (const ing of ingredients) {
    let best: SearchHit | null = null
    const namen = [{ t: ing.name, syn: false }, ...ing.synonyme.map((t) => ({ t, syn: true }))]
    for (const { t, syn } of namen) {
      const n = normalize(t)
      let rang: number | null = null
      if (n === q) rang = 0
      else if (n.startsWith(q)) rang = 1
      else if (n.split(' ').some((w) => w.startsWith(q))) rang = 2
      else if (n.includes(q)) rang = 3
      else {
        const maxErr = erlaubteFehler(q.length)
        if (maxErr > 0) {
          // gegen ganzen Namen und gegen gleich langen Präfix (Tippfehler beim Tippen)
          const dist = Math.min(editDistance(q, n, maxErr), editDistance(q, n.slice(0, q.length), maxErr))
          if (dist <= maxErr) rang = 4 + dist
        }
      }
      if (rang == null) continue
      const r = rang + (syn ? 0.5 : 0)
      if (!best || r < best.rang) best = { ingredient: ing, treffer: t, istSynonym: syn, rang: r }
    }
    if (best) hits.push(best)
  }
  return hits.sort((a, b) => a.rang - b.rang || a.ingredient.name.localeCompare(b.ingredient.name, 'de')).slice(0, limit)
}

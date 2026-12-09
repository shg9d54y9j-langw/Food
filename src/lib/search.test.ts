import { describe, expect, it } from 'vitest'
import { editDistance, normalize, search } from './search'
import { fixtureIngredient } from './scoring/fixtures'

const ing = (slug: string, name: string, synonyme: string[] = []) => ({ ...fixtureIngredient(slug, []), name, synonyme })
const data = [
  ing('tomate', 'Tomate', ['Paradeiser']),
  ing('basilikum', 'Basilikum'),
  ing('kaese', 'Gruyère', ['Greyerzer']),
  ing('suesskartoffel', 'Süßkartoffel', ['Batate']),
  ing('kartoffel', 'Kartoffel', ['Erdapfel']),
]

describe('Suche', () => {
  it('normalisiert Umlaute, ß und Akzente', () => {
    expect(normalize('Süßkartoffel')).toBe('suesskartoffel')
    expect(normalize('Gruyère')).toBe('gruyere')
  })
  it('zählt Vertauschungen als einen Fehler', () => {
    expect(editDistance('tomtae', 'tomate')).toBe(1)
  })
  it('findet exakte, Präfix- und Synonym-Treffer', () => {
    expect(search(data, 'tom')[0].ingredient.slug).toBe('tomate')
    expect(search(data, 'paradeiser')[0].ingredient.slug).toBe('tomate')
    expect(search(data, 'paradeiser')[0].istSynonym).toBe(true)
  })
  it('toleriert Tippfehler und fehlende Umlaute', () => {
    expect(search(data, 'basilkum')[0].ingredient.slug).toBe('basilikum')
    expect(search(data, 'tomtae')[0].ingredient.slug).toBe('tomate')
    expect(search(data, 'susskartoffel')[0].ingredient.slug).toBe('suesskartoffel')
    expect(search(data, 'gruyere')[0].ingredient.slug).toBe('kaese')
  })
  it('bevorzugt Präfix vor Teilwort und liefert nichts bei Unsinn', () => {
    const r = search(data, 'kartoffel')
    expect(r[0].ingredient.slug).toBe('kartoffel')
    expect(r.map((h) => h.ingredient.slug)).toContain('suesskartoffel')
    expect(search(data, 'xyzq')).toEqual([])
  })
})

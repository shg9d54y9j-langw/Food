import { describe, expect, it } from 'vitest'
import { culinaryFromCounts, culinaryScore, npmi } from './culinary'
import type { Recipes } from '../types'

describe('NPMI', () => {
  it('ist ≈ 0 bei statistischer Unabhängigkeit', () => {
    // p(a)=0,1, p(b)=0,1, p(ab)=0,01
    expect(npmi(100, 1000, 1000, 10000, 0)).toBeCloseTo(0, 5)
  })
  it('ist positiv bei gehäuftem und negativ bei seltenem gemeinsamen Vorkommen', () => {
    expect(npmi(500, 1000, 1000, 10000)).toBeGreaterThan(0.3)
    expect(npmi(1, 1000, 1000, 10000)).toBeLessThan(-0.2)
  })
  it('bleibt in [−1, 1]', () => {
    expect(npmi(1000, 1000, 1000, 1000)).toBeLessThanOrEqual(1)
    expect(npmi(0, 5000, 5000, 10000)).toBeGreaterThanOrEqual(-1)
  })
})

describe('Konfidenz-Schrumpfung', () => {
  it('bleibt neutral, wenn weder beobachtete noch erwartete gemeinsame Rezepte existieren', () => {
    const r = culinaryFromCounts(0, 2, 3, 50000)
    expect(r.konfidenz).toBeLessThan(0.01)
    expect(r.wert).toBeCloseTo(0.5, 2)
  })
  it('wertet häufige Zutaten, die nie zusammen vorkommen, als Meidung', () => {
    const r = culinaryFromCounts(0, 5000, 5000, 50000)
    expect(r.konfidenz).toBe(1)
    expect(r.wert).toBeLessThan(0.3)
  })
})

describe('culinaryScore', () => {
  const rec: Recipes = {
    quelle: 'Test',
    rezepte_gesamt: 1000,
    regionen: { X: 100 },
    zutat: { a: 100, b: 100, c: 0 },
    zutat_region: { X: { a: 20, b: 20 } },
    paar: { 'a|b': 50 },
    paar_region: { 'a|b': { X: 10 } },
  }
  it('liefert null ohne Rezeptdaten', () => {
    expect(culinaryScore(rec, 'a', 'c')).toBeNull()
    expect(culinaryScore(rec, 'a', 'unbekannt')).toBeNull()
  })
  it('ist symmetrisch und nutzt regionale Zählungen', () => {
    expect(culinaryScore(rec, 'b', 'a')!.gemeinsam).toBe(50)
    expect(culinaryScore(rec, 'a', 'b', 'X')!.gemeinsam).toBe(10)
    expect(culinaryScore(rec, 'a', 'b')!.wert).toBeGreaterThan(0.5)
  })
})

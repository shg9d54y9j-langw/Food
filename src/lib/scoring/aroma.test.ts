import { describe, expect, it } from 'vitest'
import { aromaRaw, aromaScore, buildAromaModel, percentile, relevanzAusSchwelle, RELEVANZ_OHNE_SCHWELLE } from './aroma'
import { fixtureCompounds, fixtureIngredient } from './fixtures'

describe('relevanzAusSchwelle', () => {
  it('liefert ohne Schwelle den neutralen Wert', () => {
    expect(relevanzAusSchwelle(null)).toBe(RELEVANZ_OHNE_SCHWELLE)
    expect(relevanzAusSchwelle(0)).toBe(RELEVANZ_OHNE_SCHWELLE)
  })
  it('gewichtet niedrige Schwellen höher und bleibt in [0,2; 1]', () => {
    expect(relevanzAusSchwelle(0.001)).toBeCloseTo(1)
    expect(relevanzAusSchwelle(1e6)).toBeCloseTo(0.2)
    expect(relevanzAusSchwelle(1)).toBeGreaterThan(relevanzAusSchwelle(100))
  })
})

describe('Aromaüberlappung (gewichteter Ochiai)', () => {
  const ings = [
    fixtureIngredient('a', [1, 2, 3, 9]),
    fixtureIngredient('b', [1, 2, 3, 9]),
    fixtureIngredient('c', [4, 5, 9]),
    fixtureIngredient('d', [6, 7, 9]),
    fixtureIngredient('leer', [], false),
  ]
  const model = buildAromaModel(ings, fixtureCompounds([1, 2, 3, 4, 5, 6, 7, 9]))

  it('ist 1 bei identischen und 0 bei (fast) disjunkten Profilen', () => {
    expect(aromaRaw(model, 'a', 'b')).toBeCloseTo(1)
    // gemeinsam nur Stoff 9, der in allen Zutaten vorkommt → idf = 0 → keine Überlappung
    expect(aromaRaw(model, 'a', 'c')).toBeCloseTo(0)
  })
  it('gibt Stoffen, die überall vorkommen, kein Gewicht (Spezifität)', () => {
    expect(model.weight.get(9)).toBeCloseTo(0)
    expect(model.weight.get(4)!).toBeGreaterThan(0)
  })
  it('liefert null, wenn eine Zutat keine Aromadaten hat', () => {
    expect(aromaRaw(model, 'a', 'leer')).toBeNull()
    expect(aromaScore(model, 'a', 'leer')).toBeNull()
  })
  it('ist symmetrisch und listet geteilte Stoffe nach Gewicht', () => {
    expect(aromaRaw(model, 'c', 'a')).toBeCloseTo(aromaRaw(model, 'a', 'c')!)
    const r = aromaScore(model, 'a', 'b')!
    expect(r.geteilt.map((g) => g.id).sort()).toEqual([1, 2, 3, 9])
    expect(r.geteilt.reduce((s, g) => s + g.anteil, 0)).toBeCloseTo(1)
  })
})

describe('percentile', () => {
  const s = Float64Array.from([0.1, 0.2, 0.2, 0.5])
  it('berechnet den Perzentilrang mit halben Gleichständen', () => {
    expect(percentile(s, 0.05)).toBe(0)
    expect(percentile(s, 0.2)).toBeCloseTo((1 + 1) / 4)
    expect(percentile(s, 0.9)).toBe(1)
  })
})

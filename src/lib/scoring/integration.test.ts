/**
 * Integrationstests auf den echten Daten (public/data).
 * Plausibilität: bekannte Klassiker landen hoch; der Kernbefund von Ahn et al. (2011) wird reproduziert.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { loadDatasetNode } from '../data/loadNode'
import { culinaryScore } from './culinary'
import { PairingEngine } from './index'
import type { Dataset } from '../types'

let data: Dataset
let engine: PairingEngine

beforeAll(() => {
  data = loadDatasetNode()
  engine = new PairingEngine(data)
})

/** Anteil der Partnerliste oberhalb dieses Partners (0 = Spitze, 1 = Ende). */
const relRank = (a: string, b: string) => {
  const { rang, von } = engine.rank(a, b)
  return (rang - 1) / von
}

describe('Grundeigenschaften', () => {
  it('Scores liegen in [0, 100] und sind symmetrisch', () => {
    for (const a of ['tomate', 'erdbeere', 'parmesan', 'lachs']) {
      for (const r of engine.partners(a)) {
        expect(r.score).toBeGreaterThanOrEqual(0)
        expect(r.score).toBeLessThanOrEqual(100)
        expect(engine.pair(r.b, a).score).toBe(r.score)
      }
    }
  })
  it('Zutaten ohne Aromadaten bekommen keinen Aroma-Teil, sondern den markierten Neutralwert', () => {
    const r = engine.pair('lachs', 'dill')
    expect(r.aroma).toBeNull()
    expect(r.teile.aroma.verfuegbar).toBe(false)
  })
})

describe('Klassiker landen plausibel hoch', () => {
  it('Tomate–Basilikum: kulinarisch etabliert, oberes Drittel bei Tomate, obere 15 % bei Basilikum', () => {
    const r = engine.pair('tomate', 'basilikum')
    expect(r.label).toBe('Kulinarisch etabliert')
    expect(r.score).toBeGreaterThanOrEqual(60)
    expect(relRank('tomate', 'basilikum')).toBeLessThan(1 / 3)
    expect(relRank('basilikum', 'tomate')).toBeLessThan(0.15)
  })
  it.each([
    ['tomate', 'mozzarella', 0.05],
    ['kakao', 'vanille', 0.1],
    ['karotte', 'ingwer', 0.1],
    ['kaffee', 'kakao', 0.1],
    ['mango', 'limette', 0.25],
  ])('%s–%s in den oberen %s der Partnerliste', (a, b, maxRel) => {
    expect(relRank(a, b)).toBeLessThan(maxRel)
    expect(engine.pair(a, b).score).toBeGreaterThanOrEqual(70)
  })
  it('Partnerlisten sind inhaltlich stimmig (Stichproben in den Top 10)', () => {
    const top = (s: string) => engine.partners(s).slice(0, 10).map((r) => r.b)
    expect(top('tomate')).toEqual(expect.arrayContaining(['parmesan', 'mozzarella']))
    expect(top('basilikum')).toEqual(expect.arrayContaining(['oregano', 'thymian']))
    expect(top('erdbeere').filter((s) => ['ananas', 'pfirsich', 'apfel', 'brombeere', 'banane', 'kiwi', 'mango'].includes(s)).length).toBeGreaterThanOrEqual(3)
  })

  /*
   * Erdbeere–Basilikum landet NICHT hoch – auch nach der Literatur-Ergänzung:
   * - FlavorDB führte für Erdbeere kein Linalool und für Basilikum kein (E)-Methylcinnamat. Beides ist jetzt mit
   *   Beleg ergänzt (pipeline/kuratiert/literatur.csv: Du et al. 2011; Varga et al. 2017), was die molekulare
   *   Überlappung erhöht, aber nicht ins obere Feld hebt.
   * - In den Rezepten von Ahn et al. (≈ 2010) war das Paar selten: 8 gemeinsame bei ≈ 72 erwarteten Rezepten.
   *   Diese Meidung zieht den Rezept-Teil nach unten. Der Test hält diesen Stand fest.
   */
  it('Erdbeere–Basilikum: Literatur-Ergänzung vorhanden, bleibt Hypothese wegen seltener Rezepte', () => {
    const r = engine.pair('erdbeere', 'basilikum')
    expect(r.label).toBe('Hypothese')
    expect(r.kulinarisch!.gemeinsam).toBeLessThan(r.kulinarisch!.erwartet)
    const linalool = 6549
    const erdbeere = data.ingredients.find((i) => i.slug === 'erdbeere')!
    expect(erdbeere.aromastoffe).toContain(linalool)
    expect(erdbeere.aromastoffe_literatur?.find((x) => x.cid === linalool)?.doi).toBe('10.1021/jf2030924')
    expect(r.aroma!.geteilt.map((g) => g.id)).toContain(linalool)
  })
})

describe('Reproduktion von Ahn et al. (2011)', () => {
  /** Rezeptgewichtete mittlere molekulare Aromaüberlappung einer Region und Mittel über alle Paare. */
  const stats = (region?: string) => {
    const slugs = data.ingredients.filter((i) => i.aroma_verfuegbar).map((i) => i.slug)
    let weighted = 0
    let weights = 0
    let all = 0
    let n = 0
    for (let x = 0; x < slugs.length; x++)
      for (let y = x + 1; y < slugs.length; y++) {
        const k = culinaryScore(data.recipes, slugs[x], slugs[y], region)
        if (!k) continue
        const a = engine.pair(slugs[x], slugs[y]).aroma!.molekular
        weighted += a * k.gemeinsam
        weights += k.gemeinsam
        all += a
        n++
      }
    return { gewichtet: weighted / weights, alle: all / n }
  }

  it('Nordamerikanische Rezepte kombinieren bevorzugt Zutaten mit geteilten Aromastoffen', () => {
    const s = stats('NorthAmerican')
    expect(s.gewichtet - s.alle).toBeGreaterThan(0.04)
  })
  it('Ostasiatische Rezepte zeigen diesen Effekt kaum (Shared-Compound-Hypothese gilt nicht universell)', () => {
    const na = stats('NorthAmerican')
    const ea = stats('EastAsian')
    expect(ea.gewichtet - ea.alle).toBeLessThan(0.02)
    expect(ea.gewichtet).toBeLessThan(na.gewichtet)
  })
})

describe('Überraschungs-Modus', () => {
  it('liefert nur Paare mit hoher Aromaüberlappung und seltener gemeinsamer Verwendung', () => {
    for (const s of ['erdbeere', 'tomate', 'kaffee']) {
      const list = engine.partners(s, { ueberraschung: true })
      expect(list.length).toBeGreaterThan(0)
      for (const r of list) {
        expect(r.aroma!.wert).toBeGreaterThanOrEqual(0.8)
        expect(r.kulinarisch!.gemeinsam <= 2 || r.kulinarisch!.npmi < 0).toBe(true)
      }
    }
  })
})

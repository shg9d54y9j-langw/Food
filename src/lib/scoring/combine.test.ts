import { describe, expect, it } from 'vitest'
import { combine, evidenz, GEWICHTE, NEUTRAL, type AromaDetail, type KulinarischDetail } from './index'

const aroma = (molekular: number, wert = molekular, n = 5): AromaDetail => ({
  wert,
  molekular,
  qualitaet: wert,
  roh: 0,
  kosinus: 0,
  geteilt: Array.from({ length: n }, (_, i) => ({ id: i, gewicht: 1, anteil: 1 / n })),
})
const kul = (gemeinsam: number, npmi: number): KulinarischDetail => ({
  wert: 0.5,
  npmi,
  gemeinsam,
  erwartet: 0,
  konfidenz: 1,
  nA: 1,
  nB: 1,
  perzentil: 0.5,
})

describe('Gesamtscore', () => {
  it('Gewichte summieren sich zu 1', () => {
    expect(Object.values(GEWICHTE).reduce((s, w) => s + w, 0)).toBeCloseTo(1)
  })
  it('gewichtet die Teile wie dokumentiert', () => {
    expect(combine({ aroma: 1, geschmack: 0, textur: 0, kulinarisch: 0 }).score).toBe(40)
    expect(combine({ aroma: 1, geschmack: 1, textur: 1, kulinarisch: 1 }).score).toBe(100)
  })
  it('setzt fehlende Teile neutral an und markiert sie', () => {
    const r = combine({ aroma: null, geschmack: 0.5, textur: 0.5, kulinarisch: null })
    expect(r.score).toBe(50)
    expect(r.teile.aroma.verfuegbar).toBe(false)
    expect(r.teile.aroma.wert).toBe(NEUTRAL)
  })
})

describe('Evidenz-Label', () => {
  it('Kulinarisch etabliert ab 20 gemeinsamen Rezepten und NPMI > 0,1', () => {
    expect(evidenz(aroma(0.2), kul(20, 0.2)).label).toBe('Kulinarisch etabliert')
    expect(evidenz(aroma(0.2), kul(19, 0.2)).label).toBe('Hypothese')
  })
  it('Molekular belegt bei hoher molekularer Überlappung mit ≥ 3 geteilten Stoffen', () => {
    expect(evidenz(aroma(0.9), kul(0, -0.5)).label).toBe('Molekular belegt')
    expect(evidenz(aroma(0.9, 0.9, 2), null).label).toBe('Hypothese')
  })
  it('vergibt beide Abzeichen, wenn beides zutrifft', () => {
    expect(evidenz(aroma(0.9), kul(50, 0.3)).abzeichen).toEqual(['Kulinarisch etabliert', 'Molekular belegt'])
  })
  it('Überraschung: hohe Aromaüberlappung, aber selten zusammen – nur mit Rezeptdaten', () => {
    expect(evidenz(aroma(0.9), kul(1, -0.3)).ueberraschung).toBe(true)
    expect(evidenz(aroma(0.9), kul(100, 0.3)).ueberraschung).toBe(false)
    expect(evidenz(aroma(0.9), null).ueberraschung).toBe(false)
    expect(evidenz(aroma(0.5), kul(0, -0.5)).ueberraschung).toBe(false)
  })
})

import { beforeAll, describe, expect, it } from 'vitest'
import { loadDatasetNode } from './data/loadNode'
import { PairingEngine } from './scoring'
import { charakter, DUFTWELTEN, RAD_REIHENFOLGE, weltProfil } from './sensorik'
import { FAMILIEN } from './types'

let engine: PairingEngine
beforeAll(() => {
  engine = new PairingEngine(loadDatasetNode())
})

describe('Duftwelten', () => {
  it('jede Aromafamilie gehört zu genau einer Duftwelt', () => {
    expect([...RAD_REIHENFOLGE].sort()).toEqual([...FAMILIEN].sort())
    expect(new Set(DUFTWELTEN.flatMap((w) => w.familien)).size).toBe(FAMILIEN.length)
  })
  it('Weltprofil summiert sich wie das Familienprofil auf 1', () => {
    const p = engine.profile.get('tomate')!
    expect(weltProfil(p).reduce((s, w) => s + w.anteil, 0)).toBeCloseTo(1, 5)
  })
})

describe('Harmonie oder Kontrast', () => {
  it('Kaffee–Kakao: ähnliche Düfte und ausgleichende Gegensätze', () => {
    expect(charakter(engine.pair('kaffee', 'kakao')).typ).toBe('beides')
  })
  it('Avocado–Limette: Kontrast, Säure schneidet Fett', () => {
    const c = charakter(engine.pair('avocado', 'limette'))
    expect(c.typ).toBe('kontrast')
    expect(c.gegensaetze).toContain('Säure schneidet Fett')
  })
  it('ohne Aromadaten: Harmonie unbekannt statt 0', () => {
    const c = charakter(engine.pair('lachs', 'zitrone'))
    expect(c.harmonie).toBeNull()
    expect(c.typ).toBe('kontrast')
  })
})

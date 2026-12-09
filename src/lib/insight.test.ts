import { beforeAll, describe, expect, it } from 'vitest'
import { loadDatasetNode } from './data/loadNode'
import { belastbarkeit, zusammenfassung } from './insight'
import { PairingEngine } from './scoring'

let engine: PairingEngine
beforeAll(() => {
  engine = new PairingEngine(loadDatasetNode())
})

describe('Zusammenfassung und Belastbarkeit', () => {
  it('Tomate–Basilikum: Rezepte häufiger als zufällig, gut belegt', () => {
    const r = engine.pair('tomate', 'basilikum')
    expect(zusammenfassung(engine, r)).toMatch(/häufiger kombiniert als zufällig/)
    expect(belastbarkeit(r).stufe).toBe('hoch')
  })
  it('Erdbeere–Basilikum: in Rezepten eher gemieden', () => {
    expect(zusammenfassung(engine, engine.pair('erdbeere', 'basilikum'))).toMatch(/eher gemieden/)
  })
  it('ohne Aroma- und mit wenig Rezeptdaten: geringe Belastbarkeit mit Gründen', () => {
    const r = engine.pair('sesamoel', 'wasabi')
    const b = belastbarkeit(r)
    expect(b.stufe).toBe('gering')
    expect(b.gruende.length).toBeGreaterThan(0)
  })
})

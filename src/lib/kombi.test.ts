import { beforeAll, describe, expect, it } from 'vitest'
import { loadDatasetNode } from './data/loadNode'
import { kombi, vorschlaege } from './kombi'
import { PairingEngine } from './scoring'

let engine: PairingEngine
beforeAll(() => {
  engine = new PairingEngine(loadDatasetNode())
})

describe('Kombination', () => {
  it('bewertet alle Paare und zieht zum schwächsten Paar', () => {
    const k = kombi(engine, ['tomate', 'mozzarella', 'basilikum'])
    expect(k.paare).toHaveLength(3)
    expect(k.schwaechstes.score).toBe(Math.min(...k.paare.map((p) => p.score)))
    expect(k.score).toBeLessThanOrEqual(Math.round(k.mittel))
    expect(k.score).toBeGreaterThanOrEqual(k.schwaechstes.score)
  })
  it('ist unabhängig von der Reihenfolge', () => {
    expect(kombi(engine, ['kakao', 'kaffee', 'orange']).score).toBe(kombi(engine, ['orange', 'kakao', 'kaffee']).score)
  })
  it('erkennt Fett ohne Säure und schlägt eine saure Zutat vor', () => {
    const k = kombi(engine, ['speck', 'parmesan', 'sahne'])
    const h = k.hinweise.find((x) => x.titel === 'Fett ohne Säure')
    expect(h).toBeDefined()
    const v = vorschlaege(engine, ['speck', 'parmesan', 'sahne'], k.hinweise)
    expect(v.some((x) => x.behebt === 'Fett ohne Säure')).toBe(true)
  })
  it('Vorschläge enthalten keine gewählten oder ausgeblendeten Zutaten', () => {
    const z = ['erdbeere', 'basilikum', 'zitrone']
    const k = kombi(engine, z)
    const erst = vorschlaege(engine, z, k.hinweise)[0].slug
    const v = vorschlaege(engine, z, k.hinweise, [erst])
    expect(v.map((x) => x.slug)).not.toContain(erst)
    for (const s of z) expect(v.map((x) => x.slug)).not.toContain(s)
  })
})

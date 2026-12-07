import { describe, expect, it } from 'vitest'
import { tasteScore } from './taste'
import { textureScore } from './texture'
import { profil, textur } from './fixtures'

describe('Geschmacksbalance', () => {
  const neutral = profil({})
  it('ist neutral 0,5 ohne Wechselwirkungen', () => {
    expect(tasteScore(neutral, neutral).wert).toBe(0.5)
  })
  it('belohnt süß ↔ sauer, Säure ↔ Fett und Umami-Synergie', () => {
    expect(tasteScore(profil({ suess: 1 }), profil({ sauer: 1 })).wert).toBeGreaterThan(0.6)
    expect(tasteScore(profil({ fett: 1 }), profil({ sauer: 0.67 })).wert).toBeGreaterThan(0.6)
    const r = tasteScore(profil({ umami: 1 }), profil({ umami: 1 }))
    expect(r.wert).toBeGreaterThan(0.75)
    expect(r.beitraege[0].text).toBe('Umami-Synergie')
  })
  it('bestraft gehäufte Bitterkeit und Säure', () => {
    expect(tasteScore(profil({ bitter: 1 }), profil({ bitter: 1 })).wert).toBeLessThan(0.3)
    expect(tasteScore(profil({ sauer: 1 }), profil({ sauer: 1 })).wert).toBeLessThan(0.5)
  })
  it('bleibt in [0, 1] und ist symmetrisch', () => {
    const a = profil({ suess: 1, sauer: 1, salzig: 1, bitter: 1, umami: 1, fett: 1 })
    const b = profil({ sauer: 0.33, bitter: 0.67 })
    const x = tasteScore(a, b).wert
    expect(x).toBeGreaterThanOrEqual(0)
    expect(x).toBeLessThanOrEqual(1)
    expect(tasteScore(b, a).wert).toBeCloseTo(x)
  })
})

describe('Textur und trigeminale Reize', () => {
  const g = profil({})
  it('Fett/Cremigkeit mildert Schärfe', () => {
    const r = textureScore(textur({ scharf: 1 }), textur({ cremig: 1 }), g, g)
    expect(r.wert).toBeGreaterThan(0.6)
    expect(r.beitraege.some((b) => b.text.includes('Schärfe'))).toBe(true)
  })
  it('bestraft doppelte Schärfe und doppelte Adstringenz', () => {
    expect(textureScore(textur({ scharf: 1 }), textur({ scharf: 1 }), g, g).wert).toBeLessThan(0.4)
    expect(textureScore(textur({ adstringierend: 1 }), textur({ adstringierend: 1 }), g, g).wert).toBeLessThan(0.4)
  })
  it('belohnt knusprig ↔ cremig', () => {
    expect(textureScore(textur({ knusprig: 1 }), textur({ cremig: 1 }), g, g).wert).toBeGreaterThan(0.6)
  })
  it('nutzt den Fettgehalt aus dem Geschmacksprofil gegen Schärfe', () => {
    const fett = profil({ fett: 1 })
    expect(textureScore(textur({ scharf: 1 }), textur({}), g, fett).wert).toBeGreaterThan(0.6)
  })
})

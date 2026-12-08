/**
 * Verständliche Zusammenfassung und Belastbarkeit eines Paars – ausschließlich aus den bereits berechneten
 * Teilergebnissen abgeleitet (keine zusätzlichen Annahmen).
 */
import { REGION_NAME } from './format'
import type { PairingEngine, PairResult } from './scoring'
import { FAMILIEN, pairKey } from './types'

/** Ein bis drei kurze Sätze: was verbindet, was ergänzt sich, was sagen die Rezepte. */
export function zusammenfassung(engine: PairingEngine, r: PairResult): string {
  const saetze: string[] = []
  const pa = engine.profile.get(r.a)
  const pb = engine.profile.get(r.b)
  if (r.aroma && pa && pb) {
    const fam = FAMILIEN.map((f) => ({ f, v: Math.min(pa[f], pb[f]) }))
      .filter((x) => x.v >= 0.06)
      .sort((x, y) => y.v - x.v)
      .slice(0, 2)
      .map((x) => adjektiv(x.f))
    if (fam.length) saetze.push(`Beide teilen ${fam.join(' und ')} Duftnoten`)
    else if (r.aroma.geteilt.length > 0) saetze.push(`Beide haben ${r.aroma.geteilt.length} Aromastoffe gemeinsam, aber unterschiedliche Duftprofile`)
    else saetze.push('Die Aromen ergänzen sich eher, als dass sie sich überschneiden')
  }
  const regeln = [...r.geschmack.beitraege, ...r.textur.beitraege]
  const plus = regeln.filter((b) => b.delta > 0.03).sort((x, y) => y.delta - x.delta)[0]
  const minus = regeln.filter((b) => b.delta < -0.03).sort((x, y) => x.delta - y.delta)[0]
  if (plus) saetze.push(klein(plus.text))
  if (minus) saetze.push(`Vorsicht: ${klein(minus.text)}`)
  const k = r.kulinarisch
  if (k) {
    const faktor = k.gemeinsam / Math.max(k.erwartet, 0.5)
    const reg = topRegion(engine, r)
    if (k.gemeinsam >= 5 && faktor >= 1.5)
      saetze.push(`In Rezepten ${faktor >= 3 ? 'deutlich ' : ''}häufiger kombiniert als zufällig${reg ? `, besonders in ${reg}` : ''}`)
    else if (k.erwartet >= 3 && faktor <= 0.5) saetze.push('In Rezepten eher gemieden')
    else if (k.gemeinsam === 0 && k.erwartet < 3) saetze.push('In den Rezeptdaten bisher kaum gemeinsam vertreten')
  }
  return saetze.length ? saetze.map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join('. ') + '.' : 'Zu diesem Paar gibt es wenig Daten.'
}

/** „süß/karamellig“ → „süße“, „zitrus“ → „zitrusartige“ (attributiv, Plural) */
const adjektiv = (f: string) => {
  const w = f.split('/')[0]
  return w === 'zitrus' ? 'zitrusartige' : `${w}e`
}

const klein = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

function topRegion(engine: PairingEngine, r: PairResult): string | null {
  const pr = engine.data.recipes.paar_region[pairKey(r.a, r.b)]
  if (!pr) return null
  const best = Object.entries(pr)
    .filter(([, n]) => n >= 5)
    .map(([reg, n]) => ({ reg, anteil: n / (engine.data.recipes.regionen[reg] || 1) }))
    .sort((x, y) => y.anteil - x.anteil)[0]
  return best ? (REGION_NAME[best.reg] ?? best.reg) : null
}

export type Belastbarkeit = 'hoch' | 'mittel' | 'gering'

/** Wie gut der Score durch Daten gestützt ist (nicht: wie gut das Paar ist). */
export function belastbarkeit(r: PairResult): { stufe: Belastbarkeit; gruende: string[] } {
  const gruende: string[] = []
  const aromaGut = !!r.aroma && r.aroma.geteilt.length >= 3
  const rezeptGut = !!r.kulinarisch && Math.max(r.kulinarisch.gemeinsam, r.kulinarisch.erwartet) >= 10
  if (!r.aroma) gruende.push('keine Aromadaten für mindestens eine Zutat')
  else if (!aromaGut) gruende.push('nur wenige gemeinsame Aromastoffe')
  if (!r.kulinarisch) gruende.push('keine Rezeptdaten für mindestens eine Zutat')
  else if (!rezeptGut) gruende.push('zu wenige Rezepte für eine sichere Aussage')
  const stufe: Belastbarkeit = aromaGut && rezeptGut ? 'hoch' : aromaGut || rezeptGut ? 'mittel' : 'gering'
  return { stufe, gruende }
}

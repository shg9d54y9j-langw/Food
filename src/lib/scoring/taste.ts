/**
 * Geschmacksbalance (süß, sauer, salzig, bitter, umami, Fett), regelbasiert.
 *
 * G = clamp(0,5 + Σ Beiträge, 0, 1). Grundlage sind gut belegte Wechselwirkungen der Geschmacksforschung:
 * - Mischungsunterdrückung: Süße bzw. Salz dämpfen wahrgenommene Bitterkeit; Süße und Säure mildern sich gegenseitig
 *   (Keast & Breslin 2003, Food Qual. Prefer. 14:111–124).
 * - Umami-Synergie und Salz-Umami-Verstärkung (Yamaguchi 1967; Keast & Breslin 2003).
 * - Säure „schneidet“ Fett (wahrgenommene Fettigkeit/Schwere sinkt) – kulinarisch etabliert, sensorisch als
 *   Kontrast zwischen Mundgefühl und Geschmack beschrieben.
 * - Überladung: Gleichsinnige Häufung von Bitterkeit, Säure oder Salz wirkt unausgewogen.
 * Die Gewichte der Regeln sind Modellannahmen und in der App sichtbar.
 */
import type { GeschmackKey } from '../types'

export type Profil = Record<GeschmackKey, number>

export interface Beitrag {
  text: string
  delta: number
}

export interface RegelErgebnis {
  wert: number
  beitraege: Beitrag[]
}

const cross = (a: Profil, b: Profil, x: GeschmackKey, y: GeschmackKey) => Math.min(a[x], b[y]) + Math.min(b[x], a[y])
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

export function tasteScore(a: Profil, b: Profil): RegelErgebnis {
  const beitraege: Beitrag[] = []
  const add = (text: string, delta: number) => {
    if (Math.abs(delta) >= 0.005) beitraege.push({ text, delta })
  }

  add('Süße und Säure gleichen sich aus', 0.2 * cross(a, b, 'suess', 'sauer'))
  add('Salz hebt Süße hervor', 0.1 * cross(a, b, 'salzig', 'suess'))
  add('Salz dämpft Bitterkeit', 0.15 * cross(a, b, 'salzig', 'bitter'))
  add('Süße mildert Bitterkeit', 0.1 * cross(a, b, 'suess', 'bitter'))
  add('Säure schneidet Fett', 0.2 * cross(a, b, 'sauer', 'fett'))
  add('Umami-Synergie', 0.3 * Math.min(a.umami, b.umami))
  add('Salz verstärkt Umami', 0.1 * cross(a, b, 'salzig', 'umami'))

  const over = (key: GeschmackKey, limit: number, label: string, factor: number) => {
    const sum = a[key] + b[key]
    if (sum > limit) add(label, -factor * (sum - limit))
  }
  over('bitter', 1.0, 'Zu viel Bitterkeit zusammen', 0.6)
  over('sauer', 1.34, 'Zu viel Säure zusammen', 0.5)
  over('salzig', 1.34, 'Zu viel Salz zusammen', 0.5)
  over('fett', 1.34, 'Sehr fett und schwer zusammen', 0.3)

  const wert = clamp01(0.5 + beitraege.reduce((s, x) => s + x.delta, 0))
  beitraege.sort((x, y) => Math.abs(y.delta) - Math.abs(x.delta))
  return { wert, beitraege }
}

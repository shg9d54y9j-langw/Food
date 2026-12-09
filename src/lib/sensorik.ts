/**
 * Darstellung nach Vorbildern der Sensorik:
 * - Duftwelten: Die 13 Aromafamilien werden – wie im Aromarad der Weinsensorik (Noble et al. 1987) – in wenige
 *   Obergruppen geordnet. Das Rad liest sich von außen (konkret) nach innen (allgemein).
 * - Harmonie vs. Kontrast: In der Kulinarik und Getränkebegleitung werden Paare entweder über Ähnlichkeit
 *   (gemeinsame Aromen verstärken sich) oder über Gegensätze (z. B. Säure gegen Fett, Süße gegen Bitterkeit)
 *   gebildet. Die Einordnung hier leitet sich nur aus den Teilscores des Modells ab – sie ist keine eigene Messung.
 *
 * Farben: kategoriale Palette, Reihenfolge so gewählt, dass benachbarte Felder im Rad auch bei Farbsehschwäche
 * unterscheidbar sind (geprüft mit dem Palettenvalidator, hell und dunkel). Jede Duftwelt trägt zusätzlich
 * Emoji und Namen – Farbe ist nie das einzige Merkmal.
 */
import type { PairResult } from './scoring'
import type { FamilienProfil } from './scoring/families'
import { FAMILIEN, type Familie } from './types'

export interface Duftwelt {
  key: string
  name: string
  emoji: string
  familien: Familie[]
  farbe: string
}

export const DUFTWELTEN: Duftwelt[] = [
  { key: 'frucht', name: 'Frucht', emoji: '🍑', familien: ['fruchtig', 'zitrus'], farbe: 'var(--dw-frucht)' },
  { key: 'gruen', name: 'Grün & Kräuter', emoji: '🌿', familien: ['grün', 'kräuterig'], farbe: 'var(--dw-gruen)' },
  { key: 'wuerze', name: 'Würze & Holz', emoji: '🌶️', familien: ['würzig', 'holzig/harzig'], farbe: 'var(--dw-wuerze)' },
  { key: 'herzhaft', name: 'Herzhaft & Erde', emoji: '🍄', familien: ['fleischig/herzhaft', 'schwefelig/lauchig', 'erdig/pilzig'], farbe: 'var(--dw-herzhaft)' },
  { key: 'bluete', name: 'Blüte', emoji: '🌸', familien: ['blumig'], farbe: 'var(--dw-bluete)' },
  { key: 'suess', name: 'Süß & Röstig', emoji: '🍯', familien: ['süß/karamellig', 'nussig/geröstet'], farbe: 'var(--dw-suess)' },
  { key: 'milch', name: 'Milch & Fett', emoji: '🧈', familien: ['fettig/milchig'], farbe: 'var(--dw-milch)' },
]

export const FAMILIE_EMOJI: Record<Familie, string> = {
  fruchtig: '🍓',
  zitrus: '🍋',
  blumig: '🌸',
  grün: '🌱',
  kräuterig: '🌿',
  würzig: '🌶️',
  'süß/karamellig': '🍯',
  'nussig/geröstet': '🌰',
  'fettig/milchig': '🧈',
  'erdig/pilzig': '🍄',
  'schwefelig/lauchig': '🧅',
  'fleischig/herzhaft': '🥩',
  'holzig/harzig': '🌲',
}

/** Reihenfolge der Familien im Rad: nach Duftwelten gruppiert */
export const RAD_REIHENFOLGE: Familie[] = DUFTWELTEN.flatMap((w) => w.familien)

export const weltVon = (f: Familie): Duftwelt => DUFTWELTEN.find((w) => w.familien.includes(f))!

export function weltProfil(p: FamilienProfil): { welt: Duftwelt; anteil: number }[] {
  return DUFTWELTEN.map((welt) => ({ welt, anteil: welt.familien.reduce((s, f) => s + (p[f] ?? 0), 0) })).sort((x, y) => y.anteil - x.anteil)
}

export const hauptwelt = (p: FamilienProfil | undefined): Duftwelt | null => (p ? weltProfil(p)[0].welt : null)

/** Stärkste Familien eines Profils */
export const topFamilien = (p: FamilienProfil, n = 3): Familie[] =>
  FAMILIEN.filter((f) => p[f] > 0)
    .sort((x, y) => p[y] - p[x])
    .slice(0, n)

const KATEGORIE_EMOJI: Record<string, string> = {
  Beeren: '🫐',
  Fisch: '🐟',
  Fleisch: '🥩',
  Gemüse: '🥕',
  Getreide: '🌾',
  Getränke: '☕',
  Gewürze: '🌶️',
  Hülsenfrüchte: '🫘',
  Kräuter: '🌿',
  Käse: '🧀',
  Meeresfrüchte: '🦐',
  Milchprodukte: '🥛',
  'Nüsse & Samen': '🥜',
  Obst: '🍎',
  Pilze: '🍄',
  Zitrus: '🍋',
}
export const kategorieEmoji = (k: string) => KATEGORIE_EMOJI[k] ?? '🍽️'

// ---------------------------------------------------------------------------------------------
// Harmonie oder Kontrast?

export type PaarTyp = 'harmonie' | 'kontrast' | 'beides' | 'offen'

export interface Charakter {
  typ: PaarTyp
  /** 0–1: Ähnlichkeit der Düfte (Aroma-Teilscore) oder null ohne Aromadaten */
  harmonie: number | null
  /** 0–1: Stärke der ausgleichenden Gegensätze (positive Regeln aus Geschmack und Textur) */
  kontrast: number
  /** Regeln, die den Kontrast tragen (absteigend) */
  gegensaetze: string[]
}

/** Regeln, die Ähnlichkeit statt Gegensatz beschreiben, zählen nicht zum Kontrast */
const KEIN_KONTRAST = new Set(['Umami-Synergie', 'Salz verstärkt Umami'])
const KONTRAST_VOLL = 0.25
export const HARMONIE_AB = 0.6
export const KONTRAST_AB = 0.5

export function charakter(r: PairResult): Charakter {
  const pos = [...r.geschmack.beitraege, ...r.textur.beitraege].filter((b) => b.delta > 0 && !KEIN_KONTRAST.has(b.text)).sort((x, y) => y.delta - x.delta)
  const kontrast = Math.min(1, pos.reduce((s, b) => s + b.delta, 0) / KONTRAST_VOLL)
  const harmonie = r.aroma ? r.aroma.wert : null
  const h = (harmonie ?? 0) >= HARMONIE_AB
  const k = kontrast >= KONTRAST_AB
  const typ: PaarTyp = h && k ? 'beides' : h ? 'harmonie' : k ? 'kontrast' : 'offen'
  return { typ, harmonie, kontrast, gegensaetze: pos.filter((b) => b.delta >= 0.02).map((b) => b.text) }
}

export const TYP_INFO: Record<PaarTyp, { emoji: string; titel: string; text: string }> = {
  harmonie: { emoji: '🤝', titel: 'Harmonie-Paar', text: 'Ähnliche Düfte verstärken sich gegenseitig.' },
  kontrast: { emoji: '⚡', titel: 'Kontrast-Paar', text: 'Gegensätze gleichen sich im Mund aus.' },
  beides: { emoji: '✨', titel: 'Harmonie & Kontrast', text: 'Ähnliche Düfte und dazu ausgleichende Gegensätze.' },
  offen: { emoji: '🧪', titel: 'Eigenständig', text: 'Weder deutlich ähnlich noch deutlich gegensätzlich – zum Ausprobieren.' },
}

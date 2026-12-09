/**
 * Eigene Tuschezeichnungen (48×48) statt Emojis: Kontur, Schraffur und ein versetzter zweiter Strich wie bei einer
 * Federskizze. Der Filter #tusche (siehe SkizzenFilter, einmal im Layout) gibt den Linien eine leichte Unruhe.
 * Farbe: currentColor – schwarz auf hellem, hell auf dunklem Grund.
 */
import type { SVGProps } from 'react'

type Strich = string | { d: string; t?: string; dash?: boolean }
interface Motiv {
  linien: Strich[]
  schraffur?: string[]
}

const kreis = (cx: number, cy: number, r: number, ry = r) => `M${cx - r} ${cy} a${r} ${ry} 0 1 0 ${2 * r} 0 a${r} ${ry} 0 1 0 ${-2 * r} 0`
const blatt5 = Array.from({ length: 5 }, (_, i) => ({ d: 'M24 20 C19 13 21 7 24 7 C27 7 29 13 24 20', t: `rotate(${i * 72} 24 21)` }))

const MOTIVE = {
  erdbeere: {
    linien: ['M24 15 C33 13 39 18 37 27 C35 36 28 42 24 43 C20 42 13 36 11 27 C9 18 15 13 24 15Z', 'M17 14 C20 11 22 12 24 15 C26 12 28 11 31 14 M24 15 L24 7', 'M18 21 l1 1.6 M24 20 l.8 1.7 M30 21 l-.5 1.7 M20 28 l1 1.5 M27 28 l.6 1.6 M23 35 l.8 1.5 M16 27 l.5 1.4 M32 27 l-.4 1.5'],
    schraffur: ['M33 29 L28 37', 'M35 24 L30 33', 'M30 33 L26 39'],
  },
  zitrone: {
    linien: ['M8 25 C10 16 18 12 25 12 C33 12 39 17 41 23 C42 25 43 25 44 25 C43 27 41 27 40 29 C37 35 31 38 24 38 C16 38 10 33 8 27 C6 26 5 26 4 25 C5 24 7 24 8 25Z', 'M15 20 l.8 .6 M22 17 l.8 .4 M30 18 l.8 .6 M35 23 l.6 .8'],
    schraffur: ['M14 31 L20 35', 'M20 32 L27 36', 'M27 32 L33 34'],
  },
  bluete: {
    linien: [...blatt5, kreis(24, 21, 3), 'M24 24 C24 31 23 37 24 44', 'M24 36 C28 33 32 33 34 34 C31 37 27 37 24 36'],
    schraffur: ['M23 22 L25 20', 'M27 35 L29 34'],
  },
  spross: {
    linien: ['M24 44 C24 36 24 30 25 24', 'M25 26 C21 18 14 17 9 19 C12 26 19 28 25 26Z', 'M25 24 C28 15 35 12 40 13 C38 21 32 25 25 24Z', 'M12 44 L36 44'],
    schraffur: ['M24 26 L14 21', 'M25 24 L36 15', 'M15 44 L13 46', 'M21 44 L19 46', 'M28 44 L26 46', 'M34 44 L32 46'],
  },
  blatt: {
    linien: ['M10 40 C10 24 20 10 38 8 C40 26 28 38 10 40Z', 'M10 40 C18 30 26 20 36 11', 'M10 40 L6 44'],
    schraffur: ['M16 33 L14 26', 'M20 28 L19 20', 'M25 23 L25 15', 'M17 33 L24 33', 'M21 28 L29 28', 'M26 22 L33 21'],
  },
  chili: {
    linien: ['M14 14 C16 26 22 36 36 42 C40 43 41 40 38 38 C28 32 24 24 23 13 C22 10 16 10 14 14Z', 'M18 12 C18 8 20 5 24 4', 'M15 13 C17 10 21 10 23 12'],
    schraffur: ['M23 25 L26 23', 'M26 30 L29 28', 'M30 34 L33 32', 'M18 18 C20 26 25 33 32 38'],
  },
  honig: {
    linien: ['M14 18 L34 18 C38 22 38 38 34 42 L14 42 C10 38 10 22 14 18Z', 'M13 13 L35 13 L35 18 L13 18Z', 'M20 18 C20 22 21 24 21 26 C21 28 19 28 19 26 C19 24 20 22 20 18', 'M16 30 L32 30 M16 35 L32 35'],
    schraffur: ['M30 20 L35 25', 'M29 37 L33 41', 'M16 14 L18 17', 'M22 14 L24 17', 'M28 14 L30 17'],
  },
  nuss: {
    linien: ['M24 12 C33 12 38 20 38 28 C38 36 32 42 24 42 C16 42 10 36 10 28 C10 20 15 12 24 12Z', 'M13 21 C17 17 31 17 35 21 C33 15 29 11 24 11 C19 11 15 15 13 21Z', 'M24 11 L25 6'],
    schraffur: ['M16 21 L18 18', 'M21 20 L22 17', 'M27 20 L26 17', 'M32 21 L30 18', 'M31 29 L27 38', 'M35 28 L30 37'],
  },
  butter: {
    linien: ['M8 22 L28 14 L42 20 L22 28 Z', 'M8 22 L8 32 L22 38 L22 28', 'M22 38 L42 30 L42 20', 'M25 18 C29 15 34 16 36 19'],
    schraffur: ['M26 33 L26 28', 'M30 31 L30 26', 'M34 30 L34 24', 'M38 28 L38 23'],
  },
  pilz: {
    linien: ['M6 26 C6 14 16 8 24 8 C32 8 42 14 42 26 C34 24 14 24 6 26Z', 'M19 25 C18 32 17 38 16 42 L32 42 C31 38 30 32 29 25', `${kreis(16, 16, 2)} ${kreis(28, 13, 2.5)} ${kreis(34, 19, 1.5)}`],
    schraffur: ['M12 25 L14 27', 'M18 24.5 L19 27', 'M24 24 L24 26.5', 'M30 24.5 L29 27', 'M36 25 L34 27', 'M27 30 L26 40', 'M29.5 31 L29 40'],
  },
  zwiebel: {
    linien: ['M24 8 C25 14 30 16 35 20 C41 25 40 36 33 40 C28 43 20 43 15 40 C8 36 7 25 13 20 C18 16 23 14 24 8Z', 'M24 12 C24 18 20 22 18 28 C17 34 19 39 22 42 M24 12 C25 18 29 22 31 28 C32 34 30 39 27 42', 'M21 42 L19 46 M24 43 L24 46 M27 42 L29 46 M24 8 L23 3 M24 8 L26 4'],
    schraffur: ['M34 27 L36 32', 'M33 33 L34 37'],
  },
  fleisch: {
    linien: ['M10 20 C14 11 30 9 38 15 C44 20 42 30 36 34 C30 38 26 34 20 38 C13 42 6 32 10 20Z', 'M14 21 C17 15 29 13 35 17 C39 21 38 28 33 30', kreis(24, 24, 3)],
    schraffur: ['M16 30 C19 28 21 30 23 28', 'M28 24 C30 22 32 24 33 22', 'M30 33 L34 29', 'M26 35 L30 31'],
  },
  zapfen: {
    linien: ['M24 6 C31 12 34 22 32 32 C30 39 27 43 24 44 C21 43 18 39 16 32 C14 22 17 12 24 6Z', 'M18 16 Q24 20 30 16 M16 23 Q24 28 32 23 M16 30 Q24 35 32 30 M18 37 Q24 41 30 37', 'M24 6 L24 2'],
    schraffur: ['M24 9 L24 44', 'M20 13 L28 41', 'M28 13 L20 41'],
  },
  birne: {
    linien: ['M24 10 C28 10 29 15 30 19 C31 23 38 27 38 34 C38 40 32 44 24 44 C16 44 10 40 10 34 C10 27 17 23 18 19 C19 15 20 10 24 10Z', 'M24 10 C24 7 25 5 27 4', 'M25 7 C28 4 33 4 35 6 C32 9 28 9 25 7Z'],
    schraffur: ['M31 33 L27 41', 'M34 31 L30 40', 'M36 34 L33 40'],
  },
  beeren: {
    linien: [kreis(17, 29, 7), kreis(31, 28, 7), kreis(24, 39, 6), 'M24 21 C24 15 27 9 33 6 M24 21 C22 16 18 13 14 13', 'M17 27.5 l0 3 M15.5 29 l3 0 M31 26.5 l0 3 M29.5 28 l3 0'],
    schraffur: ['M20 33 L23 30', 'M34 32 L37 29', 'M26 43 L29 40'],
  },
  fisch: {
    linien: ['M6 24 C12 14 26 12 36 20 L44 13 L42 24 L44 35 L36 28 C26 36 12 34 6 24Z', kreis(13, 22, 1.2), 'M18 18 C16 22 16 26 18 30', 'M22 16 L28 12 L30 18'],
    schraffur: ['M22 22 Q24 24 22 26', 'M26 20 Q28 23 26 26', 'M30 21 Q32 24 30 27', 'M26 26 Q28 29 26 31', 'M22 26 Q24 28 22 30'],
  },
  karotte: {
    linien: ['M30 12 C36 14 37 20 34 24 L12 42 C10 43 9 42 10 40 L26 16 C27 13 28 12 30 12Z', 'M31 12 C30 7 31 4 33 3 M32 12 C35 8 39 7 42 8 M33 13 C37 12 41 14 43 16'],
    schraffur: ['M18 31 L21 34', 'M22 26 L25 29', 'M26 21 L29 24', 'M15 36 L17 38'],
  },
  aehre: {
    linien: ['M24 44 L24 16', 'M24 34 C19 33 17 29 18 26 C21 27 24 30 24 34 C29 33 31 29 30 26 C27 27 24 30 24 34', 'M24 28 C19 27 17 23 18 20 C21 21 24 24 24 28 C29 27 31 23 30 20 C27 21 24 24 24 28', 'M24 22 C19 21 17 17 18 14 C21 15 24 18 24 22 C29 21 31 17 30 14 C27 15 24 18 24 22', 'M24 16 C21 13 22 8 24 6 C26 8 27 13 24 16'],
    schraffur: ['M18 20 L13 14', 'M30 20 L35 14', 'M18 26 L12 21', 'M30 26 L36 21'],
  },
  tasse: {
    linien: ['M10 18 L34 18 L32 38 C31 41 29 42 26 42 L18 42 C15 42 13 41 12 38 Z', 'M34 22 C40 22 41 30 33 32', 'M6 43 C12 46 32 46 38 43', 'M17 13 C15 10 19 8 17 5 M23 13 C21 10 25 8 23 5 M29 13 C27 10 31 8 29 5'],
    schraffur: ['M28 22 L27 38', 'M31 22 L29.5 37'],
  },
  bohne: {
    linien: ['M14 14 C22 8 32 12 30 20 C29 24 24 24 24 30 C24 38 14 40 10 32 C7 26 8 18 14 14Z', 'M20 22 C22 23 23 25 22 27', 'M30 26 C36 23 42 28 40 35 C38 41 30 42 28 37 C27 34 30 33 30 30 C30 28 29 27 30 26Z'],
    schraffur: ['M12 30 L16 26', 'M14 34 L19 29', 'M34 37 L38 33'],
  },
  kaese: {
    linien: ['M6 24 L38 13 L42 22 L42 36 L6 38 Z', 'M6 24 L42 22', `${kreis(14, 31, 2)} ${kreis(26, 31, 3, 2.5)} ${kreis(36, 28, 1.5)}`],
    schraffur: ['M14 21 L19 19.5', 'M23 18 L28 16.5', 'M33 16 L36 15'],
  },
  muschel: {
    linien: ['M24 40 C14 38 6 30 6 20 C12 12 36 12 42 20 C42 30 34 38 24 40Z', 'M18 40 L30 40 L28 44 L20 44 Z'],
    schraffur: ['M24 40 L10 18', 'M24 40 L16 15', 'M24 40 L24 13', 'M24 40 L32 15', 'M24 40 L38 18'],
  },
  flasche: {
    linien: ['M19 6 L29 6 L29 12 C29 14 34 16 34 22 L34 40 C34 42 32 44 30 44 L18 44 C16 44 14 42 14 40 L14 22 C14 16 19 14 19 12 Z', 'M19 9 L29 9', 'M14 24 C20 26 28 22 34 24'],
    schraffur: ['M29 28 L29 40', 'M31.5 27 L31.5 40'],
  },
  apfel: {
    linien: ['M24 15 C18 10 8 13 8 25 C8 36 16 44 24 41 C32 44 40 36 40 25 C40 13 30 10 24 15Z', 'M24 15 C24 11 25 8 27 6', 'M25 10 C28 6 34 6 36 8 C33 11 28 12 25 10Z'],
    schraffur: ['M33 26 L30 36', 'M36 27 L33 37', 'M30 22 L28 30'],
  },
  teller: {
    linien: [kreis(24, 26, 16), kreis(24, 26, 10), 'M3 12 L3 20 M5 12 L5 20 M7 12 L7 20 M3 20 C3 23 7 23 7 20 M5 22 L5 42', 'M45 12 C42 16 42 24 45 26 L45 42'],
    schraffur: ['M30 20 L33 23', 'M31 26 L34 28'],
  },
  harmonie: {
    linien: [kreis(18, 24, 11), kreis(30, 24, 11)],
    schraffur: ['M24 15 L24 33', 'M21.5 17 L21.5 31', 'M26.5 17 L26.5 31'],
  },
  kontrast: {
    linien: [kreis(24, 24, 14), 'M24 10 L24 38'],
    schraffur: ['M12 18 L20 12', 'M11 24 L23 14', 'M12 30 L24 20', 'M14 35 L24 27', 'M18 37 L24 33'],
  },
  beides: {
    linien: [kreis(18, 24, 11), kreis(30, 24, 11)],
    schraffur: ['M9 20 L14 15', 'M8 26 L18 16', 'M10 31 L21 20', 'M14 34 L23 25', 'M24 15 L24 33', 'M26.5 17 L26.5 31'],
  },
  offen: {
    linien: [{ d: kreis(24, 24, 14), dash: true }, 'M20 21 C20 16 28 16 28 21 C28 24 24 25 24 28', 'M24 32 L24 33'],
  },
} satisfies Record<string, Motiv>

export type SkizzeName = keyof typeof MOTIVE

type Props = { name: SkizzeName; size?: number; title?: string } & Omit<SVGProps<SVGSVGElement>, 'name'>

export function Skizze({ name, size = 28, title, ...rest }: Props) {
  const m: Motiv = MOTIVE[name]
  const pfade = m.linien.map((l) => (typeof l === 'string' ? { d: l } : l))
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      {...rest}
    >
      <g filter="url(#tusche)">
        <g strokeWidth={1.7}>
          {pfade.map((p, i) => (
            <path key={i} d={p.d} transform={p.t} strokeDasharray={p.dash ? '3 3.5' : undefined} />
          ))}
        </g>
        <g strokeWidth={0.9} opacity={0.38} transform="translate(0.8 0.6) rotate(-0.8 24 24)">
          {pfade.map((p, i) => (
            <path key={i} d={p.d} transform={p.t} strokeDasharray={p.dash ? '3 3.5' : undefined} />
          ))}
        </g>
        {m.schraffur && (
          <g strokeWidth={0.85} opacity={0.75}>
            {m.schraffur.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
        )}
      </g>
    </svg>
  )
}

/** Einmal pro Seite einbinden: leichte Linienunruhe wie bei Tusche auf Papier */
export function SkizzenFilter() {
  return (
    <svg width="0" height="0" aria-hidden className="absolute" focusable="false">
      <defs>
        <filter id="tusche" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves={2} seed={7} result="rauschen" />
          <feDisplacementMap in="SourceGraphic" in2="rauschen" scale={1.4} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
  )
}

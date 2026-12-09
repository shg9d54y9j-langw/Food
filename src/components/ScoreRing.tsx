import { scoreWort } from '../lib/format'

/** Score-Ring: Bogenlänge = Score; Zahl immer sichtbar (Bedeutung nie nur über Farbe). */
export function ScoreRing({ score, size = 56, stroke, label = true }: { score: number; size?: number; stroke?: number; label?: boolean }) {
  const sw = stroke ?? Math.max(4, size / 11)
  const r = (size - sw) / 2
  const c = 2 * Math.PI * r
  const big = size >= 96
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`Score ${score} von 100 – ${scoreWort(score)}`}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--ring-track)" strokeWidth={sw} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={sw}
          strokeLinecap="round"
          strokeDasharray={`${(c * score) / 100} ${c}`}
          style={{ transition: 'stroke-dasharray .6s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none" aria-hidden>
        <span className={big ? 'text-4xl font-bold tracking-tight' : size >= 48 ? 'text-lg font-bold' : 'text-sm font-bold'}>{score}</span>
        {big && label && <span className="mt-1 text-xs font-medium text-ink-2">{scoreWort(score)}</span>}
      </div>
    </div>
  )
}

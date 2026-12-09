import { LABEL_INFO } from '../lib/format'
import type { EvidenzLabel } from '../lib/scoring'

const STIL: Record<EvidenzLabel, string> = {
  'Kulinarisch etabliert': 'bg-ok-soft text-ok',
  'Molekular belegt': 'bg-mol-soft text-mol',
  Hypothese: 'bg-hyp-soft text-hyp',
}
const SYMBOL: Record<EvidenzLabel, string> = { 'Kulinarisch etabliert': '✓', 'Molekular belegt': '⬡', Hypothese: '?' }

export function EvidenzBadge({ label, kurz = false }: { label: EvidenzLabel; kurz?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${STIL[label]}`}
      title={LABEL_INFO[label].text}
    >
      <span aria-hidden>{SYMBOL[label]}</span>
      {kurz ? LABEL_INFO[label].kurz : label}
    </span>
  )
}

export function UeberraschungBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-accent" title="Hohe Aromaüberlappung, aber selten gemeinsam in Rezepten">
      <span aria-hidden>✦</span>Überraschend
    </span>
  )
}

export function KuratiertHinweis({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center rounded-md border border-dashed border-line px-1.5 py-0.5 text-[11px] font-medium text-ink-3 ${className}`} title="Eigene Einschätzung auf einer Skala 0–3, keine Messung">
      kuratierte Einschätzung
    </span>
  )
}

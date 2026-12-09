/**
 * Venn-Diagramm der geruchsaktiven Aromastoffe zweier Zutaten: nur A · gemeinsam · nur B.
 * Die Überlappung der Kreise wächst mit dem Jaccard-Anteil (gemeinsam / alle), ist also eine Anschauung,
 * keine flächentreue Darstellung – die Zahlen stehen deshalb immer direkt dabei.
 */
export function AromaVenn({ a, b, nA, nB, gemeinsam }: { a: string; b: string; nA: number; nB: number; gemeinsam: number }) {
  const W = 320
  const H = 196
  const r = 74
  const CY = 84
  const alle = nA + nB - gemeinsam
  const j = alle > 0 ? gemeinsam / alle : 0
  const d = 2 * r - (gemeinsam > 0 ? 44 + r * Math.sqrt(j) : 0)
  const xa = W / 2 - d / 2
  const xb = W / 2 + d / 2
  const nurA = nA - gemeinsam
  const nurB = nB - gemeinsam
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto h-auto w-full max-w-[22rem]" role="img" aria-label={`Aromastoffe: nur ${a} ${nurA}, gemeinsam ${gemeinsam}, nur ${b} ${nurB}`}>
        <circle cx={xa} cy={CY} r={r} fill="var(--series-a)" fillOpacity={0.16} stroke="var(--series-a)" strokeWidth={2} />
        <circle cx={xb} cy={CY} r={r} fill="var(--series-b)" fillOpacity={0.16} stroke="var(--series-b)" strokeWidth={2} strokeDasharray="6 4" />
        <text x={xa - r / 2.2} y={CY} textAnchor="middle" dominantBaseline="central" fontSize={20} fontWeight={800} fill="var(--ink)">{nurA}</text>
        <text x={xb + r / 2.2} y={CY} textAnchor="middle" dominantBaseline="central" fontSize={20} fontWeight={800} fill="var(--ink)">{nurB}</text>
        {gemeinsam > 0 && (
          <>
            <text x={W / 2} y={CY} textAnchor="middle" dominantBaseline="central" fontSize={22} fontWeight={800} fill="var(--ink)">{gemeinsam}</text>
            <text x={W / 2} y={H - 4} textAnchor="middle" fontSize={11} fontWeight={600} fill="var(--ink-2)">▲ gemeinsam</text>
          </>
        )}
      </svg>
      <figcaption className="mt-2 flex flex-wrap justify-center gap-x-5 gap-y-1 text-xs text-ink-2">
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full border-2 border-series-a bg-series-a/20" aria-hidden />nur {a}</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full border-2 border-dashed border-series-b bg-series-b/20" aria-hidden />nur {b}</span>
        <span>{Math.round(j * 100)} % aller Stoffe geteilt</span>
      </figcaption>
    </figure>
  )
}

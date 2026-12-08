import { useState } from 'react'
import { IconInfo, IconX } from './Icons'

/** Hinweis zur Grenze der Shared-Compound-Hypothese; schließbar (für die Sitzung). */
export function HypotheseInfo({ schliessbar = true }: { schliessbar?: boolean }) {
  const [zu, setZu] = useState(() => {
    try {
      return schliessbar && sessionStorage.getItem('fp-info-zu') === '1'
    } catch {
      return false
    }
  })
  if (zu) return null
  return (
    <aside className="flex gap-3 rounded-3xl border border-line bg-surface-2 p-4 text-sm" aria-label="Hinweis zur Methode">
      <IconInfo className="mt-0.5 shrink-0 text-accent" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">Gemeinsame Aromastoffe sind kein Naturgesetz</p>
        <p className="mt-1 text-ink-2">
          Dass Zutaten mit vielen gemeinsamen Aromastoffen gut harmonieren, zeigen Rezepte aus Nordamerika und Westeuropa.
          In der ostasiatischen Küche werden dagegen oft gerade Zutaten mit <em>wenig</em> Überschneidung kombiniert
          (Ahn et al. 2011) – und unsere Daten bestätigen das. Der Score ist daher ein Wegweiser, kein Urteil.
        </p>
      </div>
      {schliessbar && (
        <button
          type="button"
          className="self-start rounded-full p-1.5 text-ink-3 hover:bg-surface-3"
          aria-label="Hinweis schließen"
          onClick={() => {
            (() => { try { sessionStorage.setItem('fp-info-zu', '1') } catch { /* ohne Speicher */ } })()
            setZu(true)
          }}
        >
          <IconX width={18} height={18} />
        </button>
      )}
    </aside>
  )
}

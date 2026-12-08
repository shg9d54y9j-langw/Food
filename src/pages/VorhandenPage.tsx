import { useMemo } from 'react'
import { IconPlus, IconX } from '../components/Icons'
import { ScoreRing } from '../components/ScoreRing'
import { SearchBox } from '../components/SearchBox'
import { besteTeilkombis } from '../lib/kombi'
import { href, MAX_VORHANDEN, navigate } from '../lib/router'
import { useEngine } from '../lib/useEngine'

/** „Was habe ich da?“: aus vorhandenen Zutaten die stimmigsten Zweier-, Dreier- und Vierergruppen finden. */
export function VorhandenPage({ z }: { z: string[] }) {
  const engine = useEngine()
  const zs = z.filter((s) => engine.bySlug.has(s))
  const setze = (n: string[]) => navigate({ name: 'vorhanden', z: n })
  const name = (s: string) => engine.bySlug.get(s)!.name
  const ergebnisse = useMemo(
    () => [2, 3, 4].filter((g) => g <= zs.length).map((g) => ({ g, top: besteTeilkombis(engine, zs, g, 3) })),
    [engine, zs],
  )

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Was habe ich da?</h1>
        <p className="mt-1 text-ink-2">Trage ein, was im Kühlschrank oder Vorrat ist (bis zu {MAX_VORHANDEN}). Wir suchen die stimmigsten Kombinationen daraus.</p>
      </header>

      <div className="rounded-[2rem] border border-line bg-surface p-4 shadow-soft sm:p-5">
        {zs.length > 0 && (
          <ul className="mb-3 flex flex-wrap gap-2" aria-label="Vorhandene Zutaten">
            {zs.map((s) => (
              <li key={s} className="flex items-center gap-1 rounded-full bg-surface-2 py-1.5 pr-1.5 pl-4 font-semibold">
                {name(s)}
                <button type="button" onClick={() => setze(zs.filter((x) => x !== s))} className="rounded-full p-1.5 text-ink-3 hover:bg-surface-3" aria-label={`${name(s)} entfernen`}>
                  <IconX width={16} height={16} />
                </button>
              </li>
            ))}
            <li>
              <button type="button" onClick={() => setze([])} className="rounded-full px-3 py-2 text-sm font-semibold text-ink-2 hover:bg-surface-2">Alle entfernen</button>
            </li>
          </ul>
        )}
        {zs.length < MAX_VORHANDEN && <SearchBox label="Vorhandene Zutat hinzufügen" placeholder="Zutat hinzufügen …" onSelect={(s) => setze([...zs, s])} exclude={zs} />}
      </div>

      {zs.length < 2 ? (
        <p className="rounded-3xl border border-dashed border-line p-8 text-center text-ink-2">Mindestens zwei Zutaten eintragen.</p>
      ) : (
        ergebnisse.map(({ g, top }) => (
          <section key={g} className="rounded-[2rem] border border-line bg-surface p-5 sm:p-7">
            <h2 className="text-xl font-bold">{g === 2 ? 'Beste Paare' : `Beste ${g === 3 ? 'Dreier' : 'Vierer'}-Kombinationen`}</h2>
            <ul className="mt-4 space-y-2">
              {top.map((k) => (
                <li key={k.zutaten.join()}>
                  <a href={g === 2 ? href({ name: 'paar', a: k.zutaten[0], b: k.zutaten[1] }) : href({ name: 'vergleich', z: k.zutaten })} className="flex items-center gap-3 rounded-2xl bg-surface-2 px-4 py-3 hover:bg-accent-soft">
                    <ScoreRing score={k.score} size={44} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{k.zutaten.map(name).join(' + ')}</span>
                      {g > 2 && <span className="block text-xs text-ink-2">schwächstes Paar: {name(k.schwaechstes.a)} & {name(k.schwaechstes.b)} ({k.schwaechstes.score})</span>}
                    </span>
                    <IconPlus width={18} height={18} className="shrink-0 text-accent" aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  )
}

import { useId, useMemo, useRef, useState } from 'react'
import { search } from '../lib/search'
import { useEngine } from '../lib/useEngine'
import { IconSearch, IconX } from './Icons'

interface Props {
  onSelect: (slug: string) => void
  placeholder?: string
  size?: 'lg' | 'md'
  autoFocus?: boolean
  exclude?: string[]
  /** Vorschläge bei leerem Feld (z. B. zuletzt gesucht) */
  vorschlaege?: string[]
  vorschlagTitel?: string
  label: string
}

/** Combobox nach ARIA Authoring Practices: Pfeiltasten, Enter, Escape; Treffer mit Kategorie und Synonym-Hinweis. */
export function SearchBox({ onSelect, placeholder, size = 'md', autoFocus, exclude = [], vorschlaege = [], vorschlagTitel, label }: Props) {
  const engine = useEngine()
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  const items = useMemo(() => {
    const pool = engine.data.ingredients.filter((i) => !exclude.includes(i.slug))
    if (!q.trim())
      return vorschlaege
        .map((s) => engine.bySlug.get(s))
        .filter((i): i is NonNullable<typeof i> => !!i && !exclude.includes(i.slug))
        .map((ingredient) => ({ ingredient, treffer: ingredient.name, istSynonym: false, rang: 0 }))
    return search(pool, q, 8)
  }, [q, engine, exclude, vorschlaege])

  const choose = (slug: string) => {
    onSelect(slug)
    setQ('')
    setOpen(false)
    inputRef.current?.blur()
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActive((a) => Math.min(items.length - 1, a + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(0, a - 1))
    } else if (e.key === 'Enter') {
      if (items[active]) {
        e.preventDefault()
        choose(items[active].ingredient.slug)
      }
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  const lg = size === 'lg'
  const showList = open && (items.length > 0 || q.trim().length > 0)

  return (
    <div className="relative w-full">
      <label htmlFor={`${id}-input`} className="sr-only">
        {label}
      </label>
      <div
        className={`flex items-center gap-3 rounded-full border border-line bg-surface shadow-soft transition focus-within:border-accent ${
          lg ? 'h-16 px-6' : 'h-12 px-4'
        }`}
      >
        <IconSearch className="shrink-0 text-ink-3" width={lg ? 24 : 20} height={lg ? 24 : 20} />
        <input
          ref={inputRef}
          id={`${id}-input`}
          role="combobox"
          aria-expanded={showList}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={showList && items[active] ? `${id}-opt-${active}` : undefined}
          autoComplete="off"
          spellCheck={false}
          autoFocus={autoFocus}
          value={q}
          placeholder={placeholder}
          onChange={(e) => {
            setQ(e.target.value)
            setActive(0)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={onKey}
          className={`min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink-3 ${lg ? 'text-xl' : 'text-base'}`}
          style={{ outline: 'none' }}
        />
        {q && (
          <button type="button" onClick={() => setQ('')} className="rounded-full p-1.5 text-ink-3 hover:bg-surface-2" aria-label="Eingabe löschen">
            <IconX width={18} height={18} />
          </button>
        )}
      </div>

      {showList && (
        <ul
          id={`${id}-list`}
          role="listbox"
          aria-label={label}
          className="fade-in absolute inset-x-0 top-full z-30 mt-2 max-h-[60vh] overflow-auto rounded-3xl border border-line bg-surface p-2 shadow-soft"
        >
          {!q.trim() && vorschlagTitel && items.length > 0 && (
            <li role="presentation" className="px-3 pt-1 pb-2 text-xs font-semibold tracking-wide text-ink-3 uppercase">
              {vorschlagTitel}
            </li>
          )}
          {items.map((h, i) => (
            <li
              key={h.ingredient.slug}
              id={`${id}-opt-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(h.ingredient.slug)}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl px-3 py-2.5 ${i === active ? 'bg-surface-2' : ''}`}
            >
              <span className="min-w-0">
                <span className="font-semibold">{h.ingredient.name}</span>
                {h.istSynonym && <span className="ml-2 text-sm text-ink-2">„{h.treffer}“</span>}
              </span>
              <span className="shrink-0 text-xs text-ink-3">{h.ingredient.kategorie}</span>
            </li>
          ))}
          {q.trim() && items.length === 0 && (
            <li role="presentation" className="px-3 py-3 text-sm text-ink-2">
              Nichts gefunden. Probier einen anderen Namen – auch Synonyme wie „Paradeiser“ oder „Marille“ funktionieren.
            </li>
          )}
        </ul>
      )}
    </div>
  )
}

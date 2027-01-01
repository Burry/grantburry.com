import { Input } from '@ui-sdk/react/input'
import { type KeyboardEvent, useEffect, useRef, useState } from 'react'

import { PGP_KEY } from '@/content/pgp-key'
import { LINKS } from '@/content/site'
import { getSettings, setSetting } from '@/lib/settings'
import { emit } from '@/lib/signals'

import { type Effect, run, suggest } from './commands'

interface Entry {
  id: number
  input: string
  lines: readonly string[]
  error: boolean
}

async function copy(what: 'key' | 'email') {
  const email = LINKS.find((link) => link.id === 'email')?.handle ?? ''
  try {
    await navigator.clipboard.writeText(what === 'key' ? PGP_KEY : email)
    return `Copied the ${what}.`
  } catch {
    return 'The browser refused clipboard access.'
  }
}

async function perform(effect: Effect): Promise<string | undefined> {
  switch (effect.type) {
    case 'go':
      document.getElementById(effect.id)?.scrollIntoView()
      return
    case 'open':
      if (effect.href.startsWith('mailto:')) location.assign(effect.href)
      else window.open(effect.href, '_blank', 'noopener')
      return
    case 'copy':
      return copy(effect.what)
    case 'setting': {
      const value = effect.value ?? !getSettings()[effect.name]
      setSetting(effect.name, value)
      return `${effect.name} ${value ? 'on' : 'off'}`
    }
    case 'replay':
      if (!getSettings().motion) return 'Motion is off. Try motion on.'
      window.scrollTo({ top: 0 })
      emit('replay')
      return
    case 'clear':
  }
}

export function Terminal() {
  const [input, setInput] = useState('')
  const [entries, setEntries] = useState<readonly Entry[]>([])
  const [open, setOpen] = useState(false)
  const [recall, setRecall] = useState(0)
  const field = useRef<HTMLInputElement>(null)
  const log = useRef<HTMLDivElement>(null)
  const nextId = useRef(0)
  const ghost = suggest(input)

  useEffect(() => {
    const focus = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'k' || !(event.metaKey || event.ctrlKey)) return
      event.preventDefault()
      field.current?.focus()
    }
    addEventListener('keydown', focus)
    return () => removeEventListener('keydown', focus)
  }, [])

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight })
  }, [entries, open])

  async function submit() {
    const text = input.trim()
    if (!text) return
    setInput('')
    setRecall(0)
    const times = entries.filter((entry) => entry.input === text).length
    const result = run(text, times)
    emit('pulse', { color: result.error ? 'red' : 'white' })
    if (result.effect?.type === 'clear') {
      setEntries([])
      setOpen(false)
      return
    }
    const note = result.effect && (await perform(result.effect))
    const lines = note ? [...result.lines, note] : result.lines
    const error = result.error ?? false
    const entry = { id: nextId.current++, input: text, lines, error }
    setEntries((previous) => [...previous, entry].slice(-50))
    setOpen(lines.length > 0)
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    const { selectionStart, value } = event.currentTarget
    if (event.key === 'Escape') {
      setOpen(false)
      if (!open) event.currentTarget.blur()
    } else if (event.key === 'ArrowRight' && ghost) {
      if (selectionStart !== value.length) return
      event.preventDefault()
      setInput(value + ghost)
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault()
      const step = event.key === 'ArrowUp' ? 1 : -1
      const next = Math.min(entries.length, Math.max(0, recall + step))
      setRecall(next)
      setInput(next ? (entries.at(-next)?.input ?? '') : '')
    }
  }

  return (
    <section
      className="min-w-0 grow font-mono text-sm has-[input:focus-visible]:shadow-[inset_0_2px_0_0_#fff]"
      aria-label="Terminal"
    >
      <div
        ref={log}
        role="log"
        aria-label="Terminal output"
        tabIndex={open ? 0 : -1}
        className={`absolute inset-x-0 bottom-full max-h-[50svh] overflow-y-auto border-t bg-black px-5 py-4 md:px-10 ${open ? '' : 'hidden'}`}
      >
        {entries.map((entry) => (
          <div key={entry.id} className="py-1">
            <p className="text-muted-foreground">
              <span aria-hidden="true">~ % </span>
              {entry.input}
            </p>
            {entry.lines.length > 0 && (
              <pre
                className={`font-mono break-words whitespace-pre-wrap ${entry.error ? 'text-primary' : ''}`}
              >
                {entry.lines.join('\n')}
              </pre>
            )}
          </div>
        ))}
      </div>
      <form
        className="flex h-14 items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
      >
        <span aria-hidden="true" className="text-primary">
          ~&nbsp;%
        </span>
        <div className="relative grow">
          <Input
            ref={field}
            value={input}
            onValueChange={(value) => {
              setInput(value)
              emit('key')
            }}
            onKeyDown={onKeyDown}
            aria-label="Command"
            placeholder="help"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            className="caret-primary placeholder:text-muted-foreground h-14 w-full bg-transparent text-base outline-none md:text-sm"
          />
          {ghost && (
            <span
              aria-hidden="true"
              className="text-muted-foreground pointer-events-none absolute inset-y-0 left-0 flex items-center text-base whitespace-pre md:text-sm"
            >
              <span className="invisible">{input}</span>
              {ghost}
            </span>
          )}
        </div>
      </form>
    </section>
  )
}

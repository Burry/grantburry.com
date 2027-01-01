import { describe, expect, test } from 'bun:test'

import { DESCRIPTORS, LINKS } from '@/content/site'
import { COMMANDS, run, suggest } from '@/shell/commands'

describe('run', () => {
  test('help lists every command', () => {
    const { lines } = run('help')
    for (const name of Object.keys(COMMANDS)) {
      expect(lines.some((line) => line.startsWith(name))).toBe(true)
    }
  })

  test('whoami gives the next answer each time', () => {
    const answers = DESCRIPTORS.map((_, count) => run('whoami', count).lines[0])
    expect(answers).toEqual([...DESCRIPTORS])
    expect(run('whoami', DESCRIPTORS.length).lines[0]).toBe(DESCRIPTORS[0])
  })

  test.each(LINKS.map((link) => [link.id, link.href]))(
    'open %s opens it',
    (id, href) => {
      expect(run(`open ${id}`).effect).toEqual({ type: 'open', href })
    }
  )

  test('ignores case and extra spaces', () => {
    expect(run('  COPY   key ').effect).toEqual({ type: 'copy', what: 'key' })
  })

  test('settings switch on, off and over', () => {
    const value = (input: string) => {
      const { effect } = run(input)
      return effect?.type === 'setting' ? effect.value : 'none'
    }
    expect(value('hdr on')).toBe(true)
    expect(value('motion off')).toBe(false)
    expect(value('motion')).toBeUndefined()
    expect(run('hdr maybe').error).toBe(true)
  })

  test.each(['nope', 'constructor', 'open', 'open sesame', 'copy', 'sudo rm'])(
    '%s fails without an effect',
    (input) => {
      const result = run(input)
      expect(result.error).toBe(true)
      expect(result.effect).toBeUndefined()
      expect(result.lines.join('')).not.toBe('')
    }
  )
})

test('suggest completes commands and their arguments', () => {
  expect(suggest('he')).toBe('lp')
  expect(suggest('open lin')).toBe('kedin')
  expect(suggest('help')).toBe('')
  expect(suggest('')).toBe('')
  expect(suggest('zzz')).toBe('')
})

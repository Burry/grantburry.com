import { beforeEach, describe, expect, test } from 'bun:test'

import { DESCRIPTORS, LINKS, PREVIOUS_JOBS } from '@/content/site'
import { commandIn, plain, widthOf } from '@/shell/ansi'
import { erases } from '@/shell/erase'
import { wrap } from '@/shell/layout'
import { openSession, type Session } from '@/shell/session'

const ENTER = '\r'
let calls: string[] = []
let screen = ''
let columns = 80
let session: Session

/** Runs a line and returns what it printed, without the line and the prompt. */
async function run(line: string) {
  screen = ''
  await session.send(line + ENTER)
  return plain(screen)
    .replaceAll('\r', '')
    .replace(`${line}\n`, '')
    .replace(/\S+ % $/u, '')
    .trimEnd()
}

async function start(width: number) {
  calls = []
  screen = ''
  columns = width
  let motion = true
  const note =
    (name: string) =>
    (...details: unknown[]) => {
      calls.push([name, ...details].join(' '))
    }
  session = await openSession({
    columns: () => columns,
    write: (data) => {
      screen += data
    },
    about: () => [['Shell', 'just-bash']],
    open: note('open'),
    go: note('go'),
    replay: note('replay'),
    exit: note('exit'),
    onAnswer: note('answer'),
    onPrompt: note('prompt'),
    erase: note('erase'),
    pace: () => 0,
    copy: (text) => {
      calls.push(`copy ${text}`)
      return Promise.resolve(true)
    },
    motion: (on = !motion) => (motion = on)
  })
}

beforeEach(() => start(80))

describe('a real shell', () => {
  test.each([
    ['echo one two | wc -w', '2'],
    ['ls work | sort | head -1', 'bigspring.md'],
    ["seq 3 | awk '{ s += $1 } END { print s }'", '6'],
    ['echo \'{"a": [1, 2]}\' | jq -c .a', '[1,2]'],
    ['echo hi > /tmp/a && cat /tmp/a', 'hi'],
    ['cat readme.md | head -1', '# Grant Burry'],
    ['grep -c "^## " music.md', '2'],
    ['grep "^## " places.md | tail -1', '## Skied'],
    ['false || echo no', 'no'],
    ['echo ~', '/home/user']
  ])('%s', async (line, output) => {
    expect(await run(line)).toBe(output)
  })

  test('lines remember what came before them', async () => {
    await run('cd work')
    expect(calls.at(-1)).toBe('prompt ~/work')
    await run('NAME=grant')
    await run('greet() { echo "hi $1"; }')
    await run("alias shout='tr a-z A-Z'")
    expect(await run('greet $NAME')).toBe('hi grant')
    expect(await run('greet you | shout')).toBe('HI YOU')
    await run('false')
    expect(await run('echo $?')).toBe('1')
    expect(await run('history')).toContain('3  greet() {')
    expect(await run('history | tail -1')).toContain('history | tail -1')
  })

  test('a line with a definition does the rest only once', async () => {
    await run('touch /tmp/log; twice() { echo "$1$1"; }; echo ran >> /tmp/log')
    await run("alias log='cat /tmp/log'; echo ran >> /tmp/log")
    expect(await run('log')).toBe('ran\nran')
  })

  test('draws its first answer again for another width', async () => {
    await run('guide')
    columns = 40
    screen = ''
    await session.redraw('guide')
    expect(screen).toStartWith('\u001B[H\u001B[2J')
    for (const line of plain(screen).split('\n'))
      expect(widthOf(line.trimEnd())).toBeLessThanOrEqual(40)

    expect(await run('history')).toBe('   1  guide\n   2  history')
  })

  test('says what is wrong, and that it went wrong', async () => {
    expect(await run('nope')).toBe('bash: nope: command not found')
    expect(calls).toContain('answer true')
    expect(await run('echo fine')).toBe('fine')
    expect(calls).toContain('answer false')
  })

  test('Ctrl+C stops what is running, and keys wait their turn', async () => {
    const running = session.send(`sleep 60${ENTER}`)
    const next = session.send(`echo after${ENTER}`)
    await Bun.sleep(20)
    await session.send('\u0003')
    await Promise.all([running, next])
    expect(plain(screen)).toMatch(/\^C[^]*after\r\n/u)
  })

  test('Ctrl+C stops a command that is typing itself', async () => {
    const typing = session.type('echo never', 20)
    await Bun.sleep(50)
    await session.send('\u0003')
    await typing
    expect(plain(screen)).not.toContain('never')
    expect(await run('echo next')).toBe('next')
  })

  test('Tab completes files and commands', async () => {
    await session.send('neof\t')
    expect(plain(screen)).toEndWith('neofetch')
    await session.send('\u0015cat rea\t')
    expect(plain(screen)).toEndWith('cat readme.md')
  })

  test.each(['exit', 'logout', 'exit 1', '\u0004'])(
    '%j leaves',
    async (line) => {
      await (line === '\u0004' ? session.send(line) : run(line))
      expect(calls).toContain('exit')
    }
  )
})

describe('the commands of this site', () => {
  test('help lists them, and each can be clicked', async () => {
    const text = await run('help')
    const names = [
      'whoami',
      'work',
      'stack',
      'projects',
      'awards',
      'links',
      'open',
      'copy',
      'motion',
      'replay',
      'neofetch',
      'clear',
      'exit'
    ]
    for (const name of names) {
      expect(text).toContain(` ${name} `)
      expect(screen).toContain(`#!${name}\u001B\\`)
    }
    expect(await run('help cd')).toStartWith('cd: cd')
    expect(await run('help work')).not.toStartWith('bash')
    expect(await run('man nothing')).toContain('nothing')
  })

  test('a link can carry a command', () => {
    expect(commandIn('https://grantburry.com/#!cat%20a.md%20%7C%20wc')).toBe(
      'cat a.md | wc'
    )
    expect(commandIn('https://grantburry.com/#work')).toBeUndefined()
  })

  test.each([32, 43, 80, 200])('everything fits %d columns', async (width) => {
    await start(width)
    for (const line of [
      'help',
      'work',
      'work evolve',
      'work fireblocks',
      'stack',
      'stack agents',
      'projects',
      'links',
      'neofetch'
    ]) {
      const answer = await run(line)
      for (const printed of answer.split('\n')) {
        // A single word may be longer than the narrowest screen.
        if (!printed.trim().includes(' ')) continue
        expect({ line, printed, fits: widthOf(printed) <= width }).toEqual({
          line,
          printed,
          fits: true
        })
      }
    }
  })

  test('colours and links stay out of pipes and files', async () => {
    await run('help | cat')
    const end = screen.lastIndexOf('\u001B[90m~')
    expect(screen.slice(0, end)).not.toContain('\u001B')
    await run('work > /tmp/work')
    expect(await run('grep -c Since /tmp/work')).toBe('1')
  })

  test('whoami gives the next answer each time', async () => {
    const first = DESCRIPTORS.indexOf((await run('whoami')) as never)
    expect(first).not.toBe(-1)
    expect(await run('whoami')).toBe(
      DESCRIPTORS[(first + 1) % DESCRIPTORS.length] ?? ''
    )
  })

  test('work lists every job and tells about one', async () => {
    const list = await run('work')
    for (const job of PREVIOUS_JOBS) expect(list).toContain(job.name)
    expect(await run('work fire')).toContain('air-gapped')
    expect(await run('work nowhere')).toStartWith(
      'work: nothing here is called nowhere.'
    )
  })

  test.each(LINKS.map((link) => [link.id, link.href]))(
    'open %s',
    async (id, href) => {
      await run(`open ${id}`)
      expect(calls).toContain(`open ${href}`)
    }
  )

  test('the rest of the page listens', async () => {
    await run('open Stack')
    expect(calls).toContain('go stack')
    expect(await run('copy email')).toBe('Copied the email.')
    await run('echo résumé | copy')
    expect(calls).toContain('copy résumé\n')
    expect(await run('motion')).toBe('motion off')
    expect(await run('motion maybe')).toBe('motion: it can only be on or off.')
    await run('replay')
    expect(calls).toContain('replay')
  })

  test.each(['open', 'open sesame', 'copy', 'sudo rm', 'vim'])(
    '%s fails',
    async (line) => {
      expect(await run(line)).not.toBe('')
      expect(calls).toContain('answer true')
    }
  )

  test('types a command in place of what is there', async () => {
    await session.send('half a thought')
    await session.type('echo typed', 0)
    expect(plain(screen)).toMatch(/\r\ntyped\r\n/u)
  })
})

describe('deleting everything', () => {
  test.each([
    'rm -rf /',
    'rm -fr /*',
    'rm -r -f --no-preserve-root /',
    'sudo rm -rf /',
    'echo bye && rm -Rf //'
  ])('%s does', (line) => expect(erases(line)).toBe(true))

  test.each(['rm -rf /tmp', 'rm -f /', 'echo rm -rf /', 'rm -rf work', 'ls /'])(
    '%s does not',
    (line) => expect(erases(line)).toBe(false)
  )

  test('lists what goes, and takes the page along', async () => {
    const output = await run('rm -rf /')
    expect(output).toContain("removed '/home/user/readme.md'")
    expect(output).toContain('Device or resource busy')
    expect(calls).toContain('erase')
  })

  test('a folder of the shell is only a folder', async () => {
    await run('rm -rf work')
    expect(await run('ls work')).toContain('No such file')
    expect(calls).not.toContain('erase')
  })
})

test('wraps between words, whatever their colour', () => {
  expect(wrap(['\u001B[31mone\u001B[0m', 'two', 'three'], 7)).toEqual([
    '\u001B[31mone\u001B[0m two',
    'three'
  ])
})

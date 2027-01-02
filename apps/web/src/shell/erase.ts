import { HOME } from './files'

/**
 * Whether a line deletes everything there is. The shell would only delete its
 * own copy, so the session plays this out instead.
 */
export const erases = (line: string) =>
  line.split(/&&|\|\||[;|&]/u).some((part) => {
    const words = part
      .trim()
      .replace(/^sudo\s+/u, '')
      .split(/\s+/u)
    return (
      words[0] === 'rm' &&
      words.some((word) => /^(?:-\w*r\w*|--recursive)$/iu.test(word)) &&
      words.some((word) => /^\/+[*.]?$/u.test(word))
    )
  })

/** What the terminal says about it, for the files that were there. */
export const farewell = (paths: readonly string[]) => [
  ...[...paths.toReversed(), HOME, '/usr/bin/vim', '/usr/bin/rm'].map(
    (path) => `\u001B[90mremoved '${path}'\u001B[0m\r\n`
  ),
  "\u001B[31mrm: cannot remove '/home/grant/ego': Device or resource busy\u001B[0m\r\n"
]

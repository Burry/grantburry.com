import { afterEach, expect, mock } from 'bun:test'

import * as matchers from '@testing-library/jest-dom/matchers'
import type { TestingLibraryMatchers } from '@testing-library/jest-dom/matchers'

type Matching = ReturnType<typeof expect.stringContaining>

declare module 'bun:test' {
  interface Matchers<T> extends TestingLibraryMatchers<Matching, T> {}
}

// Visitors get the browser build of the shell, so the tests do as well.
void mock.module('just-bash', () => import('just-bash/browser'))

expect.extend(matchers)

// What the page calls that happy-dom leaves out.
if (typeof document !== 'undefined') {
  const nothing = () => {}
  Object.assign(HTMLElement.prototype, { hidePopover: nothing })
  Object.assign(Element.prototype, {
    animate: () =>
      Object.assign(new EventTarget(), {
        finished: Promise.resolve(),
        cancel: nothing
      }),
    setPointerCapture: nothing,
    checkVisibility: () => true
  })
  // It claims to support everything, which would make it an iPhone.
  Object.assign(Object.getPrototypeOf(CSS) as object, { supports: () => false })
}

afterEach(() => {
  if (typeof document !== 'undefined') localStorage.clear()
})

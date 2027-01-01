import './wgsl'

import { afterEach, expect, mock } from 'bun:test'

import * as matchers from '@testing-library/jest-dom/matchers'
import type { TestingLibraryMatchers } from '@testing-library/jest-dom/matchers'
import { cleanup } from '@testing-library/react'

type Matching = ReturnType<typeof expect.stringContaining>

declare module 'bun:test' {
  interface Matchers<T> extends TestingLibraryMatchers<Matching, T> {}
}

declare global {
  var __UI_SDK_STRICT__: boolean | undefined
}

// Visitors get the browser build of the shell, so the tests do as well.
void mock.module('just-bash', () => import('just-bash/browser'))

expect.extend(matchers)
globalThis.__UI_SDK_STRICT__ = true

// What UI SDK and the page call that happy-dom leaves out.
if (typeof document !== 'undefined') {
  const nothing = () => {}
  Object.assign(HTMLElement.prototype, {
    showPopover: nothing,
    hidePopover: nothing
  })
  Object.assign(Element.prototype, {
    getAnimations: () => [],
    scrollIntoView: nothing,
    scrollTo: nothing,
    checkVisibility: () => true
  })
  // It claims to support everything, which would make it an iPhone.
  Object.assign(Object.getPrototypeOf(CSS) as object, { supports: () => false })
}

afterEach(() => {
  if (typeof document === 'undefined') return
  cleanup()
  localStorage.clear()
})

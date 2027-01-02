import type { ClassList, Elements, Style } from './elements'
import { type Child, Html, render } from './html'

/** Elements without an end tag. */
const VOID = new Set(['img', 'link', 'meta', 'source', 'wbr'])

type Props = Readonly<Record<string, unknown>> & { children?: Child }
type Component = (props: never) => Child

function classes(list: ClassList): string {
  if (typeof list === 'object')
    return list.map(classes).filter(Boolean).join(' ')
  return typeof list === 'string' ? list : ''
}

const styles = (style: Style) =>
  Object.entries(style)
    .map(([name, value]) => `${name}:${value}`)
    .join(';')

function textOf(name: string, value: unknown) {
  if (name === 'class') return classes(value as ClassList)
  if (name === 'style') return styles(value as Style)
  return value === true ? '' : String(value)
}

function attribute([name, value]: [string, unknown]) {
  // For those, false is a value and not the lack of one.
  const stays = typeof value === 'boolean' && name.startsWith('aria-')
  if (!stays && (value === undefined || value === false)) return ''
  const text = stays ? String(value) : textOf(name, value)
  return ` ${name}="${Bun.escapeHTML(text)}"`
}

export function jsx(type: string | Component, props: Props): Child {
  if (typeof type === 'function') return type(props as never)
  const { children, ...attributes } = props
  const start = `<${type}${Object.entries(attributes).map(attribute).join('')}>`
  return new Html(
    VOID.has(type) ? start : `${start}${render(children)}</${type}>`
  )
}

export const jsxs = jsx
export const jsxDEV = jsx
export const Fragment = ({ children }: { children?: Child }) => children

export declare namespace JSX {
  type Element = Child
  type ElementType = keyof Elements | ((props: never) => Child)
  interface ElementChildrenAttribute {
    children: unknown
  }
  type IntrinsicElements = Elements
}

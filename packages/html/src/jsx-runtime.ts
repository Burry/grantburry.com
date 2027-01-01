import type { ClassList, Elements, Style } from './elements'
import { type Child, Html, render } from './html'

/** Elements without an end tag. */
const VOID = new Set(['img', 'link', 'meta', 'source', 'wbr'])

type Props = Readonly<Record<string, unknown>> & { children?: Child }
type Component = (props: never) => Child

const classes = (list: ClassList): string =>
  typeof list === 'object'
    ? list.map(classes).filter(Boolean).join(' ')
    : list || ''

const styles = (style: Style) =>
  Object.entries(style)
    .map(([name, value]) => `${name}:${value}`)
    .join(';')

function textOf(name: string, value: unknown) {
  if (name === 'class') return classes(value as ClassList)
  if (name === 'style') return styles(value as Style)
  return value === true ? '' : String(value)
}

const attribute = ([name, value]: [string, unknown]) =>
  value === undefined || value === false
    ? ''
    : ` ${name}="${Bun.escapeHTML(textOf(name, value))}"`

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

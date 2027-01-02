import { expect, test } from 'bun:test'

import { type Child, render } from '@workspace/html'

test('text and attributes cannot turn into markup', () => {
  const name = '"><script>alert(1)</script>'
  expect(
    render(
      <a href={name} title="Tom & Jerry’s">
        {name}
      </a>
    )
  ).toBe(
    '<a href="&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;" title="Tom &amp; Jerry’s">&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;</a>'
  )
})

test('components, lists and conditions end up as plain HTML', () => {
  const Item = ({ children }: { children: Child }) => <li>{children}</li>
  expect(
    render(
      <>
        <ul>
          {['one', 2].map((text) => (
            <Item>{text}</Item>
          ))}
        </ul>
        {false}
        {undefined}
        {0}
      </>
    )
  ).toBe('<ul><li>one</li><li>2</li></ul>0')
})

test('attributes look the way HTML wants them', () => {
  expect(
    render(
      <p
        hidden={true}
        aria-busy={false}
        id={undefined}
        tabindex={0}
        aria-hidden="true"
      />
    )
  ).toBe('<p hidden="" aria-busy="false" tabindex="0" aria-hidden="true"></p>')
  expect(render(<span style={{ '--x': 1, width: '50%' }} />)).toBe(
    '<span style="--x:1;width:50%"></span>'
  )
  expect(
    render(<img src="/a.png" alt="" width={1} height={2} loading="lazy" />)
  ).toBe('<img src="/a.png" alt="" width="1" height="2" loading="lazy">')
})

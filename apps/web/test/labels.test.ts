import { expect, test } from 'bun:test'

import { createLabels, type Pin } from '@/globe/labels'

const WIDTH = 400
const HEIGHT = 18

/** A pin with a name that is as wide as it would be on the page. */
function pin(name: string, x: number, y: number): Pin {
  const label = document.createElement('span')
  const text = label.appendChild(document.createElement('span'))
  const size = { offsetWidth: name.length * 7 + 13, offsetHeight: HEIGHT }
  for (const [key, value] of Object.entries(size))
    Object.defineProperty(text, key, { value })
  label.dataset.place = name
  return { label, x, y, foot: { x, y: y + 10 }, weight: 0 }
}

function boxOf({ label, x, y }: Pin) {
  const name = label.dataset.place ?? ''
  const width = name.length * 7 + 13
  const bottom = y - Number(label.style.getPropertyValue('--pole'))
  const left = label.hasAttribute('data-left') ? x - width : x
  return { left, right: left + width, top: bottom - HEIGHT, bottom }
}

const isShown = ({ label }: Pin) => label.hasAttribute('data-shown')

test('names stay clear of each other, of every pole and of every tower', () => {
  const pins = [
    pin('Bellevue', 104, 205),
    pin('Issaquah', 104, 205),
    pin('Bothell', 100, 197),
    pin('Woodinville', 100, 197),
    pin('Boulder', 190, 260),
    pin('Denver', 196, 270),
    pin('Manhattan', 390, 250),
    pin('Sunnyvale', 20, 280)
  ]
  createLabels(pins.map(({ label }) => label)).place(pins, WIDTH, true)
  expect(pins.every(isShown)).toBe(true)
  for (const one of pins) {
    const box = boxOf(one)
    expect(box.left).toBeGreaterThanOrEqual(0)
    expect(box.right).toBeLessThanOrEqual(WIDTH)
    for (const other of pins) {
      if (other === one) continue
      const { left, right, top, bottom } = boxOf(other)
      const apart =
        box.right <= left ||
        right <= box.left ||
        box.bottom <= top ||
        bottom <= box.top
      expect(apart).toBe(true)
      const inside = other.x > box.left + 1 && other.x < box.right - 1
      expect(inside && other.foot.y > box.top && bottom < box.bottom).toBe(
        false
      )
    }
  }
})

test('a name without room stays hidden until there is some', () => {
  const pins = Array.from({ length: 20 }, (_, i) => pin(`Place ${i}`, 200, 300))
  const labels = createLabels(pins.map(({ label }) => label))
  labels.place(pins, WIDTH, true)
  const shown = pins.filter(isShown)
  expect(shown.length).toBeWithin(6, 20)
  expect(shown[0]).toBe(pins[0])
  const last = pins.at(-1)
  if (!last) throw new Error('There are no pins')
  expect(isShown(last)).toBe(false)
  labels.place([last], WIDTH, true)
  expect(pins.filter(isShown)).toEqual([last])
  const { left, top } = boxOf(last)
  expect(labels.at(left + 5, top + 5)).toBe(last.label)
  expect(labels.at(5, 5)).toBeUndefined()
})

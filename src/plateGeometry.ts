export type Rect = number[]
export type Point = { x: number; y: number }
export type Size = { width: number; height: number }
export type Lens = Point & { z: number }
export const maxScale = 48
export const origin: Lens = { x: .5, y: .5, z: 1 }
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n))

// The centre is a fraction of the image. z=1 fits the entire source.
// Extra space remains symmetric when a dimension fits inside the viewer.
export function viewport(size: Size, sheet: Size, lens: Lens) {
  const z = clamp(lens.z, 1, maxScale)
  const ratio = Math.min(size.width / sheet.width, size.height / sheet.height) * z
  const width = size.width / ratio
  const height = size.height / ratio
  const halfW = Math.min(.5, width / (sheet.width * 2))
  const halfH = Math.min(.5, height / (sheet.height * 2))
  const x = clamp(lens.x, halfW, 1 - halfW)
  const y = clamp(lens.y, halfH, 1 - halfH)
  const left = x * sheet.width - width / 2
  const top = y * sheet.height - height / 2
  return {
    left, top, width, height, ratio, x, y, z,
    box: [left, top, width, height].join(' '),
    mini: [Math.max(0, left), Math.max(0, top), Math.min(width, sheet.width), Math.min(height, sheet.height)],
  }
}

export function magnify(size: Size, sheet: Size, lens: Lens, before: Point, after: Point, factor: number): Lens {
  const current = viewport(size, sheet, lens)
  const z = clamp(current.z * factor, 1, maxScale)
  const next = current.ratio * z / current.z
  return viewport(size, sheet, {
    x: current.x + ((before.x - size.width / 2) / current.ratio - (after.x - size.width / 2) / next) / sheet.width,
    y: current.y + ((before.y - size.height / 2) / current.ratio - (after.y - size.height / 2) / next) / sheet.height,
    z,
  })
}

export function centerOn(size: Size, sheet: Size, [x, y, w, h]: Rect, minimum = 1, maximum = maxScale): Lens {
  const unit = viewport(size, sheet, origin).ratio
  const desired = Math.min(size.width / w, size.height / h) * .76 / unit
  return viewport(size, sheet, { x: (x + w / 2) / sheet.width, y: (y + h / 2) / sheet.height,
    z: clamp(desired, minimum, maximum) })
}

export function hitArea(areas: Rect[], x: number, y: number) {
  return areas.findIndex(([l, t, w, h]) => x >= l && x <= l + w && y >= t && y <= t + h)
}

export function union(areas: Rect[]) {
  const x = Math.min(...areas.map((a) => a[0]))
  const y = Math.min(...areas.map((a) => a[1]))
  return [x, y, Math.max(...areas.map((a) => a[0] + a[2])) - x, Math.max(...areas.map((a) => a[1] + a[3])) - y]
}

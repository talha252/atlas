import {
  bounds,
  edition,
  readingUrl,
  restoreSelection,
  urlOf,
  type Artifact,
  type Camera,
  type Frame,
  type Region,
} from './facsimiles.ts'

// Reading preferences belong to this device, separate from notebook history.
const prefix = 'ya.place.' + edition + '.'
// Exercises may replace lastView without replacing the last source document.
export function markDocument(path: string) {
  remember('document', path)
  try {
    localStorage.setItem('ya.lastView', path)
  } catch {}
}
export function preference(key: string) {
  try {
    return localStorage.getItem(prefix + key) || ''
  } catch {
    return ''
  }
}
export function remember(key: string, value: string) {
  try {
    if (value) localStorage.setItem(prefix + key, value)
    else localStorage.removeItem(prefix + key)
  } catch {
    /* The URL still carries the word, layer and sign. */
  }
}

// Only accept canonical links that round-trip through this edition's records.
// Never turn a stored string directly into a navigation target.
export function readingPlace(o: Artifact, path = preference(o.id)) {
  const [root, section, object, region, ...position] = path.split('/')
  if (root !== '#' || section !== 'item' || object !== o.id || !region) return
  const { r, layer, sign } = restoreSelection(o.id, region, '', position.join('/'))
  const href = readingUrl(o, r, layer, sign)
  if (href !== path) return
  return { r, layer, sign, href }
}

export function resumeUrl(o: Artifact, r?: Region) {
  const saved = readingPlace(o)
  return saved && (!r || saved.r.id === r.id) ? saved.href : urlOf(o, r)
}

// Store the centre as a fraction of the page so it survives viewport changes.
// The exact reading URL anchors the crop to a specific plate, word and sign.
export function packView(address: string, base: Frame, camera: Camera) {
  const { x, y, z } = camera
  return JSON.stringify({ address, z, cx: 0.5 - x / (base.width * z), cy: 0.5 - y / (base.height * z) })
}
export function unpackView(raw: string, address: string, view: Frame, base: Frame) {
  try {
    const p = JSON.parse(raw)
    if (
      p.address !== address ||
      ![p.cx, p.cy, p.z].every(Number.isFinite) ||
      p.z < 1 ||
      p.z > 18 ||
      p.cx < 0 ||
      p.cx > 1 ||
      p.cy < 0 ||
      p.cy > 1
    )
      return
    return bounds(view, base, {
      x: (0.5 - p.cx) * base.width * p.z,
      y: (0.5 - p.cy) * base.height * p.z,
      z: p.z,
    })
  } catch {
    return
  }
}

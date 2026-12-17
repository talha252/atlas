import inventory from '../content/public-files.json' with { type: 'json' }
import type { Leaf } from './leaves'

export { inventory }

export function localPhoto(d: Leaf) {
  const file = d.id === 'tugra' ? 'tugra.webp' : 'leaves/' + d.id + '.webp'
  return Object.hasOwn(inventory, file) ? '/' + file : ''
}

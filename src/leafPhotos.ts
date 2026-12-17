import inventory from '../content/public-files.json'
import type { Leaf } from './leaves'

export function localPhoto(d: Leaf) {
  const file = d.id === 'tugra' ? 'tugra.webp' : 'leaves/' + d.id + '.webp'
  return Object.hasOwn(inventory, file) ? '/' + file : ''
}

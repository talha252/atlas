import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import inventory from '../content/public-files.json' with { type: 'json' }

// Vite emits the inline media dictionary as quoted path / data URL pairs.
// Scan the output as text, without executing the exported application.
export function checkPortable(html, approved = inventory) {
  const expected = new Set(Object.keys(approved).filter((name) => /\.(webp|svg)$/i.test(name)))
  if (!expected.size) throw new Error('No approved portable images')
  const total = expected.size
  const pattern = /"\/([\w./-]+)"\s*:\s*"data:image\/(webp|svg\+xml);base64,([A-Za-z0-9+/]+={0,2})"/g
  for (const [, name, type, payload] of html.matchAll(pattern)) {
    if (!expected.delete(name)) throw new Error('Unapproved or duplicate portable image: ' + name)
    const mime = name.endsWith('.svg') ? 'svg+xml' : 'webp'
    if (type !== mime) throw new Error('Image type mismatch: ' + name)
    const bytes = Buffer.from(payload, 'base64')
    if (
      bytes.toString('base64') !== payload ||
      createHash('sha256').update(bytes).digest('hex') !== approved[name]
    )
      throw new Error('Image digest or encoding mismatch: ' + name)
  }
  if (expected.size) throw new Error('Missing portable images: ' + [...expected].join(', '))
  // Catch additional images even outside the dictionary or with another MIME type.
  if ((html.match(/data:\s*image\//gi) ?? []).length !== total)
    throw new Error('Unexpected embedded image outside the inventory')
  return total
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.argv[2]) throw new Error('Supply the exported HTML path')
  const count = checkPortable(readFileSync(process.argv[2], 'utf8'))
  console.log('Verified ' + count + ' portable images against the approved inventory.')
}

import { createHash } from 'node:crypto'
import { lstatSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import approved from '../content/public-files.json' with { type: 'json' }

// Vite copies everything in public/. Check every entry, even under licenses/.
const dir = fileURLToPath(new URL('../public/', import.meta.url))
const required = new Set(Object.keys(approved))
for (const file of readdirSync(dir, { recursive: true })) {
  const path = join(dir, file)
  const stat = lstatSync(path)
  if (stat.isDirectory()) continue
  const key = file.replaceAll('\\', '/')
  const restricted = /(?:^|\/)(?:irk|(?:birmingham|taha)(?:-sm)?)\.webp$/i.test(key)
  if (!stat.isFile() || restricted || !required.delete(key)) {
    throw new Error('Unapproved file in public directory: ' + key)
  }
  if (createHash('sha256').update(readFileSync(path)).digest('hex') !== approved[key]) {
    throw new Error('Review changed media before inclusion: ' + key)
  }
}
if (required.size) throw new Error('Missing files: ' + [...required].join(', '))
console.log('Verified ' + Object.keys(approved).length + ' approved files.')

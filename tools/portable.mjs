import { build } from 'vite'
import { checkPortable } from './check-portable.mjs'
import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
process.chdir(root)
// With no app name this exports the full atlas. The small apps embed only the images they show.
const app = process.argv[3]
const plates = ['orkhon.webp', 'orkhon-east.webp']
const appImages = {
  oku: plates,
  ogren: plates,
  cevir: ['kitab.webp'],
  muze: JSON.parse(await readFile('content/gallery.json', 'utf8')).map((item) => item.image),
}
if (app && !Object.hasOwn(appImages, app)) throw Error('Unknown app: ' + app)
const page = app ? app + '/index.html' : 'index.html'
const output =
  process.argv[2] ||
  '.artifacts/Yazi_Atlasi_v' + JSON.parse(await readFile('package.json', 'utf8')).version + '.html'
const media = {}
const approved = JSON.parse(await readFile('content/public-files.json', 'utf8'))
if (app) for (const name of Object.keys(approved)) if (!appImages[app].includes(name)) delete approved[name]
for (const name of Object.keys(approved)) {
  if (!/\.(webp|svg)$/.test(name)) continue
  const type = name.endsWith('.svg') ? 'svg+xml' : 'webp'
  media['/' + name] = 'data:image/' + type + ';base64,' + (await readFile('public/' + name, 'base64'))
}
const result = await build({
  configFile: false,
  publicDir: false,
  logLevel: 'warn',
  define: { __PORTABLE_MEDIA__: JSON.stringify(media) },
  build: {
    write: false,
    modulePreload: false,
    cssCodeSplit: false,
    assetsInlineLimit: 64 * 1024 * 1024,
    rollupOptions: { input: page, output: { inlineDynamicImports: true } },
  },
})
const items = result.output
const entry = items.find((i) => i.type === 'chunk' && i.isEntry)
const style = items.find((i) => i.fileName.endsWith('.css'))
const base = items.find((i) => i.fileName === page)
if (items.length !== 3 || !entry || !style || !base)
  throw Error('Unexpected output. Check for external asset references.')
const licenses = []
for (const name of (await readdir('public/licenses')).sort())
  licenses.push(name + '\n' + (await readFile('public/licenses/' + name, 'utf8')))
const html = base.source
  .replace(/<link [^>]*>/g, '')
  .replace(/<script [^>]*><\/script>/, '')
  .replace('</head>', () => '<style>' + style.source + '</style></head>')
  .replace(
    '</body>',
    () =>
      '<script type="module">' +
      entry.code.replace(/<\/script/gi, '<\\/script') +
      '</script>\n<script type="text/plain" id="licenses">' +
      licenses.join('\n\n').replace(/<\/script/gi, '<\\/script') +
      '</script></body>',
  )
if (
  /<script[^>]* src=|<link [^>]*href=/.test(html) ||
  !html.includes('data:font/woff2') ||
  !html.includes('data:image/webp')
)
  throw Error('Page is not self-contained')
const verified = checkPortable(html, approved)
await mkdir(dirname(output), { recursive: true })
await writeFile(output, html)
console.log('Created', output, 'with', verified, 'verified images.')

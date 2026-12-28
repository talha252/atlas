import { Fragment, StrictMode, useEffect, useLayoutEffect, useState, type ComponentType, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { RotateCcw, Settings as Gear, type LucideIcon } from 'lucide-react'
import '@fontsource-variable/source-serif-4'
import '@fontsource-variable/source-sans-3'
import '@fontsource/noto-sans-old-turkic/400.css'
import { tr, type Lang } from '../data'
import type { Occurrence } from '../lexicon'
import type { Line } from '../linePractice'
import { media, portable } from '../media'
import { version } from '../../package.json'
import './shared.css'

// The language is shared with the full atlas. Everything else an app stores has its own key.
export function read(key: string) {
  try {
    return localStorage.getItem('ya.' + key) ?? ''
  } catch {
    return ''
  }
}
export function write(key: string, value: string) {
  try {
    localStorage.setItem('ya.' + key, value)
  } catch {
    /* The app still works. It opens from the start next time. */
  }
}
function clear(prefix: string) {
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith('ya.' + prefix)) localStorage.removeItem(key)
  } catch {
    /* Nothing was saved. */
  }
}
export function useSaved(key: string, size: number) {
  const [value, set] = useState(() => {
    const n = Number(read(key))
    return Number.isInteger(n) && n >= 0 && n < size ? n : 0
  })
  return [value, (n: number) => { write(key, String(n)); set(n) }] as const
}

// A short list of ids, such as saved words or finished lessons.
export function useList(key: string) {
  const [list, set] = useState(() => read(key).split(' ').filter(Boolean))
  return [list, (id: string, on: boolean) => set((old) => {
    const next = old.filter((x) => x !== id).concat(on ? id : [])
    write(key, next.join(' '))
    return next
  })] as const
}

// Screens live in the address, so the phone's back button works.
const path = () => location.hash.slice(2)
export const open = (to: string | number = '') => { location.hash = '/' + to }
const places = new Map<string, number>()
/** The screen in the address. Deeper screens slide in, and going back returns to the same spot in the list. */
function usePath(tabs: string[]) {
  const [at, set] = useState(path)
  useEffect(() => {
    let old = path()
    const change = () => {
      const next = path()
      const back = tabs.includes(next)
      const from = old
      places.set(from, window.scrollY)
      old = next
      const show = () => {
        // First to the top, so that a new screen can scroll to its own chosen word.
        window.scrollTo(0, 0)
        flushSync(() => set(next))
        if (back && !tabs.includes(from)) window.scrollTo(0, places.get(next) ?? 0)
      }
      if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return show()
      document.documentElement.dataset.move = !back ? 'in' : tabs.includes(from) ? 'tab' : 'out'
      const move = document.startViewTransition(show)
      // A quick second tap cancels the animation, not the change of screen.
      move.ready.catch(() => {})
      move.finished.catch(() => {})
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  return at
}

type Tab = { path: string; icon: LucideIcon; label: Text }
type Text = { tr: string; en: string }
type Setup = { id: string; name: string; about: Text; tabs: Tab[]; images: string[]; dark?: boolean; erase?: Text & { run: () => Promise<unknown> } }
export type AppProps = { lang: Lang; path: string }

// Keep a copy of this app for use without a connection. The worker in public/sw.js serves it.
async function keepOffline({ id, images }: Setup) {
  if (!import.meta.env.PROD || portable || !('serviceWorker' in navigator)) return
  try {
    await navigator.serviceWorker.register('/sw.js', { scope: `/${id}/` })
    const cache = await caches.open('yazi-' + id)
    const loaded = performance.getEntriesByType('resource').map((entry) => entry.name)
      .filter((url) => url.startsWith(location.origin + '/assets/'))
    const files = [...new Set([location.origin + `/${id}/`, ...loaded, ...images.map((image) => location.origin + '/' + image)])]
    await cache.addAll(files)
    for (const old of await cache.keys()) if (!files.includes(old.url)) await cache.delete(old)
  } catch {
    /* The app works online. It tries again on the next visit. */
  }
}

export function Choice({ label, value, options, set }: {
  label: string; value: string; options: [string, string][]; set: (value: string) => void
}) {
  return <fieldset><legend>{label}</legend><div className="segments">{options.map(([id, text]) =>
    <button key={id} aria-pressed={id === value} onClick={() => set(id)}>{text}</button>)}</div></fieldset>
}
const apps = [['oku', 'Yazı Oku'], ['ogren', 'Yazı Öğren'], ['muze', 'Yazı Müzesi'], ['cevir', 'Yazı Çevir']]

export function mount(App: ComponentType<AppProps>, setup: Setup) {
  const { id, name, about, dark, erase } = setup
  const tabs: Tab[] = [...setup.tabs, { path: 'ayarlar', icon: Gear, label: { tr: 'Ayarlar', en: 'Settings' } }]
  const top = tabs.map((tab) => tab.path)
  function Root() {
    const at = usePath(top)
    const [lang, setLang] = useState<Lang>(read('lang') === 'en' ? 'en' : 'tr')
    const [theme, setTheme] = useState(read('apps.theme') || 'auto')
    const [text, setText] = useState(read('apps.text') || 'normal')
    const [reset, setReset] = useState(0)
    const [sure, ask] = useState(false)
    const t = tr(lang)
    useLayoutEffect(() => {
      const root = document.documentElement
      root.lang = lang
      root.dataset.text = text
      root.style.colorScheme = dark ? 'dark' : theme === 'auto' ? 'light dark' : theme
      const color = () => document.querySelector('meta[name=theme-color]')!
        .setAttribute('content', getComputedStyle(document.body).backgroundColor)
      color()
      const system = matchMedia('(prefers-color-scheme: dark)')
      system.addEventListener('change', color)
      return () => system.removeEventListener('change', color)
    }, [lang, theme, text])
    useEffect(() => { ask(false) }, [at])
    const keep = (key: string, set: (value: string) => void) => (value: string) => { write(key, value); set(value) }
    return <div className="shell" data-tabs={top.includes(at)}>
      {at === 'ayarlar' ? <main className="app settings">
        <h1>{t('Ayarlar', 'Settings')}</h1>
        <section className="card">
          <Choice label={t('Dil', 'Language')} value={lang} options={[['tr', 'Türkçe'], ['en', 'English']]}
            set={keep('lang', (value) => setLang(value as Lang))} />
          {!dark && <Choice label={t('Görünüm', 'Appearance')} value={theme} set={keep('apps.theme', setTheme)}
            options={[['auto', t('Otomatik', 'Automatic')], ['light', t('Açık', 'Light')], ['dark', t('Koyu', 'Dark')]]} />}
          <Choice label={t('Yazı boyutu', 'Text size')} value={text} set={keep('apps.text', setText)}
            options={[['normal', t('Normal', 'Normal')], ['large', t('Büyük', 'Large')]]} />
        </section>
        <section className="card">
          <button className="row" onClick={async () => {
            if (!sure) return ask(true)
            clear(id + '.')
            await erase?.run().catch(() => {})
            setReset(reset + 1)
            open()
          }}><RotateCcw aria-hidden /><span>{sure ? t('Emin misin? Silmek için yine dokun', 'Are you sure? Tap again to erase')
            : t('Baştan başla', 'Start over')}<small>{erase?.[lang] ?? t('Bu uygulamadaki ilerlemeni siler', 'Erases your progress in this app')}</small></span></button>
        </section>
        {!portable && <section className="card">
          <h2>{t('Diğer uygulamalar', 'Other apps')}</h2>
          {apps.filter(([other]) => other !== id).map(([other, title]) => <a className="row" key={other} href={`/${other}/`}>
            <img src={`/apps/${other}.png`} alt="" />{title}</a>)}
        </section>}
        <p className="about"><b>{name}</b>{about[lang]}<span>{t('Sürüm', 'Version')} {version}</span></p>
      </main> : <Fragment key={reset}><App lang={lang} path={at} /></Fragment>}
      {top.includes(at) && <nav className="tabs">{tabs.map(({ path, icon: Icon, label }) =>
        <button key={path} aria-current={path === at ? 'page' : undefined} onClick={() => open(path)}>
          <i><Icon aria-hidden /></i>{label[lang]}</button>)}</nav>}
    </div>
  }
  createRoot(document.getElementById('root')!).render(<StrictMode><Root /></StrictMode>)
  window.addEventListener('load', () => { void keepOffline(setup) })
}

/** What a tab shows before there is anything in it. */
export function Empty({ icon: Icon, title, text, action, go }: {
  icon: LucideIcon; title: string; text: string; action: string; go: () => void
}) {
  return <section className="empty"><i><Icon aria-hidden /></i><h2>{title}</h2><p>{text}</p>
    <button className="main-button" onClick={go}>{action}</button></section>
}
/** A short tap on phones that support it. */
export const tap = (pattern: number | number[] = 12) => { navigator.vibrate?.(pattern) }

/** What a curious reader asks next about a word. Closed until tapped. */
export function Details({ hit, lang, children }: { hit: Occurrence; lang: Lang; children?: ReactNode }) {
  const t = tr(lang)
  const { pos, parse, modern, grammar } = hit.entry
  return <details className="details">
    <summary>{t('Ayrıntılar', 'Details')}</summary>
    <dl>
      <div><dt>{t('Okunuşu', 'Say it')}</dt><dd>{hit.pronunciation}</dd></div>
      <div><dt>{t('Türü', 'Type')}</dt><dd>{pos[lang]}</dd></div>
      {parse !== hit.form && <div><dt>{t('Yapısı', 'Parts')}</dt><dd>{parse}</dd></div>}
      {modern && <div><dt>{t('Bugün', 'Today')}</dt><dd lang="tr">{modern}</dd></div>}
    </dl>
    <p>{grammar[lang]}</p>
    {children}
  </details>
}

/** The plate around one word. `ratio` is width / height, `zoom` is how much of the height the word fills. */
export function Stone({ line, index, ratio, zoom, label, pick }: {
  line: Line
  index: number
  ratio: number
  zoom: number
  label?: string
  pick?: (index: number) => void
}) {
  const page = line.o.pages[0]
  const boxes = line.words.map((word) =>
    word.r.boxes[0].map((n, i) => n * (i % 2 ? page.height : page.width)))
  const [x, y, w, h] = boxes[index]
  const height = Math.max(h / zoom, (w * 1.12) / ratio)
  const width = height * ratio
  const left = Math.max(0, Math.min(page.width - width, x + w / 2 - width / 2))
  return <svg className="stone" style={{ aspectRatio: ratio }} role={label && 'img'} aria-label={label} aria-hidden={!label}
    preserveAspectRatio="xMidYMid slice" viewBox={[left, y + h / 2 - height / 2, width, height].join(' ')}>
    <image href={media('/' + page.image + '.webp')} width={page.width} height={page.height} />
    {boxes.map(([bx, by, bw, bh], i) => (pick || i === index) && <rect key={line.words[i].id}
      x={bx} y={by} width={bw} height={bh} rx={6} className={i === index ? 'on' : ''}
      vectorEffect="non-scaling-stroke" onClick={pick && (() => pick(i))} />)}
  </svg>
}

import { StrictMode, useEffect, useState, type ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/source-serif-4'
import '@fontsource-variable/source-sans-3'
import '@fontsource/noto-sans-old-turkic/400.css'
import { tr, type Lang } from '../data'
import type { Line } from '../linePractice'
import { media } from '../media'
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
export function useSaved(key: string, size: number) {
  const [value, set] = useState(() => {
    const n = Number(read(key))
    return Number.isInteger(n) && n >= 0 && n < size ? n : 0
  })
  return [value, (n: number) => { write(key, String(n)); set(n) }] as const
}

export type AppProps = { lang: Lang; toggle: () => void }
export function mount(App: ComponentType<AppProps>) {
  function Root() {
    const [lang, set] = useState<Lang>(read('lang') === 'en' ? 'en' : 'tr')
    useEffect(() => { document.documentElement.lang = lang }, [lang])
    return <App lang={lang} toggle={() => {
      const next = lang === 'tr' ? 'en' : 'tr'
      write('lang', next)
      set(next)
    }} />
  }
  createRoot(document.getElementById('root')!).render(<StrictMode><Root /></StrictMode>)
}

export function LangButton({ lang, toggle }: AppProps) {
  return <button className="lang" onClick={toggle} aria-label={tr(lang)('Switch to English', 'Türkçeye geç')}>
    {lang === 'tr' ? 'EN' : 'TR'}</button>
}

/** The plate around one word. `ratio` is width / height, `zoom` is how much of the height the word fills. */
export function Stone({ line, index, ratio, zoom, label, pick }: {
  line: Line
  index: number
  ratio: number
  zoom: number
  label: string
  pick?: (index: number) => void
}) {
  const page = line.o.pages[0]
  const boxes = line.words.map((word) =>
    word.r.boxes[0].map((n, i) => n * (i % 2 ? page.height : page.width)))
  const [x, y, w, h] = boxes[index]
  const height = Math.max(h / zoom, (w * 1.12) / ratio)
  const width = height * ratio
  const left = Math.max(0, Math.min(page.width - width, x + w / 2 - width / 2))
  return <svg className="stone" style={{ aspectRatio: ratio }} role="img" aria-label={label}
    viewBox={[left, y + h / 2 - height / 2, width, height].join(' ')}>
    <image href={media('/' + page.image + '.webp')} width={page.width} height={page.height} />
    {boxes.map(([bx, by, bw, bh], i) => (pick || i === index) && <rect key={line.words[i].id}
      x={bx} y={by} width={bw} height={bh} rx={6} className={i === index ? 'on' : ''}
      vectorEffect="non-scaling-stroke" onClick={pick && (() => pick(i))} />)}
  </svg>
}

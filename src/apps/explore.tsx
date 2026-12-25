import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gallery from '../../content/gallery.json'
import { tr } from '../data'
import { findObject } from '../facsimiles'
import { leafById } from '../leaves'
import { media } from '../media'
import { LangButton, mount, useSaved, type AppProps } from './shared'
import './explore.css'

const items = gallery.map(({ id, image, story }) => {
  const o = findObject(id)
  if (o) return { id, image, story, title: o.title, date: o.period, place: o.place, credit: o.links[0] }
  const leaf = leafById(id)!
  return { id, image, story, title: leaf.title, date: leaf.date, place: leaf.location,
    credit: { label: leaf.attribution, url: leaf.catalog } }
})

function Explore({ lang, toggle }: AppProps) {
  const t = tr(lang)
  const [at, go] = useSaved('muze.item', items.length)
  const [bare, setBare] = useState(false)
  const rail = useRef<HTMLDivElement>(null)
  const show = (i: number, behavior: ScrollBehavior = 'auto') =>
    rail.current?.scrollTo({ left: i * rail.current.clientWidth, behavior })
  useLayoutEffect(() => { show(at) }, [])
  useEffect(() => {
    const keep = () => show(at)
    const key = (e: KeyboardEvent) => {
      const to = at + (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0)
      if (to !== at && items[to]) { e.preventDefault(); show(to) }
    }
    window.addEventListener('resize', keep)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('resize', keep)
      window.removeEventListener('keydown', key)
    }
  }, [at])
  return <main className="explore" data-bare={bare}>
    <div className="rail" ref={rail} onScroll={(e) => {
      const i = Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth)
      if (i !== at && items[i]) go(i)
    }}>
      {items.map((item, i) => <article key={item.id} aria-hidden={i !== at}>
        <button className="picture" tabIndex={i === at ? 0 : -1} onClick={() => setBare(!bare)}
          aria-label={bare ? t('Hikâyeyi göster', 'Show the story') : t('Görüntünün tamamını göster', 'Show the whole picture')}>
          <img src={media('/' + item.image)} alt={item.title[lang]} loading={Math.abs(i - at) < 2 ? 'eager' : 'lazy'} />
        </button>
        <div className="story">
          <small>{item.place[lang]} · {item.date[lang]}</small>
          <h1>{item.title[lang]}</h1>
          <p>{item.story[lang]}</p>
          <a href={item.credit.url} target="_blank" rel="noreferrer" tabIndex={i === at ? 0 : -1}>{item.credit.label}</a>
        </div>
      </article>)}
    </div>
    <LangButton lang={lang} toggle={toggle} />
    <nav aria-label={t('Zaman çizgisi', 'Timeline')}>
      {items.map((item, i) => <button key={item.id} aria-current={i === at} onClick={() => show(i, 'smooth')}
        aria-label={item.title[lang] + ' · ' + item.date[lang]}><i /></button>)}
    </nav>
  </main>
}
mount(Explore)

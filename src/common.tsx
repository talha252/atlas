import { media } from './media'
import { useEffect, useRef, type ReactNode } from 'react'
import { Bookmark, Check, Clock3, X, ExternalLink } from 'lucide-react'
import { type Entry, type Lang, sources, tr } from './data'
import type { Journal } from './journal'

import type { Evidence } from './evidence'
export interface Shared {
  evidence: Evidence
  roots: (id: string, origin?: string) => void
  lang: Lang
  journal: Journal
  open: (id: string) => void
  atlas: (id: string) => void
}
export function Save({ id, lang, journal }: { id: string; lang: Lang; journal: Journal }) {
  const saved = journal.has(id),
    t = tr(lang)
  const msg = saved ? t('Defterden çıkar', 'Remove bookmark') : t('Deftere kaydet', 'Bookmark')
  return (
    <button
      className={'save' + (saved ? ' saved' : '')}
      title={msg}
      aria-label={msg}
      aria-pressed={saved}
      onClick={() => journal.toggle(id)}
    >
      <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} />
    </button>
  )
}
export function Card({ entry: e, ...props }: Shared & { entry: Entry }) {
  const { lang, journal, open } = props
  const t = tr(lang)
  const done = journal.completed(e.id)
  return (
    <article className={'card ' + e.id}>
      <button className="card-body" onClick={() => open(e.id)}>
        <div className="thumb">
          <img alt="" src={media('/' + e.art + '.webp')} />
        </div>
        <div className="card-copy">
          <div className="eyebrow">{e.language[lang]}</div>
          <h3>{e.title[lang]}</h3>
          <div className="meta">
            <span>{e.date[lang]}</span>
            <span className="duration">
              {done === e.checks.length ? (
                <>
                  <Check size={15} />
                  {t('Bitti', 'Done')}
                </>
              ) : (
                <>
                  <Clock3 size={14} />
                  {e.minutes} {t('dk', 'min')}
                </>
              )}
            </span>
          </div>
        </div>
      </button>
      <Save id={e.id} journal={journal} lang={lang} />
    </article>
  )
}
export function Modal({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    let n = ref.current!
    n.showModal()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      n.close()
      document.body.style.overflow = prev
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className="popup"
      aria-label={title}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="dialog-inner">
        <div className="dialogtop flex-between">
          <h2>{title}</h2>
          <button className="iconbtn" aria-label="Kapat / Close" onClick={onClose}>
            <X size={22} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Source({ id }: { id: string }) {
  const s = sources[id]
  return (
    <a className="source" href={s.url} target="_blank" rel="noopener noreferrer">
      <span>
        <b>{s.label}</b>
        <small>{s.locator}</small>
      </span>
      <ExternalLink size={17} />
    </a>
  )
}

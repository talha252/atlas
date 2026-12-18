import { useRef } from 'react'
import { inOpening, useOpeningVisibility } from './exposure'
import { readingLines } from './linePractice'
import { ArrowUpRight, CornerUpLeft, Link2 } from 'lucide-react'
import { tr, type Lang } from './data'
import { type Artifact, type Region } from './facsimiles'
import { connections, destination, relationships, saveOrigin } from './connections'
import { media } from './media'
import { sourceTitle, type Aids } from './readingAids'
import './connections.css'

export default function Connections({ o, r, href, aids, lang }: {
  o: Artifact
  r: Region
  href: string
  aids: Aids
  lang: Lang
}) {
  const t = tr(lang)
  const links = connections(o, r)
  const panel = useRef<HTMLElement>(null)
  useOpeningVisibility(panel, r)
  if (!links.length) return null
  return (
    <section className="source-links-card" ref={panel}>
      <h3><Link2 size={17} />{t('Bağlantılı metinler', 'Connected texts')}</h3>
      {links.map((target) => {
        const dest = destination(o, r, href, target)
        const title = sourceTitle(target.o, lang, aids.latin)
        const form = aids.latin && !title.endsWith(' · ' + target.r.latin) ? ' · ' + target.r.latin : ''
        const page = target.o.pages[0]
        const view = target.r.boxes[0].map((n, i) => n * (i % 2 ? page.height : page.width))
        const grammatical = ['root', 'suffix', 'editorial'].includes(target.kind)
        const line = readingLines.find((l) => l.o === target.o)
        const opening = line && inOpening(line, line.words.findIndex((w) => w.r === target.r))
        return (
          <div key={target.o.id + '/' + target.r.id}>
            <a data-opening={opening} href={dest.href} onClick={() => saveOrigin(target, href)}>
              <svg viewBox={view.join(' ')} aria-hidden="true">
                <image href={media('/' + page.image + '.webp')} width={page.width} height={page.height} />
              </svg>
              <span>
                <small>
                  {dest.back && t('Geri dön · ', 'Return · ')}
                  {target.o.period[lang]}
                </small>
                <strong>{title}{form}</strong>
                <small>{(!grammatical || aids.grammar) && relationships[target.kind][lang] + ' · '}{target.r.loc[lang]}</small>
              </span>
              {dest.back ? <CornerUpLeft size={18} /> : <ArrowUpRight size={19} />}
            </a>
            {aids.latin && aids.translation && (aids.grammar || !grammatical) && <p>{target.note[lang]}</p>}
          </div>
        )
      })}
    </section>
  )
}

import { useState } from 'react'
import { BookOpenText } from 'lucide-react'
import { Modal } from './common'
import { tr, type Lang } from './data'
import { recordOpening } from './exposure'
import { stripUrl } from './inscription'
import { makeUid } from './learningEvents'
import { occurrences, type Occurrence } from './lexicon'
import { media } from './media'
import { useLearning } from './useLearning'
import type { Aids } from './readingAids'

const clauses = [
  { row: '6', words: occurrences.filter((h) => h.row === '6').slice(-4), object: 'realm' },
  { row: '7', words: occurrences.filter((h) => h.row === '7').slice(0, 4), object: 'their-khagan' },
]

function GroupImage({ hit }: { hit: Occurrence }) {
  const { image, width, height } = hit.line.o.pages[0]
  const [x,y,w,h] = hit.word.r.boxes[0]
  return <svg viewBox={[0, 0, w*width, h*height].join(' ')} aria-hidden="true">
    <svg width={w*width} height={h*height} overflow="hidden">
      <image x={-x*width} y={-y*height} href={media('/' + image + '.webp')} width={width} height={height}/>
    </svg>
  </svg>
}

type Props = { lang: Lang; aids: Aids; onRead: (href: string) => void; fromSeven: boolean }

export default function SentenceStudy({ lang, aids, onRead, fromSeven }: Props) {
  const t = tr(lang)
  const prefix = t('D', 'E')
  const [open, setOpen] = useState(false)
  const [choices, choose] = useState<string[]>([])
  const [checked, check] = useState(false)
  const pickedBoth = clauses.every((_, i) => choices[i])
  const correct = clauses.every(({ object }, i) => choices[i] === object)
  const journal = useLearning()
  // A displayed reading can rule out an immediate unaided recall. This
  // comparison itself never creates a scored answer or changes the timer.
  function showReadings() {
    if (!journal) return
    const at = Date.now()
    for (const { words } of clauses) for (const { id } of words) {
      journal.learn({ kind: 'display', uid: makeUid(), at, id, layer: 0, sign: -1, mask: 2 })
    }
  }
  function start() {
    const first = clauses[0].words[0]
    recordOpening(first.line, first.index)
    if (aids.latin) showReadings()
    choose([])
    check(false)
    setOpen(true)
  }
  const title = t('Cümleyi çöz', 'Try the sentence')
  return <div className="sentence-launch">
    <button aria-haspopup="dialog" onClick={start}>
      <BookOpenText size={18}/>{title}<small>{prefix}6–{prefix}7</small>
    </button>
    {fromSeven && <small>{t('D6’yı açar ve “önceden görüldü” kaydı oluşturur.', 'Opens E6 and flags prior exposure.')}</small>}
    {open && <Modal title={title} onClose={() => setOpen(false)}>
      <div className="sentence-study">
        <p>{t('Türk halkı önce neyi, sonra kimi yitirmiş? Her satırda nesneyi gösteren grubu seç.',
          'What did the Turkic people lose first, and whom did they lose next? Select the object in each line.')}</p>
        <small>{t('Sağdan sola · Puanlanmaz', 'Right to left · Ungraded')}</small>
        {clauses.map(({ row, words, object }, i) => (
          <section key={row}>
            <h3>{prefix}{row} · {words[0].number}–{words[3].number}</h3>
            <div className="sentence-targets" dir="rtl">
              {words.map((hit) => {
                const selected = choices[i] === hit.word.id
                const answer = checked && object === hit.word.id
                return <button key={hit.id} type="button" disabled={checked} aria-pressed={selected}
                  aria-label={prefix + row + ' · ' + hit.number + (aids.latin || checked ? ' · ' + hit.form : '')}
                  data-answer={answer} onClick={() => {
                    const next = [...choices]
                    next[i] = hit.word.id
                    choose(next)
                  }}>
                  <GroupImage hit={hit} />
                  <span>{answer && '✓ '}{hit.number}</span>
                </button>
              })}
            </div>
            {(aids.latin || checked) && <div className="sentence-forms" lang="otk-Latn">
              {words.map((hit) => <span key={hit.id}
                data-active={hit.word.id === (checked ? object : choices[i])}>{hit.form}</span>)}
            </div>}
          </section>
        ))}
        {!checked && <button className="sentence-check" onClick={() => {
          if (!aids.latin) showReadings()
          check(true)
        }}>{pickedBoth ? t('Yanıtımı kontrol et', 'Check my answer') : t('Çözümü göster', 'Show solution')}</button>}
        {checked && <div className="sentence-answer" role="status">
          <b>{correct ? t('İkisini de buldun.', 'Both objects are correct.')
            : t('D6’da 23. grup, D7’de 2. grup.', 'E6 group 23 and E7 group 2.')}</b>
          <p>{t('Halk kurduğu devleti (ilin), sonra da tahta çıkardığı kağanı (kağanın) yitirmiş. İki nesne de iyelik eki +ı / +i ve belirtme eki +n alır.',
            'The people lost the state they founded (ilin), then the khagan they installed (kağanın). Both objects have possessive +ı or +i and accusative +n.')}</p>
          <p>{t('İlkinde ıçgınu, ikincisinde yitürü var. Her iki eylemi de ıdmış tamamlıyor.',
            'The first loss uses ıçgınu, the second yitürü. The same auxiliary, ıdmış, completes both clauses.')}</p>
          <div>{clauses.map(({ row, words, object }) => {
            const hit = words.find((h) => h.word.id === object)!
            return <button key={row} onClick={() => {
              setOpen(false)
              onRead(stripUrl(hit.line, hit.word.r))
            }}><BookOpenText size={16}/>{prefix}{row} · {hit.entry.parse}</button>
          })}</div>
        </div>}
      </div>
    </Modal>}
  </div>
}

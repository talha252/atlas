import { Fragment, useState } from 'react'
import { ArrowLeft, ArrowUpRight, ChevronRight, Scan } from 'lucide-react'
import { Modal } from './common'
import { tr, type Lang } from './data'
import { recordOpening } from './exposure'
import { stripUrl } from './inscription'
import { occurrences, type Occurrence } from './lexicon'
import { readAids } from './readingAids'
import { useVisit } from './useLearning'
import FirstReading from './FirstReading'
import PassageCrop from './PassageCrop'
import './live.css'

// Inclusive, one-based spans. The E8 example leaves groups 2–6 for the
// independent reading. E2 starts after the five-word scheduled opening.
const samples = [
  [1,3,3], [8,10,9], [24,27,26], [19,21,20],
  [19,22,19], [1,4,3], [7,11,9], [10,14,13],
].map(([start, end, selected], i) => {
  const words = occurrences.filter((h) => h.row === String(i+1) && h.number >= start && h.number <= end)
  return { words, initial: words[selected-start], start, end }
})

function NewInAtlas({ lang }: { lang: Lang }) {
  const [open, show] = useState(false)
  const t = tr(lang)
  const build = t('Sürüm 29', 'Build 29')
  const title = build + t(' · Yenilikler', ' · What’s new')
  const changes = [
    ['#/line/orkhon-e8/submitted', t('D8’i baştan oku', 'Read E8 from the start'),
      t('28 yeni sözcük grubu ve 8 yeni sözlük maddesi. İlk fiil D7’nin son cümlesini tamamlıyor.',
        '28 new word groups and 8 new headwords. The first verb completes the sentence on E7.')],
    ['#/line/orkhon-e8/eastern-khagan', t('D7 ve D8’i karşılaştır', 'Compare E7 and E8'),
      t('Yönelme eki bir hükümdarı ve bir seferin sınırını nasıl gösterir?',
        'How does the dative mark a ruler in one clause and the limit of a campaign in another?')],
    ['#/line/orkhon-e8/gave', t('Bir fiil, iki görev', 'One verb, two roles'),
      t('Asıl fiil ve yardımcı fiil örneklerini karşılaştır. Bu bağlantı D8 alıştırmasının son sözcüğünü açar.',
        'Compare a main verb with an auxiliary. This opens the final word of the E8 exercise.')],
    ['#/line/orkhon-e5/unwise-rulers', t('Ekleri incele', 'Explore endings'),
      t('D5’te işaretlerin altındaki eke dokun. Açıklamayı oku veya soruyu dene.',
        'On E5, tap the ending below the signs. Read the explanation or try the question.')],
    ['#/research/rosetta', t('Rosetta Taşı’nı incele', 'Inspect the Rosetta Stone'),
      t('Taşın tamamından üç yazı alanına yaklaş.', 'Zoom from the whole stone into each of its three scripts.')],
  ]
  return <>
    <button className="live-build" aria-haspopup="dialog" aria-label={title}
      onClick={() => show(true)}>{build}<ChevronRight size={15}/></button>
    {open && <Modal title={title} onClose={() => show(false)}>
      <div className="live-news">{changes.map(([href, label, detail], i) => <Fragment key={href}>
        {i === 3 && <h3>{t('Önceki sürümler', 'Earlier releases')}</h3>}
        <a href={href}><span><b>{label}</b>{detail}</span><ArrowUpRight size={18}/></a>
      </Fragment>)}</div>
    </Modal>}
  </>
}

export default function LivePassage({ lang }: { lang: Lang }) {
  const t = tr(lang)
  const aids = readAids()
  const prefix = t('D','E')
  const [choice, setChoice] = useState<Occurrence>()
  const active = choice ?? samples.at(-1)!.initial
  const { words, start, end } = samples[Number(active.row) - 1]
  const lineRef = prefix + active.row
  const { word, entry, line, number } = active
  // Merely loading the home page must never count as a reading.
  useVisit(choice?.id, 0, -1, aids)
  function pick(hit: Occurrence) {
    recordOpening(hit.line, hit.index)
    setChoice(hit)
  }
  return <section className="live" aria-labelledby="live-title">
    <div className="live-heading">
      <div>
        <small>{t('Kül Tigin · Doğu yüzü', 'Kül Tigin · East face')} · {lineRef}</small>
        <h2 id="live-title">{t('Taştan oku', 'Read the stone')}</h2>
      </div>
      <NewInAtlas lang={lang}/>
    </div>
    <div className="live-tabs" role="group" aria-label={t('Satır seç', 'Choose line')}>
      {samples.map(({ initial }) =>
        <button key={initial.row} aria-pressed={active.row === initial.row}
          onClick={() => pick(initial)}>{prefix}{initial.row}</button>)}
    </div>
    <div className="live-desk">
      <div>
        <div className="live-caption">
          <span><ArrowLeft size={16}/>{t('Sağdan sola', 'Right to left')} · {start}–{end}</span>
          <a href={'#/research/orkhon/' + active.row + '/' + number}>
            <Scan size={16}/>{t('Tüm levha', 'Full plate')}</a>
        </div>
        <PassageCrop words={words} active={active} pick={pick}
          label={t('Radloff, XVIII. levha', 'Radloff, plate XVIII') + ' · ' + lineRef + ' · ' + start + '–' + end} />
        <div className="live-words" role="group" aria-label={t('Sözcüğü seç', 'Choose a word')}>
          {words.map((hit) => <button key={hit.id} aria-pressed={hit === active}
            onClick={() => pick(hit)}>
            {aids.latin ? hit.form : hit.number}
          </button>)}
        </div>
        <div className="live-prompt">{active.row === '6'
          ? t('D6, yedi günlük alıştırmada “önceden görüldü” olarak işaretlendi.',
            'E6 is now marked as previously seen for the seven-day exercise.')
          : t('Görseldeki veya dizideki bir sözcüğe dokun.', 'Tap a word on the plate or in the row.')}</div>
      </div>
      <div className="live-gloss">
        <div aria-live="polite" aria-atomic="true">
          <div className="live-form">
            {aids.script && <bdi dir="rtl" lang="otk">{word.r.glyph}</bdi>}
            <b>{aids.latin ? active.form : lineRef + ' · ' + number}</b>
            {aids.translation && <span>{word.r.gloss[lang]}</span>}
          </div>
          {aids.grammar && <p className="live-parse">
            {aids.latin && <strong>{entry.parse}</strong>}{entry.pos[lang]}
          </p>}
          {aids.grammar && aids.latin && aids.translation && <p>{entry.grammar[lang]}</p>}
          {(!aids.latin || !aids.grammar || !aids.translation) &&
            <p>{t('Okuma yardımlarını tam metinde değiştirebilirsin.', 'Adjust reading aids in the full reader.')}</p>}
        </div>
        <div className="live-actions">
          <a href={stripUrl(line, word.r)}>{t('Satırı aç', 'Open line')} · {lineRef}<ArrowUpRight size={17}/></a>
          <FirstReading lang={lang}/>
        </div>
      </div>
    </div>
  </section>
}

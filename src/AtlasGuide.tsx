import { useLayoutEffect, useState, useRef } from 'react'
import {
  BookMarked, BookOpen, Bookmark, Check, CircleHelp, Compass, GraduationCap, LibraryBig,
  Map, NotebookPen, RotateCcw, Scan, Search, Smartphone, X, History,
} from 'lucide-react'
import { tr, type Lang } from './data'
import { occurrences } from './lexicon'
import { stonePrint, zones } from './researchData'
import { media } from './media'
import PassageCrop from './PassageCrop'
import ReadingAids from './ReadingAids'
import type { Aids } from './readingAids'
import { recordTour, type GuideMode } from './tutorial'
import { topics } from './tutorialTopics'
import './guide.css'

const example = occurrences.filter(hit => hit.row === '1' && hit.number <= 3)
const form = occurrences.find(hit => hit.id === 'orkhon-e5/unwise-rulers')!
const symbols: Record<string, typeof BookOpen> = {
  library: LibraryBig, reader: BookOpen, analysis: Search, research: Scan,
  practice: GraduationCap, progress: History, notes: NotebookPen, explore: Map, device: Smartphone,
}

type Props = {
  lang: Lang
  language: (lang: Lang) => void
  mode: GuideMode
  nearby: string
  close: () => void
}

function TopicList({ lang, nearby, replay, close }: Pick<Props, 'lang' | 'nearby' | 'close'> & {
  replay: () => void
}) {
  const t = tr(lang)
  const ordered = [...topics].sort((a,b) => Number(b.id === nearby) - Number(a.id === nearby))
  return <>
    <button className="tour-replay" onClick={replay}>
      <RotateCcw size={19} />{t('Etkileşimli turu başlat', 'Start the interactive tour')}
    </button>
    <div className="guide-topics">
      {ordered.map(topic => {
        const Icon = symbols[topic.id] ?? CircleHelp
        return <details className="guide-topic" key={topic.id} open={topic.id === nearby}>
          <summary><Icon size={19} />{topic.title[lang]}</summary>
          <ol>{topic.steps.map(step => <li key={step.en}>{step[lang]}</li>)}</ol>
          <div className="topic-links">
            {topic.links.map(link => <a key={link.href} href={link.href} onClick={close}>{link.label[lang]}</a>)}
          </div>
        </details>
      })}
    </div>
    <a className="guide-manual" href={lang === 'tr' ? '/docs/okuma.html' : '/docs/reading.html'}>
      <BookOpen size={18}/>{t('Ayrıntılı okuma rehberi', 'Full reader guide')}
    </a>
  </>
}

// The samples read published material directly. They never mount recording hooks,
// apply the reader's persistent settings or send actions to the notebook.
export default function AtlasGuide({ lang, language, mode, nearby, close }: Props) {
  const t = tr(lang)
  const dialog = useRef<HTMLDialogElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const [step, setStep] = useState(mode === 'tour' ? 1 : 0)
  const [choice, pick] = useState(example[0])
  const [aids, setAids] = useState<Aids>({ script: true, latin: true, translation: true, grammar: true })
  const [ending, explain] = useState(false)
  const [area, select] = useState(-1)
  const [marked, mark] = useState(false)
  const zone = zones[area]
  const zoneBox = zone?.plate
  const frame = [0, 0, stonePrint.width, stonePrint.height]
  // Keep the overview alongside the labels and show the centre of the selected zone at a larger scale.
  const lens = zoneBox && [zoneBox[0]+zoneBox[2]/2-145, zoneBox[1]+zoneBox[3]/2-48, 290, 96]
  const [title, intro] = [
    [t('Kullanım rehberi', 'How to use Yazı Atlası'), ''],
    [t('Taştan bir sözcük oku', 'Read a word on the stone'),
      t('Sağdan sola oku. Görseldeki işaretlere ya da aşağıdaki sözcüklere dokun. Çerçeve seçimini izler.',
        'Read right to left. Tap the inscription or a word below it. The frame follows your selection.')],
    [t('Okuma desteklerini dene', 'Try the reading aids'),
      t('Çeviriyi kapatıp anlamı tahmin et. Çevriyazı ve dil bilgisi açıkken +siz ekine dokun.',
        'Hide the translation and guess the meaning. With transliteration and grammar on, tap +siz.')],
    [t('Taşın tamamını incele', 'Explore the whole stone'),
      t('Rosetta Taşı’nda bir yazı seç. Okuyucuda Araştır’a dokunarak bu görünüme geçebilir, iki parmağınla yakınlaşabilirsin.',
        'Choose a script on the Rosetta Stone. In the reader, open Research for this view and pinch to zoom.')],
    [t('Kaldığın yeri bul', 'Pick up where you left off'),
      t('Ana sayfada Okumaya devam et son belgeni açar. Bir sözcüğe ayrıca dönmek için yer imi simgesini dene.',
        'Continue reading on Home reopens your last document. Try the bookmark to keep a word handy, too.')],
  ][step]

  useLayoutEffect(() => {
    const el = dialog.current!
    const overflow = document.body.style.overflow
    el.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      el.close()
      document.body.style.overflow = overflow
    }
  }, [])
  useLayoutEffect(() => {
    body.current!.scrollTop = 0
    heading.current!.focus({ preventScroll: true })
  }, [step])

  function leave() {
    if (step) recordTour('skipped')
    close()
  }
  function index() {
    if (step) recordTour(step === 4 ? 'done' : 'skipped')
    setStep(0)
  }
  function replay() {
    pick(example[0])
    setAids({ script: true, latin: true, translation: true, grammar: true })
    select(-1)
    mark(false)
    explain(false)
    setStep(1)
  }
  function finish() {
    recordTour('done')
    close()
  }
  return <dialog ref={dialog} className="atlas-guide" aria-labelledby="guide-title"
    onCancel={e => { e.preventDefault(); leave() }}
    onClick={e => { if (e.target === e.currentTarget) leave() }}>
    <div className="guide-shell">
      <div className="guide-bar">
        <span><Compass size={19}/>{step ? t('Hızlı tur', 'Quick tour') + ' · ' + step + ' / 4' : 'Yazı Atlası'}</span>
        <button className="guide-lang" onClick={() => language(lang === 'tr' ? 'en' : 'tr')}
          aria-label={t('Switch to English', 'Türkçeye geç')}>{t('EN', 'TR')}</button>
        {step ? <button className="tour-skip" onClick={leave}>{t('Atla', 'Skip')}</button>
          : <button className="guide-close" onClick={close} aria-label={t('Kapat', 'Close')}><X size={20}/></button>}
      </div>
      {step > 0 && <div className="tour-track" aria-hidden="true">
        {[1,2,3,4].map(i => <i key={i} className={step >= i ? 'lit' : ''} />)}
      </div>}
      <div className="guide-body" ref={body}>
        <h2 id="guide-title" ref={heading} tabIndex={-1}>{title}</h2>
        {!step ? <TopicList {...{lang, nearby, replay, close}}/> :
          <div className="tour-step" data-step={step}>
            <p className="tour-intro">{intro}</p>
            {step === 1 && <>
              <div className="tour-meta">Kül Tigin · {t('D1 · Sağdan sola', 'E1 · Right to left')}</div>
              <PassageCrop label={t('D1’in ilk üç sözcüğü', 'First three words of E1')}
                words={example} active={choice} pick={pick}/>
              <div className="live-words">
                {example.map(hit => <button key={hit.id} className="tour-word" aria-pressed={choice === hit}
                  onClick={() => pick(hit)}>{hit.form}</button>)}
              </div>
              <div className="tour-reading" aria-live="polite">
                <div className="live-form"><bdi dir="rtl" lang="otk">{choice.word.r.glyph}</bdi>
                  <b>{choice.form}</b><span>{choice.word.r.gloss[lang]}</span></div>
                <p>{choice.entry.pos[lang]} · {t('Tam satırda Sözlük’ü açarak diğer kullanımları bul.',
                  'Open Dictionary in the full line to find other occurrences.')}</p>
              </div>
            </>}
            {step === 2 && <>
              <ReadingAids lang={lang} aids={aids}
                toggle={key => setAids(a => ({...a, [key]: !a[key]}))}/>
              <div className="tour-reading" aria-live="polite">
                <div className="tour-meta">Kül Tigin · {t('D5', 'E5')}</div>
                <div className="live-form">
                  {aids.script && <bdi lang="otk" dir="rtl">{form.word.r.glyph}</bdi>}
                  {aids.latin && <b>{form.form}</b>}
                  {aids.translation && <span>{form.word.r.gloss[lang]}</span>}
                </div>
                {aids.grammar && <div className="tour-suffix">
                  {aids.latin && <><strong>{form.entry.lemma}</strong><button aria-expanded={ending}
                    onClick={() => explain(!ending)}>+siz</button></>}{form.entry.pos[lang]}</div>}
                {ending && aids.latin && aids.grammar && <p>{aids.translation ? form.entry.grammar[lang]
                  : t('Açıklamanın tamamı için çeviriyi aç.', 'Turn translation on for the full explanation.')}</p>}
                {!Object.values(aids).some(Boolean) && <PassageCrop words={[form]} label="Kül Tigin"/>}
              </div>
            </>}
            {step === 3 && <>
              <div className="tour-stone">
                <svg viewBox={frame.join(' ')} role="img" aria-label={zone?.title[lang] ?? t('Rosetta Taşı', 'Rosetta Stone')}>
                  <image href={media(stonePrint.preview)} width={stonePrint.width} height={stonePrint.height}/>
                  {zones.map((z, i) => <rect key={z.code} x={z.plate[0]} y={z.plate[1]} width={z.plate[2]}
                    height={z.plate[3]} stroke={z.color} fill={z.color} fillOpacity={area === i ? .24 : .09} strokeWidth={area === i ? 3 : 2}
                    opacity={area === -1 || area === i ? 1 : .4}
                    vectorEffect="non-scaling-stroke" onClick={() => select(area === i ? -1 : i)}/>)}
                </svg>
                <div>{zones.map((z,i) => <button key={z.code} className="tour-zone" aria-pressed={i === area}
                  onClick={() => select(i)}><i style={{background:z.color}}/>{z.title[lang]}</button>)}
                  <button className="tour-reset" onClick={() => select(-1)}><Scan size={16}/>{t('Tümünü göster','Fit whole image')}</button>
                </div>
              </div>
              {lens && <svg className="tour-lens" viewBox={lens.join(' ')} style={{borderColor:zone.color}}
                role="img" aria-label={zone.title[lang] + t(' · Yakın plan',' · Close-up')}>
                <image href={media(stonePrint.src)} width={stonePrint.width} height={stonePrint.height}/>
              </svg>}
              <p className="tour-feedback" aria-live="polite">{zone ? zone.title[lang] + ' · ' + zone.count +
                t(' satır', ' lines') + ' · ' + (area === 2 ? t('Soldan sağa','Left to right') : t('Sağdan sola','Right to left'))
                : t('Üç yazı, iki dil. Üstteki iki bölüm Mısırca, en alttaki Yunanca.',
                  'Three scripts, two languages. The top two sections are Egyptian. The bottom one is Greek.')}</p>
            </>}
            {step === 4 && <>
              <div className="tour-reading">
                <div className="live-form"><bdi dir="rtl" lang="otk">{example[2].word.r.glyph}</bdi>
                  <b>teŋri</b><span>{example[2].word.r.gloss[lang]}</span>
                  <button className="tour-bookmark" aria-pressed={marked} onClick={() => mark(!marked)}
                    aria-label={t('Deftere kaydet', 'Bookmark')}><Bookmark size={21} fill={marked ? 'currentColor' : 'none'} /></button>
                </div>
                <p aria-live="polite">{marked ? <><Check size={16}/> {t('Örnek yer imi eklendi. Tur bitince silinir.',
                  'Sample bookmark added. It clears when the tour ends.')}</> :
                  t('Tam görünümde kaydettiğin yer imlerini Defter’de bulursun.',
                    'Bookmarks you save in the full viewer appear in Notebook.')}</p>
              </div>
              <p className="tour-tip"><GraduationCap/>{t('Önce kendi başına denemek istiyorsan metni açmadan Alıştırma’ya git.',
                'For a fresh attempt, go to Practice before opening the passage.')}</p>
              <p className="tour-tip"><BookMarked/>{t('Cihaz değiştirmeden önce Defter’den yedeğini indir.',
                'Download a backup from Notebook before switching devices.')}</p>
            </>}
            {step === 4 && <a href="#/line/orkhon/above" onClick={finish} className="guide-manual">
              <BookOpen size={18}/>{t('D1’i okuyucuda aç', 'Open E1 in the reader')}
            </a>}
            <small className="tour-safe">{step === 4 ? t('Turu tekrar açmak için üst menüdeki ? simgesine dokun.',
              'Use the ? in the top bar to replay the tour.') : t('Bu örnekler ayarlarını ve okuma geçmişini değiştirmez.',
              'These examples leave your reading settings and history unchanged.')}</small>
          </div>}
      </div>
      {!!step && <div className="guide-actions">
        {step > 1 && <button className="tour-back" onClick={() => setStep(step-1)}>{t('Geri', 'Back')}</button>}
        <button className="tour-index" onClick={index}>{t('Tüm konular', 'All topics')}</button>
        <button className="tour-next" onClick={() => step === 4 ? finish() : setStep(step+1)}>
          {step === 4 ? t('Bitir', 'Finish') : t('İleri', 'Next')}</button>
      </div>}
    </div>
  </dialog>
}

import { Fragment, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, BookOpen, MapPin, ExternalLink } from 'lucide-react'
import { tr, type Lang } from './data'
import Geo, { mercator, type GeoPlace } from './Geo'
import { markDocument } from './readingPlace'
import { anabasisPassages, chapters, anabasisRoute, placeNotes, placeParts, sourceRepo, sourceText, sourceEnglish, inspiration, type PlaceId } from './anabasis'
import './anabasis.css'

const locations: GeoPlace[] = (Object.keys(placeNotes) as PlaceId[]).flatMap(id => {
  const { coordinate, name } = placeNotes[id]
  return coordinate ? [{id, x: coordinate[0], y: mercator(coordinate[1]), ...name}] : []
})
const visible = locations.map(p => p.id)
type Passage = ReturnType<typeof anabasisPassages>[number]
const mapped = (ref: string) => ref === '1.2.5' || ref === '1.2.6'

function Evidence({ id, lang }: { id: PlaceId; lang: Lang }) {
  const t = tr(lang), note = placeNotes[id]
  return <div className="anabasis-evidence" aria-live="polite">
    <h3>{note.name[lang]}</h3>
    <p><b>{t('Metinde var', 'In the text')}</b>{note.text[lang]}</p>
    <p><b>{t('Yorum / öneri', 'Interpretation / hypothesis')}</b>{note.interpretation[lang]}</p>
    <a href={note.source} target="_blank" rel="noreferrer">{t('Kaynak', 'Source')} <ExternalLink size={14}/></a>
  </div>
}
function ReadingText({ passage, lang, choice, select, parallel }: {
  passage: Passage; lang: Lang; choice: PlaceId; select: (id: PlaceId) => void; parallel: boolean
}) {
  const t = tr(lang)
  function parts(text: string) {
    return placeParts(text, passage.ref).map((p, i) => p.place ? <button type="button" className="anabasis-place" key={i}
      aria-pressed={p.place === choice} onClick={() => select(p.place!)}
      title={placeNotes[p.place].name[lang]}>{p.text}</button> : <Fragment key={i}>{p.text}</Fragment>)
  }
  return <section className="anabasis-passage" id={'anabasis-' + passage.ref} data-ref={passage.ref}>
    <h3><a href={anabasisRoute(passage.ref.split('.')[1], passage.ref.split('.')[2])}>§ {passage.ref}</a></h3>
    <div className={'anabasis-parallel' + (!parallel ? ' single' : '')}>
      <p lang="grc" className="anabasis-original">{parts(passage.greek)}</p>
      {parallel && <p lang="en">{parts(passage.english)}</p>}
    </div>
    {lang === 'tr' && mapped(passage.ref) && <p className="anabasis-turkish">
      <b>{t('Türkçe okuma özeti', 'Turkish reading summary')}: </b>
      {passage.ref === '1.2.5'
        ? 'Kyros, Sardes’ten ayrılıp Lidya üzerinden Büyük Menderes’e gelir. Metin, nehrin genişliğini ve bir köprüyü anlatır.'
        : 'Nehri geçtikten sonra Frigya’daki Kolossai’ye gelir ve burada yedi gün kalır.'}
    </p>}
  </section>
}

export default function AnabasisReader({ lang, chapter, section }: {lang: Lang; chapter: string; section: string}) {
  const t = tr(lang)
  const passages = anabasisPassages(chapter)
  const [choice, choose] = useState<PlaceId>('maeander')
  const [parallel, setParallel] = useState(true)
  const [inlineRef, setInlineRef] = useState('')
  const mappedGroup = useRef<HTMLDivElement>(null)
  const actualSection = section || '1'
  const route = anabasisRoute(chapter, section)
  const index = chapters.indexOf(chapter)
  useEffect(() => {
    if (!route) return
    markDocument(route)
    document.title = 'Anabasis I · Yazı Atlası'
    if (section && section !== '1') {
      const element = chapter === '2' && ['5','6'].includes(section)
        ? mappedGroup.current
        : document.getElementById('anabasis-1.' + chapter + '.' + section)
      element?.scrollIntoView({block:'start'})
    }
  }, [chapter, section, route])
  if (!route) return <section className="anabasis-reader"><h1>Anabasis</h1><p>{t('Bölüm bulunamadı.', 'Passage not found.')}</p><a href="#/anabasis/1">{t('Başa dön', 'Return to the start')}</a></section>
  function render(p: Passage) {
    return <Fragment key={p.ref}>
      <ReadingText passage={p} lang={lang} parallel={parallel} choice={choice} select={id => {
        choose(id); setInlineRef(p.ref)
      }}/>
      {inlineRef === p.ref && <div className="anabasis-inline-evidence">
        <Evidence id={choice} lang={lang}/>
        <button type="button" onClick={() => setInlineRef('')}>{t('Notu kapat', 'Close note')}</button>
      </div>}
    </Fragment>
  }
  return <article className="anabasis-reader">
    <a className="anabasis-back" href="#/collection"><ChevronLeft size={18}/>{t('Koleksiyon', 'Collection')}</a>
    <header className="anabasis-heading">
      <div><span className="anabasis-kicker">{t('KSENOPHON · YUNANCA', 'XENOPHON · ANCIENT GREEK')} · {t('MÖ 401 seferi', '401 BCE narrative')}</span>
        <h1>Anabasis</h1>
        <p>{t('I. Kitap · 205 paragraf · Yunanca ve İngilizce', 'Book I · 205 sections · Greek and English')}</p></div>
      <a href="#/anabasis/1"><BookOpen size={18}/>{t('Baştan oku', 'Read from the beginning')}</a>
    </header>
    <div className="anabasis-controls">
      {index > 0 ? <a href={anabasisRoute(chapters[index-1])}><ChevronLeft size={19}/>{t('Önceki','Previous')}</a> : <span/>}
      <label>{t('Bölüm', 'Chapter')} <select value={chapter} onChange={e => {location.hash = anabasisRoute(e.target.value)!}}>
        {chapters.map(n => <option key={n} value={n}>I.{n}</option>)}</select></label>
      {index < chapters.length-1 ? <a href={anabasisRoute(chapters[index+1])}>{t('Sonraki','Next')}<ChevronRight size={19}/></a> : <span/>}
      <button type="button" aria-pressed={parallel} onClick={() => setParallel(!parallel)}>{t('İngilizce çeviri', 'English translation')}</button>
    </div>
    <p className="anabasis-edition">{t('Yunanca: Marchant. İngilizce: Brownson. Perseus Digital Library. Harita notları §1.2.5–6 için hazır.', 'Greek: Marchant. English: Brownson. Perseus Digital Library. Linked map notes cover §1.2.5–6.')}{' '}
      <a href="#/anabasis/2/5">{t('Haritalı okumayı aç', 'Open mapped reading')}</a></p>
    <div className="anabasis-text">
      {passages.map(p => {
        if (p.ref === '1.2.6') return null
        if (p.ref !== '1.2.5') return render(p)
        return <div key={p.ref} ref={mappedGroup} className="anabasis-mapped">
          <div className="anabasis-map-panel">
            <div className="anabasis-map-title"><MapPin size={19}/><h2>{t('Sardes · Menderes · Kolossai', 'Sardis · Maeander · Colossae')}</h2></div>
            <div className="anabasis-map"><Geo lang={lang} active={choice} visible={visible} locations={locations} onSelect={id => {choose(id as PlaceId); setInlineRef('')}}/></div>
            <div className="anabasis-place-list" role="group" aria-label={t('Metindeki yerler', 'Places in the text')}>
              {(Object.keys(placeNotes) as PlaceId[]).map(id => <button key={id} type="button" aria-pressed={choice === id} onClick={() => {choose(id); setInlineRef('')}}>{placeNotes[id].name[lang]}{!placeNotes[id].coordinate && ' · ?'}</button>)}
            </div>
            <Evidence id={choice} lang={lang}/>
            <small>{t('İğneler bilinen kentlerin temsilî konumlarıdır; güzergâh ve nehir geçişi çizilmedi.', 'Pins are representative city locations; the route and river crossing are not plotted.')}</small>
          </div>
          <div className="anabasis-mapped-text">
            {render(p)}
            {render(passages.find(x => x.ref === '1.2.6')!)}
          </div>
        </div>
      })}
    </div>
    <footer className="anabasis-sources">
      <h2>{t('Metin ve kaynaklar', 'Text and sources')}</h2>
      <p>{t('Ksenophon, Marchant (1904/1961); Brownson (1921–22). Perseus Digital Library, CC BY-SA. Dipnotlar ve eleştirel ayrıntılar için asıl edisyona bak. ⟨ ⟩: editör eklemesi; [ ]: silinen metin.', 'Xenophon, Marchant (1904/1961); Brownson (1921–22). Perseus Digital Library, CC BY-SA. See the original edition for footnotes and textual details. ⟨ ⟩: editorial addition; [ ]: deleted text.')}</p>
      <a href={sourceText+'1.'+chapter+'.'+actualSection+'/'} target="_blank" rel="noreferrer">{t('Yunanca edisyon', 'Greek edition')}</a>
      <a href={sourceEnglish+'1.'+chapter+'.'+actualSection+'/'} target="_blank" rel="noreferrer">{t('İngilizce edisyon', 'English edition')}</a>
      <a href="https://www.perseus.tufts.edu/" target="_blank" rel="noreferrer">Perseus Digital Library</a>
      <a href={sourceRepo} target="_blank" rel="noreferrer">{t('TEI kaynak dosyaları', 'TEI source files')}</a>
      <a href={inspiration} target="_blank" rel="noreferrer">Tracking the Ten Thousand · Colgan & Palladino</a>
    </footer>
  </article>
}

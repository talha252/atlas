import { useEffect, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowUpRight, BookOpen, ChevronLeft, ChevronRight, Crosshair, Scan, SlidersHorizontal } from 'lucide-react'
import annotations from '../content/technical-gloss.json'
import { tr, type Lang } from './data'
import { leafById, leafUrl, wordIndex, greekRowAt, greekWords, rosettaRows, parallel, type Leaf } from './leaves'
import { localPhoto } from './leafPhotos'
import { preference } from './readingPlace'
import { resumeStrip, stripPlace, stripUrl } from './inscription'
import { progressUrl, recallUrl } from './learning'
import { recordOpening } from './exposure'
import ReadingAids, { useReadingAids } from './ReadingAids'
import { useVisit } from './useLearning'
import PlateViewer from './PlateViewer'
import { comparisons, eastRows, eastBand, eastMarks, radloff, stonePhoto, stonePrint, zones } from './researchData'
import './research.css'

type Local = { lang: Lang; focus: string; position?: string }
const commons = 'https://commons.wikimedia.org/wiki/File:'
const langCode = (lang: Lang) => lang === 'tr' ? 'D' : 'E'
function External({ href, children }: { href: string; children: ReactNode }) {
  return <a href={href} target="_blank" rel="noreferrer">{children}<ArrowUpRight size={14} /></a>
}
function locate(hash: string) {
  history.replaceState(history.state, '', '#/research/' + hash)
}
function Header({ lang, title, back, meta }: { lang: Lang; title: string; back: string; meta: string }) {
  const t = tr(lang)
  return <header className="rs-head">
    <div><div className="rs-kicker"><Scan size={16}/>{t('Araştırma', 'Research')} · {meta}</div>
      <h1>{title}</h1></div>
    <a href={back}><ArrowLeft size={17}/>{t('Okuyucuya dön', 'Back to reader')}</a>
  </header>
}
function Support({ lang, aids, toggle, parts = false }: { lang: Lang; parts?: boolean;
  aids: ReturnType<typeof useReadingAids>[0]; toggle: ReturnType<typeof useReadingAids>[1] }) {
  return <details className="rs-support">
    <summary><SlidersHorizontal size={16}/>{tr(lang)('Okuma destekleri', 'Reading aids')}</summary>
    <ReadingAids lang={lang} aids={aids} toggle={toggle} unavailable={parts ? ['script'] : []}/>
  </details>
}
function Source({ children, lang }: { children: ReactNode; lang: Lang }) {
  return <details className="rs-sources">
    <summary>{tr(lang)('Kaynaklar ve görsel bilgileri', 'Sources and image credits')}</summary>
    {children}
  </details>
}
function Step({ index, length, pick, lang }: { index: number; length: number; pick: (i: number) => void; lang: Lang }) {
  const t = tr(lang)
  return <div className="rs-step">
    <button disabled={index === 0} aria-label={t('Önceki', 'Previous')} onClick={() => pick(index-1)}><ChevronLeft size={19}/></button>
    <span>{index + 1} / {length}</span>
    <button disabled={index + 1 === length} aria-label={t('Sonraki', 'Next')} onClick={() => pick(index+1)}><ChevronRight size={19}/></button>
  </div>
}
function ReadHere({ href, lang, label }: { href: string; lang: Lang; label?: string }) {
  return <a className="rs-read" href={href}><BookOpen size={17}/>{label ?? tr(lang)('Buradan oku', 'Read from here')}<ChevronRight size={17}/></a>
}

function Rosetta({ lang, focus, position, leaf }: Local & { leaf: Leaf }) {
  const t = tr(lang)
  type Tab = 'stone' | 'compare' | 'greek'
  const [tab, change] = useState<Tab>(focus === 'compare' || focus === 'greek' ? focus : 'stone')
  const [print, printMode] = useState(true)
  const initial = wordIndex(leaf, preference('leaf.rosetta'))
  const [word, setWord] = useState(focus === 'greek' ? wordIndex(leaf, position ?? '') : initial)
  const [zone, setZone] = useState(position && ['plate','stone'].includes(focus) ? zones.findIndex((z) => z.code === position) : -1)
  const [topic, setTopic] = useState(focus === 'compare' && comparisons[Number(position)-1] ? Number(position)-1 : 0)
  const [script, setScript] = useState(2)
  const [aids, toggle] = useReadingAids()
  const pair = comparisons[topic]
  const row = greekRowAt(word)
  const current = greekWords[word]
  const detail = tab === 'greek'
  const compare = tab === 'compare'
  const sheet = detail ? { src: localPhoto(leaf), width: leaf.width, height: leaf.height }
    : compare || print ? stonePrint : stonePhoto
  const marks = detail ? row.words.map((w) => ({ box: w.box }))
    : compare ? pair.parts.flatMap((part, i) => part ? [{ box: part.box, color: zones[i].color }] : [])
    : zones.map((z) => ({ box: print ? z.plate : z.photo, color: z.color, label: z.code }))
  const active = detail ? word - row.start : compare ? script - (pair.parts[0] ? 0 : 1) : zone
  function selectWord(i: number) {
    if (!greekWords[i]) return
    change('greek')
    setWord(i)
    locate('rosetta/greek/' + (i+1))
  }
  function selectTopic(i: number) {
    setTopic(i)
    setScript(2)
    change('compare')
    locate('rosetta/compare/' + (i+1))
  }
  function selectZone(i: number, usePlate = print) {
    change('stone')
    printMode(usePlate)
    setZone(i)
    locate('rosetta/' + (usePlate ? 'plate' : 'stone') + (zones[i] ? '/' + zones[i].code : ''))
  }
  function select(i: number) {
    if (detail) selectWord(row.start+i)
    else if (compare) setScript(i + (pair.parts[0] ? 0 : 1))
    else selectZone(i)
  }
  const credit = detail ? 'Gary Todd · 2017' : compare || print ? 'D. Macbeth · 1922' : '© Hans Hillewaert · 2007'
  const title = detail ? 'G' + row.line + ' · ' + t('Ayrıntı', 'Detail')
    : compare ? pair.parts[script]!.line + ' · ' + t('Yaklaşık konum', 'Approximate area')
      : zones[zone]?.title[lang] ?? t('Korunan yüz', 'Surviving face')
  return <>
    <Header lang={lang} title={leaf.title[lang]} back={leafUrl(leaf)} meta={'EA24 · ' + leaf.date[lang]} />
    <div className="rs-tabs" role="group" aria-label={t('Görünüm', 'View')}>
      <button aria-pressed={tab === 'stone'} onClick={() => selectZone(-1)}>{t('Taşın tamamı', 'Whole stone')}</button>
      <button aria-pressed={compare} onClick={() => selectTopic(topic)}>{t('Karşılaştır', 'Compare')}</button>
      <button aria-pressed={detail} onClick={() => selectWord(word)}>{t('Yunanca', 'Greek text')}</button>
    </div>
    <div className="rs-grid">
      <div className="rs-left">
        <PlateViewer lang={lang} sheet={sheet} marks={marks} active={active} title={title}
          target={marks[active]?.box} minimum={detail ? 1.35 : compare ? 1.1 : 2}
          maximum={detail ? 6 : compare ? 10 : 3} onPick={select} />
        <div className="rs-credit">
          {tab === 'stone' && <div className="rs-switch">
            <button aria-pressed={!print} onClick={() => selectZone(zone, false)}>{t('Fotoğraf · Wikimedia', 'Photo · Wikimedia')}</button>
            <button aria-pressed={print} onClick={() => selectZone(zone, true)}>{t('Levha', 'Plate')}</button>
          </div>}
          <small>{credit}</small>
        </div>
      </div>
      <section className="rs-panel">
        {tab === 'stone' ? <>
          <div className="rs-kicker">British Museum · EA24</div>
          <h2>{t('İki dil, üç yazı', 'Two languages, three scripts')}</h2>
          <p>{t('Memphis’te toplanan rahiplerin V. Ptolemaios için çıkardığı kararname. İlk iki bölüm Mısır dilinde, sonuncusu Yunanca.',
            'A decree issued by priests at Memphis in honour of Ptolemy V. The upper two sections are Egyptian. The last is Greek.')}</p>
          <div className="rs-zones">{zones.map((z,i) => <button key={z.code} aria-pressed={i === zone} onClick={() => selectZone(i)}>
            <b style={{ color:z.color }}>{z.code}</b><span>{z.title[lang]}</span>
            <small>{z.count} {t('satır', 'lines')} · {i === 2 ? '→' : '←'}</small><Crosshair size={16}/></button>)}</div>
          {zone >= 0 && <div className="rs-annotation">
            <b>{zones[zone].code} · {zones[zone].title[lang]}</b>
            <p>{zones[zone].note[lang]}</p>
          </div>}
          <button className="rs-forward" onClick={() => zone === 2 ? selectWord(word) : selectTopic(2)}>
            {zone === 2 ? t('Altı Yunanca parçayı aç', 'Open six Greek excerpts') : t('Üç yazıda Ptolemaios', 'Ptolemy in three scripts')} <ChevronRight size={18}/>
          </button>
        </> : compare ? <>
          <div className="rs-kicker">{t('Paralel metinler', 'Parallel texts')} · 0{topic+1} / 04</div>
          <select className="rs-selector" aria-label={t('Karşılaştırılacak bölüm', 'Select a passage')} value={topic} onChange={(e) => selectTopic(Number(e.target.value))}>
            {comparisons.map((c,i) => <option key={i} value={i}>{c.title[lang]}</option>)}
          </select>
          <div className="rs-pairs">
            {pair.parts.map((p,i) => p ? <button key={i} onClick={() => setScript(i)} aria-pressed={script === i}>
              <span style={{ color: zones[i].color }}>{p.line} · {zones[i].title[lang]}</span>
              {((i === 2 && aids.script) || (i !== 2 && aids.latin)) && <bdi dir="ltr">{p.form}</bdi>}
            </button> : <div key={i}>{t('H · Üst kısım kayıp', 'H · Upper portion lost')}</div>)}
          </div>
          {aids.translation && aids.grammar && aids.script && aids.latin && <p>{pair.setting[lang]}</p>}
          <p className="rs-note">{t('Çerçeve satırdaki yaklaşık bölgeyi gösterir. H x+1 ilk korunan satırdır. Mısır dili Latin harfleriyle aktarılmıştır.',
            'Frames locate approximate passages. H x+1 is the first surviving row. Egyptian is shown in transliteration.')}</p>
          <External href={'https://ugarit.ialigner.com/text.php?id=' + pair.source}>Leipzig · Digital Rosetta Stone</External>
          <Support lang={lang} aids={aids} toggle={toggle} />
        </> : <>
          <div className="rs-kicker">OGIS 90,A · {t('Yunanca satır', 'Greek line')} {row.line}</div>
          <div className="rs-lines">{rosettaRows.map((r) =>
            <button key={r.line} aria-pressed={row.line === r.line} onClick={() => selectWord(r.start)}>G{r.line}</button>)}</div>
          {aids.script && <h2 lang="grc">{row.phrase}</h2>}
          {aids.translation && <p>{row.meaning[lang]}</p>}
          <div className="rs-words">{row.words.map((w,i) =>
            <button key={i} aria-pressed={word === row.start + i} onClick={() => selectWord(row.start+i)}>
              {aids.script ? w.glyph : aids.latin ? w.latin : i+1}
            </button>)}</div>
          <div className="rs-annotation">
            {aids.latin && <b>{current.latin}</b>}
            {aids.translation && <p>{current[lang]}</p>}
            {aids.grammar && aids.script && <p>{current.lemma} · {current.grammar[lang]}</p>}
            {greekWords.map((other,i) => i !== word && current.lemma === other.lemma &&
              <button className="rs-related" key={i} onClick={() => selectWord(i)}>
                G{greekRowAt(i).line} {aids.script && '· ' + other.glyph}<ChevronRight size={15}/></button>)}
          </div>
          <Step lang={lang} index={word} length={greekWords.length} pick={selectWord}/>
          <ReadHere href={leafUrl(leaf, word)} lang={lang} />
          <Support lang={lang} aids={aids} toggle={toggle} />
        </>}
        <Source lang={lang}>
          <External href={leaf.catalog}>British Museum · EA24</External>
          <External href={leaf.source}>PHI · OGIS 90,A</External>
          <External href="https://rosetta-stone.dh.uni-leipzig.de/rs/the-digital-rosetta-stone/index.html">The Digital Rosetta Stone</External>
          <External href={commons + 'Rosetta_Stone.JPG'}>© Hans Hillewaert · Wikimedia Commons</External>
          <External href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0 · WebP · {t('küçük önizleme', 'resized preview')}</External>
          <External href={commons + 'The_Rosetta_Stone.jpg'}>Donald Macbeth · 1922 · {t('J. Lönborg düzenlemesi, kamu malı', 'J. Lönborg enhancement, public domain')}</External>
          <External href={leaf.photo}>Gary Todd · 2017 · CC0</External>
          <p>{t('Renkli fotoğraf ve tarihî levha farklı açılardan çekilmiştir. Kayıp bölümler tamamlanmadı. Yunanca ayrıntıdaki sözcük sınırları yayımın yorumudur.',
            'The photographs have different perspectives. Lost areas remain absent. Word boundaries on the Greek detail follow the edition.')}</p>
        </Source>
      </section>
    </div>
  </>
}

function East({ lang, focus, position }: Local) {
  const t = tr(lang)
  const back = resumeStrip()
  const saved = stripPlace(back)
  const [aids, toggle] = useReadingAids()
  const [row, setRow] = useState(() => eastRows.findIndex((a) => String(a.row) === focus))
  const [word, setWord] = useState(() => row >= 0 && eastRows[row].words[Number(position)-1] ? Number(position)-1 : 0)
  const current = eastRows[row]
  const example = current?.words[word]
  const hit = example?.hit
  const short = langCode(lang)
  useVisit(hit?.id, 0, -1, aids)
  useEffect(() => { if (hit) recordOpening(hit.line, hit.index) }, [hit])
  function pick(i: number, index = 0) {
    if (i >= 0 && !eastRows[i]?.words[index]) return
    setRow(i)
    setWord(index)
    locate('orkhon' + (i < 0 ? '' : '/' + (i+1) + '/' + (index+1)))
  }
  const last = eastRows[eastRows.length - 1]
  const range = short + eastRows[0].row + '–' + short + last.row
  const marks = current ? current.words : eastMarks
  function onImage(i: number) {
    const { row: n, number } = marks[i].hit
    pick(Number(n)-1, number-1)
  }
  return <>
    <Header lang={lang} title={t('Kül Tigin · Doğu yüzü', 'Kül Tigin · East face')} back={back} meta="Radloff · XVIII" />
    <div className="rs-grid">
      <div className="rs-left">
        <PlateViewer overview={current ? undefined : { box: eastBand, label: range }}
          lang={lang} sheet={radloff} marks={marks} active={current ? word : -1} onPick={onImage}
          title={'XVIII · ' + (hit ? short + hit.row + ' · ' + hit.number : range)}
          target={example?.box} maximum={17}/>
        <div className="rs-credit"><small>Radloff · 1892 · Penn Libraries</small></div>
      </div>
      <section className="rs-panel">
        <div className="rs-kicker">{t('Yazıt levhası', 'Inscription plate')} · {eastMarks.length} {t('grup', 'groups')}</div>
        <div className="rs-lines">{eastRows.map((r,i) => <button key={i} aria-pressed={row === i}
          onClick={() => pick(i)}>{short}{r.row}</button>)}</div>
        {current && hit ? <>
          <div className="rs-title">
            <span>{short}{current.row} · {t('Baskı satırı', 'Printed row')} {current.plate}</span>
            <Step lang={lang} index={word} length={current.words.length} pick={(j) => pick(row,j)} />
          </div>
          {aids.script && <bdi className="rs-signs" lang="otk" dir="rtl">{hit.word.r.glyph}</bdi>}
          {aids.latin && <h2>{hit.form}</h2>}
          {aids.translation && <p>{hit.word.r.gloss[lang]}</p>}
          {aids.grammar && aids.latin && aids.translation && <div className="rs-annotation">
            <b>{hit.entry.parse}</b><p>{hit.entry.grammar[lang]}</p>
          </div>}
          {(hit.word.caution || hit.word.editorial || hit.line.plates[0].worn.includes(hit.word.id)) &&
            <p className="rs-note">{t('Okuma veya konum belirsiz. Ayrıntı için okuyucudaki nota bak.', 'Reading or position uncertain. See the reader’s note.')}</p>}
          <ReadHere lang={lang} href={stripUrl(hit.line, hit.word.r)} />
          <div className="rs-links"><a href={progressUrl(hit)}>{t('Sözcük geçmişim','Word history')}</a>
            <a href={recallUrl(hit)}>{t('Levhadan oku','Read from plate')}</a></div>
          <button className="rs-forward" onClick={() => pick(-1)}>{t('Levhanın tamamı', 'Entire plate')}<Scan size={17}/></button>
          <Support lang={lang} aids={aids} toggle={toggle} />
        </> : <>
          <h2>{t('Levha XVIII', 'Plate XVIII')}</h2>
          <p>{t(`İşaretli satırlar sağdan sola okunur. D1 baskıda 40 numaralı satırdır. D${last.row} satırının baskıdaki numarası ${last.plate}.`,
            `Read the highlighted lines from right to left. E1 is printed row 40. The numbers decrease to ${last.plate} at E${last.row}.`)}</p>
          {saved && <button className="rs-forward" onClick={() => {
            const n = Number(saved.line.reference.split(' · ')[0].replace('KT D','')) - 1
            pick(n, eastRows[n].words.findIndex((w) => w.hit.word === saved.line.words[saved.index]))
          }}><Crosshair size={17}/>{t('Okuduğum sözcüğü bul','Locate my word')}</button>}
          <div className="rs-zones">{eastRows.map((r,i) => <button key={r.row} onClick={() => pick(i)}>
            <b>{short}{r.row}</b><span>{t('Baskı satırı','Printed row')} {r.plate}</span>
            <small>{r.words.length} {t('grup','groups')}</small><ChevronRight size={16}/></button>)}</div>
        </>}
        <Source lang={lang}>
          <External href="https://digitalcollections.library.upenn.edu/items/8052f996-9a4a-43e2-8c23-129e05ba43bb">University of Pennsylvania Libraries · Radloff, 1892 · XVIII</External>
          <External href={(hit ?? eastRows[0].words[0].hit).line.source.url}>Tekin · 1998</External>
          <p>{t('Baskıda belirginleştirilmiş kopya. Çerçeveler yaklaşık sözcük sınırlarıdır.', 'Enhanced printed reproduction. Word frames are approximate.')}</p>
        </Source>
      </section>
    </div>
  </>
}

function LeafStudy({ leaf, lang, focus }: Local & { leaf: Leaf }) {
  const t = tr(lang)
  const [aids, toggle] = useReadingAids()
  const saved = wordIndex(leaf, preference('leaf.' + leaf.id))
  const [index, set] = useState(focus ? wordIndex(leaf, focus) : saved)
  const [focused, detail] = useState(!!focus)
  const source = annotations[leaf.id as keyof typeof annotations]
  const entry = source.items[index]
  const word = leaf.words[index]
  const aligned = parallel(leaf, index)
  const parts = leaf.id === 'tugra'
  const [requested, request] = useState('')
  const photo = localPhoto(leaf) || (requested === leaf.id ? leaf.photo : '')
  function pick(i: number) {
    if (!leaf.words[i]) return
    set(i); detail(true)
    locate(leaf.id + '/' + (i+1))
  }
  return <>
    <Header lang={lang} title={leaf.title[lang]} back={leafUrl(leaf)} meta={leaf.date[lang]} />
    <div className="rs-grid">
      <div className="rs-left">
        {photo ? <PlateViewer lang={lang} sheet={{ src: photo, width: leaf.width, height: leaf.height }}
          marks={leaf.words} title={leaf.language[lang] + ' · ' + (index+1)} active={index}
          target={focused ? word.box : undefined} onPick={pick} maximum={14}/> :
          <div className="folio-placeholder">
            <button onClick={() => request(leaf.id)}>
              {t('Görseli Wikimedia’dan yükle', 'Load image from Wikimedia')}
            </button>
            <External href={leaf.catalog}>{t('Katalog kaydı', 'Catalogue record')}</External>
          </div>}
      </div>
      <section className="rs-panel">
        <div className="rs-kicker">{leaf.location[lang]}</div>
        <div className="rs-words">{leaf.words.map((w,i) => <button key={i} aria-pressed={i === index}
          onClick={() => pick(i)}>{aids.script && w.glyph ? <bdi>{w.glyph}</bdi> : aids.latin ? w.latin : i+1}</button>)}</div>
        <Step lang={lang} index={index} length={leaf.words.length} pick={pick}/>
        {aids.latin && <h2>{word.latin}</h2>}
        {aids.translation && <p>{word[lang]}</p>}
        {aids.grammar && aids.latin && aids.translation && (parts || aids.script) && <div className="rs-annotation">
          <b>{entry.lemma}</b><p>{entry[lang]}</p>
        </div>}
        <ReadHere lang={lang} href={leafUrl(leaf,index)} />
        {aligned && <a className="rs-forward" href={aligned.replace('#/leaf/', '#/research/')}>
          {leaf.id === 'greek' ? t('Latince karşılığı', 'Latin parallel') : t('Yunanca karşılığı', 'Greek parallel')} <ChevronRight size={17}/>
        </a>}
        <Support lang={lang} aids={aids} toggle={toggle} parts={parts}/>
        <Source lang={lang}>
          <p>{leaf.attribution}</p>
          <External href={leaf.catalog}>{t('Katalog kaydı', 'Catalogue record')}</External>
          <External href={source.url}>{source.reference}</External>
          <External href={leaf.source}>{t('Başvuru kaynağı', 'Reference')}</External>
        </Source>
      </section>
    </div>
  </>
}

export default function Research({ id, ...props }: Local & { id: string }) {
  const leaf = leafById(id)
  return <article className="research">
    {id === 'orkhon' ? <East {...props} /> : leaf?.id === 'rosetta' ? <Rosetta {...props} leaf={leaf} />
      : leaf && Object.hasOwn(annotations, id) ? <LeafStudy key={leaf.id} leaf={leaf} {...props} />
        : <a className="link" href="#/collection">{tr(props.lang)('Koleksiyon', 'Collection')}</a>}
  </article>
}

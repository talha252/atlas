import { useEffect, useRef, useState } from 'react'
import { clear, createStore, del, get, set, values } from 'idb-keyval'
import { ArrowRight, Camera, Check, ChevronLeft, ChevronRight, Copy, FileText, ImagePlus, KeyRound, LoaderCircle, Pencil, ScanText, Trash2 } from 'lucide-react'
import '@fontsource/noto-naskh-arabic/400.css'
import { tr, type Lang } from '../data'
import { media } from '../media'
import { marked, models, providerOf, readPage, ReadError, subscription, type Line, type Problem, type Quality } from './ocr'
import { Choice, Empty, mount, open, read, tap, write, type AppProps } from './shared'
import './convert.css'

type Page = { id: number; lines: Line[] }
// Pictures are large, so the list of pages loads without them.
const texts = createStore('yazi-cevir-pages', 'pages')
const images = createStore('yazi-cevir-images', 'images')
const pictures = new Map<number, string>()
// The full address, because in an embedded page a bare #… can resolve against the outer page.
const go = (to: string | number) => location.replace(location.href.split('#')[0] + '#/' + to)

/** Upright, at most 2576 px on the long side. Neither model sees more detail than that. */
async function prepare(file: File) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 2576 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const context = canvas.getContext('2d')!
  // A transparent scan would turn black as a JPEG.
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', .9)
}

function problemText(problem: Problem, lang: Lang) {
  const t = tr(lang)
  return {
    key: t('Anahtar kabul edilmedi. Doğru kopyaladığından emin ol.', 'The key was not accepted. Check that you copied all of it.'),
    limit: t('Hesabının sınırına ulaşıldı. Biraz bekle, bakiyeni kontrol et ya da “Hızlı” modeli dene.', 'Your account reached its limit. Wait a little, check your balance, or try the “Fast” model.'),
    long: t('Sayfa tek seferde okunamayacak kadar uzun. Daha küçük bir bölümünü dene.', 'The page is too long to read at once. Try a smaller part of it.'),
    refused: t('Model bu sayfayı okumadı. Başka bir bölüm ya da başka bir model dene.', 'The model did not read this page. Try another part or another model.'),
    offline: t('Bağlantı kesildi. İnternetini kontrol edip yeniden dene.', 'The connection was lost. Check it and try again.'),
    empty: t('Görselde Osmanlıca metin bulunamadı. Daha net bir görsel dene.', 'No Ottoman text was found. Try a clearer image.'),
    access: t('Claude aboneliğin burada kullanılamadı. Sayfa sorduğunda izin ver ve claude.ai’de oturumunun açık olduğundan emin ol.', 'Your Claude subscription could not be used here. Allow it when the page asks, and check that you are signed in to claude.ai.'),
    other: t('Sayfa okunamadı.', 'The page could not be read.'),
  }[problem]
}

function KeyForm({ lang, value, save }: { lang: Lang; value: string; save: (key: string) => void }) {
  const t = tr(lang)
  const [text, setText] = useState(value)
  const [quality, setQuality] = useState(read('cevir.model') || 'careful')
  const key = text.trim()
  const provider = providerOf(key)
  return <form className="card key" onSubmit={(e) => { e.preventDefault(); if (provider) save(key) }}>
    <h2>{t('API anahtarın', 'Your API key')}</h2>
    <p>{t('Sayfaları senin hesabınla Claude ya da Gemini okur. Ücreti kendi hesabından ödersin.', 'Claude or Gemini reads the pages through your own account, and bills that account.')}</p>
    <label>{t('Anahtarı yapıştır', 'Paste the key')}
      <input type="password" autoComplete="off" spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} /></label>
    <p role="status">{provider ? <><Check aria-hidden /> {models[provider].name}</> : key
      ? t('Bu bir Claude ya da Gemini anahtarı değil.', 'This is not a Claude or Gemini key.')
      : <>{t('Anahtar al: ', 'Get a key: ')}<a href="https://platform.claude.com/settings/keys" target="_blank" rel="noreferrer">Claude</a>
        {' · '}<a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Gemini</a></>}</p>
    <Choice label={t('Model', 'Model')} value={quality} options={[['careful', t('Dikkatli', 'Careful')], ['fast', t('Hızlı ve ucuz', 'Fast and cheaper')]]}
      set={(value) => { write('cevir.model', value); setQuality(value) }} />
    <button className="main-button" disabled={!provider}>{t('Kaydet', 'Save')}</button>
    <p>{t('Anahtar yalnızca bu cihazda durur ve yalnızca seçtiğin şirkete gönderilir. Ortak bir cihazda kaydetme.', 'The key stays on this device and is sent only to that company. Do not save it on a shared device.')}</p>
  </form>
}

function Home({ lang, apiKey, save, choose, failed }: { lang: Lang; apiKey: string; save: (key: string) => void; choose: (file: File) => void; failed: boolean }) {
  const t = tr(lang)
  const gallery = useRef<HTMLInputElement>(null)
  const camera = useRef<HTMLInputElement>(null)
  const provider = providerOf(apiKey)
  const input = { type: 'file', accept: 'image/*', hidden: true, onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) choose(file)
  } }
  return <main className="app convert">
    <header className="hero">
      <img src={media('/kitab.webp')} alt="" />
      <div><h1>{t('Osmanlıca sayfayı oku', 'Read an Ottoman page')}</h1>
        <p>{t('Eski harflerden Latin harflerine', 'From Arabic script to Latin letters')}</p></div>
    </header>
    {!provider && !subscription ? <KeyForm lang={lang} value="" save={save} /> : <>
      <section className="card start">
        <h2>{t('Bir sayfa seç', 'Choose a page')}</h2>
        <p>{t('En iyi sonuç net, düz ve basılı bir sayfada çıkar. Büyük bir gazete sayfasını sütun sütun kırp.', 'A sharp, flat, printed page works best. Crop a large newspaper page column by column.')}</p>
        {failed && <p role="alert">{t('Bu görsel açılamadı. JPG ya da PNG dene.', 'This image could not be opened. Try a JPG or PNG.')}</p>}
        <button className="main-button" onClick={() => gallery.current!.click()}><ImagePlus aria-hidden />{t('Görsel seç', 'Choose an image')}</button>
        <button className="second-button" onClick={() => camera.current!.click()}><Camera aria-hidden />{t('Fotoğraf çek', 'Take a photo')}</button>
        <input {...input} ref={gallery} data-from="gallery" />
        <input {...input} ref={camera} capture="environment" data-from="camera" />
      </section>
      {!provider || subscription ? <section className="card start"><p>{t('Bu deneme kopyası Claude aboneliğini kullanır. API anahtarı gerekmez, ilk sayfada izin ister.', 'This test copy uses your Claude subscription. It needs no API key, and asks for permission on the first page.')}</p></section>
        : <section className="card"><button className="row" onClick={() => open('anahtar')}><KeyRound aria-hidden />
        <span>{t('API anahtarı', 'API key')}<small>{models[provider].name} · …{apiKey.slice(-4)}</small></span><ChevronRight aria-hidden /></button></section>}
    </>}
  </main>
}

function Draft({ lang, image, apiKey, done }: { lang: Lang; image: string; apiKey: string; done: (lines: Line[]) => void }) {
  const t = tr(lang)
  const [error, setError] = useState<ReadError>()
  const [busy, setBusy] = useState<AbortController>()
  // Leaving the screen stops the request, so it is not paid for in full.
  useEffect(() => () => busy?.abort(), [busy])
  async function start() {
    const control = new AbortController()
    setBusy(control)
    setError(undefined)
    // A phone that goes to sleep would drop the connection. The request may never be answered, so do not wait for it.
    const awake = navigator.wakeLock?.request('screen').catch(() => undefined)
    try {
      const lines = await readPage(apiKey, read('cevir.model') === 'fast' ? 'fast' : 'careful', image, control.signal)
      if (!control.signal.aborted) done(lines)
    } catch (e) {
      if (control.signal.aborted) return
      setError(e instanceof ReadError ? e : new ReadError('other', e instanceof Error ? e.message : ''))
      setBusy(undefined)
    } finally {
      void awake?.then((lock) => lock?.release())
    }
  }
  return <main className="app convert draft">
    <header><button className="icon" onClick={() => open()} aria-label={t('Geri', 'Back')}><ChevronLeft /></button><h1>{t('Yeni sayfa', 'New page')}</h1></header>
    <img src={image} alt={t('Seçtiğin sayfa', 'The page you chose')} />
    <div className="action">
      {error && <p role="alert"><b>{problemText(error.problem, lang)}</b>{error.message && <small>{error.message.slice(0, 300)}</small>}</p>}
      {error?.problem === 'key' && <button className="second-button" onClick={() => open('anahtar')}><KeyRound aria-hidden />{t('Anahtarı değiştir', 'Change the key')}</button>}
      {busy ? <p role="status"><LoaderCircle className="spin" aria-hidden />{t('Okunuyor. Birkaç dakika sürebilir, bu ekranı açık tut.', 'Reading. This can take a few minutes, so keep this screen open.')}</p>
        : <button className="main-button" onClick={start}>{error ? t('Yeniden dene', 'Try again') : t('Bu sayfayı oku', 'Read this page')}<ArrowRight aria-hidden /></button>}
    </div>
  </main>
}

function Edit({ line, lang, save, cancel }: { line: Line; lang: Lang; save: (line: Line) => void; cancel: () => void }) {
  const t = tr(lang)
  const [next, change] = useState(line)
  const field = (name: 'arabic' | 'latin' | 'modern', label: string) => <label>{label}
    <textarea rows={2} dir={name === 'arabic' ? 'rtl' : 'ltr'} lang={name === 'arabic' ? 'ota' : name === 'latin' ? 'ota-Latn' : 'tr'}
      className={name} value={next[name]} onChange={(e) => change({ ...next, [name]: e.target.value })} /></label>
  return <form onSubmit={(e) => { e.preventDefault(); save({ ...next, doubtful: [] }) }}>
    {field('arabic', t('Eski harflerle', 'Arabic script'))}
    {field('latin', t('Latin harfleriyle', 'Latin letters'))}
    {field('modern', t('Bugünkü yazımla', 'Today’s spelling'))}
    <button className="main-button"><Check aria-hidden />{t('Doğru, kaydet', 'Correct, save')}</button>
    <button type="button" className="second-button" onClick={cancel}>{t('Vazgeç', 'Cancel')}</button>
  </form>
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    // A page opened from a downloaded file may have no clipboard access.
    const area = Object.assign(document.createElement('textarea'), { value: text })
    document.body.append(area)
    area.select()
    document.execCommand('copy')
    area.remove()
  }
}

function Reading({ lang, page, kept, update, remove }: { lang: Lang; page: Page; kept: boolean; update: (page: Page) => void; remove: () => void }) {
  const t = tr(lang)
  const [image, setImage] = useState(pictures.get(page.id))
  const [large, setLarge] = useState(false)
  const [edit, setEdit] = useState<number>()
  const [copied, setCopied] = useState('')
  const [sure, ask] = useState(false)
  useEffect(() => { if (!image) get<string>(page.id, images).then(setImage).catch(() => {}) }, [])
  const unsure = page.lines.filter((line) => line.doubtful.length).length
  const copyRow = (name: 'latin' | 'modern', label: string) => <button className="row" onClick={async () => {
    await copy(page.lines.map((line) => line[name]).join('\n'))
    tap()
    setCopied(name)
  }}>{copied === name ? <Check aria-hidden /> : <Copy aria-hidden />}<span>{label}<small role="status">{copied === name && t('Kopyalandı', 'Copied')}</small></span></button>
  return <main className="app convert reading">
    <header><button className="icon" onClick={() => open('sayfalar')} aria-label={t('Sayfalarım', 'My pages')}><ChevronLeft /></button>
      <h1>{new Date(page.id).toLocaleString(lang, { dateStyle: 'medium', timeStyle: 'short' })}</h1></header>
    {image && <button className="scan" data-large={large} onClick={() => setLarge(!large)}
      aria-label={large ? t('Sayfayı küçült', 'Make the page smaller') : t('Sayfayı büyüt', 'Make the page larger')}><img src={image} alt="" /></button>}
    <p className="note">{t('Bu okumayı bir model yaptı. Görüntüyle karşılaştır, düzeltmek için satıra dokun.', 'A model made this reading. Compare it with the image, and tap a line to correct it.')}
      {unsure > 0 && <> <mark>{t('İşaretli sözcükler', 'Marked words')}</mark> {t('kesin değil', 'are uncertain')} ({unsure} {t('satır', unsure === 1 ? 'line' : 'lines')}).</>}</p>
    {!kept && <p className="note" role="alert">{t('Bu tarayıcı sayfayı saklayamadı. Kapatmadan önce metni kopyala.', 'This browser could not keep the page. Copy the text before you close it.')}</p>}
    <ol className="card">{page.lines.map((line, i) => <li key={i}>{edit === i
      ? <Edit line={line} lang={lang} cancel={() => setEdit(undefined)} save={(next) => {
        update({ ...page, lines: page.lines.map((old, j) => (j === i ? next : old)) })
        setEdit(undefined)
      }} />
      : <button className="line" onClick={() => setEdit(i)} aria-label={t('Düzelt: ', 'Correct: ') + line.latin}>
        <bdi className="arabic" dir="rtl" lang="ota">{line.arabic}</bdi>
        <span className="latin" lang="ota-Latn">{marked(line).map(({ text, doubtful }, j) => doubtful ? <mark key={j}>{text}</mark> : text)}</span>
        <span className="modern" lang="tr">{line.modern}</span><Pencil aria-hidden /></button>}</li>)}</ol>
    <section className="card">
      {copyRow('latin', t('Latin harfli metni kopyala', 'Copy the Latin text'))}
      {copyRow('modern', t('Bugünkü yazımı kopyala', 'Copy today’s spelling'))}
      <button className="row" onClick={() => (sure ? remove() : ask(true))}><Trash2 aria-hidden />
        <span>{sure ? t('Emin misin? Silmek için yine dokun', 'Are you sure? Tap again to delete') : t('Sayfayı sil', 'Delete this page')}</span></button>
    </section>
  </main>
}

function Convert({ lang, path }: AppProps) {
  const t = tr(lang)
  const [apiKey, setKey] = useState(read('cevir.key'))
  const [draft, setDraft] = useState('')
  const [failed, setFailed] = useState(false)
  const [pages, setPages] = useState<Page[]>()
  const [kept, setKept] = useState(true)
  useEffect(() => { values<Page>(texts).then(setPages).catch(() => { setPages([]); setKept(false) }) }, [])
  const put = (page: Page) => {
    setPages((old = []) => old.filter((p) => p.id !== page.id).concat(page))
    set(page.id, page, texts).catch(() => setKept(false))
  }
  function save(key: string) {
    write('cevir.key', key)
    setKey(key)
    if (path) open(draft ? 'yeni' : '')
  }
  async function choose(file: File) {
    try {
      setDraft(await prepare(file))
      setFailed(false)
      open('yeni')
    } catch {
      setFailed(true)
    }
  }
  if (path === 'yeni' && draft) return <Draft lang={lang} image={draft} apiKey={apiKey} done={(lines) => {
    const id = Date.now()
    pictures.set(id, draft)
    set(id, draft, images).catch(() => setKept(false))
    put({ id, lines })
    setDraft('')
    go(id)
  }} />
  if (path === 'anahtar') return <main className="app convert">
    <header><button className="icon" onClick={() => history.back()} aria-label={t('Geri', 'Back')}><ChevronLeft /></button><h1>{t('API anahtarı', 'API key')}</h1></header>
    <KeyForm lang={lang} value={apiKey} save={save} />
    {apiKey && <button className="second-button forget" onClick={() => { write('cevir.key', ''); setKey(''); open() }}><Trash2 aria-hidden />{t('Anahtarı bu cihazdan sil', 'Remove the key from this device')}</button>}
  </main>
  const page = pages?.find((p) => String(p.id) === path)
  if (page) return <Reading key={page.id} lang={lang} page={page} kept={kept} update={put} remove={() => {
    setPages(pages!.filter((p) => p !== page))
    pictures.delete(page.id)
    void Promise.all([del(page.id, texts), del(page.id, images)]).catch(() => {})
    go('sayfalar')
  }} />
  if (path === 'sayfalar') return <main className="app convert">
    <h1>{t('Sayfalarım', 'My pages')}</h1>
    {pages && !pages.length && <Empty icon={FileText} title={t('Henüz sayfa yok', 'No pages yet')} text={t('Okuttuğun sayfalar bu cihazda birikir.', 'The pages you read are kept on this device.')}
      action={t('Sayfa seç', 'Choose a page')} go={() => open()} />}
    {!!pages?.length && <ul className="card">{[...pages].sort((a, b) => b.id - a.id).map((p) => <li key={p.id}><button className="row" onClick={() => open(p.id)}>
      <span><b lang="tr">{p.lines[0].modern || p.lines[0].latin}</b><small>{new Date(p.id).toLocaleDateString(lang, { dateStyle: 'medium' })} · {p.lines.length} {t('satır', p.lines.length === 1 ? 'line' : 'lines')}</small></span>
      <ChevronRight aria-hidden /></button></li>)}</ul>}
  </main>
  return <Home lang={lang} apiKey={apiKey} save={save} choose={choose} failed={failed} />
}
mount(Convert, {
  id: 'cevir', name: 'Yazı Çevir',
  about: { tr: 'Osmanlıca basılı sayfaları Latin harflerine çevirir. Okumayı senin API anahtarınla Claude ya da Gemini yapar ve yanılabilir.',
    en: 'Turns printed Ottoman pages into Latin letters. Claude or Gemini does the reading with your API key, and can be wrong.' },
  tabs: [{ path: '', icon: ScanText, label: { tr: 'Çevir', en: 'Read' } },
    { path: 'sayfalar', icon: FileText, label: { tr: 'Sayfalarım', en: 'My pages' } }],
  images: ['kitab.webp'],
  erase: { tr: 'Kayıtlı sayfaları ve API anahtarını siler', en: 'Erases your saved pages and API key',
    run: () => { pictures.clear(); return Promise.all([clear(texts), clear(images)]) } },
})

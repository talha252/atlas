import { useState, useEffect, lazy, Suspense } from 'react'
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Library,
  ScanSearch,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { tr, type Lang } from './data'
import { media } from './media'
import { preference, remember } from './readingPlace'
import { alternatives, cone, coneNames, safeIndex, targets } from './discovery'
import inventory from '../content/public-files.json'

const Archive = lazy(() => import('./Archive'))
const localPhoto = Object.hasOwn(inventory, 'gudea.webp')
type Props = { lang: Lang }

function Gudea({ lang }: Props) {
  const t = tr(lang)
  const [index, setIndex] = useState(() => safeIndex(preference('gudea'), cone.words.length))
  const [wide, zoom] = useState(false)
  const [load, enable] = useState(localPhoto)
  const [failed, fail] = useState(false)
  const [find, challenge] = useState(false)
  const [guess, pick] = useState(-1)
  const target = cone.words[index]
  const show = !find || guess === index
  function go(i: number) {
    setIndex(i)
    remember('gudea', String(i))
    pick(-1)
  }
  const ready = load && !failed
  return (
    <>
      <div className="xp-caption">
        <span>{t('Sümerce · yaklaşık MÖ 2090', 'Sumerian · c. 2090 BCE')}</span>
        {ready && (
          <button
            className="xp-button"
            aria-pressed={find}
            onClick={() => {
              challenge(!find)
              pick(-1)
            }}
          >
            <ScanSearch size={17} />
            {find ? t('Okumaya dön', 'Back to reading') : t('Görselde bul', 'Find on the cone')}
          </button>
        )}
      </div>
      <div className="xp-grid">
        <div className="xp-image">
          {ready ? (
            <>
              <svg
                role="group"
                aria-label={t('Gudea konisi, ilk iki satır', 'Gudea cone, first two lines')}
                className="cone-plate"
                viewBox={wide ? '0 0 4000 2912' : '502 1030 1710 795'}
              >
                <image
                  href={localPhoto ? media('/gudea.webp') : cone.photo}
                  width={cone.width}
                  height={cone.height}
                  onError={() => {
                    fail(true)
                    challenge(false)
                  }}
                />
                {cone.words.map(({ box: [x, y, w, h] }, i) => {
                  const chosen = i === index && show
                  const choose = () => {
                    if (find) {
                      if (!show) pick(i)
                    } else go(i)
                  }
                  return (
                    <rect
                      key={i}
                      role="button"
                      tabIndex={0}
                      aria-pressed={chosen}
                      aria-label={t('Bölge ', 'Region ') + (i + 1)}
                      onClick={choose}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          choose()
                        }
                      }}
                      className={chosen ? 'marked' : guess === i ? 'try-again' : ''}
                      x={x}
                      y={y}
                      width={w}
                      height={h}
                      rx={10}
                      vectorEffect="non-scaling-stroke"
                    />
                  )
                })}
              </svg>
              <div className="xp-rail">
                <span>{t('Soldan sağa · 1–2. satırlar', 'Left to right · lines 1–2')}</span>
                <button onClick={() => zoom(!wide)}>
                  {wide ? <ZoomIn size={17} /> : <ZoomOut size={17} />}
                  {wide ? t('Ayrıntı', 'Detail') : t('Tüm eser', 'Whole cone')}
                </button>
              </div>
            </>
          ) : (
            <div className="xp-offline">
              <p>
                {failed
                  ? t('Görsel açılamadı.', 'Image unavailable.')
                  : t(
                      'Fotoğraf The Met koleksiyonundan açılır.',
                      'Load the photograph from The Met.',
                    )}
              </p>
              <button
                className="btn ghost"
                onClick={() => {
                  fail(false)
                  enable(true)
                }}
              >
                {t('Fotoğrafı yükle', 'Load photograph')}
              </button>
              <a href={cone.catalog} target="_blank" rel="noreferrer">
                The Met · 45.90
              </a>
            </div>
          )}
          <div className="xp-gridwords">
            {cone.words.map((w, i) => (
              <button
                key={w.glyph}
                disabled={find && !show}
                aria-pressed={show && index === i}
                onClick={() => go(i)}
              >
                <bdi className="f-nippur">{w.glyph}</bdi>
                <span>{show ? w.latin : '·'}</span>
              </button>
            ))}
          </div>
        </div>
        <section className="xp-panel">
          <div className="xp-step">
            <span>
              {t('Okuma', 'Reading')} {index + 1} / {cone.words.length}
            </span>
            <div>
              <button
                onClick={() => go((index + cone.words.length - 1) % cone.words.length)}
                aria-label={t('Önceki', 'Previous')}
              >
                <ChevronLeft />
              </button>
              <button
                onClick={() => go((index + 1) % cone.words.length)}
                aria-label={t('Sonraki', 'Next')}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
          <h2>
            <bdi className="f-nippur">{target.glyph}</bdi> {target.latin}
          </h2>
          {!show ? (
            <p role="status">
              {guess < 0
                ? t(
                    'Bu işaretin yerini fotoğrafta seç.',
                    'Select the matching region in the photograph.',
                  )
                : t('Başka bir bölge dene.', 'Try another region.')}
            </p>
          ) : (
            <>
              <strong role="status">
                {find ? t('Buldun · ', 'You found it · ') : ''}
                {target[lang]}
              </strong>
              <p>{target.explain[lang]}</p>
              {Array.from(target.glyph).map((c) => (
                <small key={c}>
                  {'U+' + c.codePointAt(0)!.toString(16).toUpperCase()} · {coneNames[c]}
                </small>
              ))}
              <button className="btn primary" onClick={() => go((index + 1) % cone.words.length)}>
                {index + 1 === cone.words.length
                  ? t('Başa dön', 'Start again')
                  : t('Sıradaki bölge', 'Next region')}
              </button>
            </>
          )}
          {find && !show && (
            <button
              className="btn ghost"
              onClick={() => {
                challenge(false)
                pick(-1)
              }}
            >
              {t('Yerini göster', 'Reveal position')}
            </button>
          )}
        </section>
      </div>
      {show && (
        <div className="xp-translation">
          <b>ᵈnin-ĝir₂-su　/　ur-saĝ kalag-ga</b>
          <p>
            {t(
              'Ninĝirsu, güçlü savaşçı. İlk satır bir tanrı adıyla başlıyor. İkinci satırda önce savaşçıyı, sonra onun niteliğini okuyorsun.',
              'Ninĝirsu, the mighty warrior. The first line names the god. The second gives the noun “warrior” followed by its modifier “mighty”.',
            )}
          </p>
        </div>
      )}
      <details className="xp-notes">
        <summary>
          {t('Fotoğraf, çevriyazı ve kaynaklar', 'Photograph, transliteration and sources')}
        </summary>
        <p>{cone.attribution} · DP-32865-001</p>
        <p>
          {t(
            'Çerçeveler yaklaşık konumları gösterir. CDLI kaydında ikinci satır ur-sag kal-ga biçiminde. Burada Sigrist’in okumasıyla kalag-ga gösteriliyor. CDLI fotoğraf notu ilk satırları eksik sayar. Bu görüntüde ilk iki satır seçiliyor. Buluntu yeri belirsiz.',
            'The frames are approximate. CDLI gives ur-sag kal-ga on line two. Here we follow Sigrist’s kalag-ga. The CDLI photograph note reports missing lines. The first two can be seen in this view. The findspot is uncertain.',
          )}
        </p>
        {[
          [cone.catalog, 'The Met · 45.90'],
          [cone.source, 'CDLI · P233915'],
          [cone.edition, 'Sigrist · CTMMA I, 104'],
          [cone.photo, 'The Met · DP-32865-001'],
        ].map(([url, label]) => (
          <a key={url} href={url} target="_blank" rel="noreferrer">
            {label}
            <ExternalLink size={15} />
          </a>
        ))}
      </details>
    </>
  )
}

function FindSign({ lang }: Props) {
  const t = tr(lang)
  const [index, setIndex] = useState(() => safeIndex(preference('find-sign.1'), targets.length))
  const [answer, choose] = useState('')
  const [revealed, reveal] = useState(false)
  const item = targets[index]
  const done = answer === item.glyph || revealed
  function go(n: number) {
    setIndex(n)
    choose('')
    reveal(false)
    remember('find-sign.1', String(n))
  }
  const [x, y, w, h] = item.box
  return (
    <>
      <div className="xp-caption">
        <span>
          {item.ref} · {t('Sağdan sola', 'Right to left')}
        </span>
        <button
          className="xp-button"
          onClick={() =>
            go((index + 1 + Math.floor(Math.random() * (targets.length - 1))) % targets.length)
          }
        >
          {t('Karıştır', 'Shuffle')}
        </button>
      </div>
      <div className="xp-grid">
        <div className="xp-image">
          <svg
            viewBox={item.viewBox}
            role="img"
            className="xp-sign"
            aria-label={t('İşaretin yaklaşık sınırları', 'Approximate sign boundaries')}
          >
            <image
              href={media('/' + item.page.image + '.webp')}
              width={item.page.width}
              height={item.page.height}
            />
            <rect
              x={x}
              y={y}
              width={w}
              height={h}
              fill="#ffc079"
              fillOpacity=".16"
              stroke="#ffbd80"
              strokeWidth={2}
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <div className="xp-rail">
            <span>Radloff · 1892 · XVIII</span>
            <span>{t('Yaklaşık konum', 'Approximate position')}</span>
          </div>
        </div>
        <section className="xp-panel">
          <div className="xp-step">
            <span>
              {t('İşaret', 'Sign')} {index + 1} / {targets.length}
            </span>
            <div>
              <button
                aria-label={t('Önceki', 'Previous')}
                onClick={() => go((index + targets.length - 1) % targets.length)}
              >
                <ChevronLeft />
              </button>
              <button
                aria-label={t('Sonraki', 'Next')}
                onClick={() => go((index + 1) % targets.length)}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
          <h2>{t('Çerçevedeki işaret hangisi?', 'Which sign is in the frame?')}</h2>
          <div className="xp-options">
            {alternatives(index).map((ch) => (
              <button
                key={ch}
                className="f-orkhon"
                disabled={done}
                aria-pressed={done ? item.glyph === ch : answer === ch}
                onClick={() => choose(ch)}
              >
                {ch}
              </button>
            ))}
          </div>
          <div role="status">
            {done ? (
              <>
                <strong>
                  {item.word} · {item.gloss[lang]}
                </strong>
                <small>
                  {item.code} · {item.name}
                </small>
                <a className="xp-source" href={item.id}>
                  {t('Satırda incele', 'Inspect in context')}
                </a>
              </>
            ) : (
              <p>
                {answer
                  ? t(
                      'Çizgilerin yönüne bakıp tekrar dene.',
                      'Check the direction of the strokes and try again.',
                    )
                  : t(
                      'Yazıtın belirginleştirilmiş kopyasındaki biçimi seç.',
                      'Match the shape on the enhanced reproduction of the inscription.',
                    )}
              </p>
            )}
          </div>
          {done ? (
            <button className="btn primary" onClick={() => go((index + 1) % targets.length)}>
              {t('Sıradaki işaret', 'Next sign')}
            </button>
          ) : (
            <button className="btn ghost" onClick={() => reveal(true)}>
              {t('Yanıtı göster', 'Reveal')}
            </button>
          )}
        </section>
      </div>
      <div className="xp-jump">
        {linesForDrill.map((l) => (
          <button key={l.ref} onClick={() => go(l.i)} aria-pressed={l.ref === item.ref}>
            {l.ref}
          </button>
        ))}
      </div>
    </>
  )
}

const linesForDrill = Array.from(new Set(targets.map((o) => o.ref)), (ref) => ({
  ref,
  i: targets.findIndex((o) => o.ref === ref),
}))

export default function Explore({ lang, section }: { lang: Lang; section: string }) {
  const t = tr(lang)
  const parts = [
    ['', BookOpen, t('Gudea konisi', 'Gudea’s cone')],
    ['signs', ScanSearch, t('İşareti tanı', 'Recognize signs')],
    ['archive', Library, t('Metin arşivi', 'Text archive')],
  ] as const
  const [visited, visit] = useState(section === 'archive')
  useEffect(() => {
    if (section === 'archive') visit(true)
  }, [section])
  const active = parts.find((p) => p[0] === section) ?? parts[0]
  useEffect(() => {
    document.title = active[2] + ' · Yazı Atlası'
  }, [active[2]])
  return (
    <article className="explore">
      <div className="xp-top">
        <a className="xp-source" href="#/read">
          {t('Okuma odası', 'Reading room')}
        </a>
        <div className="xp-nav">
          {parts.map(([key, Icon, label]) => (
            <a
              key={key}
              href={'#/discover' + (key ? '/' + key : '')}
              aria-current={active[0] === key ? 'page' : undefined}
            >
              <Icon size={18} />
              {label}
            </a>
          ))}
        </div>
      </div>
      <h1>{active[2]}</h1>
      {(visited || section === 'archive') && (
        <div hidden={section !== 'archive'}>
          <Suspense fallback={<p>…</p>}>
            <Archive lang={lang} visible={section === 'archive'} />
          </Suspense>
        </div>
      )}
      {section === 'archive' ? null : section === 'signs' ? (
        <FindSign lang={lang} />
      ) : (
        <Gudea lang={lang} />
      )}
    </article>
  )
}

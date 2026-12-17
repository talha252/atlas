import { useEffect, useState } from 'react'
import { ScanSearch, Scan, ChevronDown, Check, Copy, BookOpen, RotateCcw } from 'lucide-react'
import { type Lang, tr } from './data'
import { media } from './media'
import { useScriptFont } from './SignReader'
import { remember } from './readingPlace'
import { defaultLine } from './linePractice'
import {
  atSign,
  adjacent,
  closeups,
  examples,
  matchesSign,
  type Cursor,
  type Detail,
} from './focusWords'
import paper from '../content/irk-signs.json' with { type: 'json' }
import './focus.css'

type Panel = {
  word: Detail
  lang: Lang
  active: number
  choose: (i: number) => void
  missing: boolean
  testing?: boolean
  wrong?: boolean
}
function DetailImage({ word, lang, active, choose, missing, testing, wrong }: Panel) {
  const t = tr(lang),
    { page, r, signs, o } = word
  const [failed, fail] = useState(false)
  const preview = page.image === 'irk-sm'
  const [, , w, h] = word.view.split(' ').map(Number)
  return (
    <div className="detail-photo">
      <div className="detail-frame">
        {failed ? (
          <a className="link" href={o.links[0].url} target="_blank" rel="noreferrer">
            {t('Görüntüyü kaynağında aç', 'View original')}
          </a>
        ) : (
          <svg
            viewBox={word.view}
            aria-label={o.title[lang] + ' · ' + r.loc[lang]}
            style={{ maxWidth: 'calc(var(--detail-height) * ' + w / h + ')' }}
          >
            <image
              href={media('/' + page.image + '.webp')}
              width={page.width}
              height={page.height}
              onError={() => fail(true)}
            />
            {signs.map(({ rect, index }) => (
              <rect
                key={index}
                {...rect}
                vectorEffect="non-scaling-stroke"
                onClick={() => choose(index)}
                className={index === active ? (wrong ? 'miss' : 'chosen') : ''}
              />
            ))}
          </svg>
        )}
      </div>
      <div className="detail-label">
        <span>{r.loc[lang]}</span>
        {preview ? (
          <a href={o.links.at(-1)!.url} target="_blank" rel="noreferrer">
            {t('Önizleme · Aslını aç', 'Preview · Open original')}
          </a>
        ) : (
          <span>{o.id === 'orkhon' ? 'Radloff · XVIII' : o.ref}</span>
        )}
      </div>
      <div
        className="detail-signs"
        role="group"
        dir="rtl"
        aria-label={t('Sağdan sola', 'Right to left')}
      >
        {signs.map(({ index, glyph, code, reading, gap }) => (
          <button
            key={index}
            onClick={() => choose(index)}
            aria-pressed={active === index}
            data-wrong={wrong && active === index}
            className={gap ? 'split' : ''}
            aria-label={
              t('İşaret ', 'Sign ') + (index + 1) + (testing ? '' : ' · ' + reading + ' · ' + code)
            }
          >
            {testing ? (
              <span>{index + 1}</span>
            ) : (
              <>
                {missing ? <small>{code}</small> : <bdi>{glyph}</bdi>}
                <span dir="ltr">{reading}</span>
              </>
            )}
          </button>
        ))}
      </div>
    </div>
  )
}

function Match({
  word,
  index,
  lang,
  missing,
  go,
}: {
  word: Detail
  index: number
  lang: Lang
  missing: boolean
  go: (next: Cursor) => void
}) {
  const t = tr(lang),
    target = word.signs[index]
  const candidates = examples(word, index)
  const [number, setNumber] = useState(0)
  const [answer, choose] = useState(-1)
  const [revealed, reveal] = useState(false)
  const other = candidates[number]
  const hit = matchesSign(target, other, answer)
  function reset() {
    choose(-1)
    reveal(false)
    setNumber((number + 1) % candidates.length)
  }
  return (
    <section className="detail-match">
      <div className="detail-subtitle">
        <h2>{other.o.title[lang]}</h2>
        <small>
          {number + 1} / {candidates.length}
        </small>
      </div>
      <DetailImage
        key={other.base}
        word={other}
        lang={lang}
        active={answer}
        missing={missing}
        testing={!hit}
        wrong={answer >= 0 && !hit}
        choose={(i) => {
          if (hit) go(atSign(other, i))
          else choose(i)
        }}
      />
      <div className="match-result" role="status">
        {hit ? (
          <>
            <h3>
              {!revealed && <Check size={20} />}
              {other.r.latin} · {other.r.gloss[lang]}
            </h3>
            <p>
              {word.r.latin} · {target.reading} <span>/</span> {other.r.latin} ·{' '}
              {other.signs[answer].reading}
            </p>
            <button className="link" onClick={() => go(atSign(other, answer))}>
              {t('Bu sözcüğü incele', 'Study this word')}
            </button>
          </>
        ) : (
          <>
            <p>
              {answer >= 0
                ? t('Bu başka bir işaret. Tekrar dene.', 'That is a different sign. Try again.')
                : t('Aynı işareti görselde bul.', 'Find the same sign in this image.')}
            </p>
            <button
              className="link"
              onClick={() => {
                reveal(true)
                choose(other.signs.findIndex((s) => s.glyph === target.glyph))
              }}
            >
              {t('Göster', 'Reveal')}
            </button>
          </>
        )}
        {hit && (
          <button className="match-next" onClick={reset}>
            <RotateCcw size={16} />
            {candidates.length > 1 ? t('Başka örnek', 'Another example') : t('Tekrar', 'Retry')}
          </button>
        )}
      </div>
    </section>
  )
}

function CopySign({ glyph, lang }: { glyph: string; lang: Lang }) {
  const [state, setState] = useState<'ready' | 'copied' | 'manual'>('ready')
  const t = tr(lang)
  const label = state === 'copied' ? t('Kopyalandı', 'Copied') : t('İşareti kopyala', 'Copy sign')
  async function copy() {
    try {
      await navigator.clipboard.writeText(glyph)
      setState('copied')
    } catch {
      setState('manual')
    }
  }
  return state === 'manual' ? (
    <label className="detail-manual">
      {t('Seç ve kopyala', 'Select and copy')}
      <input
        autoFocus
        readOnly
        dir="rtl"
        lang="otk"
        value={glyph}
        onFocus={(e) => e.currentTarget.select()}
        onClick={(e) => e.currentTarget.select()}
      />
    </label>
  ) : (
    <button className="detail-copy" aria-label={label} title={label} onClick={copy}>
      {state === 'copied' ? <Check size={19} /> : <Copy size={19} />}
    </button>
  )
}

export default function Focus({ initial, lang }: { initial: Cursor; lang: Lang }) {
  const t = tr(lang)
  const [cursor, set] = useState(initial)
  const { word, index, href } = cursor
  const { o, r, signs } = word
  const [match, compare] = useState(false)
  const sign = signs[index]
  const missing = useScriptFont(signs[0].glyph)
  const peers = examples(word, index)
  const paperWord = o.id === 'irk'
  const source = paperWord ? { label: paper.edition, url: paper.source } : defaultLine.source
  const parts = sign.reading?.match(/\(([^)]+)\)/)?.[1]
  const matching = match && peers.length > 0
  function go(next: Cursor) {
    set(next)
    compare(false)
    history.replaceState(history.state, '', next.href)
  }
  useEffect(() => {
    remember('focus.' + o.id, href)
    try {
      localStorage.setItem('ya.lastView', href)
    } catch {}
    document.title = r.latin + ' · ' + o.title[lang] + ' · Yazı Atlası'
  }, [href, o, r, lang])
  return (
    <article className="detail-view">
      <div className="folio-head">
        <div>
          <span className="folio-meta">
            {o.language[lang]} · {o.period[lang]}
          </span>
          <h1>{o.title[lang]}</h1>
        </div>
        <div className="detail-words">
          <button onClick={() => go(adjacent(word, -1))}>{t('Önceki', 'Previous')}</button>
          <label>
            {word.index + 1} / {o.regions.length}
            <ChevronDown size={15} />
            <select
              aria-label={t('Sözcük seç', 'Choose a word')}
              value={word.base}
              onChange={(e) => go(atSign(closeups.find((w) => w.base === e.target.value)!, 0))}
            >
              {closeups
                .filter((w) => w.o === o)
                .map((w) => (
                  <option key={w.base} value={w.base}>
                    {w.index + 1} · {w.r.latin}
                  </option>
                ))}
            </select>
          </label>
          <button onClick={() => go(adjacent(word, 1))}>{t('Sonraki', 'Next')}</button>
        </div>
      </div>
      <div className="detail-grid">
        <section className="detail-study">
          <div className="detail-subtitle">
            <h2>{r.latin}</h2>
            <span>{r.gloss[lang]}</span>
          </div>
          <DetailImage
            word={word}
            lang={lang}
            active={index}
            missing={missing}
            choose={(i) => go(atSign(word, i))}
            key={word.base}
          />
          {missing && (
            <small role="status">
              {t(
                'Yazı tipi yüklenemedi. Unicode kodları gösteriliyor.',
                'Font unavailable. Showing Unicode codes.',
              )}
            </small>
          )}
          <div className="detail-foot">
            <a href={sign.source}>
              <Scan size={17} />
              {t('Tam görünüm', 'Full viewer')}
            </a>
            {peers.length > 0 && (
              <button onClick={() => compare(!matching)} aria-pressed={matching}>
                <ScanSearch size={17} />
                {matching ? t('Okumaya dön', 'Back to reading') : t('Aynısını bul', 'Find a match')}
              </button>
            )}
          </div>
        </section>
        {matching ? (
          <Match key={href} word={word} index={index} lang={lang} missing={missing} go={go} />
        ) : (
          <section className="detail-reading" aria-live="polite">
            <span className="folio-meta">
              {t('Sağdan sola', 'Right to left')} · {index + 1} / {signs.length}
            </span>
            <div className="detail-unit">
              {!missing && <bdi>{sign.glyph}</bdi>}
              <strong>{sign.reading}</strong>
              <CopySign key={href} glyph={sign.glyph} lang={lang} />
            </div>
            <div className="detail-value">
              {sign.value && (
                <span>
                  {t('İşaret değeri', 'Sign value')} <b>{sign.value}</b>
                </span>
              )}
              <span>{sign.code}</span>
            </div>
            <small>{sign.name}</small>
            {parts ? (
              <p>
                <em>{parts}</em> {t('ünlüsü okurken eklenir.', 'is supplied in the reading.')}
              </p>
            ) : (
              sign.note && <p>{sign.note[lang]}</p>
            )}
            {!peers.length && (
              <p>
                {t('Bu işaret seçkide bir kez geçiyor.', 'This sign occurs once in the selection.')}
              </p>
            )}
          </section>
        )}
      </div>
      <details className="folio-source" key={word.base}>
        <summary>{t('Okuma notu ve kaynaklar', 'Reading note and sources')}</summary>
        <p>{r.explain[lang]}</p>
        <p>
          {t(
            'İşaret değerlerinde ¹ kalın, ² ince ünlülü diziyi belirtir. Parantezdeki ünlü ayrıca yazılmaz.',
            'In sign values, ¹ marks the back-vowel series and ² the front-vowel series. Vowels in parentheses have no separate written sign.',
          )}
        </p>
        <small>
          {o.credit} ·{' '}
          {t('Çerçeveler yaklaşık konumu gösterir.', 'Frames indicate approximate positions.')}
        </small>
        <div>
          <a href={o.links[0].url} target="_blank" rel="noreferrer">
            {o.links[0].label}
          </a>
          <a href="https://www.unicode.org/charts/PDF/U10C00.pdf" target="_blank" rel="noreferrer">
            Unicode · Old Turkic
          </a>
          <a
            href="https://www.unicode.org/L2/L2007/07325-n3357.pdf#page=5"
            target="_blank"
            rel="noreferrer"
          >
            {t('Çevriyazı tablosu', 'Transliteration table')}
          </a>
          <a href={source.url} target="_blank" rel="noreferrer">
            {source.label}
          </a>
        </div>
      </details>
      {!paperWord && (
        <a className="detail-line" href="#/practice/orkhon">
          <BookOpen size={18} />
          {t('Cümleyi oku', 'Read the sentence')}
        </a>
      )}
    </article>
  )
}

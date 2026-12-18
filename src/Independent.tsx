import { useLearning } from './useLearning'
import { passageEvents } from './learningEvents'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Check,
  ExternalLink,
  Eye,
  LockKeyhole,
  RotateCcw,
  ScanText,
} from 'lucide-react'
import { tr, type Lang } from './data'
import { SkillReview, type DrillId } from './Course'
import { names } from './facsimiles'
import { media } from './media'
import { defaultLine } from './linePractice'
import { preference } from './readingPlace'
import { samples, verdict, type Sample, type ReadingWord } from './independentData'
import {
  available,
  d2SeenKey,
  d6SeenKey,
  dueAt,
  flagExposure,
  studyTarget,
  evidence,
  key,
  restore,
  update,
  type Attempt,
  type Event,
  type Round,
  type Session,
} from './independentSession'
import './independent.css'

type Local = { lang: Lang }
type Exercise = Local & { p: Sample; round: Round; send: (e: Event) => void }
const numberDate = (n: number, lang: Lang) =>
  new Intl.DateTimeFormat(lang === 'tr' ? 'tr-TR' : 'en-GB', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(n)
const location = (p: Sample, lang: Lang) =>
  'Kül Tigin · ' + (lang === 'tr' ? 'D' : 'E') + p.line + ' · XVIII / ' + p.row
function Crop({ p, w }: { p: Sample; w?: ReadingWord }) {
  const page = defaultLine.o.pages[0]
  const x = w?.left ?? p.words.at(-1)!.left
  const right = w?.right ?? p.words[0].right
  return (
    <svg
      viewBox={[x, p.top, right - x, p.height].join(' ')}
      style={
        w ? { maxWidth: 'calc(var(--crop-height) * ' + (right - x) / p.height + ')' } : undefined
      }
      aria-hidden="true"
      focusable="false"
    >
      <image href={media('/' + page.image + '.webp')} width={page.width} height={page.height} />
    </svg>
  )
}

function Strip({
  p,
  lang,
  active,
  pick,
}: { p: Sample; active: number; pick?: (i: number) => void } & Local) {
  const t = tr(lang)
  const min = p.words.at(-1)!.left,
    span = p.words[0].right - min
  return (
    <figure className="solo-plate">
      <figcaption>
        <span>{location(p, lang)}</span>
        <small>
          {p.words.length} {t('sözcük', 'words')}
        </small>
      </figcaption>
      <div className="solo-row">
        <Crop p={p} />
        {[...p.words].reverse().map((w, k) => {
          const i = p.words.length - 1 - k
          const style = {
            left: (100 * (w.left - min)) / span + '%',
            width: (100 * (w.right - w.left)) / span + '%',
          }
          return pick ? (
            <button
              type="button"
              key={i}
              style={style}
              aria-label={
                active === -1
                  ? t('Soldan ' + (k + 1) + '. grup', 'Group ' + (k + 1) + ' from the left')
                  : t('Sözcük ', 'Word ') + (i + 1)
              }
              className={i === active ? 'selected' : ''}
              onClick={() => pick(i)}
            />
          ) : i === active ? (
            <i key={i} style={style} />
          ) : null
        })}
      </div>
    </figure>
  )
}

function SignInfo({ word: w, lang }: { word: ReadingWord } & Local) {
  const units = w.units.split(' ')
  return (
    <div className="solo-signs">
      {Array.from(w.glyph, (glyph, i) => (
        <div key={i}>
          <bdi lang="otk">{glyph}</bdi>
          <b>{units[i]}</b>
          <span>
            {'U+' + glyph.codePointAt(0)!.toString(16).toUpperCase()} · {names[glyph]}
          </span>
        </div>
      ))}
      {w.variant && (
        <p>
          Türk Bitig · <strong>{w.variant}</strong>
        </p>
      )}
      <small>
        {tr(lang)(
          'Parantezdeki ünlüler okurken tamamlanır.',
          'Parentheses mark vowels supplied in reading.',
        )}
      </small>
    </div>
  )
}

function ExposureNotice({ lang, line }: Local & { line: number }) {
  return (
    <p role="status" className="solo-exposure">
      {tr(lang)(
        'D' + line + ' bu tarayıcıda daha önce görüntülendi. Bu denemeye “önceden görüldü” notu eklendi.',
        'E' + line + ' was displayed in this browser. This attempt is marked as previously seen.',
      )}
    </p>
  )
}

function Report({ p, round, lang, send }: Exercise) {
  const t = tr(lang)
  const [first, setFirst] = useState(false)
  const a: Attempt = first || !round.latest ? round.first! : round.latest
  const original = a === round.first
  const [focus, setFocus] = useState(0)
  const [signs, setSigns] = useState(-1)
  const labels = {
    exact: t('Eşleşti', 'Matched'),
    keyboard: t('Klavye yazımı', 'Keyboard spelling'),
    variant: t('Diğer okuma', 'Other edition'),
    different: t('Karşılaştır', 'Compare'),
    reveal: t('Boş', 'Skipped'),
  }
  const read = p.words.map((w, i) => verdict(a.readings[i], w))
  const [drill, practice] = useState<DrillId | null>(null)
  const count = read.filter((v) => v !== 'different' && v !== 'reveal').length
  function practiceButton(id: DrillId, label: string) {
    return (
      <button
        className="solo-text practice-skill"
        aria-label={t('Çalış', 'Practice') + ' · ' + label}
        onClick={() => practice(id)}
      >
        {t('Çalış', 'Practice')}
      </button>
    )
  }
  return (
    <section className="solo-report">
      <div className="solo-flex">
        <h2>{original ? t('İlk denemen', 'First attempt') : t('Son tekrarın', 'Latest retry')}</h2>
        {round.latest && (
          <button className="solo-text" onClick={() => setFirst(!first)}>
            {first
              ? t('Son tekrarı gör', 'View latest retry')
              : t('İlk denemeyi gör', 'View first attempt')}
          </button>
        )}
      </div>
      <p className="solo-meta">
        {numberDate(a.at, lang)} ·{' '}
        {original ? t('İlk tur', 'First round') : t('Tekrar', 'Retry')}
        {round.first?.familiar &&
          t(' · Daha önce okuduğunu belirttin', ' · You reported reading this before')}{' '}
        ·{' '}
        {a.hint
          ? t('Dizgi yardımıyla', 'Typeset hint used')
          : t('Dizgi ipucu açılmadı', 'No typeset hint')}
      </p>
      {a.seenInAtlas && <ExposureNotice lang={lang} line={p.line} />}
      <Strip {...{ p, lang }} active={focus} pick={setFocus} />
      <h3 className="solo-phrase">{p.words.map((w) => w.latin).join(' ')}</h3>
      <p>{p.translation[lang]}</p>
      <div className="solo-skills">
        <div>
          <span>{t('Okuma yönü', 'Direction')}</span>
          <b>
            {a.start === 0
              ? t('Sağ uçtan başladın', 'Right edge selected')
              : t('Sağ uçtan başla', 'Start on the right')}
          </b>
          {a.start !== 0 && practiceButton('start', t('Okuma yönü', 'Reading direction'))}
        </div>
        <div>
          <span>{t('Eşleşen okumalar', 'Readings matched')}</span>
          <b>
            {count} / {p.words.length}
            {a.hint ? ' · ' + t('İpucuyla', 'With hint') : ''}
          </b>
          {count < p.words.length && practiceButton('ruler', t('Sözcük okuma', 'Reading words'))}
        </div>
        <div>
          <span>{t('Eksik ünlü', 'Supplied vowel')}</span>
          <b>
            {a.choice === p.correct
              ? t('Eşleşti', 'Matched')
              : a.choice === p.choices.length
                ? t('Boş', 'Skipped')
                : t('Yeniden incele', 'Revisit')}
          </b>
          {a.choice !== p.correct && practiceButton('supply', t('Eksik ünlü', 'Supplied vowel'))}
        </div>
        <div>
          <span>{t('Anlam', 'Meaning')}</span>
          <b>
            {!a.sense
              ? t('Sorulmadı', 'Not asked')
              : a.sense.choice === p.sense.correct
                ? labels.exact
                : a.sense.choice === p.sense.options.length
                  ? labels.reveal
                  : t('Yeniden incele', 'Revisit')}
          </b>
          {a.sense &&
            a.sense.choice !== p.sense.correct &&
            practiceButton('phrase', t('Anlam', 'Meaning'))}
        </div>
      </div>
      {drill && <SkillReview id={drill} lang={lang} onClose={() => practice(null)} />}
      <p className="solo-note">{p.note[lang]}</p>
      <h3>{t('Sözcükleri incele', 'Inspect each word')}</h3>
      <p className="solo-meta">
        {t(
          'Levhadaki konumu ve Unicode adlarını görmek için satırı seç.',
          'Choose a row to locate the word and inspect Unicode names.',
        )}
      </p>
      <div className="solo-review">
        {p.words.map((w, i) => (
          <div key={i}>
            <button
              onClick={() => {
                setFocus(i)
                setSigns(signs === i ? -1 : i)
              }}
              aria-expanded={signs === i}
            >
              <span className="solo-mini">
                <Crop p={p} w={w} />
              </span>
              <span>
                <bdi dir="rtl" lang="otk">
                  {w.glyph}
                </bdi>
                <strong>{w.latin}</strong> · {w.meaning[lang]}
              </span>
              <span>
                {t('Yanıtın', 'Your answer')} · <bdi>{a.readings[i] || '—'}</bdi>
                <small>{labels[read[i]]}</small>
              </span>
            </button>
            {signs === i && <SignInfo lang={lang} word={w} />}
          </div>
        ))}
      </div>
      {a.sense && (
        <div className="solo-reason">
          <h3>{p.sense.prompt[lang]}</h3>
          <p>
            {t('Yanıtın', 'Your answer')} ·{' '}
            {p.sense.options[a.sense.choice]?.[lang] ?? labels.reveal}
          </p>
          <p>{p.sense.reason[lang]}</p>
        </div>
      )}
      <div className="solo-reason">
        <h3>{p.question[lang]}</h3>
        <p>
          {t('Yanıtın', 'Your answer')} · {p.choices[a.choice]?.[lang] ?? t('Boş', 'Skipped')}
        </p>
        <p>{p.reason[lang]}</p>
      </div>
      <div className="solo-sources">
        <a
          target="_blank"
          rel="noreferrer"
          href={defaultLine.source.url.replace(/#page=.*/, '#page=' + p.page)}
        >
          Tekin · {p.page === 21 ? '38–39' : '40–41'} <ExternalLink size={15} />
        </a>
        <a target="_blank" rel="noreferrer" href={defaultLine.other.url}>
          Türk Bitig · D{p.line}
          <ExternalLink size={15} />
        </a>
        <a target="_blank" rel="noreferrer" href={defaultLine.o.links[1].url}>
          Penn · XVIII <ExternalLink size={15} />
        </a>
      </div>
      <button className="btn primary" onClick={() => send({ type: 'retry' })}>
        <RotateCcw size={17} />
        {t('Tekrar oku', 'Read again')}
      </button>
    </section>
  )
}

function Prompt({ p, round, lang, send }: Exercise) {
  const d = round.draft!,
    t = tr(lang)
  const [focus, setFocus] = useState(0)
  const fields = useRef<(HTMLInputElement | null)[]>([])
  const direction = d.start === null
  const meaning = d.sealed && !d.sense
  const zoom = d.sealed ? p.focus : focus
  const jump = (index: number) => {
    if (direction) {
      send({ type: 'start', index })
      return
    }
    setFocus(index)
    fields.current[index]?.focus({ preventScroll: true })
  }
  return (
    <section className="solo-task">
      <div className="solo-flex">
        <span className="course-overline">
          {t('Adım', 'Step')} {direction ? 1 : meaning ? 3 : d.sealed ? 4 : 2} / 4
        </span>
        {round.first ? (
          <button className="solo-text" onClick={() => send({ type: 'cancel' })}>
            {t('Tekrarı bırak', 'Exit retry')}
          </button>
        ) : (
          <span className="solo-meta">{t('İlk deneme', 'First attempt')}</span>
        )}
      </div>
      {d.seenInAtlas && <ExposureNotice lang={lang} line={p.line} />}
      <h2>
        {direction
          ? t('Hangi sözcükle başlarsın?', 'Which word comes first?')
          : meaning
            ? p.sense.prompt[lang]
            : d.sealed
              ? p.question[lang]
              : t('Satırı Latin harfleriyle oku', 'Read the line in Latin letters')}
      </h2>
      {direction ? (
        <p>
          {t(
            'İlk okuyacağın sözcüğe levha üzerinde dokun. Yanıtları dördüncü adımın sonunda göreceksin.',
            'Tap the first word you would read on the plate. You’ll see the answers after step four.',
          )}
        </p>
      ) : !d.sealed ? (
        <p>
          {t(
            'Her kutuya bir sözcük yaz. Bilmediğin sözcükleri boş bırakabilirsin.',
            'Type one word per box. You can leave unfamiliar words blank.',
          )}
        </p>
      ) : null}
      <Strip
        {...{ p, lang }}
        active={direction || meaning ? -1 : zoom}
        pick={d.sealed ? undefined : jump}
      />
      {direction ? (
        <div className="solo-start">
          {!round.first && (
            <label>
              <input
                type="checkbox"
                checked={d.familiar}
                onChange={() => send({ type: 'familiar' })}
              />
              {t('Bu parçayı daha önce okudum.', 'I’ve read this passage before.')}
            </label>
          )}
          <p>
            <ScanText size={18} />
            {t(
              'Kutular sözcük gruplarını yaklaşık olarak gösterir. Levha XVIII, estampajın belirginleştirilmiş kopyasıdır.',
              'The frames approximate word groups. Plate XVIII is an enhanced reproduction of an impression.',
            )}
          </p>
        </div>
      ) : meaning ? (
        <div className="solo-sense">
          <p dir="ltr">
            {d.readings.map((v, i) => (
              <bdi key={i}>{v || '…'} </bdi>
            ))}
          </p>
          <div className="course-choices">
            {p.sense.options.map((o, i) => (
              <button key={i} onClick={() => send({ type: 'sense', choice: i })}>
                {o[lang]}
              </button>
            ))}
            <button onClick={() => send({ type: 'sense', choice: p.sense.options.length })}>
              {t('Boş bırak', 'Skip')}
            </button>
          </div>
        </div>
      ) : (
        <div className="solo-panel">
          <div className="solo-zoom">
            <div>
              {t('Sözcük', 'Word')} {zoom + 1} / {p.words.length}
            </div>
            <div className="solo-detail">
              <Crop p={p} w={p.words[zoom]} />
            </div>
            {d.hint || d.sealed ? (
              <bdi dir="rtl" lang="otk">
                {p.words[zoom].glyph}
              </bdi>
            ) : (
              <button className="solo-text" onClick={() => send({ type: 'hint' })}>
                <Eye size={17} />
                {t('İpucu · Dizgiyi göster', 'Hint · Show typeset signs')}
              </button>
            )}
            {d.hint && !d.sealed && (
              <small>{t('Bu denemeye ipucu kaydedildi.', 'This attempt records a hint.')}</small>
            )}
          </div>
          {d.sealed ? (
            <div className="course-choices solo-options">
              {p.choices.map((c, i) => (
                <button
                  key={i}
                  onClick={() => send({ type: 'finish', choice: i, now: Date.now() })}
                >
                  {c[lang]}
                </button>
              ))}
              <button
                onClick={() => send({ type: 'finish', choice: p.choices.length, now: Date.now() })}
              >
                {t('Bilmiyorum', 'I’m not sure')}
              </button>
            </div>
          ) : (
            <form
              className="solo-form"
              onSubmit={(e) => {
                e.preventDefault()
                send({ type: 'seal' })
              }}
            >
              {d.readings.map((v, i) => (
                <label key={i} className={focus === i ? 'current' : ''}>
                  <span>{i + 1}</span>
                  <input
                    ref={(el) => {
                      fields.current[i] = el
                    }}
                    autoCorrect="off"
                    autoCapitalize="none"
                    autoComplete="off"
                    spellCheck={false}
                    maxLength={40}
                    value={v}
                    aria-label={t('Sözcük ', 'Word ') + (i + 1)}
                    onFocus={() => setFocus(i)}
                    enterKeyHint={i === p.words.length - 1 ? 'done' : 'next'}
                    onKeyDown={(e) => {
                      if (
                        e.key === 'Enter' &&
                        !e.nativeEvent.isComposing &&
                        i < p.words.length - 1
                      ) {
                        e.preventDefault()
                        jump(i + 1)
                      }
                    }}
                    onChange={(e) => send({ type: 'input', index: i, value: e.target.value })}
                  />
                </label>
              ))}
              <small>
                {t(
                  'Telefon klavyesiyle ng, g, s, c, o, u ve i kullanabilirsin.',
                  'Keyboard spellings with ng, g, s, c, o, u and i are accepted.',
                )}
              </small>
              <button className="btn primary">
                {d.readings.some((v) => v.trim())
                  ? t('Okumamı kaydet', 'Lock in reading')
                  : t('Okumayı boş bırak', 'Skip transcription')}
                <ArrowRight size={17} />
              </button>
            </form>
          )}
        </div>
      )}
    </section>
  )
}

function checkExposure(s: Session) {
  return flagExposure(s, preference(d2SeenKey) === '1', preference(d6SeenKey) === '1')
}

function load() {
  try {
    return checkExposure(restore(localStorage.getItem(key)))
  } catch {
    return checkExposure(restore(null))
  }
}

export default function Independent({ lang, resume = false }: Local & { resume?: boolean }) {
  const t = tr(lang)
  const journal = useLearning()
  const [s, set] = useState(load)
  const [now, setNow] = useState(Date.now)
  const [saved, save] = useState(true)
  const [clockError, error] = useState(false)
  const due = dueAt(s),
    ready = available(s, now)
  const round = s.rounds[s.active],
    p = samples[s.active]
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const tick = () => {
      setNow(Date.now())
      set(checkExposure)
    }
    const storage = (ev: StorageEvent) => {
      if (ev.key === key || ev.key === null) set(load())
      tick()
    }
    if (resume) {
      const now = Date.now()
      send({ type: 'open', index: studyTarget(s, now), now })
      history.replaceState(history.state, '', '#/independent')
    }
    try {
      localStorage.setItem('ya.lastView', '#/independent')
    } catch {
      save(false)
    }
    window.addEventListener('focus', tick)
    window.addEventListener('storage', storage)
    const timer = window.setInterval(tick, 30000)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', tick)
      window.removeEventListener('storage', storage)
    }
  }, [])
  function send(e: Event) {
    // Recheck before submission even if the storage event from a reader
    // tab is still queued. Also cover a newly created retry after update.
    const current = checkExposure(s)
    const changed = update(current, e)
    error(e.type === 'finish' && changed === current)
    if (changed === current) {
      if (current !== s) set(current)
      return
    }
    const next = checkExposure(changed)
    if (e.type === 'finish') {
      const result = next.rounds[next.active]
      journal?.learn(...passageEvents(next, next.active, result.latest ?? result.first!, !!result.latest))
    }
    try {
      localStorage.setItem(key, JSON.stringify(next))
      save(true)
    } catch {
      save(false)
    }
    set(next)
    if (!['input', 'hint', 'familiar'].includes(e.type)) {
      setNow(Date.now())
      heading.current?.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    }
  }
  return (
    <article className="course solo">
      <header className="course-header">
        <div>
          <div className="course-overline">
            {t('Eski Türkçe · Puansız', 'Old Turkic · Ungraded')}
          </div>
          <h1 ref={heading} tabIndex={-1}>
            {t('Okuma alıştırması', 'Reading practice')}
          </h1>
        </div>
        <a className="course-jump" href="#/course">
          <ArrowLeft size={18} />
          {t('Derse dön', 'Back to course')}
        </a>
      </header>
      {!saved && (
        <p role="alert">
          {t(
            'Bu tarayıcı ilerlemeyi saklayamıyor. Ayrılırsan yanıtların kaybolabilir.',
            'Storage unavailable. Leaving may lose your answers.',
          )}
        </p>
      )}
      {clockError && (
        <p role="alert">
          {t(
            'Cihaz tarihini kontrol et. Önceki kaydın daha ileri bir tarihte.',
            'Check your device clock. Your previous entry has a later date.',
          )}
        </p>
      )}
      <div className="solo-tabs">
        {samples.map((item, i) => {
          const locked = i === 1 && !ready,
            r = s.rounds[i]
          return (
            <button
              key={item.id}
              disabled={locked}
              aria-pressed={i === s.active}
              onClick={() => send({ type: 'open', index: i, now: Date.now() })}
            >
              {locked ? (
                <LockKeyhole size={19} />
              ) : r.first && !r.draft ? (
                <Check size={20} />
              ) : (
                <ScanText size={20} />
              )}
              <span>
                <b>
                  {i === 0 ? t('D2 · Alıştırma', 'E2 · Practice') : t('İkinci parça', 'Second passage')}
                </b>
                <small>
                  {locked
                    ? due
                      ? numberDate(due, lang)
                      : t('Alıştırmadan 7 gün sonra', '7 days after practice')
                    : r.first && !r.draft
                      ? t('Sonuçlar', 'Results')
                      : r.draft?.start != null
                        ? t('Devam et', 'Resume')
                        : t('Hazır', 'Ready')}
                </small>
              </span>
            </button>
          )
        })}
      </div>
      {s.active === 0 && !s.rounds[1].first && (
        <p className="solo-meta">
          {preference(d6SeenKey) === '1' || s.rounds[1].draft?.seenInAtlas
            ? t('D6 önceden görüldü. İkinci parçanın tarihi değişmedi.', 'E6 was previously seen. The second passage keeps its original schedule.')
            : t('D6’yı şimdi açarsan ikinci denemende “önceden görüldü” kaydı tutulur.', 'Opening E6 now will mark the second passage as previously seen.')}
          {' '}<a className="link" href="#/line/orkhon-e6/lords">{t('D6’yı oku', 'Read E6')}</a>
        </p>
      )}
      {round.draft ? (
        <Prompt key={p.id} {...{ p, lang, round, send }} />
      ) : (
        <Report key={p.id} {...{ p, lang, round, send }} />
      )}
      {s.active === 0 && due && !s.rounds[1].first && (
        <div className="solo-schedule">
          <CalendarClock size={22} />
          {ready ? (
            <button
              className="solo-text"
              onClick={() => send({ type: 'open', index: 1, now: Date.now() })}
            >
              {t('İkinci parçayı aç', 'Open second passage')} →
            </button>
          ) : (
            <span>
              {t('İkinci parça açılacak', 'Second passage opens')} ·{' '}
              <time dateTime={new Date(due).toISOString()}>{numberDate(due, lang)}</time>
            </span>
          )}
        </div>
      )}
      {s.active === 1 && round.first && !round.draft && (
        <a className="course-deep solo-export" href="#/line/orkhon-e6/lords">
          {t('D6’yı sözlükle oku', 'Read E6 with the dictionary')}
        </a>
      )}
      {round.first && !round.draft && (
        <a
          className="course-deep solo-export"
          href={
            'data:application/json;charset=utf-8,' +
            encodeURIComponent(JSON.stringify(evidence(s), null, 2))
          }
          download="atlas-reading-record.json"
        >
          {t('Tamamlanan okumaları indir', 'Download completed readings')} · JSON
        </a>
      )}
      <footer>
        {t(
          'Yanıtlar ve tarihler bu tarayıcıda saklanır. Okumalar bağımsız inceleme bekliyor.',
          'Responses and dates stay in this browser. Readings await independent review.',
        )}
      </footer>
    </article>
  )
}

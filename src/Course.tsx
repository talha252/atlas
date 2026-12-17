import { useEffect, useReducer, useRef, useState } from 'react'
import { BookOpen, Check, ExternalLink, Lightbulb, RotateCcw, ScanText, Undo2 } from 'lucide-react'
import { type Lang, tr } from './data'
import { skills, steps, type Step } from './courseData'
import {
  byId,
  courseKey,
  courseReducer,
  match,
  restoreCourse,
  revisit,
  skillReport,
  witness,
  type Response,
  type Session,
} from './courseSession'
import { readingUrl, signBounds } from './facsimiles'
import { defaultLine, lineUrl } from './linePractice'
import { media } from './media'
import './course.css'

const grammar =
  'https://altaica.ru/LIBRARY/Tekin%20Talat/Tekin_A%20Grammar%20of%20Orkhon%20Turkic%201968.pdf'
type Local = { lang: Lang }
function resume() {
  try {
    return restoreCourse(localStorage.getItem(courseKey))
  } catch {
    return restoreCourse(null)
  }
}
function Sources({ step, lang }: { step: Step } & Local) {
  const t = tr(lang)
  const sources = [defaultLine.source, defaultLine.o.links[1]]
  if (step.cite === 'grammar')
    sources.push({ label: 'Tekin · A Grammar of Orkhon Turkic', url: grammar })
  if (step.cite === 'paper') sources.push(witness('irk/sky').o.links[1])
  return (
    <details className="course-sources">
      <summary>{t('Kaynaklar ve okuma yöntemi', 'Sources and reading conventions')}</summary>
      <p>
        {t(
          'İşaretler standart Unicode biçiminde verilir. Levhadaki sınırlar yaklaşık, alıştırmalar puansızdır.',
          'The typeset signs use normalized Unicode forms. Frames are approximate. These exercises are ungraded.',
        )}
      </p>
      {sources.map((s) => (
        <a href={s.url} target="_blank" rel="noreferrer" key={s.url}>
          {s.label}
          <ExternalLink size={15} />
        </a>
      ))}
    </details>
  )
}
function Fragment({
  path,
  step,
  lang,
  attempt,
  pick,
}: { path: string; step: Step; attempt?: Response; pick: (i: number) => void } & Local) {
  const { o, r } = witness(path),
    t = tr(lang)
  const page = o.pages[0]
  const [x, y, w, h] = r.boxes[0].map((v, i) => v * (i % 2 ? page.height : page.width))
  const ratio = step.pair ? 4 : 2.35
  const W = Math.max(w * 1.24, h * ratio * 1.29),
    H = W / ratio
  const left = x - (W - w) / 2,
    top = y - (H - h) / 2
  const glyphs = Array.from(r.glyph)
  const question = step.kind === 'sign'
  const preview = page.image.endsWith('-sm')
  const [broken, setBroken] = useState(false)
  const location = o.id === 'orkhon' ? 'Kül Tigin · XVIII' : 'Irk Bitig · 06'
  const status = (i: number) =>
    !attempt || !question ? '' : i === step.correct ? 'hit' : Number(attempt.input) === i ? 'miss' : ''
  return (
    <figure className="course-fragment">
      <figcaption>
        <strong>{location}</strong>
        <span>{r.loc[lang]}</span>
      </figcaption>
      <div className="course-ink" style={{ aspectRatio: String(ratio) }}>
        <svg
          viewBox={[left, top, W, H].join(' ')}
          role="img"
          aria-label={location + ' · ' + r.loc[lang]}
        >
          <image
            href={media('/' + page.image + '.webp')}
            width={page.width}
            height={page.height}
            onError={() => setBroken(true)}
          />
          <path
            fill="#080e17"
            fillRule="evenodd"
            opacity=".58"
            d={`M0 0H${page.width}V${page.height}H0Z M${x} ${y}h${w}v${h}h-${w}Z`}
          />
        </svg>
        <div
          className="course-region"
          style={{
            left: ((x - left) / W) * 100 + '%',
            top: ((y - top) / H) * 100 + '%',
            width: (w / W) * 100 + '%',
            height: (h / H) * 100 + '%',
          }}
        >
          {question &&
            glyphs.map((glyph, i) => (
              <button
                type="button"
                key={i}
                tabIndex={-1}
                aria-label={t('Görselde seç', 'Select on image') + ' ' + glyph}
                disabled={!!attempt}
                className={status(i)}
                style={signBounds(page.image, r, i)}
                onClick={() => pick(i)}
              />
            ))}
        </div>
      </div>
      {broken && (
        <p role="alert">
          {t(
            'Görsel yüklenemedi. Aşağıdaki harfleri kullan.',
            'The image could not load. Use the signs below.',
          )}
        </p>
      )}
      <div className="course-strip">
        {question ? (
          <div className="course-signs" dir="rtl" lang="otk">
            {glyphs.map((glyph, i) => (
              <button
                key={i}
                type="button"
                className={status(i)}
                disabled={!!attempt}
                onClick={() => pick(i)}
              >
                {glyph}
              </button>
            ))}
          </div>
        ) : (
          <bdi dir="rtl" lang="otk">
            {r.glyph}
          </bdi>
        )}
        {attempt ? (
          <a className="course-deep" href={readingUrl(o, r, 0, question ? step.correct : -1)}>
            <ScanText size={17} />
            {r.latin}
          </a>
        ) : preview ? (
          <a className="course-deep" href={o.links.at(-1)!.url} target="_blank" rel="noreferrer">
            {t('Aslı', 'Original')}
            <ExternalLink size={15} />
          </a>
        ) : !step.pair ? (
          <small>{t('Levha ayrıntısı', 'Plate detail')}</small>
        ) : null}
      </div>
    </figure>
  )
}
function Summary({
  s,
  lang,
  retry,
  restart,
}: { s: Session; retry: () => void; restart: () => void } & Local) {
  const t = tr(lang)
  const pending = s.answers.filter(revisit)
  return (
    <div className="course-end">
      <div className="course-overline">{t('Tur tamamlandı', 'Round complete')}</div>
      <h2>{t('İlk denemelerin', 'Your first attempts')}</h2>
      <p>
        {t(
          'Aşağıdaki sayılar ilk turu gösterir. İpucuyla yanıtladığın ya da kaçırdığın soruları tekrar edebilirsin.',
          'These counts reflect your first round. Repeat the questions where you used a hint or missed the answer.',
        )}
      </p>
      <div className="course-stats">
        {skillReport(s).map((row) => (
          <div key={row.skill}>
            <strong>{skills[row.skill][lang]}</strong>
            <b>
              {row.seen - row.review} / {row.total}
            </b>
            <span>{t('Yardımsız eşleşme', 'Matched without help')}</span>
            <small>
              {t('İpucu', 'Hints')} · {row.help}
            </small>
          </div>
        ))}
      </div>
      <div className="course-buttons">
        {pending.length > 0 && (
          <button className="btn primary" onClick={retry}>
            <RotateCcw />
            {t('Tekrar et', 'Review')} · {pending.length}
          </button>
        )}
        <a href={lineUrl(defaultLine)} className={'btn ' + (pending.length ? 'ghost' : 'primary')}>
          <BookOpen />
          {t('12 sözcüğü oku', 'Read all 12 words')}
        </a>
        <button className="btn ghost" onClick={restart}>
          {t('Yeni tur', 'New round')}
        </button>
      </div>
      <h3>{s.first.length ? t('Son tekrar', 'Latest review') : t('Ders özeti', 'Lesson review')}</h3>
      {s.answers.map((a) => {
        const item = byId(a.id),
          { o, r } = witness(item.target)
        return (
          <details key={item.id}>
            <summary>
              {item.title[lang]}{' '}
              <span>
                {a.hint
                  ? t('İpucuyla', 'With help')
                  : revisit(a)
                    ? t('Tekrar', 'Review')
                    : t('Eşleşti', 'Matched')}
              </span>
            </summary>
            <p>{item.reason[lang]}</p>
            <a className="course-deep" href={readingUrl(o, r)}>
              {o.title[lang]} · {r.latin}
            </a>
          </details>
        )
      })}
    </div>
  )
}
export default function Course({ lang }: Local) {
  const t = tr(lang)
  const [s, send] = useReducer(courseReducer, undefined, resume)
  const [saved, setSaved] = useState(true)
  const heading = useRef<HTMLHeadingElement>(null)
  const step = byId(s.queue[s.cursor]),
    attempt = s.answers[s.cursor]
  const index = s.cursor + 1
  useEffect(() => {
    try {
      localStorage.setItem(courseKey, JSON.stringify(s))
      localStorage.setItem('ya.lastView', '#/course')
      setSaved(true)
    } catch {
      setSaved(false)
    }
  }, [s])
  function change(type: 'retry' | 'new' | 'next') {
    send({ type })
    heading.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }
  const edit = (value: string) => send({ type: 'edit', value })
  const submit = (value: string) => send({ type: 'answer', value })
  const pick = (i: number) => submit(String(i))
  const correct = attempt && match(step, attempt.input)
  const assembly = step?.kind === 'assemble' ? step : null
  const assembled = assembly
    ? Array.from(attempt?.input ?? s.draft, (i) => assembly.blocks[+i]).join(' · ')
    : ''
  const submitted = step?.kind === 'type' ? attempt?.input : assembled
  const expected = !step
    ? ''
    : step.kind === 'choice'
      ? step.options[step.correct][lang]
      : step.kind === 'sign'
        ? Array.from(witness(step.target).r.glyph)[step.correct]
        : step.kind === 'assemble'
          ? step.order.map((i) => step.blocks[i]).join(' · ')
          : witness(step.target).r.latin
  return (
    <article className="course">
      <header className="course-header">
        <div>
          <div className="course-overline">
            {t('Eski Türkçe', 'Old Turkic')} ·{' '}
            {s.first.length ? t('Tekrar', 'Review') : t('Rehberli ders', 'Guided lesson')}
          </div>
          <h1 tabIndex={-1} ref={heading}>
            {t('Taştan kâğıda', 'From stone to paper')}
          </h1>
        </div>
        <div className="reading-links">
          <a className="course-jump" href="#/discover">{t('Yeni okumalar','More readings')}</a>
          <a className="course-jump" href={lineUrl(defaultLine)}>
            <BookOpen size={18} />
            {t('Cümleyi oku', 'Read the line')}
          </a>
          <a className="course-jump solo-link" href="#/independent">
            <ScanText size={18} />
            {t('Bağımsız okuma', 'Independent reading')}
          </a>
        </div>
      </header>
      {!saved && (
        <p role="alert">
          {t('İlerleme bu tarayıcıda kaydedilemiyor.', 'This browser cannot save your progress.')}
        </p>
      )}
      {!step ? (
        <>
          <a className="solo-cta" href="#/independent">
            <ScanText />
            {t('Öğrendiklerini yeni bir satırda dene', 'Try a new line on your own')} →
          </a>
          <Summary s={s} lang={lang} retry={() => change('retry')} restart={() => change('new')} />
        </>
      ) : (
        <>
          <div className="course-path">
            {skillReport(s).map((row) => (
              <div key={row.skill} aria-current={step.skill === row.skill ? 'step' : undefined}>
                <span>{skills[row.skill][lang]}</span>
                <div>
                  {steps
                    .filter((it) => it.skill === row.skill)
                    .map((item) => (
                      <i
                        key={item.id}
                        className={
                          item.id === step.id
                            ? 'now'
                            : s.answers.some((a) => a.id === item.id) || s.first.length
                              ? 'done'
                              : ''
                        }
                      />
                    ))}
                </div>
              </div>
            ))}
          </div>
          <div className="course-board" key={step.id}>
            <div className="course-originals">
              {[step.target, ...(step.pair ? [step.pair] : [])].map((path) => (
                <Fragment key={path} {...{ path, lang, step, pick, attempt }} />
              ))}
            </div>
            <section className="course-challenge">
              <div className="course-kicker">
                <span>
                  {t('Adım', 'Step')} {index} / {s.queue.length}
                </span>
                <span>{t('Puansız çalışma', 'Ungraded')}</span>
              </div>
              <h2>{step.title[lang]}</h2>
              <p>{step.question[lang]}</p>
              {step.kind === 'sign' && !attempt && (
                <div className="course-instruction">
                  <ScanText size={18} />
                  {t(
                    'Görselden veya harflerden birini seç.',
                    'Choose on the image or use the letters.',
                  )}
                </div>
              )}
              {step.kind === 'choice' && (
                <div className="course-choices">
                  {step.options.map((option, i) => (
                    <button
                      key={i}
                      disabled={!!attempt}
                      className={
                        attempt
                          ? step.correct === i
                            ? 'hit'
                            : i === Number(attempt.input)
                              ? 'miss'
                              : ''
                          : ''
                      }
                      onClick={() => pick(i)}
                    >
                      {option[lang]}
                      {attempt && step.correct === i && <Check size={18} />}
                    </button>
                  ))}
                </div>
              )}
              {assembly && !attempt && (
                <>
                  <div className="course-assembly" aria-live="polite">
                    <span>{assembled || t('İlk parçayı seç', 'Choose the first piece')}</span>
                    <button
                      aria-label={t('Son parçayı sil', 'Undo last piece')}
                      disabled={!s.draft}
                      onClick={() => edit(s.draft.slice(0, -1))}
                    >
                      <Undo2 size={18} />
                    </button>
                  </div>
                  <div className="course-blocks">
                    {assembly.blocks.map((b, i) => (
                      <button
                        key={i}
                        disabled={s.draft.includes(String(i))}
                        onClick={() => edit(s.draft + i)}
                      >
                        {b}
                      </button>
                    ))}
                  </div>
                  <button
                    className="btn primary course-action"
                    disabled={s.draft.length !== assembly.blocks.length}
                    onClick={() => submit(s.draft)}
                  >
                    {t('Kontrol et', 'Check')}
                  </button>
                </>
              )}
              {step.kind === 'type' && !attempt && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    submit(s.draft)
                  }}
                >
                  <input
                    aria-label={t('Okuma', 'Reading')}
                    placeholder={t('Latin harfleriyle yaz', 'Type in Latin letters')}
                    autoCapitalize="none"
                    spellCheck={false}
                    autoCorrect="off"
                    maxLength={48}
                    autoComplete="off"
                    value={s.draft}
                    onChange={(e) => edit(e.target.value)}
                  />
                  <small>{t('ŋ için ng yazabilirsin.', 'Type ng for ŋ if needed.')}</small>
                  <button className="btn primary course-action" disabled={!s.draft.trim()}>
                    {t('Kontrol et', 'Check')}
                  </button>
                </form>
              )}
              {!attempt &&
                (s.hint ? (
                  <p className="course-hint">
                    <b>{t('İpucu', 'Hint')} · </b>
                    {step.hint[lang]}
                  </p>
                ) : (
                  <button className="course-hint-btn" onClick={() => send({ type: 'help' })}>
                    <Lightbulb size={17} />
                    {t('İpucu al', 'Show hint')}
                  </button>
                ))}
              {attempt && (
                <>
                  <div className="course-feedback" role="status">
                    <b>
                      {correct ? t('Eşleşti', 'Matched') : t('Birlikte inceleyelim', 'Let’s compare')}
                      {attempt.hint ? ' · ' + t('İpucuyla', 'With a hint') : ''}
                    </b>
                    {submitted && submitted !== expected && (
                      <div>
                        {t('Yanıtın', 'Your answer')} · <bdi>{submitted}</bdi>
                      </div>
                    )}
                    <div>
                      <strong>{expected}</strong>
                    </div>
                    <p>{step.reason[lang]}</p>
                  </div>
                  <button className="btn primary course-action" onClick={() => change('next')}>
                    {index === s.queue.length
                      ? t('Özeti gör', 'View summary')
                      : t('Devam et', 'Continue')}
                  </button>
                </>
              )}
            </section>
          </div>
          <Sources step={step} lang={lang} />
          <p className="course-storage">
            {saved
              ? t('Bu tarayıcıda kaldığın yer saklanır.', 'This browser remembers your place.')
              : t('Geçici oturum', 'Temporary session')}
          </p>
        </>
      )}
    </article>
  )
}

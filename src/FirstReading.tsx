import { useState } from 'react'
import { ArrowUpRight, Lightbulb, ScanText, ZoomIn, ZoomOut } from 'lucide-react'
import { Modal } from './common'
import { tr, type Lang } from './data'
import { alignReading, attemptKey, d8SeenKey, exercise, firstAction, restoreFirst } from './firstReading'
import { stripUrl } from './inscription'
import { makeUid } from './learningEvents'
import PassageCrop from './PassageCrop'
import { preference, remember } from './readingPlace'
import { useLearning } from './useLearning'
import './live.css'

export default function FirstReading({ lang }: { lang: Lang }) {
  const [open, show] = useState(false)
  const t = tr(lang)
  return <>
    <button className="trial-start" onClick={() => show(true)}>
      <ScanText size={18}/>{t('D8 · Yardımsız dene','E8 · Try unaided')}
    </button>
    {open && <Trial lang={lang} close={() => show(false)}/>}
  </>
}

function Trial({ lang, close }: { lang: Lang; close: () => void }) {
  const t = tr(lang)
  const journal = useLearning()
  const [seen, setSeen] = useState(() => preference(d8SeenKey) === '1' || restoreFirst(preference(attemptKey)).explanation)
  const [record, setRecord] = useState(() => restoreFirst(preference(attemptKey)))
  const [hint, showHint] = useState(false)
  const [large, zoom] = useState(false)
  const [draft, setDraft] = useState('')
  const [answer, setAnswer] = useState<string>()
  const [saved, setSaved] = useState(true)
  const ref = t('D8', 'E8') + ' · 2–6'
  const first = record.first
  const aligned = answer && alignReading(answer)
  function capture(action: 'submit' | 'hint' | 'reveal') {
    const current = restoreFirst(preference(attemptKey))
    const combined = { first: current.first ?? record.first, hint: current.hint || record.hint,
      explanation: current.explanation || record.explanation }
    const next = firstAction(combined, action, draft, seen)
    const encoded = JSON.stringify(next)
    remember(attemptKey, encoded)
    setSaved(preference(attemptKey) === encoded)
    setRecord(next)
    if (action === 'hint') showHint(true)
    if (action === 'submit') setAnswer(draft.trim())
  }
  function explain() {
    capture('reveal')
    remember(d8SeenKey, '1')
    const at = Date.now()
    for (const { id } of exercise) journal?.learn({ kind: 'display', uid: makeUid(), at, id, layer: 0, sign: -1, mask: 2 })
  }
  // Only the answer stage mounts the solution. A retry always starts from the
  // source, with the first reading preserved independently of later reveals.
  const [revealed, reveal] = useState(false)
  return <Modal title={ref + t(' · İlk okuma', ' · First reading')} onClose={close}>
    <section className="trial">
      <div className="trial-meta">
        <span>{t('Puansız', 'Ungraded')}{seen && t(' · Önceden görüldü',' · Previously seen')}</span>
        <button aria-label={large ? t('Küçült', 'Zoom out') : t('Büyüt', 'Zoom in')} onClick={() => zoom(!large)}>
          {large ? <ZoomOut size={20}/> : <ZoomIn size={20}/>}
        </button>
      </div>
      <div className="trial-rail" dir="rtl" data-large={large}>
        <PassageCrop words={exercise} label={t('XVIII. levha', 'Plate XVIII') + ' · ' + ref}/>
      </div>
      {answer === undefined && !revealed && <form onSubmit={e => {
        e.preventDefault()
        if (draft.trim()) capture('submit')
      }}>
        <label>{t('Sağdan sola oku. Beş grubu Latin harfleriyle yaz.', 'Read right to left. Write the five groups in Latin letters.')}
          <input type="text" autoCapitalize="off" autoComplete="off" spellCheck={false} maxLength={200}
            value={draft} onChange={e => setDraft(e.currentTarget.value)} />
        </label>
        {hint && <p role="status">{t('İlk iki grup bir süre bildirir. Son fiilden önce iki nesne var. Levhada her sözcük arasında ayırıcı arama.',
          'The first two groups express a duration. Two objects precede the final verb. Some words have no divider between them.')}</p>}
        <div className="trial-controls">
          <button disabled={hint} type="button" onClick={() => capture('hint')}><Lightbulb size={17}/>{t('İpucu','Hint')}</button>
          <button className="copper" disabled={!draft.trim()}>{t('Okumamı kaydet','Save reading')}</button>
        </div>
      </form>}
      {answer && <p role="status">{t('Okuman','Your reading')} · <b>{answer}</b></p>}
      {!revealed ? <button className="trial-more" onClick={() => {
        if (draft.trim() && answer === undefined) capture('submit')
        explain()
        reveal(true)
      }}>{t('Açıklamayı göster','Show explanation')}</button> :
        <div className="trial-solution">
          <p>{t('Tekin’in okuması · Sözcüğe dokunarak yazıtta aç.', 'Tekin’s reading · Tap a word to open it in context.')}</p>
          <div>{exercise.map((hit, i) =>
            <a key={hit.id} href={stripUrl(hit.line, hit.word.r)} onClick={close}>
              {hit.form}{aligned && aligned[i].match !== 'exact' && <small>{aligned[i].typed} · {
                aligned[i].match === 'keyboard' ? t('klavye','keyboard') :
                aligned[i].match === 'variant' ? t('varyant','variant') : t('karşılaştır','compare')
              }</small>}
            </a>)}</div>
          {answer && !aligned && <p>{t('Sözcük sınırlarını yukarıdaki beş grupla karşılaştır.',
            'Compare your word boundaries with the five groups above.')}</p>}
          <p><b>{t('Elli yıl emek ve güç vermişler.', 'They gave their labour and strength for fifty years.')}</b></p>
          <p>{t('Eliğ yıl süreyi bildirir. İşiğ ve küçüğ, birmiş fiilinin iki nesnesidir. Burada bir- “vermek” demektir. Aynı satırda süleyü birmiş sözünde kimin yararına sefer edildiğini anlatmaya yardımcı olur.',
            'Eliğ yıl gives the duration. İşiğ and küçüğ are the two objects of birmiş. Here bir- means “give”. Further along, in süleyü birmiş, it signals that the campaign was undertaken for someone else.')}</p>
          <a className="trial-more" href={stripUrl(exercise[4].line, exercise[4].word.r)} onClick={close}>
            {t('İki birmiş biçimini karşılaştır', 'Compare the two uses of birmiş')}<ArrowUpRight size={17}/></a>
          <button className="trial-more" onClick={() => {
            setDraft(''); setAnswer(undefined); showHint(false); reveal(false); setSeen(true)
          }}>{t('Tekrar dene', 'Try again')}</button>
        </div>}
      {first && (revealed || answer) && <p className="trial-record">
        {t('İlk okuman','First reading')} · {first.input}
        {first.seen && t(' · Önceden görüldü', ' · Previously seen')}
        {first.hinted && t(' · İpucu kullanıldı', ' · Hint used')}
        {first.revealed && t(' · Açıklamadan sonra', ' · After explanation')}
      </p>}
      {!saved && <p role="alert">{t('Bu cihazda kaydedilemedi.', 'Could not save on this device.')}</p>}
    </section>
  </Modal>
}

import { useState } from 'react'
import { Cutoff } from './evidence'
import { publicationIncluded, defaultScope } from './roots'
import { Network, BookOpen, ChevronLeft, MapPin, Globe2 } from 'lucide-react'
import { tr, cases, placeInfo, byPlace, getCase } from './data'
import { type Shared, Source } from './common'
import Geo from './Geo'
import './reader.css'
export default function Atlas({
  graphOrigin,
  roots,
  evidence,
  initial,
  lang,
  open,
  back,
}: Shared & { graphOrigin: string; initial: string; back: string }) {
  const t = tr(lang)
  const [current, setActive] = useState(Object.hasOwn(placeInfo, initial) ? initial : '')
  const [period, setPeriod] = useState('all')
  const publish = publicationIncluded(evidence.scope)
  const hidden = !publish && (current === 'istanbul' || period === 'mektep')
  const visible = cases
    .filter((c) => period === 'all' || period === c.id)
    .flatMap((c) => c.places)
    .filter((p) => p !== 'istanbul' || publish)
  const active = visible.includes(current) ? current : ''
  const c = byPlace(active),
    p = placeInfo[active]
  function choosePeriod(k: string) {
    setPeriod(k)
    setActive(k === 'all' ? '' : getCase(k).places[0])
  }
  return (
    <div className="atlasscreen">
      {graphOrigin && (
        <button className="link" onClick={() => roots(graphOrigin)}>
          <ChevronLeft size={17} />
          {t('Kelime ağına dön', 'Return to network')}
        </button>
      )}
      {back && (
        <button className="link" onClick={() => open(back)}>
          <ChevronLeft size={17} />
          {t('Metne dön', 'Back to reading')} · {getCase(back).title[lang]}
        </button>
      )}
      <div className="readhead">
        <div>
          <div className="eyebrow">
            <Globe2 size={18} />
            {t('Yerler ve dönemler', 'Places and periods')}
          </div>
          <h1>{t('Tarih atlası', 'Historical atlas')}</h1>
          <p>
            {t(
              'Bir yer seç. Metin, nesne ve sözlük kayıtlarının farklı konumlarını incele.',
              'Choose a place to explore how texts, objects and dictionary records connect to it.',
            )}
          </p>
        </div>
      </div>
      <button className="link" onClick={() => roots(active === 'istanbul' ? 'istanbul' : 'mektep')}>
        <Network size={17} />
        {t('Kelime ağını aç', 'Open word network')}
      </button>
      <div className="pills filters">
        {[
          <button key="all" aria-pressed={period === 'all'} onClick={() => choosePeriod('all')}>
            {t('Tümü', 'All')}
          </button>,
          ...cases.map((e) => (
            <button key={e.id} aria-pressed={period === e.id} onClick={() => choosePeriod(e.id)}>
              {e.date[lang]}
            </button>
          )),
        ]}
      </div>
      {!publish && (
        <p className="map-scope">
          {t(
            'Yayım filtresi İstanbul kaydını gizliyor.',
            'The publication filter hides the İstanbul record.',
          )}
          <button className="link" onClick={() => evidence.set(defaultScope)}>
            {t('Kaydı geri getir', 'Restore record')}
          </button>
        </p>
      )}
      <div className="columns map-layout">
        <section className="mapwrap">
          <div className="geobox">
            <Geo lang={lang} active={active} visible={visible} onSelect={setActive} />
          </div>
          <p className="caption">
            {t(
              'Günümüz sınırlarıyla yaklaşık konumlar. Kiş ve Uruk arasındaki çizgi şiirdeki hareketi gösterir.',
              'Approximate locations with modern borders. The Kish–Uruk line represents movement in the story.',
            )}
          </p>
          <details className="geosources">
            <summary>{t('Konum kaynakları', 'Location sources')}</summary>
            <a
              target="_blank"
              rel="noreferrer"
              href="https://pleiades.stoa.org/news/blog/the-ancient-near-east-in-pleiades"
            >
              Pleiades · Kiş / Uruk
            </a>
            <a target="_blank" rel="noreferrer" href="https://dspace.cuni.cz/handle/20.500.11956/72956">
              Khöshöö Tsaidam
            </a>
            <a target="_blank" rel="noreferrer" href="https://www.geonames.org/745044/">
              GeoNames · İstanbul
            </a>
            <a target="_blank" rel="noreferrer" href="https://www.geonames.org/2655603/">
              GeoNames · Birmingham
            </a>
          </details>
        </section>
        <aside className="lessonbox sidebox mapdetail">
          {hidden ? (
            <>
              <div className="eyebrow">{t('Yayım yılı sınırı', 'Publication cutoff')}</div>
              <Cutoff evidence={evidence} lang={lang} />
              <button className="link" onClick={() => choosePeriod('all')}>
                {t('Diğer yerler', 'Other places')}
              </button>
            </>
          ) : p ? (
            <>
              <div className="eyebrow">{p.role[lang]}</div>
              <h2>{p.label[lang]}</h2>
              <p>{p.fact[lang]}</p>
              <button className="btn primary" onClick={() => open(c.id)}>
                <BookOpen />
                {c.title[lang]}
              </button>
              <Source id={p.source} />
              {active === 'istanbul' && (
                <>
                  <button className="link" onClick={() => roots('C-035')}>
                    <Network size={16} />
                    {t('Yayım bağlantısı', 'Publication evidence')}
                  </button>
                  <Cutoff evidence={evidence} lang={lang} />
                </>
              )}
              <button className="link" onClick={() => choosePeriod('all')}>
                <ChevronLeft size={16} />
                {t('Tüm yerler', 'All places')}
              </button>
            </>
          ) : (
            <>
              <div className="eyebrow">
                {t('Yer dizini', 'Place index')} · {visible.length}
              </div>
              {visible.map((k) => (
                <button key={k} className="place-btn" onClick={() => setActive(k)}>
                  <span>
                    <b>{placeInfo[k].label[lang]}</b>
                    <small>{placeInfo[k].role[lang]}</small>
                  </span>
                  <MapPin size={19} />
                </button>
              ))}
            </>
          )}
        </aside>
      </div>
    </div>
  )
}

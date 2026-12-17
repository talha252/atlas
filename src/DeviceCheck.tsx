import { useState } from 'react'
import { ArrowUpRight, Check } from 'lucide-react'
import { version } from '../package.json'
import { tr, type Lang } from './data'

function Sample({
  lang,
  title,
  href,
  expected,
  instructions,
}: {
  lang: Lang
  title: string
  href: string
  expected: string
  instructions: string
}) {
  const t = tr(lang)
  const [match, setMatch] = useState<boolean>()
  return (
    <article className="jn-record">
      <h2>
        <a className="device-link" target="_blank" rel="noreferrer" href={href}>
          {title}
          <ArrowUpRight aria-hidden size={20} />
        </a>
      </h2>
      <p>{instructions}</p>
      <label>
        <bdi dir="rtl">{expected}</bdi>
        <input
          aria-label={t('Buraya yapıştır', 'Paste here') + ' · ' + title}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={t('Buraya yapıştır', 'Paste here')}
          value=""
          onPaste={(event) => {
            event.preventDefault()
            setMatch(event.clipboardData.getData('text/plain') === expected)
          }}
          onChange={(event) => setMatch(event.target.value === expected)}
        />
      </label>
      <div className="device-result" role="status">
        {match === true ? (
          <>
            <Check size={17} aria-hidden />
            {t('Birebir eşleşti', 'Exact match')}
          </>
        ) : match === false ? (
          t('Metin farklı. Tekrar kopyala.', 'Text differs. Copy it again.')
        ) : null}
      </div>
    </article>
  )
}

export default function DeviceCheck({ lang }: { lang: Lang }) {
  const t = tr(lang)
  return (
    <section className="journal device-check">
      <a className="jn-meta" href="#/notes">
        ← {t('Defter', 'Notebook')} · v{version}
      </a>
      <h1>{t('Cihaz kontrolü', 'Device check')}</h1>
      <p>
        {t(
          'Her başlık yeni sekmede açılır. Metni kopyala ve buraya dön. Yapıştırdığın metin kaydedilmez.',
          'Each title opens in a new tab. Copy the text and return here. Pasted text is never saved.',
        )}
      </p>
      <Sample
        lang={lang}
        title="Kül Tigin · teŋri"
        href="#/item/orkhon/sky/p1/s4"
        expected="𐰃"
        instructions={t(
          'İkinci görüntüye geç, dili değiştir ve sayfayı yenile. Dördüncü işaret (U+10C03) seçili kaldıysa yalnızca onu kopyala.',
          'Switch to the second image, change language and reload. If the fourth sign (U+10C03) stays selected, copy just that sign.',
        )}
      />
      <Sample
        lang={lang}
        title="Birmingham · kitābi"
        href="#/item/birmingham/book"
        expected="كِتَابِ"
        instructions={t(
          'Sözcüğü harekeleriyle birlikte kopyala.',
          'Copy the word with all its vowel marks.',
        )}
      />
    </section>
  )
}

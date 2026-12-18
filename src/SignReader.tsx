import { useEffect, useState } from 'react'
import { Columns2, Rows3, Check, Copy } from 'lucide-react'
import { tr, type Lang } from './data'
import type { InspectedSign } from './signReading'
import { preference, remember } from './readingPlace'
import './signReader.css'

export function CopySign({ glyph, lang }: { glyph: string; lang: Lang }) {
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

export function useScriptFont(sample?: string) {
  const [missing, setMissing] = useState(false)
  const active = !!sample
  useEffect(() => {
    if (!sample) return
    let current = true
    async function load() {
      try {
        const matches = await document.fonts.load('400 32px "Noto Sans Old Turkic"', sample)
        if (current) setMissing(!matches.length)
      } catch {
        if (current) setMissing(true)
      }
    }
    void load()
    return () => {
      current = false
    }
  }, [sample])
  return active && missing
}

type Props = {
  signs: InspectedSign[]
  documentId: string
  lang: Lang
  selected: number
  select: (index: number) => void
  missing: boolean
  script: boolean
  latin: boolean
}

export default function SignReader({
  signs,
  documentId,
  lang,
  selected,
  select,
  missing,
  script,
  latin,
}: Props) {
  const t = tr(lang)
  const key = 'vertical.' + documentId
  const [vertical, setVertical] = useState(() => preference(key) === '1')
  function choose(next: boolean) {
    setVertical(next)
    remember(key, next ? '1' : '')
  }
  const direction = vertical
    ? t('Yukarıdan aşağı', 'Top to bottom')
    : t('Sağdan sola', 'Right to left')
  return (
    <div className="sign-reader">
      <div className="sign-reader-bar">
        <span>{direction}</span>
        <div className="sign-layout" role="group" aria-label={t('İşaret düzeni', 'Sign layout')}>
          <button aria-pressed={!vertical} onClick={() => choose(false)}>
            <Columns2 aria-hidden="true" />
            {t('Yatay', 'Row')}
          </button>
          <button aria-pressed={vertical} onClick={() => choose(true)}>
            <Rows3 aria-hidden="true" />
            {t('Dikey', 'Column')}
          </button>
        </div>
      </div>
      {script && missing && (
        <span role="status" className="font-warning">
          {t(
            'Yazı tipi yüklenemedi. İşaretler Unicode kodlarıyla gösteriliyor.',
            'The font failed to load. Unicode codes stand in for the signs.',
          )}
        </span>
      )}
      {vertical && latin && script && (
        <div className="sign-columns" aria-hidden="true">
          <span>#</span>
          <span>{t('İşaret', 'Sign')}</span>
          <span>{t('Okuma', 'Reading')}</span>
          <span>Unicode</span>
        </div>
      )}
      <div
        className={'sky-signs' + (vertical ? ' sign-stack' : '') + (script && missing ? ' sign-codes' : '')}
        dir={vertical ? 'ltr' : 'rtl'}
        role="group"
        aria-label={direction}
      >
        {signs.map(({ glyph, code, index, gap, display, reading }) => {
          const sound = latin && (reading || (display !== code && display))
          const numberOnly = !script && !sound
          const style = gap
            ? vertical
              ? { marginBlockStart: 10 }
              : { marginInlineStart: 12 }
            : undefined
          return (
            <button
              type="button"
              key={index}
              className={!latin ? 'silent-sign' : !script ? 'latin-sign' : undefined}
              style={style}
              aria-pressed={selected === index}
              aria-label={[
                index + 1,
                script && !missing && glyph,
                sound,
                script && code,
              ]
                .filter(Boolean)
                .join(' · ')}
              onClick={() => select(selected === index ? -1 : index)}
            >
              {(vertical || numberOnly) && <span className="sign-ordinal">{index + 1}</span>}
              {script && (missing ? (
                <span className="sign-code">{code}</span>
              ) : (
                <bdi className={'entry-glyph f-' + documentId}>{glyph}</bdi>
              ))}
              {sound && (vertical || !script) && (
                <bdi className="sign-reading" dir="ltr">{sound}</bdi>
              )}
              {vertical && script && !missing && latin && <span className="sign-code">{code}</span>}
            </button>
          )
        })}
      </div>
      {vertical && (
        <small className="sign-caption">
          {t(
            'Çalışma düzeni. Belgedeki konumu görmek için görsele bak.',
            'Study layout. Check the image for the original arrangement.',
          )}
        </small>
      )}
    </div>
  )
}

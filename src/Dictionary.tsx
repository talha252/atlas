import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, BookOpenText, ChevronDown, Search } from 'lucide-react'
import { Modal } from './common'
import { tr, type Lang } from './data'
import { contextOf, headwords, lookup, occurrences, searchWords, splitQuery, vowelPair, type Occurrence } from './lexicon'
import { inOpening, useOpeningVisibility } from './exposure'
import { passageLayer, stripUrl, type StripPlace } from './inscription'
import { progressUrl, recallUrl } from './learning'
import { useLearning } from './useLearning'
import { makeUid, readingMask } from './learningEvents'
import type { Aids } from './readingAids'
import SuffixStudy from './SuffixStudy'
import { studyFor } from './morphology'
import './dictionary.css'

function locationLabel(item: Occurrence, lang: Lang) {
  const face = item.line.reference.split(' · ')[lang === 'tr' ? 0 : 1].replace(/^KT /, '')
  return face + ' · ' + item.number
}

type Pick = (item: Occurrence) => void


// A supplied word has a reading and a grammatical analysis, but no address
// on the stone. Keep it outside the occurrence index and sign navigation.
export function EditorialSupply({ supply, lang, source, onSelect, aids }: {
  aids: Aids
  supply: NonNullable<Occurrence['line']['supply']>
  lang: Lang
  source: string
  onSelect: (path: string) => void
}) {
  const t = tr(lang)
  const [open, setOpen] = useState(false)
  const example = occurrences.find((hit) => hit.id === supply.compare)!
  const d5 = example.row === '5'
  const title = t('Editörün tamamlaması', 'Editorial supplement')
  return (
    <>
      <button className="strip-supply" aria-haspopup="dialog" aria-label={supply.form + ' · ' + title}
        title={title} onClick={() => setOpen(true)}>{supply.form}</button>
      {open && <Modal title={title} onClose={() => setOpen(false)}>
        <article lang={lang} className="supply-note">
          <h3>{supply.form}{aids.grammar && ' · ' + example.entry.parse}</h3>
          {aids.grammar && aids.translation && <p>{supply.gloss[lang]}</p>}
          <p>{supply.reason[lang]}</p>
          <button onClick={() => {
            setOpen(false)
            onSelect(stripUrl(example.line, example.word.r))
          }}>
            <BookOpenText size={18} />{t('Yazılı örneği incele', 'Inspect the written form')} · {locationLabel(example, lang)}
          </button>
          <div className="entry-refs">
            <a href={source} target="_blank" rel="noreferrer">Tekin · {d5 ? '40–41' : '38–39'} <ArrowUpRight size={14} /></a>
            <a href={supply.reference} target="_blank" rel="noreferrer">{d5 ? 'Tekin · §379' : t('İki yazıtı karşılaştır', 'Compare inscriptions')} <ArrowUpRight size={14} /></a>
          </div>
        </article>
      </Modal>}
    </>
  )
}

function InContext({ hit }: { hit: Occurrence }) {
  const { before, after } = contextOf(hit)
  return <span className="word-context" lang="otk-Latn">{before} <b>{hit.form}</b> {after}</span>
}

function SearchWords({ lang, pick, close }: { lang: Lang; pick: Pick; close: () => void }) {
  const t = tr(lang)
  const [query, setQuery] = useState('')
  const [selectedRow, setSelectedRow] = useState('')
  const rows = [...new Set(occurrences.map((item) => item.row).filter((row) => row !== undefined))]
  const results = searchWords(query, selectedRow)
  const count = new Set(results.map((r) => r.entry.lemma)).size
  const { row: typedRow, term } = splitQuery(query)
  const row = typedRow || selectedRow
  const prefix = lang === 'tr' ? 'D' : 'E'
  const list = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLInputElement>(null)
  useOpeningVisibility(list, row + '/' + query)
  useEffect(() => { field.current?.focus() }, [])
  useEffect(() => { if (list.current) list.current.scrollTop = 0 }, [query, row])
  return (
    <Modal title={t('Kül Tigin sözlüğü', 'Kül Tigin dictionary')} onClose={close}>
      <div className="word-finder">
        <label>
          <Search size={19} />
          <input
            ref={field}
            type="search"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-label={t('Sözlükte ara', 'Search dictionary')}
            placeholder={t('Sözcük, kök, işaret veya anlam', 'Word, stem, sign or meaning')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && results.length && !e.nativeEvent.isComposing) pick(results[0])
            }}
          />
        </label>
        <div className="dictionary-lines" role="group" aria-label={t('Satıra göre süz', 'Filter by line')}>
          {['', ...rows].map((n) => (
            <button key={n} aria-pressed={row === n}
              onClick={() => {
                setSelectedRow(n)
                if (typedRow) setQuery(term)
              }}>
              {n ? prefix + n : t('Tümü', 'All')}
            </button>
          ))}
        </div>
        <p role="status">
          {count} {t('madde', count === 1 ? 'headword' : 'headwords')}
          {' · '}{results.length} {t('kullanım', results.length === 1 ? 'occurrence' : 'occurrences')}
        </p>
        <div className="word-results" ref={list}>
          {!results.length && <p>{t('Eşleşme yok. Örneğin “tengri” yazabilirsin.', 'No match. Try “tengri”.')}</p>}
          {results.map((hit) => (
            <button
              key={hit.id}
              onClick={() => pick(hit)}
              data-opening={inOpening(hit.line, hit.index)}
            >
              <span>
                {headwords.get(hit.entry.lemma)!.length > 1 ? <InContext hit={hit} /> : (
                  <><b>{hit.form}</b>
                  {hit.form !== hit.entry.lemma && <small> · {hit.entry.lemma}</small>}</>
                )}
                <span>{hit.word.r.gloss[lang]}</span>
              </span>
              <bdi dir="rtl" lang="otk">{hit.word.r.glyph}</bdi>
              <small>{locationLabel(hit, lang)}</small>
            </button>
          ))}
        </div>
      </div>
    </Modal>
  )
}

export default function Dictionary({ place, lang, select, open, expand, aids }: {
  aids: Aids
  place: StripPlace
  lang: Lang
  select: (path: string) => void
  open: boolean
  expand: (value: boolean) => void
}) {
  const t = tr(lang)
  const [searching, search] = useState(false)
  const container = useRef<HTMLElement>(null)
  const { line, index } = place
  const item = lookup(line.words[index])
  const { entry, word, pronunciation } = item
  const study = studyFor(item, aids)
  const pair = aids.script && aids.grammar && aids.latin ? vowelPair(item) : undefined
  const family = headwords.get(entry.lemma)!
  const others = family.filter((other) => other !== item)
  useOpeningVisibility(container, open && aids.latin && item.id)
  const journal = useLearning()
  function lookedUp(hit: Occurrence) {
    journal?.learn({
      kind: 'lookup', uid: makeUid(), at: Date.now(), id: hit.id,
      layer: passageLayer(hit.line, place), sign: hit === item ? place.sign : -1, mask: readingMask(aids),
    })
  }
  const pick: Pick = (hit) => {
    lookedUp(hit)
    search(false)
    expand(true)
    select(stripUrl(hit.line, hit.word.r, passageLayer(hit.line, place)))
  }
  return (
    <section className="word-entry" ref={container} aria-label={t('Sözlük', 'Dictionary')}>
      {study && <SuffixStudy key={study.study} item={study} lang={lang} place={place} select={select}/>}
      <div className="entry-bar">
        <button aria-expanded={open} aria-controls="word-article" onClick={() => { if (!open) lookedUp(item); expand(!open) }}>
          <BookOpenText size={19} />
          <span>{t('Sözlük', 'Dictionary')}</span>
          {aids.grammar && <b>{aids.latin ? entry.parse : entry.pos[lang]}</b>}
          <ChevronDown size={17} />
        </button>
        <button onClick={() => search(true)} aria-haspopup="dialog" aria-label={t('Sözlükte ara', 'Search dictionary')}>
          <Search size={18} />{t('Ara', 'Search')}
        </button>
      </div>
      <div id="word-article" hidden={!open}>
        <div className="entry-title">
          {aids.latin && <h3>{entry.lemma}</h3>}
          {aids.grammar && <span>{entry.pos[lang]}</span>}
          <small>{locationLabel(item, lang)}</small>
        </div>
        {aids.grammar && aids.latin && aids.translation && <p>{entry.grammar[lang]}</p>}
        {aids.latin && <dl>
          <dt>{t('Heceleme', 'Syllables')}</dt>
          <dd>{pronunciation}</dd>
          {pronunciation.includes('ŋ') && <><dt>ŋ</dt><dd>{t('Geniz n’si, İngilizce sing sözcüğünün son sesi.', 'The final sound in “sing”.')}</dd></>}
          {aids.translation && entry.modern && <><dt>{t('Bugünkü Türkçe', 'Modern Turkish')}</dt><dd>{entry.modern}</dd></>}
          {word.variant && <><dt><a href={line.other.url} target="_blank" rel="noreferrer">{t('Diğer okuma', 'Variant')} <ArrowUpRight size={13} /></a></dt><dd>{word.variant} <small>· Türk Bitig</small></dd></>}
        </dl>}
        {aids.grammar && aids.latin && aids.translation && aids.script && !word.editorial && <p className="entry-context">{word.r.explain[lang]}</p>}
        {pair && <div className="entry-spelling">
          <strong>{t('Aynı okuma, iki yazım', 'One reading, two spellings')}</strong>
          <small>{t('Renkli işaret ünlüyü yazar. İkinci yazımda ünlü okunurken eklenir.',
            'The highlighted sign writes the vowel. In the second spelling the reader supplies it.')}</small>
          {[pair.long, pair.short].map((other) => (
            <button key={other.id} aria-pressed={other === item} onClick={() => {
              if (other !== item) pick(other)
            }}>
              <span>{locationLabel(other, lang)}</span>
              <bdi dir="rtl" lang="otk">{Array.from(other.word.r.glyph).map((glyph, i) =>
                other === pair.long && i === pair.index ? <mark key={i}>{glyph}</mark> : glyph)}</bdi>
              <span>{other.word.chunks.length} {t('işaret','signs')}</span>
            </button>
          ))}
        </div>}
        {others.length > 0 && (
          <div className="entry-family" data-context={others.length > 1}>
            <span>{t('Diğer kullanımlar', 'Other occurrences')}</span>
            {others.map((peer) => (
              <button key={peer.id} onClick={() => pick(peer)} data-opening={aids.latin && inOpening(peer.line, peer.index)}>
                {aids.latin && (others.length > 1 ? <InContext hit={peer} /> : peer.form)} <small>{locationLabel(peer, lang)}</small>
              </button>
            ))}
          </div>
        )}
        <div className="entry-refs study-form-links">
          <a href={progressUrl(item)}>{t('Sözcük geçmişim', 'Word history')}</a>
          <a href={recallUrl(item)}>{t('Levhadan oku', 'Read from plate')}</a>
        </div>
        <div className="entry-refs">
          <a href={line.source.url} target="_blank" rel="noreferrer">{t('Tekin · Okuma', 'Tekin · Reading')} <ArrowUpRight size={14} /></a>
          {aids.grammar && entry.reference && <a href={entry.reference} target="_blank" rel="noreferrer">{t('Madde kaynağı', 'Entry source')} <ArrowUpRight size={14} /></a>}
        </div>
      </div>
      {searching && <SearchWords lang={lang} pick={pick} close={() => search(false)} />}
    </section>
  )
}

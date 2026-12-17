import { useEffect, useRef, useState } from 'react'
import { get, update } from 'idb-keyval'
import { entries } from './facsimiles.ts'
import collection from '../content/collection.json' with { type: 'json' }

const KEY = 'yazi-atlasi/journal/v1'
const checks = new Map(collection.cases.map((item) => [item.id, item.checks.length]))
for (const item of entries) checks.set(item.id, 1)

type Note = { id: string; text: string }
type Attempt = {
  uid: string
  id: string
  checkIndex: number
  correct: boolean
  assisted: boolean
  at: number
}
export type JournalData = {
  format: 'yazi-atlasi'
  version: 1
  collection: string
  bookmarks: string[]
  notes: Note[]
  attempts: Attempt[]
}

export function emptyJournal(): JournalData {
  return {
    format: 'yazi-atlasi',
    version: 1,
    collection: collection.version,
    bookmarks: [],
    notes: [],
    attempts: [],
  }
}

function valid(test: unknown): asserts test {
  if (!test) throw new Error('Invalid or incompatible Yazı Atlası backup')
}

function object(value: unknown): asserts value is Record<string, unknown> {
  valid(value !== null && typeof value === 'object' && !Array.isArray(value))
}

function reading(id: unknown): asserts id is string {
  valid(typeof id === 'string' && checks.has(id))
}

// Rebuild records from an allowlist. An unknown reading or revision rejects the
// whole backup rather than discarding entries that the reader cannot interpret.
export function parseBackup(value: unknown): JournalData {
  object(value)
  valid(
    value.format === 'yazi-atlasi' && value.version === 1 && value.collection === collection.version,
  )
  valid(Array.isArray(value.bookmarks) && Array.isArray(value.notes) && Array.isArray(value.attempts))
  const data = emptyJournal()
  for (const id of value.bookmarks) {
    reading(id)
    data.bookmarks.push(id)
  }
  for (const note of value.notes) {
    object(note)
    const { id, text } = note
    reading(id)
    valid(typeof text === 'string' && text.trim())
    data.notes.push({ id, text })
  }
  for (const attempt of value.attempts) {
    object(attempt)
    const { uid, id, checkIndex, correct, assisted, at } = attempt
    reading(id)
    valid(typeof uid === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(uid))
    valid(
      typeof checkIndex === 'number' &&
        Number.isInteger(checkIndex) &&
        checkIndex >= 0 &&
        checkIndex < checks.get(id)!,
    )
    valid(typeof correct === 'boolean' && typeof assisted === 'boolean')
    valid(typeof at === 'number' && Number.isSafeInteger(at) && at > 0 && at <= 8640000000000000)
    data.attempts.push({ uid, id, checkIndex, correct, assisted, at })
  }
  return mergeBackup(emptyJournal(), data)
}

// The first note per reading is the local original. Other versions remain visible
// and exportable. Identical attempts are counted once, even on repeated restores.
export function mergeBackup(current: JournalData, incoming: JournalData): JournalData {
  valid(
    incoming.version === current.version &&
      incoming.format === current.format &&
      incoming.collection === current.collection,
  )
  const notes = new Map<string, Note>()
  for (const item of [...current.notes, ...incoming.notes]) notes.set(item.id + '\n' + item.text, item)
  const attempts = new Map<string, Attempt>()
  for (const item of [...current.attempts, ...incoming.attempts]) {
    const prior = attempts.get(item.uid)
    if (prior) {
      valid(
        prior.id === item.id &&
          prior.checkIndex === item.checkIndex &&
          prior.correct === item.correct &&
          prior.assisted === item.assisted &&
          prior.at === item.at,
      )
    } else attempts.set(item.uid, item)
  }
  return {
    ...current,
    bookmarks: [...new Set([...current.bookmarks, ...incoming.bookmarks])],
    notes: [...notes.values()],
    attempts: [...attempts.values()].sort((a, b) => a.at - b.at),
  }
}

type Change = (data: JournalData) => JournalData

export function useJournal() {
  const [data, setData] = useState(emptyJournal)
  const [ready, setReady] = useState(false)
  const [warning, setWarning] = useState(false)
  const local = useRef(data)
  const loaded = useRef(false)
  const blocked = useRef(false)
  const pending = useRef<Change[]>([])
  const writes = useRef(Promise.resolve())

  function memoryOnly() {
    blocked.current = true
    setWarning(true)
  }

  // One atomic read-modify-write for each action, including a whole restore.
  // Keep working in memory if persistence fails and expose a backup warning.
  function persist(change: Change) {
    writes.current = writes.current.then(async () => {
      if (blocked.current) return
      try {
        let result: JournalData | undefined
        await update<JournalData>(KEY, (previous) => {
          result = change(previous === undefined ? emptyJournal() : parseBackup(previous))
          return result
        })
        pending.current.shift()
        if (!pending.current.length && result) {
          local.current = result
          setData(result)
        }
      } catch {
        memoryOnly()
      }
    })
  }

  function apply(change: Change) {
    const next = change(local.current)
    local.current = next
    setData(next)
    if (blocked.current) return
    pending.current.push(change)
    if (loaded.current) persist(change)
  }

  useEffect(() => {
    let disposed = false
    async function load() {
      try {
        const previous = await get<unknown>(KEY)
        if (disposed) return
        const stored = previous === undefined ? emptyJournal() : parseBackup(previous)
        local.current = pending.current.reduce((s, fn) => fn(s), stored)
        setData(local.current)
        pending.current.forEach(persist)
      } catch {
        if (!disposed) memoryOnly()
      }
      if (!disposed) {
        loaded.current = true
        setReady(true)
      }
    }
    void load()
    return () => {
      disposed = true
    }
  }, [])

  const has = (id: string) => data.bookmarks.includes(id)
  const note = (id: string) => data.notes.find((n) => n.id === id)?.text ?? ''
  function toggle(id: string) {
    reading(id)
    const add = !local.current.bookmarks.includes(id)
    apply((s) => ({
      ...s,
      bookmarks: add ? [...new Set([...s.bookmarks, id])] : s.bookmarks.filter((mark) => mark !== id),
    }))
  }
  function saveNote(id: string, text: string) {
    reading(id)
    const original = local.current.notes.find((n) => n.id === id)?.text
    apply((s) => {
      const rest = s.notes.filter((n) => n.id !== id || (n.text !== original && n.text !== text))
      return { ...s, notes: text.trim() ? [{ id, text }, ...rest] : rest }
    })
  }
  function record(id: string, checkIndex: number, correct: boolean, assisted: boolean) {
    reading(id)
    valid(Number.isInteger(checkIndex) && checkIndex >= 0 && checkIndex < checks.get(id)!)
    const uid =
      crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
    const attempt = { uid, id, checkIndex, correct, assisted, at: Date.now() }
    apply((s) => ({ ...s, attempts: [...s.attempts, attempt] }))
  }
  function completed(id: string) {
    return new Set(data.attempts.filter((a) => a.id === id && a.correct).map((a) => a.checkIndex)).size
  }
  return {
    ready,
    warning,
    data,
    has,
    note,
    toggle,
    saveNote,
    record,
    completed,
    merge: (incoming: JournalData) => {
      const checked = parseBackup(incoming)
      apply((s) => mergeBackup(s, checked))
    },
  }
}

export type Journal = ReturnType<typeof useJournal>

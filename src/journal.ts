import { useEffect, useRef, useState } from 'react'
import { createStore, get, update } from 'idb-keyval'
import { importEarlier, mergeLearning, parseLearning, type LearningEvent } from './learningEvents.ts'
import { frozen, v1Collection, prompts } from './legacy.ts'

const KEY = 'yazi-atlasi/journal/v1'
const ROLLBACK = KEY + '/rollback'
const journalStore = createStore('keyval-store', 'keyval')
const checks = new Map(Object.entries(frozen).map(([id, keys]) => [id, keys.length]))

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
  version: 1 | 2
  learning?: LearningEvent[]
  collection: string
  bookmarks: string[]
  notes: Note[]
  attempts: Attempt[]
}

export function emptyJournal(): JournalData {
  return {
    format: 'yazi-atlasi',
    version: 1,
    collection: v1Collection,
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
  valid(value.format === 'yazi-atlasi' && (value.version === 1 || value.version === 2) && value.collection === v1Collection)
  valid(value.version === 2 ? Array.isArray(value.learning) : value.learning === undefined)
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
  if (value.version === 2 && Array.isArray(value.learning)) {
    data.version = 2
    data.learning = value.learning.map(parseLearning)
  }
  return mergeBackup(emptyJournal(), data)
}

// The first note per reading is the local original. Other versions remain visible
// and exportable. Identical attempts are counted once, even on repeated restores.
export function mergeBackup(current: JournalData, incoming: JournalData): JournalData {
  valid(
    (incoming.version === 1 || incoming.version === 2) &&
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
    ...(current.version === 2 || incoming.version === 2 ? {
      version: 2 as const, learning: mergeLearning(current.learning ?? [], incoming.learning ?? []),
    } : {}),
    bookmarks: [...new Set([...current.bookmarks, ...incoming.bookmarks])],
    notes: [...notes.values()],
    attempts: [...attempts.values()].sort((a, b) => a.at - b.at),
  }
}

export function stageBackup(before: JournalData, incoming: unknown) {
  const checked = parseBackup(incoming)
  const after = mergeBackup(before, checked)
  const added = {
    marks: after.bookmarks.length - before.bookmarks.length,
    notes: after.notes.length - before.notes.length,
    attempts: after.attempts.length - before.attempts.length,
    ...(after.learning ? { learning: after.learning.length - (before.learning?.length ?? 0) } : {}),
  }
  return { before, after, added }
}

type Stage = ReturnType<typeof stageBackup>
export class StalePreview extends Error {}
const equal = (a: JournalData, b: JournalData) => JSON.stringify(a) === JSON.stringify(b)

// The two records live in the same transaction. Neither becomes visible
// until both readbacks match. A duplicate restore keeps the prior snapshot.
function commitImport(stage: Stage) {
  return journalStore(
    'readwrite',
    (store) =>
      new Promise<void>((resolve, reject) => {
        const tx = store.transaction
        let stale = false
        const abort = () => {
          try {
            tx.abort()
          } catch (error) {
            // An external cancellation can finish the transaction before
            // the next request. Its abort event still rejects this promise.
            if (!(error instanceof DOMException && error.name === 'InvalidStateError')) throw error
          }
        }
        tx.oncomplete = () => resolve()
        tx.onabort = () =>
          reject(stale ? new StalePreview() : (tx.error ?? new Error('Notebook import aborted')))
        const read = store.get(KEY)
        read.onsuccess = () => {
          try {
            const current = read.result === undefined ? emptyJournal() : parseBackup(read.result)
            if (!equal(current, stage.before)) {
              stale = true
              return abort()
            }
            if (equal(current, stage.after)) return
            store.put(current, ROLLBACK)
            store.put(stage.after, KEY)
            for (const [key, expected] of [
              [ROLLBACK, current],
              [KEY, stage.after],
            ] as const) {
              const saved = store.get(key)
              saved.onsuccess = () => {
                try {
                  valid(equal(parseBackup(saved.result), expected))
                } catch {
                  abort()
                }
              }
            }
          } catch {
            abort()
          }
        }
      }),
  )
}

type Change = (data: JournalData) => JournalData

export function useJournal() {
  const [data, setData] = useState(emptyJournal)
  const [ready, setReady] = useState(false)
  const [warning, setWarning] = useState(false)
  const [rollback, setRollback] = useState<JournalData>()
  const local = useRef(data)
  const loaded = useRef(false)
  const blocked = useRef(false)
  const [earlier] = useState(() => {
    try { return importEarlier((key) => localStorage.getItem(key)) }
    catch { return [] }
  })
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
        await update<JournalData>(
          KEY,
          (previous) => {
            result = change(previous === undefined ? emptyJournal() : parseBackup(previous))
            return result
          },
          journalStore,
        )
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
        const previous = await get<unknown>(KEY, journalStore)
        if (disposed) return
        const stored = previous === undefined ? emptyJournal() : parseBackup(previous)
        // This v1 → v2 change is guarded inside the write transaction as well.
        // An older tab starting concurrently cannot import the same rounds twice.
        if (stored.version === 1 && earlier.length) {
          pending.current.unshift((s) => s.version === 2 ? s : {
            ...s, version: 2, learning: mergeLearning([], earlier),
          })
        }
        local.current = pending.current.reduce((s, fn) => fn(s), stored)
        setData(local.current)
        pending.current.forEach(persist)
        void get<unknown>(ROLLBACK, journalStore)
          .then((snapshot) => {
            if (!disposed && snapshot !== undefined) setRollback(parseBackup(snapshot))
          })
          .catch(() => {
            /* A damaged snapshot cannot block the primary journal. */
          })
      } catch {
        if (!disposed) {
          if (earlier.length) {
            const recovered: JournalData = { ...emptyJournal(), version: 2, learning: mergeLearning([], earlier) }
            local.current = pending.current.reduce((s, fn) => fn(s), recovered)
            setData(local.current)
          }
          memoryOnly()
        }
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
    checkIndex = prompts.toStored(id, checkIndex)
    valid(Number.isInteger(checkIndex) && checkIndex >= 0 && checkIndex < checks.get(id)!)
    const uid =
      crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
    const attempt = { uid, id, checkIndex, correct, assisted, at: Date.now() }
    apply((s) => ({ ...s, attempts: [...s.attempts, attempt] }))
  }
  const activeAttempts = data.attempts.flatMap((a) => {
    const checkIndex = prompts.toCurrent(a.id, a.checkIndex)
    return checkIndex < 0 ? [] : [{ ...a, checkIndex }]
  })
  function learn(...events: LearningEvent[]) {
    if (!events.length) return
    const added = events.map(parseLearning)
    apply((s) => ({
      ...s,
      version: 2,
      learning: mergeLearning(s.learning ?? [], added),
    }))
  }
  function completed(id: string) {
    return new Set(activeAttempts.filter((a) => a.id === id && a.correct).map((a) => a.checkIndex)).size
  }
  function merge(stage: Stage) {
    const operation = writes.current.then(async () => {
      valid(loaded.current && !blocked.current)
      if (!equal(stage.before, local.current)) throw new StalePreview()
      await commitImport(stage)
      if (!equal(stage.before, stage.after)) setRollback(stage.before)
      // Edits made during the transaction are already queued for persistence.
      local.current = pending.current.reduce((s, fn) => fn(s), stage.after)
      setData(local.current)
    })
    writes.current = operation.catch(() => {})
    return operation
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
    activeAttempts,
    learn,
    rollback,
    merge,
  }
}

export type Journal = ReturnType<typeof useJournal>

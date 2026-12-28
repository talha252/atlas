import test from 'node:test'
import assert from 'node:assert/strict'
import { marked, models, parseLines, providerOf, readPage, strips } from '../src/apps/ocr.ts'

const gemini = 'AIza' + 'x'.repeat(35)
const line = { arabic: 'قورقما', latin: 'Korkma, sönmez', modern: 'Korkma, sönmez', doubtful: ['sönmez'] }

test('a key shows which company it belongs to', () => {
  assert.equal(providerOf('sk-ant-api03-' + 'x'.repeat(20)), 'claude')
  assert.equal(providerOf(gemini), 'gemini')
  for (const key of ['', 'hello', 'sk-proj-' + 'x'.repeat(40), 'sk-ant-', gemini + ' x']) assert.equal(providerOf(key), undefined, key)
})

test('uncertain words are marked without changing the line', () => {
  const words = marked({ ...line, latin: 'Devlet-i ‘aliyye,  ve devlet', doubtful: ['‘aliyye', 've  devlet'] })
  assert.equal(words.map((w) => w.text).join(''), 'Devlet-i ‘aliyye,  ve devlet')
  assert.deepEqual(words.filter((w) => w.doubtful).map((w) => w.text), ['‘aliyye,', 've', 'devlet'])
})

test('a reply is kept only where it has the expected shape', () => {
  assert.deepEqual(parseLines(JSON.stringify({ lines: [line, null, { latin: 5 }, { latin: ' ve ' }] })),
    [line, { arabic: '', latin: 've', modern: '', doubtful: [] }])
  for (const [text, problem] of [['', 'other'], ['null', 'other'], ['{"lines":{}}', 'other'], ['{"lines":[]}', 'empty']])
    assert.throws(() => parseLines(text), { problem }, text)
})

test('strips cover the whole page, overlap, and keep the detail of each part', () => {
  assert.deepEqual(strips(1000, 1000, 20), [{ top: 0, height: 1000 }])
  for (const [width, height, most] of [[1800, 2576, 20], [2576, 1700, 20], [2576, 700, 20], [1800, 2576, 2]]) {
    const all = strips(width, height, most)
    assert.ok(all.length > 1 && all.length <= most)
    assert.equal(all[0].top, 0)
    assert.ok(Math.abs(all.at(-1).top + all.at(-1).height - height) <= 1)
    all.slice(1).forEach((s, i) => assert.ok(all[i].top + all[i].height - s.top >= 80))
    if (most === 20) assert.ok(all.every((s) => s.height * width <= 1_200_000))
  }
})

test('Gemini gets the image and the key in the header, and its failures are told apart', async (t) => {
  const { signal } = new AbortController()
  const reply = (status, body) => t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify(body), { status }))
  const done = (finishReason, text) => ({ candidates: [{ finishReason, content: { parts: [{ text: 'hm', thought: true }, { text }] } }] })
  const sent = reply(200, done('STOP', JSON.stringify({ lines: [line] })))
  assert.deepEqual(await readPage(gemini, 'fast', 'data:image/jpeg;base64,QUJD', signal), [line])
  const [url, { headers, body }] = sent.mock.calls[0].arguments
  assert.ok(url.endsWith(`/${models.gemini.fast}:generateContent`) && !url.includes(gemini))
  assert.equal(headers['x-goog-api-key'], gemini)
  assert.equal(JSON.parse(body).contents[0].parts[0].inlineData.data, 'QUJD')
  for (const [status, answer, problem] of [
    [400, { error: { message: 'API key not valid. Please pass a valid API key.' } }, 'key'],
    [429, { error: { message: 'Quota exceeded' } }, 'limit'],
    [404, { error: { message: 'model not found' } }, 'other'],
    [200, done('MAX_TOKENS', '{"li'), 'long'],
    [200, done('RECITATION', ''), 'refused'],
    [200, { promptFeedback: { blockReason: 'OTHER' } }, 'refused'],
  ]) {
    reply(status, answer)
    await assert.rejects(readPage(gemini, 'careful', 'data:,', signal), { problem }, problem)
  }
  t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('Failed to fetch') })
  await assert.rejects(readPage(gemini, 'careful', 'data:,', signal), { problem: 'offline' })
})

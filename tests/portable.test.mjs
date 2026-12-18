import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { checkPortable } from '../tools/check-portable.mjs'

const digest = (text) => createHash('sha256').update(text).digest('hex')
const inventory = {
  'plates/test.webp': digest('a'),
  'icon.svg': digest('b'),
  'licenses/test.txt': digest('doc'),
}
const first = '"/plates/test.webp":"data:image/webp;base64,YQ=="'
const second = '"/icon.svg":"data:image/svg+xml;base64,Yg=="'
const complete = '{' + first + ',' + second + '}'

test('the portable checker accepts exactly the intended image files and ignores font resources', () => {
  assert.equal(checkPortable('url(data:font/woff2;base64,QQ==)' + complete, inventory), 2)
})

test('missing, duplicate, renamed, swapped and extra inline images fail closed', () => {
  for (const bad of [
    first,
    complete + first,
    complete.replace('test.webp', 'other.webp'),
    complete.replace('YQ==', 'Yg=='),
    complete.replace('webp;base64', 'svg+xml;base64'),
    complete + '<img src="data:image/png;base64,Yg==">',
    complete + 'url(DATA:IMAGE/webp;base64,YQ==)',
    complete.replace('YQ==', 'YQ!!'),
    complete.replace('YQ==', 'YR=='),
  ]) {
    assert.throws(() => checkPortable(bad, inventory))
  }
})

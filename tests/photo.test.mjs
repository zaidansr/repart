import test from 'node:test'
import assert from 'node:assert/strict'
import { photo, Problem } from '../server/validate.mjs'

function segment(marker, payload) {
  const len = payload.length + 2
  return Buffer.concat([Buffer.from([0xff, marker, (len >> 8) & 0xff, len & 0xff]), payload])
}

function makeJpeg({
  width = 160,
  height = 120,
  extra = [],
  sof = 0xc0,
  trailing = Buffer.alloc(0),
} = {}) {
  const jfif = segment(0xe0, Buffer.from([0x4a, 0x46, 0x49, 0x46, 0x00, 1, 1, 0, 0, 1, 0, 1, 0, 0]))
  const sofPayload = Buffer.from([
    8,
    (height >> 8) & 0xff,
    height & 0xff,
    (width >> 8) & 0xff,
    width & 0xff,
    1,
    1,
    0x11,
    0,
  ])
  const sos = segment(0xda, Buffer.from([1, 1, 0, 0, 63, 0]))
  const scan = Buffer.from([0x12, 0x34, 0xff, 0x00, 0x56])
  return Buffer.concat([
    Buffer.from([0xff, 0xd8]),
    jfif,
    ...extra,
    segment(sof, sofPayload),
    sos,
    scan,
    Buffer.from([0xff, 0xd9]),
    trailing,
  ])
}

function markersOf(buf) {
  const bytes = new Uint8Array(buf)
  const out = []
  let i = 2
  while (i < bytes.length - 2) {
    const m = bytes[i + 1]
    const n = bytes[i + 2] * 256 + bytes[i + 3]
    out.push(m)
    if (m === 0xda) break
    i += n + 2
  }
  return out
}

test('photo strips ICC_PROFILE (APP2), EXIF (APP1), COM and oversized APP0 thumbnails', () => {
  const icc = segment(0xe2, Buffer.from('ICC_PROFILE\0\x01\x01mock-profile'))
  const exif = segment(0xe1, Buffer.from('Exif\0\0secret-gps'))
  const com = segment(0xfe, Buffer.from('camera comment'))
  const thumbApp0 = segment(0xe0, Buffer.alloc(32, 1))
  const jpg = makeJpeg({ extra: [icc, exif, com, thumbApp0] })

  const cleaned = photo(jpg.toString('base64'))
  assert.ok(cleaned instanceof ArrayBuffer)
  const markers = markersOf(cleaned)
  assert.deepEqual(markers, [0xe0, 0xc0, 0xda])
  assert.equal(Buffer.from(cleaned).includes('secret-gps'), false)
  assert.equal(Buffer.from(cleaned).includes('ICC_PROFILE'), false)
})

test('photo enforces size, dimension, baseline and trailing-data checks', () => {
  assert.throws(
    () => photo('a'.repeat(340001)),
    (err) => err instanceof Problem && err.status === 413,
  )
  assert.throws(
    () => photo(makeJpeg({ width: 1281, height: 100 }).toString('base64')),
    (err) => err instanceof Problem && err.status === 400,
  )
  assert.throws(
    () => photo(makeJpeg({ sof: 0xc2 }).toString('base64')),
    (err) => err instanceof Problem && err.status === 400,
  )
  assert.throws(
    () => photo(makeJpeg({ trailing: Buffer.from('junk') }).toString('base64')),
    (err) => err instanceof Problem && err.status === 400,
  )
})

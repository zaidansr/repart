import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import sharp from 'sharp'
import { projects } from '../src/catalog.ts'

test('project photos have a verified file and credits or an intentional invitation', async () => {
  const credits = JSON.parse(await readFile('src/credits.json', 'utf8'))
  const licences = await readFile('public/photo-licenses.txt', 'utf8')
  const seen = new Map()
  for (const { id, title } of projects) {
    const path = 'public/images/' + id + '.webp'
    if (!credits[id]) {
      await assert.rejects(readFile(path), { code: 'ENOENT' }, 'Unreviewed photo for ' + id)
      assert.ok(!licences.includes('(' + id + ') — '), id + ' still appears in the credits')
      continue
    }
    const photo = await readFile(path)
    const proof = JSON.parse(await readFile(path + '.json', 'utf8'))
    const hash = createHash('sha256').update(photo).digest('hex')
    assert.equal(hash, proof.webpSha256, id + ' has changed since review')
    assert.ok(!seen.has(hash), id + ' reuses the photo for ' + seen.get(hash))
    seen.set(hash, id)
    const image = sharp(photo)
    assert.equal((await image.metadata()).format, 'webp', id)
    await image.resize(64).raw().toBuffer()
    const credit = credits[id]
    assert.ok(credit?.alt && credit.alt !== title, id + ' needs a description')
    for (const key of ['author', 'source', 'license', 'link']) {
      assert.ok(credit[key], id + ' is missing ' + key)
      assert.equal(credit[key], proof[key], id + ' has mismatched ' + key)
    }
    for (const url of [credit.source, credit.link]) {
      assert.equal(new URL(url).protocol, 'https:', id)
      assert.ok(licences.includes(url), id + ' is missing from the public credits')
    }
    if (credit.license === 'MIT License') {
      const notice = licences.replaceAll('\r','').split(id + ' — ' + credit.source + '\n\n')[1]
      assert.match(notice?.slice(0, 600) ?? '', /Permission is hereby granted/i, id)
    }
  }
  assert.ok(seen.size >= 48, 'Reviewed photos were dropped')
})

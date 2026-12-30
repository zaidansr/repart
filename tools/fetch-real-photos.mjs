// Restore a reviewed project photo by ID. Never select a replacement from search results.
// For older photos without an original checksum, restore the tracked WebP from git.
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'
import { projects } from '../src/catalog.ts'

const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const ids = process.argv.slice(2)
if (!ids.length) throw new Error('Pass one or more project IDs to restore their reviewed photos.')

for (const id of ids) {
  if (!projects.some((p) => p.id === id)) throw new Error('Unknown project: ' + id)
  const path = 'public/images/' + id + '.webp'
  const { origin, originalSha256, webpSha256 } = JSON.parse(await readFile(path + '.json', 'utf8'))
  if (!originalSha256 || !origin?.startsWith('https://')) {
    throw new Error('Restore ' + path + ' from git. No verified original is available.')
  }
  const response = await fetch(origin, { signal: AbortSignal.timeout(30000) })
  if (!response.ok) throw new Error(id + ' returned HTTP ' + response.status)
  const bytes = Buffer.from(await response.arrayBuffer())
  const webp = await sharp(bytes)
    .rotate()
    .resize({ width: 1100, height: 1200, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 85 })
    .toBuffer()

  // Some CDNs recompress the original. Only write a byte-identical reviewed WebP.
  if (hash(webp) !== webpSha256) {
    const reason = hash(bytes) === originalSha256 ? 'The encoder changed' : 'The source changed'
    throw new Error(reason + ' for ' + id + '. Inspect it manually or restore from git.')
  }
  await writeFile(path, webp)
  console.log('Restored ' + id)
}

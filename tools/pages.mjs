// Publish only built resources, never local keys, prompts, or a copy of the repository.
import { cp, mkdir, readdir, readFile, writeFile, unlink } from 'node:fs/promises'
const index = await readFile('dist/index.html', 'utf8')
if (!index.includes('/assets/')) throw new Error('Build the site first')
await mkdir('docs', { recursive: true })
for (const path of ['assets', 'images', 'icon.svg', 'appearance.js', 'photo-licenses.txt', 'Unicode-LICENSE.txt']) {
  await cp('dist/' + path, 'docs/' + path, {
    recursive: true,
    filter: (source) => !source.endsWith('.json'),
  })
}
await writeFile('docs/.nojekyll', '')
await writeFile('docs/CNAME', 'findhardware.xyz\n')
await writeFile('docs/index.html', index)
await writeFile('docs/404.html', index)
for (const file of await readdir('docs/assets')) {
  if (
    /^(?:index|web|Mascot3D|Planner)-[\w-]+\.(?:js|css)$/.test(file) &&
    !index.includes('/' + file) &&
    !(await readdir('dist/assets')).includes(file)
  )
    await unlink('docs/assets/' + file)
}
for (const font of ['manrope', 'dm-sans']) {
  const license = await readFile('node_modules/@fontsource-variable/' + font + '/LICENSE', 'utf8')
  await writeFile('docs/' + font + '-LICENSE.txt', license.replace(/[ \t]+$/gm, ''))
}

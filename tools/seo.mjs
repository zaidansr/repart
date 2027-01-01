// Write a crawlable HTML page for every public route, plus robots.txt, sitemap.xml
// and llms.txt. Search engines and AI crawlers that don't run JavaScript get the
// same project data people see in the app, with a 200 status instead of the
// single-page app's 404 fallback. Run after `vite build`.
import { build } from 'vite'
import { existsSync } from 'node:fs'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { pathToFileURL } from 'node:url'
import sharp from 'sharp'

const site = 'https://findhardware.xyz'
const brand = 'FindHardware'
const today = new Date().toISOString().slice(0, 10)

await build({
  configFile: false,
  logLevel: 'warn',
  build: {
    ssr: 'tools/seo-entry.ts',
    outDir: 'dist-seo',
    emptyOutDir: true,
    rollupOptions: { output: { entryFileNames: 'seo-entry.mjs' } },
  },
})
const data = await import(pathToFileURL('dist-seo/seo-entry.mjs').href + '?t=' + Date.now())
const { projects, devices, groups, projectInstructions, FAQ, ROOMS, STAGES, TUTORIALS, credits } = data

const shell = await readFile('dist/index.html', 'utf8')
if (!shell.includes('/assets/') || shell.includes('seo-static'))
  throw new Error('Run `vite build` first so dist/index.html is the untouched app shell.')

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const abs = (path) => site + path
const clip = (s, n) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n - 1)) + '…')
const ld = (value) =>
  `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...value }).replace(/</g, '\\u003c')}</script>`

// Prices: the worldwide view in US dollars, the same figures the app shows there.
const budget = data.createBudget(null, data.rates.rates)
const usd = (n) => 'US$' + (Math.round(n * 100) / 100).toFixed(n >= 100 ? 0 : 2).replace(/\.00$/, '')
const costOf = (p) => budget.estimate({ id: p.id, template: p.id, items: p.items, links: {} }).cost
const pieces = (p) => p.items.reduce((n, i) => n + i.qty, 0)
const salvageFor = (p) => {
  const keys = new Set(p.items.map((i) => data.recoveryKey(i.key, p.id)))
  return devices.filter((d) => d.finds.some((f) => f[2].some((k) => keys.has(k))))
}
const projectsFrom = (d) => {
  const keys = d.finds.flatMap((f) => f[2])
  return projects.filter((p) => p.items.some((i) => keys.includes(data.recoveryKey(i.key, p.id))))
}
const photo = (id) => (credits[id] && existsSync('public/images/' + id + '.webp') ? credits[id] : null)
const { titles, mid, deviceName } = data
const device = (d) => deviceName(d.title)
const listed = (xs) => (xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs.at(-1))
const kinds = {
  Robotics: 'robotics',
  'Smart home': 'smart home',
  Audio: 'audio',
  Computing: 'computing',
  Tools: 'workbench tool',
  'Sensors & Lab': 'sensor and lab',
  'Wearables & LEDs': 'wearable and LED',
}
const article = (s) => (/^(?:[aeio]|u(?![sv])|LED|RFID|IR\b|HDMI)/i.test(s) ? 'an' : 'a')

const breadcrumb = (trail) =>
  ld({
    '@type': 'BreadcrumbList',
    itemListElement: trail.map(([name, path], i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name,
      item: abs(path),
    })),
  })
const crumbs = (trail) =>
  `<nav aria-label="Breadcrumb" class="seo-crumbs">${trail
    .map(([name, path], i) => (i < trail.length - 1 ? `<a href="${path}">${esc(name)}</a> › ` : esc(name)))
    .join('')}</nav>`

const organization = {
  '@type': 'Organization',
  '@id': site + '/#organization',
  name: brand,
  url: site + '/',
  logo: site + '/icon-512.png',
  description:
    'Free electronics project planner and hardware exchange that helps students and hobbyists build on a budget and keep electronics out of landfill.',
}

const pages = []
function page({ path, title, description, image, imageAlt, body, schema = [], type = 'website' }) {
  const img = image || site + '/images/arm.webp'
  const head = [
    `<link rel="canonical" href="${abs(path)}" />`,
    `<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1" />`,
    `<meta property="og:url" content="${abs(path)}" />`,
    `<meta property="og:site_name" content="${brand}" />`,
    `<meta property="og:image:alt" content="${esc(imageAlt || 'Example electronics build')}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(description)}" />`,
    `<meta name="twitter:image" content="${esc(img)}" />`,
    `<link rel="apple-touch-icon" href="/icon-512.png" />`,
    // Hide the static copy only once the app script can replace it; see appearance.js.
    `<style>.js .seo-static{display:none}.seo-static img{display:block;width:100%;max-width:640px;height:auto;border-radius:12px}.seo-static figure{margin:20px 0}.seo-static figcaption{font-size:.85rem;margin-top:6px}</style>`,
    ...schema,
  ].join('\n    ')
  // Function replacers: page text may contain "$" sequences that replace() would expand.
  const html = shell
    .replace(/<title>[^<]*<\/title>/, () => `<title>${esc(title)}</title>`)
    .replace(/(<meta\s+name="description"\s+content=")[^"]*(")/, (_, a, b) => a + esc(description) + b)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, (_, a, b) => a + esc(title) + b)
    .replace(/(<meta\s+property="og:description"\s+content=")[^"]*(")/, (_, a, b) => a + esc(description) + b)
    .replace(/(<meta property="og:image" content=")[^"]*(")/, (_, a, b) => a + esc(img) + b)
    .replace(/(<meta property="og:type" content=")[^"]*(" \/>)/, (_, a, b) => a + type + b + '\n    ' + head)
    .replace('<div id="root"></div>', () => `<div id="root"><div class="seo-static wrap page">${body}</div></div>`)
  if (!html.includes('rel="canonical"') || !html.includes('seo-static')) throw new Error('Shell changed: ' + path)
  pages.push({ path, html })
}

// Home
const byGroup = groups
  .filter((g) => g !== 'All projects')
  .map((g) => [g, projects.filter((p) => p.category === g)])
  .filter(([, list]) => list.length)
const cheapest = [...projects].sort((a, b) => costOf(a) - costOf(b))
page({
  path: '/',
  title: titles.home,
  description:
    'Plan 60 electronics projects on a student budget. See part costs in your currency, salvage parts from old devices and get free spare hardware from local makers.',
  body: `<h1>What do you want to build?</h1>
<p>FindHardware is a free planner for students and hobbyists who want to build electronics projects on a tight budget. Choose from ${projects.length} project guides, see what each build costs in your currency, reuse parts from old devices and pick up spare hardware from local makers instead of buying new.</p>
<h2>Cheapest electronics projects to start with</h2>
<ol>${cheapest
    .slice(0, 5)
    .map((p) => `<li><a href="/plan/${p.id}">${esc(p.title)}</a>: about ${usd(costOf(p))} in new parts (${p.level.toLowerCase()})</li>`)
    .join('')}</ol>
${byGroup
  .map(
    ([g, list]) => `<h2>${esc(g)} projects</h2>
<ul>${list
      .map(
        (p) =>
          `<li><a href="/plan/${p.id}">${esc(p.title)}</a>: ${esc(p.desc)} ${p.level}, ${p.items.length} part types, about ${usd(costOf(p))} in new parts.</li>`,
      )
      .join('')}</ul>`,
  )
  .join('\n')}
<h2>Reuse parts from old electronics</h2>
<p>Old printers, PCs, toys and phones often contain motors, fans, screens and switches you can reuse. Each <a href="/guides">salvage guide</a> lists what to look for and which projects use it.</p>
<ul>${devices.map((d) => `<li><a href="/guides/${d.id}">${esc(d.title)}</a></li>`).join('')}</ul>
<h2>Give or get spare hardware</h2>
<p>People and organisations can list spare hardware on the <a href="/exchange">community exchange</a>, and makers can post a wishlist of missing parts. Ask questions in the <a href="/chat">live maker chat</a>.</p>
<p><a href="/help">How FindHardware works</a></p>`,
  schema: [
    ld(organization),
    ld({
      '@type': 'WebSite',
      '@id': site + '/#website',
      name: brand,
      url: site + '/',
      inLanguage: 'en',
      publisher: { '@id': site + '/#organization' },
    }),
    ld({
      '@type': 'ItemList',
      name: 'Electronics projects',
      numberOfItems: projects.length,
      itemListElement: projects.map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: abs('/plan/' + p.id),
        name: p.title,
      })),
    }),
  ],
})

// Projects
const sizes = {}
for (const p of projects)
  if (photo(p.id)) sizes[p.id] = await sharp('public/images/' + p.id + '.webp').metadata()
for (const p of projects) {
  const steps = projectInstructions[p.id]
  const cost = costOf(p)
  const credit = photo(p.id)
  const reuse = salvageFor(p)
  const image = credit ? site + '/images/' + p.id + '.webp' : undefined
  const answer = `The ${mid(p.title)} is ${article(p.level)} ${p.level.toLowerCase()} ${kinds[p.category] || mid(p.category)} electronics project. It uses ${p.items.length} types of part (${pieces(p)} pieces in total) and costs about ${usd(cost)} in new parts, before tools, shipping and taxes.${reuse.length ? ` You can cut that by salvaging parts from old devices such as ${listed(reuse.slice(0, 3).map((d) => article(device(d)) + ' ' + device(d)))}.` : ''}`
  const trail = [
    ['Projects', '/'],
    [p.title, '/plan/' + p.id],
  ]
  page({
    path: '/plan/' + p.id,
    type: 'article',
    title: titles.project(p.title),
    description: clip(`${p.desc} ${p.level} build, about ${usd(cost)} in parts. Full parts list, tools, step-by-step instructions and safety notes.`, 155),
    image,
    imageAlt: credit?.alt,
    body: `${crumbs(trail)}
<h1>${esc(p.title)}</h1>
<p>${esc(p.desc)}</p>
<p><strong>Quick answer:</strong> ${esc(answer)}</p>
${credit ? `<figure><img src="/images/${p.id}.webp" alt="${esc(credit.alt)}" width="${sizes[p.id].width}" height="${sizes[p.id].height}" loading="lazy" /><figcaption>Example build. Photo by ${esc(credit.author)} (<a href="${esc(credit.source)}" rel="noopener">source</a>), ${esc(credit.license)}. Parts may differ from this plan.</figcaption></figure>` : ''}
<dl><dt>Difficulty</dt><dd>${esc(p.level)}</dd><dt>Category</dt><dd>${esc(p.category)}</dd><dt>Parts</dt><dd>${p.items.length} types, ${pieces(p)} pieces</dd><dt>Estimated cost</dt><dd>${usd(cost)} in new parts (worldwide estimate)</dd></dl>
<h2>Parts list</h2>
<ul>${p.items.map((i) => `<li>${i.qty} × ${esc(i.name)}: ${esc(i.spec)}</li>`).join('')}</ul>
${
  steps
    ? `<h2>What you need</h2><ul>${steps.whatYouNeed.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
<h2>Tools</h2><ul>${steps.tools.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
<h2>How to build ${article(p.title)} ${esc(mid(p.title))}</h2><ol>${steps.howToBuild.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
<h2>Safety precautions</h2><ul>${steps.safetyPrecautions.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`
    : ''
}
${reuse.length ? `<h2>Where can you salvage parts for this project?</h2><ul>${reuse.map((d) => `<li><a href="/guides/${d.id}">${esc(d.title)} salvage guide</a></li>`).join('')}</ul>` : ''}
<p>Stuck on a step? Ask in the <a href="/chat/general">live maker chat</a>. Have spare parts? <a href="/give">Give them to a local maker</a>.</p>`,
    schema: [
      breadcrumb(trail),
      ld({
        '@type': 'HowTo',
        name: `How to build ${article(p.title)} ${mid(p.title)}`,
        description: p.desc,
        url: abs('/plan/' + p.id),
        ...(image ? { image } : {}),
        estimatedCost: { '@type': 'MonetaryAmount', currency: 'USD', value: Number(cost.toFixed(2)) },
        ...(steps
          ? {
              supply: steps.whatYouNeed.map((name) => ({ '@type': 'HowToSupply', name })),
              tool: steps.tools.map((name) => ({ '@type': 'HowToTool', name })),
              step: steps.howToBuild.map((text, i) => ({
                '@type': 'HowToStep',
                position: i + 1,
                name: clip(text, 80),
                text,
              })),
            }
          : {}),
        publisher: { '@id': site + '/#organization' },
      }),
    ],
  })
}

// Salvage guides
page({
  path: '/guides',
  title: titles.guides,
  description: `What to salvage from ${devices.length} common old devices, from printers and PCs to toys and phones, and which electronics projects can reuse each part.`,
  body: `${crumbs([
    ['Projects', '/'],
    ['Salvage guides', '/guides'],
  ])}
<h1>Salvage guide</h1>
<p>Before you buy a part, check whether an old device already has it. These guides list the parts worth keeping from common household electronics and which projects use them.</p>
<ul>${devices.map((d) => `<li><a href="/guides/${d.id}">${esc(d.title)}</a>: ${esc(d.note)}</li>`).join('')}</ul>`,
  schema: [
    breadcrumb([
      ['Projects', '/'],
      ['Salvage guides', '/guides'],
    ]),
  ],
})
for (const d of devices) {
  const used = projectsFrom(d)
  const image = existsSync('public/images/' + d.id + '.webp') ? site + '/images/' + d.id + '.webp' : undefined
  const trail = [
    ['Projects', '/'],
    ['Salvage guides', '/guides'],
    [d.title, '/guides/' + d.id],
  ]
  page({
    path: '/guides/' + d.id,
    type: 'article',
    title: titles.guide(d.title),
    description: clip(`Parts worth keeping from an old ${device(d)}: ${d.finds.map((f) => mid(f[0])).join(', ')}. ${d.note}`, 155),
    image,
    imageAlt: d.title,
    body: `${crumbs(trail)}
<h1>${esc(d.title)} salvage guide</h1>
<p><strong>Quick answer:</strong> From an old ${esc(device(d))} you can usually reuse the ${esc(listed(d.finds.map((f) => mid(f[0]))))}. ${esc(d.note)}</p>
<h2>What can you salvage from an old ${esc(device(d))}?</h2>
<ul>${d.finds.map(([name, note]) => `<li><strong>${esc(name)}:</strong> ${esc(note)}</li>`).join('')}</ul>
${used.length ? `<h2>Projects that can use these parts</h2><ul>${used.map((p) => `<li><a href="/plan/${p.id}">${esc(p.title)}</a></li>`).join('')}</ul>` : ''}
${d.reference ? `<p>Further reading: <a href="${esc(d.reference[1])}" rel="noopener">${esc(d.reference[0])}</a></p>` : ''}
<p>If the device still works, consider <a href="/give">giving it away whole</a>. Unplug it, discharge capacitors and remove batteries before opening it.</p>`,
    schema: [breadcrumb(trail)],
  })
}

// Tutorials
page({
  path: '/tutorials',
  title: titles.tutorials,
  description: `${TUTORIALS.length} hand-picked free tutorials in six stages: electronics and power, microcontrollers, motors and sensors, CAD, soldering and PCBs, and autonomy.`,
  body: `${crumbs([
    ['Projects', '/'],
    ['Tutorials', '/tutorials'],
  ])}
<h1>Robotics and hardware tutorials</h1>
<p>A free learning path from your first circuit to autonomous robots. Each stage links to videos, guides and documentation from established sources.</p>
${STAGES.map(
  (s) => `<h2>${esc(s.label)}</h2><ul>${TUTORIALS.filter((t) => t.stage === s.id)
    .map(
      (t) =>
        `<li><a href="${esc(t.url)}" rel="noopener">${esc(t.title)}</a> (${esc(t.source)}, ${esc(t.level)}): ${esc(t.summary)}${t.project ? ` Try it with the <a href="/plan/${t.project[0]}">${esc(t.project[1])}</a>.` : ''}</li>`,
    )
    .join('')}</ul>`,
).join('\n')}`,
  schema: [
    breadcrumb([
      ['Projects', '/'],
      ['Tutorials', '/tutorials'],
    ]),
  ],
})

// Help and FAQ
page({
  path: '/help',
  title: titles.help,
  description:
    'How to plan an electronics project on a budget, estimate part costs in your currency, salvage parts, give away spare hardware and arrange a safe pickup.',
  body: `<h1>How FindHardware works</h1>
${FAQ.map(
  (f) =>
    `<h2>${esc(f.q)}</h2>${f.a.map((t) => `<p>${esc(t)}</p>`).join('')}${f.links ? `<p>${f.links.map(([l, h]) => `<a href="${esc(h)}">${esc(l)}</a>`).join(' · ')}</p>` : ''}`,
).join('\n')}`,
  schema: [
    ld({
      '@type': 'FAQPage',
      mainEntity: FAQ.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a.join(' ') },
      })),
    }),
  ],
})

// Other public sections
page({
  path: '/chat',
  title: titles.chat,
  description:
    'Ask other makers about wiring, code, salvaged parts and 3D printing in real time. Chat as a guest or sign in for a verified @handle. Free and moderated.',
  body: `<h1>Live maker chat</h1>
<p>Get quick help with wiring, code and salvaged parts from people building right now. The chat is free, runs in your browser and needs no account.</p>
<h2>Chat rooms</h2>
<ul>${ROOMS.map((r) => `<li><strong>${esc(r.name)}:</strong> ${esc(r.blurb)}</li>`).join('')}</ul>
<p>Phone numbers, emails, addresses and links are blocked, so arrange pickups through <a href="/exchange">Exchange</a> messages. Messages are kept for 7 days, and anyone can report one.</p>`,
})
page({
  path: '/exchange',
  title: titles.exchange,
  description:
    'Give away spare electronics and parts to local students and makers, or post a wishlist of the parts your build is missing. Free pickups, no payments.',
  body: `<h1>Community exchange</h1>
<p>The exchange keeps working hardware and spare parts in use. Donors list items with a general pickup area, and makers post wishlists of the parts their builds are missing. Everything is free. Never send payment for an offer.</p>
<h2>How does the exchange work?</h2>
<ol><li>Post a free offer or a wishlist with your country and a general pickup area.</li><li>Reply through FindHardware messages. Contact details are blocked from public posts.</li><li>Reserve an offer, meet at a supervised public place and close the listing after pickup.</li></ol>
<p>Posts are public for up to 30 days. <a href="/give">Give hardware</a> or <a href="/build">plan a project from your parts</a>.</p>`,
})
page({
  path: '/build',
  title: titles.build,
  description:
    'Tick the electronics parts you own and see which of 60 projects you can build, what is missing and what the rest will cost in your currency.',
  body: `<h1>Plan a project from your parts</h1>
<p>Tell FindHardware which parts you already own, such as an Arduino, servos or an old phone charger, and it ranks the ${projects.length} projects by how much of each you can build today and what the missing parts cost.</p>
<p>Start with a project: ${cheapest
    .slice(0, 6)
    .map((p) => `<a href="/plan/${p.id}">${esc(p.title)}</a>`)
    .join(', ')}.</p>`,
})
for (const [path, , description] of [
  ['privacy', 'Privacy notice', 'What FindHardware stores on your device and on its servers, what is public, and how long it is kept.'],
  ['terms', 'Terms and community rules', 'The rules for posting, messaging, chatting and meeting up to exchange hardware on FindHardware.'],
]) {
  const markup = data.renderToStaticMarkup(data.createElement(data.Trust, { page: path, user: null }))
  page({ path: '/' + path, title: titles[path], description, body: markup })
}

// Write pages
for (const { path, html } of pages) {
  const file = path === '/' ? 'dist/index.html' : 'dist' + path + '.html'
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, html)
}
// Unknown and private routes still load the app through 404.html, but are never indexed.
await writeFile(
  'dist/404.html',
  shell.replace('<meta name="referrer"', '<meta name="robots" content="noindex" />\n    <meta name="referrer"'),
)

await writeFile(
  'dist/robots.txt',
  `# FindHardware welcomes search engines and AI assistants on public pages.
User-agent: *
Allow: /
Disallow: /inbox
Disallow: /account
Disallow: /edit/
Disallow: /delete
Disallow: /login
Disallow: /signup
Disallow: /saved

User-agent: GPTBot
User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: ClaudeBot
User-agent: Claude-SearchBot
User-agent: PerplexityBot
User-agent: Google-Extended
User-agent: Applebot-Extended
Allow: /
Disallow: /inbox
Disallow: /account

Sitemap: ${site}/sitemap.xml
`,
)
await writeFile(
  'dist/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(({ path }) => `  <url><loc>${abs(path)}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`,
)
await writeFile(
  'dist/llms.txt',
  `# ${brand}

> ${brand} is a free planner for students and hobbyists building electronics projects on a budget. It has ${projects.length} project guides with parts lists, tools, step-by-step instructions, safety notes and estimated costs in 152 currencies, salvage guides for reusing parts from old devices, and a community exchange where spare hardware is given away to local makers.

Prices on these pages are worldwide estimates in US dollars for new parts, before tools, shipping and taxes. In the app they adjust to the visitor's country.

## Projects
${projects.map((p) => `- [${p.title}](${abs('/plan/' + p.id)}): ${p.desc} ${p.level}, about ${usd(costOf(p))}.`).join('\n')}

## Salvage guides
${devices.map((d) => `- [${d.title}](${abs('/guides/' + d.id)}): ${d.note}`).join('\n')}

## Community
- [Live maker chat](${abs('/chat')}): real-time help with wiring, code, salvage and 3D printing.
- [Community exchange](${abs('/exchange')}): free spare hardware and parts wishlists.
- [Tutorials](${abs('/tutorials')}): a free learning path from basic circuits to ROS 2.

## About
- [How it works and FAQ](${abs('/help')})
- [Privacy notice](${abs('/privacy')})
- [Terms and community rules](${abs('/terms')})
`,
)
// Solid white with a margin: iOS paints transparent home-screen icons black.
await sharp('public/icon.svg', { density: 576 })
  .resize(416, 416)
  .extend({ top: 48, bottom: 48, left: 48, right: 48, background: '#ffffff' })
  .flatten({ background: '#ffffff' })
  .png()
  .toFile('dist/icon-512.png')
await rm('dist-seo', { recursive: true, force: true })
console.log(`SEO: ${pages.length} pages, sitemap, robots.txt, llms.txt and 404 fallback written.`)

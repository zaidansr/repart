// Data the static page builder reads. Only plain data modules are imported here,
// so the bundle runs under Node without a browser.
export { projects, devices, groups } from '../src/catalog'
export { projectInstructions } from '../src/instructions'
export { FAQ } from '../src/faq'
export { titles, mid, deviceName } from '../src/seoTitles'
export { ROOMS } from '../src/rooms'
export { STAGES, TUTORIALS } from '../src/tutorials-data'
export { createBudget } from '../shared/budget.mjs'
export { recoveryKey } from '../shared/match.mjs'
export { default as credits } from '../src/credits.json'
export { default as rates } from '../src/rates.json'
// Policy pages are rendered from the real components so their text never drifts.
export { Trust } from '../src/Trust'
export { createElement } from 'react'
export { renderToStaticMarkup } from 'react-dom/server'

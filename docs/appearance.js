// Apply the saved choice before first paint, even when the main bundle is still loading.
;(() => {
  let choice
  try {
    choice = localStorage.getItem('fh-theme')
  } catch {}
  function paint() {
    const dark = choice === 'dark'
    const theme = dark ? 'dark' : 'light'
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
    document.querySelector('meta[name=theme-color]').content = dark ? '#0b1420' : '#ffffff'
    window.dispatchEvent(new Event('fh-theme-applied'))
  }
  window.addEventListener('fh-theme', (e) => {
    choice = e.detail
    try {
      if (choice === 'system') localStorage.removeItem('fh-theme')
      else localStorage.setItem('fh-theme', choice)
    } catch {}
    paint()
  })
  window.addEventListener('storage', (e) => {
    if (e.key === 'fh-theme' || e.key === null) {
      choice = e.newValue
      paint()
    }
  })
  paint()
  // Static page copies for crawlers are hidden while the app starts. If the app
  // hasn't replaced them after a few seconds, show them so the page is never blank.
  document.documentElement.classList.add('js')
  setTimeout(() => {
    if (document.querySelector('.seo-static')) document.documentElement.classList.remove('js')
  }, 4000)
})()

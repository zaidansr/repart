// Apply the saved choice before first paint, even when the main bundle is still loading.
;(() => {
  let choice
  try {
    choice = localStorage.getItem('fh-theme')
  } catch {}
  const device = matchMedia('(prefers-color-scheme: dark)')
  function paint() {
    const dark = choice === 'dark' || (choice !== 'light' && device.matches)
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
  device.addEventListener('change', paint)
  paint()
})()

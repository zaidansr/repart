import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { Clipboard } from '@capacitor/clipboard'
import { Share } from '@capacitor/share'

export const isNative = Capacitor.isNativePlatform()
export const PUBLIC_URL = 'https://findhardware.xyz/'

export async function copyText(text: string): Promise<void> {
  if (isNative) {
    await Clipboard.write({ string: text })
  } else {
    await navigator.clipboard.writeText(text)
  }
}

export function canShare(): boolean {
  return isNative || typeof navigator.share === 'function'
}

export async function shareLink(title: string, url: string): Promise<void> {
  if (isNative) {
    await Share.share({ title, url })
  } else if (typeof navigator.share === 'function') {
    await navigator.share({ title, url })
  }
}

export function isShareCancelled(err: unknown): boolean {
  if (!(err instanceof Error)) return false
  return err.name === 'AbortError' || /cancel/i.test(err.message)
}

export async function openExternal(url: string): Promise<void> {
  if (isNative) {
    await Browser.open({ url })
  } else {
    window.open(url, '_blank', 'noopener,noreferrer')
  }
}

function isHomeRoute(): boolean {
  const p = location.pathname
  return !p || p === '/' || p === '/welcome'
}

let initialized = false

export function initNative(): void {
  if (!isNative || initialized) return
  initialized = true

  document.documentElement.classList.add('native')

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented) return
    const target = event.target
    if (!(target instanceof Element)) return
    const anchor = target.closest<HTMLAnchorElement>('a[href]')
    if (!anchor || anchor.hasAttribute('download')) return

    const rawHref = anchor.getAttribute('href')
    if (!rawHref || rawHref.startsWith('#')) return

    let parsed: URL
    try {
      parsed = new URL(anchor.href, location.href)
    } catch {
      return
    }

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return
    if (anchor.target === '_blank' || parsed.origin !== location.origin) {
      event.preventDefault()
      void Browser.open({ url: parsed.href })
    }
  })

  void App.addListener('backButton', ({ canGoBack }) => {
    const dialogs = document.querySelectorAll<HTMLDialogElement>('dialog[open]')
    if (dialogs.length > 0) {
      const top = dialogs[dialogs.length - 1]
      const cancelEvent = new Event('cancel', { cancelable: true })
      if (top.dispatchEvent(cancelEvent)) {
        top.close()
      }
      return
    }

    if (!isHomeRoute()) {
      if (canGoBack) {
        history.back()
      } else {
        history.pushState(null, '', '/')
        window.dispatchEvent(new PopStateEvent('popstate'))
      }
      return
    }

    void App.minimizeApp()
  })
}

import { useEffect, useRef, type ReactNode } from 'react'
import { ArrowLeft, Bookmark, Check, Copy, X, Share2 } from 'lucide-react'
import { useState } from 'react'
import { canShare, copyText, isShareCancelled, shareLink } from './native'
export function Modal({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    const old = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      d.close()
      document.body.style.overflow = old
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialog-body">
        <div className="between">
          <h2 id="dialog-title">{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Back({ to = '#/', text = 'All projects' }: { to?: string; text?: string }) {
  return (
    <a className="back" href={to}>
      <ArrowLeft size={17} />
      {text}
    </a>
  )
}
export function Save({ active, onClick, name }: { active: boolean; onClick: () => void; name: string }) {
  return (
    <button
      type="button"
      className={'icon bookmark' + (active ? ' active' : '')}
      aria-label={(active ? 'Unsave ' : 'Save ') + name}
      aria-pressed={active}
      onClick={onClick}
    >
      <Bookmark size={19} fill={active ? 'currentColor' : 'none'} />
    </button>
  )
}
export function CopyLink({ url }: { url: string }) {
  const [copied, set] = useState(false)
  const [error, fail] = useState('')
  return (
    <div className="shareLink">
      <div className="copy">
        <input aria-label="Share link" readOnly onFocus={(e) => e.target.select()} value={url} />
        <button
          type="button"
          className="primary"
          onClick={async () => {
            try {
              await copyText(url)
              set(true)
              setTimeout(() => set(false), 2200)
            } catch {
              document.querySelector<HTMLInputElement>('.copy input')?.select()
            }
          }}
        >
          {copied ? <Check /> : <Copy />}
          {copied ? 'Copied' : 'Copy link'}
        </button>
      </div>
      {canShare() && (
        <button
          className="text"
          onClick={async () => {
            try {
              await shareLink('FindHardware Singapore', url)
            } catch (e) {
              if (!isShareCancelled(e)) fail('Use Copy link to share this post.')
            }
          }}
        >
          <Share2 />
          Share via another app
        </button>
      )}
      {error && <small role="alert">{error}</small>}
    </div>
  )
}

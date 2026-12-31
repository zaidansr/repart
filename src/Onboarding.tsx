import { lazy, Suspense, useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Gift,
  KeyRound,
  Plus,
  Search,
  ShieldCheck,
  Wrench,
  X,
} from 'lucide-react'
import { go, img } from './model'
import { Modal } from './ui'
import { Mascot } from './Mascot'
import './onboarding.css'

const Mascot3D = lazy(() => import('./Mascot3D'))
const STORAGE_KEY = 'repart-onboard-dismissed'

type RoleId = 'build' | 'give' | 'salvage'

const greetings = {
  welcome: 'What would you like to do? You can start without an account.',
  build: 'Let’s find the parts for your first build!',
  give: 'A spare motor could give someone’s robot a lift!',
  salvage: 'I bet that old printer has a motor like mine!',
}

function readDismissed(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

function writeDismissed() {
  try {
    localStorage.setItem(STORAGE_KEY, '1')
  } catch {}
}

export default function Onboarding({ start }: { start: () => void }) {
  const [dismissed, setDismissed] = useState(readDismissed)
  const [open, setOpen] = useState(false)
  const [role, setRole] = useState<RoleId | null>(null)
  const [hovered, setHovered] = useState<RoleId | null>(null)
  const [focused, setFocused] = useState<RoleId | null>(null)
  const mood = role ?? hovered ?? focused ?? 'welcome'

  function chooseRole(value: RoleId | null) {
    setHovered(null)
    setFocused(null)
    setRole(value)
  }

  useEffect(() => {
    const onReopen = () => {
      chooseRole(null)
      setOpen(true)
    }
    window.addEventListener('repart-onboard', onReopen)
    return () => window.removeEventListener('repart-onboard', onReopen)
  }, [])

  function dismissStrip() {
    setDismissed(true)
    writeDismissed()
  }

  function closeModal() {
    setOpen(false)
    chooseRole(null)
    dismissStrip()
  }

  function navigate(path: string) {
    closeModal()
    go(path)
  }

  function startCustom() {
    closeModal()
    start()
  }

  const roles: {
    id: RoleId
    title: string
    desc: string
    photo: string
    alt: string
    Icon: typeof Wrench
  }[] = [
    {
      id: 'build',
      title: 'Build a project',
      desc: 'Set a budget and price the parts you still need.',
      photo: 'arm',
      alt: 'Robotic arm electronics project',
      Icon: Wrench,
    },
    {
      id: 'give',
      title: 'Give spare hardware',
      desc: 'Keep spare electronics in use with a local handoff.',
      photo: 'computer',
      alt: 'Desktop computer with reusable parts',
      Icon: Gift,
    },
    {
      id: 'salvage',
      title: 'Identify parts in a device',
      desc: 'See what motors, sensors and boards hide inside old gear.',
      photo: 'printer',
      alt: 'Printer hardware for part salvage',
      Icon: Search,
    },
  ]

  const details: Record<
    RoleId,
    {
      heading: string
      photo: string
      alt: string
      steps: string[]
      primaryLabel: string
      onPrimary: () => void
      secondaryLabel: string
      onSecondary: () => void
      linkLabel: string
      linkPath: string
    }
  > = {
    build: {
      heading: 'Plan your first build',
      photo: 'arm',
      alt: 'Robotic arm electronics project',
      steps: [
        'Pick a project or start your own parts list.',
        'Tick what you own to lower the estimate. Choose Find for reusable parts, free offers and shops.',
        'Share a wishlist of only the missing parts. Replies go to your Inbox.',
      ],
      primaryLabel: 'Open robotic arm plan',
      onPrimary: () => navigate('plan/arm'),
      secondaryLabel: 'Start custom project',
      onSecondary: startCustom,
      linkLabel: 'Browse the Exchange',
      linkPath: 'exchange',
    },
    give: {
      heading: 'Give spare hardware locally',
      photo: 'computer',
      alt: 'Desktop computer with reusable parts',
      steps: [
        'Add a photo, condition and general pickup area.',
        'Choose who can collect in your Inbox. Reserve the offer for that person.',
        'Meet in a supervised public place. Close the listing after pickup.',
      ],
      primaryLabel: 'Post spare hardware',
      onPrimary: () => navigate('give'),
      secondaryLabel: 'Browse the Exchange',
      onSecondary: () => navigate('exchange'),
      linkLabel: 'Open Inbox & Guest access',
      linkPath: 'inbox',
    },
    salvage: {
      heading: 'Find parts inside old gear',
      photo: 'printer',
      alt: 'Printer hardware for part salvage',
      steps: [
        'Look up an old printer, speaker, scanner or PC in the Salvage guide.',
        'Follow any listed part straight into projects that can reuse it.',
        'Offer leftovers on the Exchange. Leave hazardous or sealed equipment to professionals.',
      ],
      primaryLabel: 'Open Salvage guide',
      onPrimary: () => navigate('guides'),
      secondaryLabel: 'Try robotic arm plan',
      onSecondary: () => navigate('plan/arm'),
      linkLabel: 'Browse Exchange',
      linkPath: 'exchange',
    },
  }

  const active = role ? details[role] : null

  return (
    <>
      {!dismissed && (
        <section className="wrap onboard-wrap" aria-label="Welcome to FindHardware">
          <div className="onboard-strip">
            <p className="onboard-strip-copy">
              <Compass size={18} aria-hidden="true" />
              <span>
                <b>New to FindHardware?</b>{' '}
                <span className="onboard-note">
                  Learn to save on parts or give old hardware a second life.
                </span>
              </span>
            </p>
            <div className="onboard-strip-actions">
              <button
                type="button"
                className="primary"
                onClick={() => {
                  chooseRole(null)
                  setOpen(true)
                }}
              >
                Get started
              </button>
              <button
                type="button"
                className="icon"
                aria-label="Dismiss welcome strip"
                onClick={dismissStrip}
              >
                <X size={18} />
              </button>
            </div>
          </div>
        </section>
      )}

      {open && (
        <Modal title={active ? active.heading : 'Welcome to FindHardware'} close={closeModal}>
          <div className="onboard-dialog">
            {active && (
              <div className="onboard-step-bar">
                <button type="button" className="onboard-back" onClick={() => chooseRole(null)}>
                  <ArrowLeft size={16} aria-hidden="true" />
                  Back
                </button>
                <span className="onboard-step-tag">Step 2 of 2</span>
              </div>
            )}
            <div className={active ? 'onboard-guide onboard-guide-detail' : 'onboard-guide'}>
              <Suspense fallback={<Mascot size={156} />}>
                <Mascot3D
                  size={active ? 94 : 194}
                  mood={mood}
                  speech={greetings[mood]}
                  hint={active ? '' : undefined}
                />
              </Suspense>
              {active && (
                <div className="onboard-banner">
                  <img src={img(active.photo)} alt={active.alt} />
                </div>
              )}
            </div>
            {!active ? (
              <>
                <div className="onboard-roles">
                  {roles.map(({ id, title, desc, photo, alt, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      className="onboard-role"
                      onPointerEnter={(event) => {
                        if (event.pointerType !== 'touch') setHovered(id)
                      }}
                      onPointerLeave={() => setHovered(null)}
                      onFocus={() => setFocused(id)}
                      onBlur={() => setFocused(null)}
                      onClick={() => chooseRole(id)}
                    >
                      <img className="onboard-role-img" src={img(photo)} alt={alt} />
                      <span className="onboard-role-body">
                        <span className="onboard-role-title">
                          <Icon size={16} aria-hidden="true" />
                          {title}
                        </span>
                        <span className="onboard-role-desc">{desc}</span>
                      </span>
                      <ArrowRight size={17} className="onboard-role-arrow" aria-hidden="true" />
                    </button>
                  ))}
                </div>
                <div className="onboard-footer">
                  <button type="button" className="text" onClick={() => navigate('inbox')}>
                    <KeyRound size={15} aria-hidden="true" />
                    Inbox &amp; Guest key
                  </button>
                  <button type="button" className="onboard-skip" onClick={closeModal}>
                    Skip for now
                  </button>
                </div>
              </>
            ) : (
              <>
                <ol className="onboard-steps">
                  {active.steps.map((text, index) => (
                    <li key={index}>
                      <span className="onboard-step-num" aria-hidden="true">
                        {index + 1}
                      </span>
                      <span>{text}</span>
                    </li>
                  ))}
                </ol>

                <div className="onboard-privacy">
                  <ShieldCheck size={17} aria-hidden="true" />
                  <span>
                    Back up your private key in Inbox → Guest access to keep your posts and replies. Never
                    share it.
                  </span>
                </div>

                <div className="onboard-actions">
                  <button type="button" className="primary" onClick={active.onPrimary}>
                    {active.primaryLabel}
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                  <button type="button" className="outline" onClick={active.onSecondary}>
                    {role === 'build' && <Plus size={16} aria-hidden="true" />}
                    {active.secondaryLabel}
                  </button>
                </div>

                <div className="onboard-footer">
                  <button type="button" className="text" onClick={() => navigate(active.linkPath)}>
                    {active.linkLabel}
                    <ArrowRight size={15} aria-hidden="true" />
                  </button>
                  <button type="button" className="onboard-skip" onClick={closeModal}>
                    Close
                  </button>
                </div>
              </>
            )}
          </div>
        </Modal>
      )}
    </>
  )
}

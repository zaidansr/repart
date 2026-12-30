import { useEffect, useState, type FormEvent } from 'react'
import { ChevronUp, MessageSquare, Plus, Search, Send } from 'lucide-react'
import { api } from './api'
import { type User, go, labelOf, time } from './model'
import { Back, Modal } from './ui'
import './forum.css'

const CATEGORIES = [
  'Wiring & Power',
  'Code & Firmware',
  'Salvage & Parts',
  'CAD & 3D Printing',
  'Show & Tell',
] as const

type ForumReplyItem = {
  id: string
  author: string
  body: string
  created: number
  mine?: boolean
}

type ForumThread = {
  id: string
  author: string
  category: string
  title: string
  body: string
  created: number
  updated: number
  replies: number
  votes: number
  voted: boolean
  seedReplies?: ForumReplyItem[]
}

const H = 3600000
const D = 86400000
const NOW = Date.now()

const SEEDED_THREADS: ForumThread[] = [
  {
    id: 'seed-sg90-twitch',
    author: '@weijie_sp',
    category: 'Wiring & Power',
    title: '4x SG90 servos twitching and resetting my Arduino Uno whenever I move 2 at once',
    body: 'Building the desktop robotic arm for my poly mini-project. Single servo works fine on Uno 5V pin, but the moment I command 2 servos together the Uno reboots and the servos just jitter non-stop. Is my Uno fried or is it a power thing?',
    created: NOW - 5 * H,
    updated: NOW - 2 * H,
    replies: 3,
    votes: 14,
    voted: false,
    seedReplies: [
      {
        id: 'sr-1',
        author: '@ryan_teoh',
        body: 'Classic brownout — your Uno is totally fine. Each SG90 can pull 400–600 mA on startup stall, and the Uno 5V regulator/USB port chokes past ~500 mA.\n\nPower the servos from a separate 5V 2A adapter (or 4x AA NiMH pack), and just make sure you connect the external GND to the Arduino GND so the PWM signal has a common reference.',
        created: NOW - 4 * H,
      },
      {
        id: 'sr-2',
        author: '@aisha_makes',
        body: 'Seconding common ground! Also if you have a spare 470uF or 1000uF electrolytic cap lying around, put it across the servo 5V/GND rails — kills the twitching completely.',
        created: NOW - 3 * H,
      },
      {
        id: 'sr-3',
        author: '@weijie_sp',
        body: 'Used an old 5V 2.5A phone charger I cut up + shared GND with Uno and it works smoothly now!! Thanks guys',
        created: NOW - 2 * H,
      },
    ],
  },
  {
    id: 'seed-simlim-standoffs',
    author: '@marcus_ntu',
    category: 'Salvage & Parts',
    title: 'Where to buy cheap M3 brass standoffs & JST connectors in SG without waiting 1 week for Shopee?',
    body: 'Demo is this Friday and I realized I ran out of M3 15mm standoffs and 2-pin JST-XH plugs. Does Sim Lim Tower still have decent shops for small quantities or is it overpriced?',
    created: NOW - 19 * H,
    updated: NOW - 11 * H,
    replies: 3,
    votes: 19,
    voted: false,
    seedReplies: [
      {
        id: 'sr-4',
        author: '@chloe_tan',
        body: 'Sim Lim Tower B1 (Continental Electronics) and Level 3 (Koba / Sungei Road side) both sell M3 standoffs and JST housings individually! Bring cash or PayNow, usually $0.20–$0.50 a piece.',
        created: NOW - 17 * H,
      },
      {
        id: 'sr-5',
        author: '@haziq_builds',
        body: 'Also check if you have an old desktop PC case or motherboard tray — the brass motherboard standoffs are usually 6-32 or M3, saved me twice before deadlines.',
        created: NOW - 14 * H,
      },
      {
        id: 'sr-6',
        author: '@marcus_ntu',
        body: 'Dropped by Continental Electronics at SLT B1 just now, got everything I needed for under $6. Lifesaver.',
        created: NOW - 11 * H,
      },
    ],
  },
  {
    id: 'seed-esp32-dht22',
    author: '@priya_k',
    category: 'Code & Firmware',
    title: 'DHT22 keeps printing "Failed to read from DHT sensor" / NaN on ESP32 DevKit',
    body: 'Wired VCC to 3.3V, GND to GND, DATA to GPIO 34. Using the Adafruit DHT library in Arduino IDE. Checked wires twice and still getting NaN every loop.',
    created: NOW - 1 * D - 4 * H,
    updated: NOW - 1 * D,
    replies: 2,
    votes: 11,
    voted: false,
    seedReplies: [
      {
        id: 'sr-7',
        author: '@dev_lim',
        body: 'GPIO 34, 35, 36, 39 on ESP32 are input-only pins! The DHT22 protocol needs the ESP32 to pull the data line LOW first (output) to wake the sensor up, then switch to input to read.\n\nMove the data wire to GPIO 4 or GPIO 27 and add a 10k pull-up resistor between DATA and 3.3V (if your module is bare).',
        created: NOW - 1 * D - 2 * H,
      },
      {
        id: 'sr-8',
        author: '@priya_k',
        body: 'Switched to GPIO 4 and it started reading 29.4°C / 71% immediately. Had no idea GPIO 34 was input-only, thank you!',
        created: NOW - 1 * D,
      },
    ],
  },
  {
    id: 'seed-printer-salvage',
    author: '@darren_mech',
    category: 'Salvage & Parts',
    title: 'Teardown notes: what I actually got out of a dead Canon Pixma inkjet printer',
    body: 'A neighbour was throwing out a Canon MP287 so I took it apart for parts. Sharing what was actually usable in case anyone else is hunting printer scrap:\n- 2x brushed DC motors with optical encoder strips (NOT steppers!)\n- 1x super smooth 8mm steel carriage rod (great for linear rails)\n- 3x optical endstop sensors\n- ~30 tiny self-tapping screws and springs\n\nHeads up: older dot-matrix and laser printers have real steppers, most modern cheap inkjets use DC motors + encoder strips.',
    created: NOW - 2 * D,
    updated: NOW - 1 * D - 8 * H,
    replies: 2,
    votes: 23,
    voted: false,
    seedReplies: [
      {
        id: 'sr-9',
        author: '@kai_maker',
        body: 'Super helpful post! For cheap linear steppers I’ve had way better luck with old desktop DVD-RW drives — almost every tray has a tiny bipolar stepper + leadscrew already mounted on rails.',
        created: NOW - 1 * D - 14 * H,
      },
      {
        id: 'sr-10',
        author: '@nabil_sg',
        body: 'Also watch out for the ink waste sponge at the bottom of inkjets lol, wear gloves unless you want black fingers for 3 days.',
        created: NOW - 1 * D - 8 * H,
      },
    ],
  },
  {
    id: 'seed-l298n-vs-tb6612',
    author: '@jiaxuan_rc',
    category: 'Wiring & Power',
    title: 'TB6612FNG vs L298N for a 2WD line-following robot on 4x AA batteries?',
    body: 'My L298N makes the yellow TT motors crawl really slowly on 4x AA batteries (~5.6V). Would switching to TB6612FNG actually make a noticeable difference?',
    created: NOW - 3 * D,
    updated: NOW - 2 * D - 10 * H,
    replies: 2,
    votes: 16,
    voted: false,
    seedReplies: [
      {
        id: 'sr-11',
        author: '@ryan_teoh',
        body: 'Massive difference. L298N uses old bipolar transistors so it drops ~2V internally as heat — your motors are only seeing ~3.5V out of 5.6V! TB6612FNG uses MOSFETs with almost zero voltage drop and is 1/4 the size.',
        created: NOW - 2 * D - 19 * H,
      },
      {
        id: 'sr-12',
        author: '@jiaxuan_rc',
        body: 'Ordered a TB6612FNG breakout, thanks for the breakdown!',
        created: NOW - 2 * D - 10 * H,
      },
    ],
  },
  {
    id: 'seed-lta-bus-board',
    author: '@syafiq_io',
    category: 'Show & Tell',
    title: 'Built the SG bus arrival desk display with an ESP32 + salvaged router case',
    body: 'Used the LTA DataMall BusArrival v3 API on an ESP32 with a 128x64 OLED. Shows the next 2 buses for my void deck stop and refreshes every 30s. Stuffed the whole thing inside a dead Singtel router shell with a cut-out window so it looks neat on my shoe rack.',
    created: NOW - 4 * D,
    updated: NOW - 3 * D - 5 * H,
    replies: 2,
    votes: 28,
    voted: false,
    seedReplies: [
      {
        id: 'sr-13',
        author: '@chloe_tan',
        body: 'Wait how long did LTA DataMall take to approve your API key? Wanted to try this for my hostel block.',
        created: NOW - 3 * D - 16 * H,
      },
      {
        id: 'sr-14',
        author: '@syafiq_io',
        body: 'Instant! They emailed the AccountKey in like 2 minutes after submitting the form.',
        created: NOW - 3 * D - 5 * H,
      },
    ],
  },
  {
    id: 'seed-3dp-tolerance',
    author: '@farah_cad',
    category: 'CAD & 3D Printing',
    title: 'What hole clearance do you use in Onshape for M3 screws and SG90 servo mounts?',
    body: 'First time designing my own pan-tilt bracket for 3D printing on our school’s Bambu A1. If I draw a 3.0mm hole, will an M3 screw actually fit through?',
    created: NOW - 5 * D,
    updated: NOW - 4 * D - 12 * H,
    replies: 2,
    votes: 12,
    voted: false,
    seedReplies: [
      {
        id: 'sr-15',
        author: '@darren_mech',
        body: 'For a free-pass clearance hole on FDM printers, use 3.3mm–3.4mm. If you want the M3 screw to self-tap straight into the PLA plastic without a nut, use 2.8mm. For the SG90 rectangular cutout, add +0.3mm on width and length.',
        created: NOW - 4 * D - 18 * H,
      },
      {
        id: 'sr-16',
        author: '@farah_cad',
        body: '3.3mm clearance + 2.8mm self-tap worked first try on PLA, no filing needed!',
        created: NOW - 4 * D - 12 * H,
      },
    ],
  },
  {
    id: 'seed-pico-macropad',
    author: '@ethan_kb',
    category: 'Code & Firmware',
    title: 'CircuitPython vs QMK/KMK for a 3x3 Raspberry Pi Pico macro pad?',
    body: 'Salvaged 9 Cherry MX Red switches from a broken gaming keyboard. Should I flash CircuitPython + KMK or try compiling QMK?',
    created: NOW - 6 * D,
    updated: NOW - 5 * D - 2 * H,
    replies: 1,
    votes: 9,
    voted: false,
    seedReplies: [
      {
        id: 'sr-17',
        author: '@dev_lim',
        body: 'For a first build go with CircuitPython + KMK — you just drag a UF2 file onto the Pico and edit `code.py` like a USB thumb drive. No toolchain headaches, and rotary encoder volume/scroll works in 5 lines.',
        created: NOW - 5 * D - 2 * H,
      },
    ],
  },
]

export default function Forum({ id, user }: { id?: string; user: User | null }) {
  const [livePosts, setLivePosts] = useState<ForumThread[]>([])
  const [extraReplies, setExtraReplies] = useState<Record<string, number>>({})
  const [extraVotes, setExtraVotes] = useState<Record<string, { n: number; voted: boolean }>>({})
  const [category, setCategory] = useState('')
  const [q, setQ] = useState('')
  const [composing, setComposing] = useState(false)
  const [error, setError] = useState('')

  // New topic state
  const [newCat, setNewCat] = useState<string>(CATEGORIES[0])
  const [newTitle, setNewTitle] = useState('')
  const [newBody, setNewBody] = useState('')
  const [newAuthor, setNewAuthor] = useState('')
  const [busy, setBusy] = useState(false)

  async function loadList() {
    try {
      const res = await api<{
        posts: ForumThread[]
        extraReplies: Record<string, number>
        extraVotes: Record<string, { n: number; voted: boolean }>
      }>('forumList')
      setLivePosts(res.posts || [])
      setExtraReplies(res.extraReplies || {})
      setExtraVotes(res.extraVotes || {})
    } catch {
      // Keep seeded threads usable even if offline.
    }
  }

  useEffect(() => {
    loadList()
  }, [id])

  const mergedThreads: ForumThread[] = [
    ...livePosts,
    ...SEEDED_THREADS.map((s) => {
      const v = extraVotes[s.id]
      return {
        ...s,
        replies: s.replies + (extraReplies[s.id] || 0),
        votes: s.votes + (v?.n || 0),
        voted: !!v?.voted,
      }
    }),
  ]

  async function toggleVote(postId: string) {
    try {
      const res = await api<{ votes: number; voted: boolean }>('forumVote', { postId })
      if (livePosts.some((p) => p.id === postId)) {
        setLivePosts((prev) =>
          prev.map((p) => (p.id === postId ? { ...p, votes: res.votes, voted: res.voted } : p)),
        )
      } else {
        setExtraVotes((prev) => ({ ...prev, [postId]: { n: res.votes, voted: res.voted } }))
      }
    } catch (e) {
      setError(labelOf(e))
    }
  }

  async function createTopic(e: FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const created = await api<ForumThread>('forumCreate', {
        category: newCat,
        title: newTitle.trim(),
        body: newBody.trim(),
        author: user ? '@' + user.username : newAuthor.trim() || 'Maker',
      })
      setLivePosts((prev) => [created, ...prev])
      setComposing(false)
      setNewTitle('')
      setNewBody('')
      go('forum/' + created.id)
    } catch (err) {
      setError(labelOf(err))
    } finally {
      setBusy(false)
    }
  }

  if (id) {
    const thread = mergedThreads.find((t) => t.id === id)
    if (!thread) {
      return (
        <div className="wrap page forum-page empty">
          <h2>Thread not found</h2>
          <Back to="/forum" text="Back to forum" />
        </div>
      )
    }
    return <ThreadView thread={thread} user={user} onVote={() => toggleVote(thread.id)} />
  }

  const query = q.trim().toLowerCase()
  const rows = mergedThreads.filter(
    (t) =>
      (!category || t.category === category) &&
      (!query || `${t.title} ${t.body} ${t.author} ${t.category}`.toLowerCase().includes(query)),
  )

  return (
    <div className="wrap page forum-page">
      <div className="forum-head">
        <div>
          <h1>Maker forum</h1>
          <p>
            Ask hardware doubts, troubleshoot wiring &amp; code, and swap salvage tips with students
            and builders in Singapore.
          </p>
        </div>
        <button type="button" className="primary" onClick={() => setComposing(true)}>
          <Plus size={18} />
          Ask a question
        </button>
      </div>

      {error && (
        <div className="error" role="alert" style={{ marginBottom: 14 }}>
          {error}
        </div>
      )}

      <div className="forum-bar">
        <label className="tut-search">
          <Search />
          <input
            type="search"
            aria-label="Search forum threads"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search servo jitter, ESP32, Sim Lim Tower, KiCad…"
          />
        </label>
        <div className="tut-tabs" role="group" aria-label="Filter forum by category">
          <button type="button" aria-pressed={category === ''} onClick={() => setCategory('')}>
            All ({mergedThreads.length})
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="forum-list">
        {rows.map((t) => (
          <article key={t.id} className="forum-row">
            <button
              type="button"
              className="forum-vote"
              aria-pressed={t.voted}
              aria-label={`Upvote ${t.title}`}
              onClick={() => toggleVote(t.id)}
            >
              <ChevronUp size={16} />
              <span>{t.votes}</span>
            </button>
            <div className="forum-row-body">
              <a className="forum-row-title" href={'/forum/' + t.id}>
                {t.title}
              </a>
              <p className="forum-row-preview">{t.body}</p>
              <div className="forum-meta">
                <span className="forum-cat">{t.category}</span>
                <span>{t.author}</span>
                <span>·</span>
                <span>{time(t.updated)}</span>
                <span>·</span>
                <span className="forum-replies-count">
                  <MessageSquare size={13} />
                  {t.replies} {t.replies === 1 ? 'reply' : 'replies'}
                </span>
              </div>
            </div>
          </article>
        ))}
      </div>

      {!rows.length && (
        <div className="empty">
          <h3>No threads match</h3>
          <p>Start a new topic and ask the community directly.</p>
          <button type="button" className="primary" onClick={() => setComposing(true)}>
            <Plus size={17} />
            Ask a question
          </button>
        </div>
      )}

      {composing && (
        <Modal title="Ask the community" close={() => setComposing(false)}>
          <form className="stack" onSubmit={createTopic}>
            {error && (
              <div className="error" role="alert">
                {error}
              </div>
            )}
            <label>
              Category
              <select value={newCat} onChange={(e) => setNewCat(e.target.value)}>
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label>
              Question title
              <input
                required
                minLength={5}
                maxLength={120}
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Why does my ESP32 brown out when Wi-Fi connects?"
                disabled={busy}
              />
            </label>
            <label>
              Details (parts, wiring, what you tried)
              <textarea
                required
                minLength={10}
                maxLength={2000}
                rows={5}
                value={newBody}
                onChange={(e) => setNewBody(e.target.value)}
                placeholder="Share your board, power supply, and what happened. Keep phone numbers and personal links out."
                disabled={busy}
              />
            </label>
            {!user && (
              <label>
                Display name (optional)
                <input
                  maxLength={32}
                  value={newAuthor}
                  onChange={(e) => setNewAuthor(e.target.value)}
                  placeholder="e.g. kai_poly (or leave blank for Maker)"
                  disabled={busy}
                />
              </label>
            )}
            <button
              type="submit"
              className="primary"
              disabled={busy || newTitle.trim().length < 5 || newBody.trim().length < 10}
            >
              <Send size={16} />
              {busy ? 'Posting…' : 'Post question'}
            </button>
          </form>
        </Modal>
      )}
    </div>
  )
}

function ThreadView({
  thread,
  user,
  onVote,
}: {
  thread: ForumThread
  user: User | null
  onVote: () => void
}) {
  const [liveReplies, setLiveReplies] = useState<ForumReplyItem[]>([])
  const [replyBody, setReplyBody] = useState('')
  const [nickname, setNickname] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    document.title = `${thread.title} — FindHardware Forum`
    api<{ replies: ForumReplyItem[] }>('forumRead', { id: thread.id })
      .then((res) => setLiveReplies(res.replies || []))
      .catch(() => {})
  }, [thread.id, thread.title])

  const allReplies = [...(thread.seedReplies || []), ...liveReplies]

  async function submitReply(e: FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const res = await api<ForumReplyItem>('forumReply', {
        postId: thread.id,
        body: replyBody.trim(),
        author: user ? '@' + user.username : nickname.trim() || 'Maker',
      })
      setLiveReplies((prev) => [...prev, res])
      setReplyBody('')
    } catch (err) {
      setError(labelOf(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="wrap page forum-page">
      <Back to="/forum" text="All forum threads" />
      <article className="forum-thread-card">
        <div className="forum-thread-head">
          <button
            type="button"
            className="forum-vote"
            aria-pressed={thread.voted}
            aria-label="Upvote thread"
            onClick={onVote}
          >
            <ChevronUp size={16} />
            <span>{thread.votes}</span>
          </button>
          <div>
            <h1>{thread.title}</h1>
            <div className="forum-meta">
              <span className="forum-cat">{thread.category}</span>
              <span>Asked by {thread.author}</span>
              <span>·</span>
              <span>{time(thread.created)}</span>
            </div>
          </div>
        </div>
        <p className="forum-body-text">{thread.body}</p>
      </article>

      <h2 style={{ fontSize: '1.1rem', marginBottom: 12 }}>
        {allReplies.length} {allReplies.length === 1 ? 'Reply' : 'Replies'}
      </h2>

      <div className="forum-replies">
        {allReplies.map((r) => (
          <div key={r.id} className="forum-reply">
            <div className="forum-reply-head">
              <strong>{r.author}</strong>
              <span>{time(r.created)}</span>
            </div>
            <p>{r.body}</p>
          </div>
        ))}
      </div>

      <form className="forum-reply-box stack" onSubmit={submitReply}>
        <h3 style={{ fontSize: '1rem' }}>Add a reply</h3>
        {error && (
          <div className="error" role="alert">
            {error}
          </div>
        )}
        {!user && (
          <label>
            Your name (optional)
            <input
              maxLength={32}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="e.g. alex_maker"
              disabled={busy}
            />
          </label>
        )}
        <label>
          Your answer or tip
          <textarea
            required
            minLength={2}
            maxLength={1200}
            rows={4}
            value={replyBody}
            onChange={(e) => setReplyBody(e.target.value)}
            placeholder="Share a fix, wiring tip, or follow-up question…"
            disabled={busy}
          />
        </label>
        <div>
          <button type="submit" className="primary" disabled={busy || replyBody.trim().length < 2}>
            <Send size={16} />
            {busy ? 'Posting…' : 'Post reply'}
          </button>
        </div>
      </form>
    </div>
  )
}

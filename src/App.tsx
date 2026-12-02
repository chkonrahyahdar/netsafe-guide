import { useEffect, useMemo, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import './App.css'

/* ───────────── types & data ───────────── */
type Tab = 'web' | 'checklist' | 'lab' | 'quiz'
type Cat = 'Accounts & 2FA' | 'Browser & Tracking' | 'Scams & Phishing' | 'Public Wi-Fi'
interface Saved {
  done: Record<string, boolean>
  clues: Record<string, boolean>
  inspected: Record<string, boolean>
  best: number
}
const DEFAULT: Saved = { done: {}, clues: {}, inspected: {}, best: 0 }

const STEPS = [
  {
    id: 1,
    title: 'Browser & URL',
    short: 'You ask for a page',
    plain:
      'Everything starts when you type an address or click a link. The browser splits the URL into parts: the protocol (https), the domain name (example.com), and the path to the specific page.',
    analogy:
      'It is like writing an address on an envelope: the country, the street, and the apartment number all point to one exact place.',
    points: [
      'The domain is the part that tells you who you are talking to.',
      'Lookalike domains (paypa1.com) are a common scam trick.',
      'The padlock and “https” appear before any content loads.',
    ],
  },
  {
    id: 2,
    title: 'DNS Lookup',
    short: 'Names become numbers',
    plain:
      'Computers find each other by numbers, not names. Your browser asks a DNS server to translate “example.com” into an IP address, and it remembers the answer for a while so the next visit is faster.',
    analogy:
      'DNS is the phone book of the internet: you look up a name and get back the number you actually dial.',
    points: [
      'Your DNS provider can see which sites you look up.',
      'Attackers can poison DNS to send you to fake sites.',
      'Private DNS options can hide lookups from your network.',
    ],
  },
  {
    id: 3,
    title: 'IP & Servers',
    short: 'Your request travels',
    plain:
      'With the IP address in hand, your request hops across many networks until it reaches the server that hosts the site. That server prepares a response and sends it back along a similar route.',
    analogy:
      'Think of a courier following a route through several sorting centers before reaching the shop, then bringing your order back.',
    points: [
      'Your IP address reveals your rough location.',
      'Big sites use many servers around the world.',
      'A VPN changes which IP the site sees, not what the site knows about you.',
    ],
  },
  {
    id: 4,
    title: 'HTTPS Encryption',
    short: 'The connection is secured',
    plain:
      'Before sending anything private, your browser and the server agree on a secret key. From then on, the data is scrambled so that anyone in between only sees unreadable noise.',
    analogy:
      'It is like sealing your letter in a tamper-proof envelope that only the recipient has the key to open.',
    points: [
      'HTTPS protects data in transit, not the site’s honesty.',
      'Scam sites can have a padlock too.',
      'Never enter passwords on pages that show a “Not secure” warning.',
    ],
  },
  {
    id: 5,
    title: 'Page Render',
    short: 'The page appears',
    plain:
      'The server sends back HTML, CSS and JavaScript. Your browser assembles them into the page you see, then loads images, fonts and often third-party trackers and ads in the background.',
    analogy:
      'It is like flat-pack furniture: the instructions and parts arrive, and your browser builds the finished piece in front of you.',
    points: [
      'Cookies are set and read during this step.',
      'Third-party scripts can follow you between sites.',
      'Browser extensions can block many trackers.',
    ],
  },
]

const CATS: Cat[] = ['Accounts & 2FA', 'Browser & Tracking', 'Scams & Phishing', 'Public Wi-Fi']
const ITEMS: { id: string; cat: Cat; title: string; body: string; priority: 'Essential' | 'Recommended' }[] = [
  {
    id: 'a1',
    cat: 'Accounts & 2FA',
    title: 'Turn on two-factor authentication',
    priority: 'Essential',
    body: 'A second step, like a code from an app, stops attackers even if they steal your password. Start with email, banking, and social accounts.',
  },
  {
    id: 'a2',
    cat: 'Accounts & 2FA',
    title: 'Use a password manager',
    priority: 'Essential',
    body: 'A manager creates and remembers a unique password for every site. That way one breach cannot unlock your other accounts.',
  },
  {
    id: 'b1',
    cat: 'Browser & Tracking',
    title: 'Keep your browser updated',
    priority: 'Essential',
    body: 'Updates patch security holes that attackers actively exploit. Enable automatic updates so you never have to think about it.',
  },
  {
    id: 'b2',
    cat: 'Browser & Tracking',
    title: 'Block third-party cookies and trackers',
    priority: 'Recommended',
    body: 'Trackers build a profile of what you browse across sites. Your browser’s privacy settings or a trusted blocker can cut most of it.',
  },
  {
    id: 's1',
    cat: 'Scams & Phishing',
    title: 'Check links before you click',
    priority: 'Essential',
    body: 'Hover over a link to preview where it really goes. If the domain looks odd, type the official address yourself instead.',
  },
  {
    id: 's2',
    cat: 'Scams & Phishing',
    title: 'Never share codes or passwords by message',
    priority: 'Essential',
    body: 'Real companies never ask for your password or one-time codes by email, text, or phone. Anyone who does is trying to take over your account.',
  },
  {
    id: 'w1',
    cat: 'Public Wi-Fi',
    title: 'Avoid sensitive logins on open Wi-Fi',
    priority: 'Recommended',
    body: 'Anyone on the same open network may be able to watch or tamper with your traffic. Use mobile data for banking and important accounts.',
  },
  {
    id: 'w2',
    cat: 'Public Wi-Fi',
    title: 'Use a VPN on networks you do not trust',
    priority: 'Recommended',
    body: 'A VPN encrypts traffic between your device and the VPN server, which protects you from snooping on the local network. Choose a reputable paid provider.',
  },
]

const CLUES = [
  {
    id: 'sender',
    label: 'Fake sender domain',
    why: 'The sender looks like PayPal, but the domain is paypa1-secure-alerts.com, with a number 1 in place of the letter l. Real companies send from their own domain.',
  },
  {
    id: 'urgent',
    label: 'Urgent threat',
    why: 'Scammers create panic with deadlines and threats of account closure. Real services give you time and let you sign in on their official site.',
  },
  {
    id: 'link',
    label: 'Mismatched link',
    why: 'The link text claims to go to paypal.com, but hovering reveals a different address. Always check where a link really leads before clicking.',
  },
  {
    id: 'greeting',
    label: 'Generic greeting',
    why: 'Mass phishing emails say “Dear Customer” because the sender does not know your name. Companies you do business with usually address you personally.',
  },
]

interface SampleLink {
  id: string
  url: string
  protocol: 'HTTPS' | 'HTTP'
  realDomain: string
  verdict: 'Safe' | 'Suspicious' | 'High Risk'
  summary: string
}

const SAMPLE_LINKS: SampleLink[] = [
  {
    id: 'l1',
    url: 'https://paypa1-security-update.com/login',
    protocol: 'HTTPS',
    realDomain: 'paypa1-security-update.com',
    verdict: 'High Risk',
    summary: 'Uses “paypa1” (number 1) with an extra hyphenated domain instead of paypal.com. Having HTTPS does not make a lookalike domain legitimate.',
  },
  {
    id: 'l2',
    url: 'http://bank-verify.net',
    protocol: 'HTTP',
    realDomain: 'bank-verify.net',
    verdict: 'High Risk',
    summary: 'Unencrypted HTTP connection paired with a generic “bank-verify” domain. Never enter login details over plain HTTP or unfamiliar links.',
  },
  {
    id: 'l3',
    url: 'https://en.wikipedia.org/wiki/HTTPS',
    protocol: 'HTTPS',
    realDomain: 'wikipedia.org',
    verdict: 'Safe',
    summary: 'Encrypted HTTPS connection to the official wikipedia.org domain on the English (“en”) subdomain.',
  },
  {
    id: 'l4',
    url: 'https://amazon.com.account-check.xyz',
    protocol: 'HTTPS',
    realDomain: 'account-check.xyz',
    verdict: 'Suspicious',
    summary: 'A classic subdomain trick: the real domain is “account-check.xyz” at the end, while “amazon.com” is just a subdomain before the real host.',
  },
]

const QUIZ = [
  {
    q: 'What does the padlock and “https” in your browser tell you?',
    opts: [
      'The website is definitely trustworthy',
      'Your connection to the site is encrypted',
      'The site has no ads or trackers',
      'The site is owned by a large company',
    ],
    a: 1,
    why: 'HTTPS encrypts data between you and the site. It does not prove the site is honest, since scam sites can use it too.',
  },
  {
    q: 'What is a cookie in web browsing?',
    opts: [
      'A virus hidden in a download',
      'A small file a site stores to remember you',
      'A type of browser extension',
      'A built-in password manager',
    ],
    a: 1,
    why: 'Cookies are small pieces of data that keep you signed in and remember settings. Third-party cookies can also be used to track you across sites.',
  },
  {
    q: 'What does DNS do?',
    opts: [
      'Encrypts your passwords',
      'Blocks malicious websites',
      'Translates domain names into IP addresses',
      'Speeds up your Wi-Fi',
    ],
    a: 2,
    why: 'DNS works like the internet’s phone book, turning names like example.com into the numbers computers use to connect.',
  },
  {
    q: 'You get an email saying your account will close in 24 hours unless you click a link. What should you do?',
    opts: [
      'Click quickly before it closes',
      'Reply with your details to verify',
      'Go to the official site yourself, or contact the company',
      'Forward it to your contacts as a warning',
    ],
    a: 2,
    why: 'Urgency is a classic phishing tactic. Visiting the official site directly keeps you away from fake links.',
  },
  {
    q: 'Which password is the strongest?',
    opts: ['Password123!', 'MyDogMax2020', 'Blue-Tractor-Lamp-Seven-Ocean', 'qwerty12345'],
    a: 2,
    why: 'Long, random passphrases are hard to guess and easy to remember. Common patterns and substitutions are cracked quickly.',
  },
]

/* ───────────── helpers ───────────── */
function usePersisted<T>(key: string, init: T): [T, Dispatch<SetStateAction<T>>] {
  const [v, setV] = useState<T>(() => {
    try {
      const r = localStorage.getItem(key)
      return r ? { ...init, ...JSON.parse(r) } : init
    } catch {
      return init
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(v))
    } catch {
      /* storage unavailable */
    }
  }, [key, v])
  return [v, setV]
}

const COMMON = ['password', '123456', 'qwerty', 'letmein', 'welcome', 'admin', 'iloveyou', 'abc123', 'monkey', 'dragon']
function fmtTime(sec: number): string {
  if (sec < 1) return 'Instantly'
  if (sec < 60) return `${Math.round(sec)} seconds`
  if (sec < 3600) return `${Math.round(sec / 60)} minutes`
  if (sec < 86400) return `${Math.round(sec / 3600)} hours`
  if (sec < 31557600) return `${Math.round(sec / 86400)} days`
  const y = sec / 31557600
  if (y < 1000) return `${Math.round(y).toLocaleString()} years`
  if (y < 1e6) return `${Math.round(y / 1e3).toLocaleString()} thousand years`
  if (y < 1e9) return `${Math.round(y / 1e6).toLocaleString()} million years`
  if (y < 1e12) return `${Math.round(y / 1e9).toLocaleString()} billion years`
  return 'Longer than the age of the universe'
}
function analyze(pw: string) {
  const checks = {
    len: pw.length >= 12,
    upper: /[A-Z]/.test(pw),
    num: /\d/.test(pw),
    sym: /[^A-Za-z0-9]/.test(pw),
  }
  if (!pw) return { checks, level: -1, time: '', pct: 0 }
  const pool =
    (/[a-z]/.test(pw) ? 26 : 0) +
    (checks.upper ? 26 : 0) +
    (checks.num ? 10 : 0) +
    (checks.sym ? 33 : 0)
  let bits = pw.length * Math.log2(pool || 1)
  const low = pw.toLowerCase()
  if (COMMON.some(c => low.includes(c))) bits = Math.min(bits, 24)
  if (new Set(pw).size < pw.length / 2) bits *= 0.6
  if (/(0123|1234|2345|abcd|qwer|asdf)/i.test(pw)) bits -= 10
  bits = Math.max(bits, 1)
  const sec = Math.pow(2, bits) / 2 / 1e10
  const level = bits < 28 ? 0 : bits < 40 ? 1 : bits < 60 ? 2 : bits < 80 ? 3 : 4
  return { checks, level, time: fmtTime(sec), pct: Math.min(100, Math.round((bits / 90) * 100)) }
}
const LEVELS = [
  { name: 'Very weak', color: '#F87171' },
  { name: 'Weak', color: '#FB923C' },
  { name: 'Fair', color: '#FBBF24' },
  { name: 'Strong', color: '#10B981' },
  { name: 'Excellent', color: '#38BDF8' },
]

/* ───────────── app ───────────── */
export default function App() {
  const [s, setS] = usePersisted<Saved>('webguide:v1', DEFAULT)
  const [tab, setTab] = useState<Tab>('web')

  const total = ITEMS.length + CLUES.length + QUIZ.length
  const doneCount =
    Object.values(s.done).filter(Boolean).length +
    Object.values(s.clues).filter(Boolean).length +
    s.best
  const pct = Math.min(100, Math.round((doneCount / total) * 100))
  const tabs: [Tab, string][] = [
    ['web', 'How the Web Works'],
    ['checklist', 'Safety Checklist'],
    ['lab', 'Safety Lab'],
    ['quiz', 'Knowledge Check'],
  ]

  const resetAll = () => {
    setS(DEFAULT)
  }

  return (
    <div className="app">
      <header className="nav">
        <div className="nav-inner">
          <div className="logo">
            <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
              <path
                d="M16 3l11 4v8c0 7-4.5 11.5-11 14C9.5 26.5 5 22 5 15V7l11-4z"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path
                d="M11 16l4 4 7-8"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>NetSafe Guide</span>
          </div>

          <nav className="tabs" role="tablist" aria-label="Sections">
            {tabs.map(([id, label]) => (
              <button
                key={id}
                role="tab"
                aria-selected={tab === id}
                className={tab === id ? 'tab on' : 'tab'}
                onClick={() => setTab(id)}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="nav-right">
            <div className="pill-score" title="Checklist items, phishing clues found, and best quiz score">
              <span>Readiness</span>
              <div className="meter" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                <i style={{ width: `${pct}%` }} />
              </div>
              <strong>{pct}%</strong>
            </div>
            {doneCount > 0 && (
              <button className="btn ghost small reset-btn" onClick={resetAll} title="Reset saved progress">
                Reset
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="container">
        {pct === 100 && (
          <div className="cert-banner" role="status">
            <div>
              <span className="badge emerald">Digital Safety Certified</span>
              <strong>All readiness milestones completed</strong>
              <p>You have worked through the safety checklist, spotted the phishing clues, and earned a top score.</p>
            </div>
            <button className="btn ghost small" onClick={resetAll}>
              Reset progress
            </button>
          </div>
        )}

        {tab === 'web' && <WebTab />}
        {tab === 'checklist' && (
          <Checklist
            done={s.done}
            onToggle={id => setS(p => ({ ...p, done: { ...p.done, [id]: !p.done[id] } }))}
          />
        )}
        {tab === 'lab' && (
          <Lab
            clues={s.clues}
            inspected={s.inspected}
            onClue={id => setS(p => ({ ...p, clues: { ...p.clues, [id]: true } }))}
            onInspect={id => setS(p => ({ ...p, inspected: { ...p.inspected, [id]: true } }))}
          />
        )}
        {tab === 'quiz' && (
          <Quiz best={s.best} onFinish={n => setS(p => ({ ...p, best: Math.max(p.best, n) }))} />
        )}
      </main>
      <footer className="foot">Everything on this page runs in your browser. Nothing you type is sent anywhere.</footer>
    </div>
  )
}

function Head({ title, text }: { title: string; text: string }) {
  return (
    <div className="head">
      <h1>{title}</h1>
      <p>{text}</p>
    </div>
  )
}

/* ───────────── tab 1 ───────────── */
function WebTab() {
  const [i, setI] = useState(0)
  const st = STEPS[i]
  return (
    <section>
      <Head
        title="How the web works"
        text="Follow a single page request from your keyboard to your screen. Select any step to explore it."
      />
      <ol className="pipeline">
        {STEPS.map((p, idx) => (
          <li key={p.id}>
            <button className={idx === i ? 'step on' : 'step'} onClick={() => setI(idx)} aria-current={idx === i}>
              <span className="num">{p.id}</span>
              <span className="step-title">{p.title}</span>
              <span className="step-short">{p.short}</span>
            </button>
          </li>
        ))}
      </ol>
      <article className="card detail">
        <div className="badge-row">
          <span className="badge cyan">Step {st.id} of 5</span>
        </div>
        <h2>{st.title}</h2>
        <p className="lead">{st.plain}</p>
        <div className="detail-grid">
          <div className="inset">
            <h3>Real-world analogy</h3>
            <p>{st.analogy}</p>
          </div>
          <div className="inset">
            <h3>Key takeaways</h3>
            <ul>
              {st.points.map(p => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
        </div>
        <div className="step-nav">
          <button className="btn ghost" disabled={i === 0} onClick={() => setI(i - 1)}>
            Previous step
          </button>
          <button className="btn" disabled={i === STEPS.length - 1} onClick={() => setI(i + 1)}>
            Next step
          </button>
        </div>
      </article>
    </section>
  )
}

/* ───────────── tab 2 ───────────── */
function Checklist({ done, onToggle }: { done: Record<string, boolean>; onToggle: (id: string) => void }) {
  const [f, setF] = useState<'All' | Cat>('All')
  const list = ITEMS.filter(x => f === 'All' || x.cat === f)
  const n = Object.values(done).filter(Boolean).length
  return (
    <section>
      <Head
        title="Security & privacy checklist"
        text={`Small habits that block most attacks. You have completed ${n} of ${ITEMS.length}.`}
      />
      <div className="filters">
        {(['All', ...CATS] as const).map(c => (
          <button key={c} className={f === c ? 'chip on' : 'chip'} onClick={() => setF(c)}>
            {c}
          </button>
        ))}
      </div>
      <div className="grid2">
        {list.map(x => (
          <article key={x.id} className={`card item ${done[x.id] ? 'complete' : ''}`}>
            <div className="badge-row">
              <span className={`badge ${x.priority === 'Essential' ? 'emerald' : 'slate'}`}>{x.priority}</span>
              <span className="cat">{x.cat}</span>
            </div>
            <h2>{x.title}</h2>
            <p>{x.body}</p>
            <button
              className={done[x.id] ? 'btn big done' : 'btn big'}
              onClick={() => onToggle(x.id)}
              aria-pressed={!!done[x.id]}
            >
              {done[x.id] ? '✓ Completed' : 'Mark Complete'}
            </button>
          </article>
        ))}
      </div>
    </section>
  )
}

/* ───────────── tab 3 ───────────── */
function Lab({
  clues,
  inspected,
  onClue,
  onInspect,
}: {
  clues: Record<string, boolean>
  inspected: Record<string, boolean>
  onClue: (id: string) => void
  onInspect: (id: string) => void
}) {
  return (
    <section>
      <Head
        title="Safety lab"
        text="Hands-on tools to test password strength, spot phishing emails, and inspect link addresses."
      />
      <div className="grid2 lab">
        <PasswordTool />
        <PhishingTool clues={clues} onClue={onClue} />
      </div>
      <LinkInspector inspected={inspected} onInspect={onInspect} />
    </section>
  )
}

function PasswordTool() {
  const [pw, setPw] = useState('')
  const [show, setShow] = useState(false)
  const r = useMemo(() => analyze(pw), [pw])
  const lv = r.level >= 0 ? LEVELS[r.level] : null
  const rows: [boolean, string][] = [
    [r.checks.len, '12 or more characters'],
    [r.checks.upper, 'An uppercase letter'],
    [r.checks.num, 'A number'],
    [r.checks.sym, 'A symbol'],
  ]
  return (
    <article className="card tool">
      <h2>Password strength tester</h2>
      <p className="muted">Try a sample password. It stays in this page and is never stored.</p>
      <div className="field">
        <input
          type={show ? 'text' : 'password'}
          value={pw}
          onChange={e => setPw(e.target.value)}
          placeholder="Type a sample password"
          autoComplete="off"
          spellCheck={false}
          aria-label="Sample password"
        />
        <button className="btn ghost small" onClick={() => setShow(!show)}>
          {show ? 'Hide' : 'Show'}
        </button>
      </div>
      <div className="strength">
        <div className="sbar">
          <i style={{ width: `${r.pct}%`, background: lv?.color ?? 'transparent' }} />
        </div>
        <div className="srow">
          <strong style={{ color: lv?.color ?? '#CBD5E1' }}>{lv ? lv.name : 'Waiting for input'}</strong>
          <span>{lv ? `Estimated crack time: ${r.time}` : 'Start typing to see an estimate'}</span>
        </div>
      </div>
      <ul className="checks">
        {rows.map(([ok, t]) => (
          <li key={t} className={ok ? 'ok' : ''}>
            <span aria-hidden="true">{ok ? '✓' : '○'}</span>
            {t}
          </li>
        ))}
      </ul>
      <p className="muted note">Estimate assumes an offline attacker making 10 billion guesses per second.</p>
    </article>
  )
}

function PhishingTool({ clues, onClue }: { clues: Record<string, boolean>; onClue: (id: string) => void }) {
  const [last, setLast] = useState<string | null>(null)
  const found = CLUES.filter(c => clues[c.id]).length
  const pick = (id: string) => {
    onClue(id)
    setLast(id)
  }
  const cls = (id: string) => `clue ${clues[id] ? 'found' : ''} ${last === id ? 'active' : ''}`
  const active = CLUES.find(c => c.id === last)
  return (
    <article className="card tool">
      <div className="tool-head">
        <h2>Spot the phishing email</h2>
        <span className="badge emerald">{found}/4 found</span>
      </div>
      <p className="muted">Select the four suspicious parts of this email.</p>
      <div className="mail">
        <div className="mail-meta">
          <div>
            <span>From</span>
            <button className={cls('sender')} onClick={() => pick('sender')}>
              PayPal Support &lt;security@paypa1-secure-alerts.com&gt;
            </button>
          </div>
          <div>
            <span>Subject</span>
            <button className={cls('urgent')} onClick={() => pick('urgent')}>
              URGENT: Your account will be closed in 24 hours
            </button>
          </div>
        </div>
        <div className="mail-body">
          <p>
            <button className={cls('greeting')} onClick={() => pick('greeting')}>
              Dear Customer,
            </button>
          </p>
          <p>
            We noticed unusual activity on your account. To avoid permanent suspension, please confirm your details now.
          </p>
          <p className="linkwrap">
            <button className={`${cls('link')} link`} onClick={() => pick('link')}>
              https://www.paypal.com/verify-account
            </button>
            <span className="tip" role="tooltip">
              Real destination: http://paypa1-secure-alerts.com/login
            </span>
          </p>
          <p className="muted">
            Thank you,
            <br />
            Security Team
          </p>
        </div>
      </div>
      <div className={`reveal ${active ? 'on' : ''}`} aria-live="polite">
        {active ? (
          <>
            <strong>{active.label}</strong>
            <p>{active.why}</p>
          </>
        ) : (
          <p>Select a highlighted part of the email to learn why it is suspicious. Hover the link to see where it really goes.</p>
        )}
      </div>
      {found === 4 && <p className="success">Nice work. You found every red flag.</p>}
    </article>
  )
}

function LinkInspector({
  inspected,
  onInspect,
}: {
  inspected: Record<string, boolean>
  onInspect: (id: string) => void
}) {
  const [selectedId, setSelectedId] = useState<string>(SAMPLE_LINKS[0].id)
  const current = SAMPLE_LINKS.find(l => l.id === selectedId) ?? SAMPLE_LINKS[0]

  const choose = (id: string) => {
    setSelectedId(id)
    onInspect(id)
  }

  const checkedCount = SAMPLE_LINKS.filter(l => inspected[l.id]).length
  const verdictClass =
    current.verdict === 'Safe' ? 'emerald' : current.verdict === 'Suspicious' ? 'amber' : 'danger'

  return (
    <article className="card inspector">
      <div className="tool-head">
        <div>
          <h2>URL & link anatomy inspector</h2>
          <p className="muted">Click a sample URL to check its protocol, real domain, and risk level.</p>
        </div>
        <span className="badge cyan">{checkedCount}/{SAMPLE_LINKS.length} inspected</span>
      </div>

      <div className="url-pills" role="group" aria-label="Sample URLs">
        {SAMPLE_LINKS.map(item => (
          <button
            key={item.id}
            className={`url-pill ${item.id === current.id ? 'on' : ''} ${inspected[item.id] ? 'seen' : ''}`}
            onClick={() => choose(item.id)}
          >
            <code>{item.url}</code>
          </button>
        ))}
      </div>

      <div className="inspector-box">
        <div className="inspector-meta">
          <div className="meta-cell">
            <span>Protocol</span>
            <strong>{current.protocol}</strong>
          </div>
          <div className="meta-cell">
            <span>Actual Domain</span>
            <code>{current.realDomain}</code>
          </div>
          <div className="meta-cell">
            <span>Assessment</span>
            <span className={`badge ${verdictClass}`}>{current.verdict}</span>
          </div>
        </div>
        <p className="inspector-summary">{current.summary}</p>
      </div>
    </article>
  )
}

/* ───────────── tab 4 ───────────── */
function Quiz({ best, onFinish }: { best: number; onFinish: (n: number) => void }) {
  const [i, setI] = useState(0)
  const [pick, setPick] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [end, setEnd] = useState(false)
  const q = QUIZ[i]

  const answer = (n: number) => {
    if (pick === null) {
      setPick(n)
      if (n === q.a) setScore(s => s + 1)
    }
  }
  const next = () => {
    if (i === QUIZ.length - 1) {
      setEnd(true)
      onFinish(score)
    } else {
      setI(i + 1)
      setPick(null)
    }
  }
  const restart = () => {
    setI(0)
    setPick(null)
    setScore(0)
    setEnd(false)
  }

  if (end) {
    const msg =
      score === 5
        ? 'Perfect. You are well prepared.'
        : score >= 3
          ? 'Solid foundation. Review the missed topics to sharpen up.'
          : 'A good start. Revisit the guide and try again.'
    return (
      <section>
        <Head title="Knowledge check" text="Quiz complete." />
        <article className="card summary">
          <div className="ring" style={{ ['--p' as string]: `${(score / 5) * 100}%` }}>
            <strong>{score}/5</strong>
          </div>
          <h2>{msg}</h2>
          <p className="muted">Your best score so far is {Math.max(best, score)}/5, and it counts toward your Readiness Score.</p>
          <button className="btn big" onClick={restart}>
            Retake quiz
          </button>
        </article>
      </section>
    )
  }
  return (
    <section>
      <Head title="Knowledge check" text="Five questions on the essentials. You get an explanation after each answer." />
      <article className="card quiz">
        <div className="quiz-top">
          <span className="badge cyan">
            Question {i + 1} of {QUIZ.length}
          </span>
          <div className="meter thin">
            <i style={{ width: `${((i + (pick !== null ? 1 : 0)) / QUIZ.length) * 100}%` }} />
          </div>
        </div>
        <h2>{q.q}</h2>
        <div className="opts">
          {q.opts.map((o, n) => {
            const state = pick === null ? '' : n === q.a ? 'right' : n === pick ? 'wrong' : 'dim'
            return (
              <button key={o} className={`opt ${state}`} onClick={() => answer(n)} disabled={pick !== null}>
                <span className="letter">
                  {pick !== null && n === q.a ? '✓' : pick === n ? '✕' : String.fromCharCode(65 + n)}
                </span>
                {o}
              </button>
            )
          })}
        </div>
        {pick !== null && (
          <div className={`explain ${pick === q.a ? 'right' : 'wrong'}`} aria-live="polite">
            <strong>{pick === q.a ? 'Correct' : 'Not quite'}</strong>
            <p>{q.why}</p>
          </div>
        )}
        <div className="step-nav">
          <span className="muted">Score: {score}</span>
          <button className="btn" onClick={next} disabled={pick === null}>
            {i === QUIZ.length - 1 ? 'See results' : 'Next question'}
          </button>
        </div>
      </article>
    </section>
  )
}
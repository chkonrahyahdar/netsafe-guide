import { useEffect, useMemo, useState } from 'react'
import type { Dispatch, SetStateAction, KeyboardEvent } from 'react'
import './App.css'

/* ───────────── types & data ───────────── */
type Tab = 'web' | 'checklist' | 'lab' | 'quiz'
type Cat = 'Accounts & 2FA' | 'Browser & Tracking' | 'Scams & Phishing' | 'Public Wi-Fi'
interface Saved { done: Record<string, boolean>; clues: Record<string, boolean>; best: number; inspected: string[] }
const LINK_GOAL = 3
const DEFAULT: Saved = { done: {}, clues: {}, best: 0, inspected: [] }

const STEPS = [
  { id: 1, title: 'Browser & URL', short: 'You ask for a page',
    plain: 'Everything starts when you type an address or click a link. The browser splits the URL into parts: the protocol (https), the domain name (example.com), and the path to the specific page.',
    analogy: 'It is like writing an address on an envelope: the country, the street, and the apartment number all point to one exact place.',
    points: ['The domain is the part that tells you who you are talking to.', 'Lookalike domains (paypa1.com) are a common scam trick.', 'The padlock and “https” appear before any content loads.'] },
  { id: 2, title: 'DNS Lookup', short: 'Names become numbers',
    plain: 'Computers find each other by numbers, not names. Your browser asks a DNS server to translate “example.com” into an IP address, and it remembers the answer for a while so the next visit is faster.',
    analogy: 'DNS is the phone book of the internet: you look up a name and get back the number you actually dial.',
    points: ['Your DNS provider can see which sites you look up.', 'Attackers can poison DNS to send you to fake sites.', 'Private DNS options can hide lookups from your network.'] },
  { id: 3, title: 'IP & Servers', short: 'Your request travels',
    plain: 'With the IP address in hand, your request hops across many networks until it reaches the server that hosts the site. That server prepares a response and sends it back along a similar route.',
    analogy: 'Think of a courier following a route through several sorting centers before reaching the shop, then bringing your order back.',
    points: ['Your IP address reveals your rough location.', 'Big sites use many servers around the world.', 'A VPN changes which IP the site sees, not what the site knows about you.'] },
  { id: 4, title: 'HTTPS Encryption', short: 'The connection is secured',
    plain: 'Before sending anything private, your browser and the server agree on a secret key. From then on, the data is scrambled so that anyone in between only sees unreadable noise.',
    analogy: 'It is like sealing your letter in a tamper-proof envelope that only the recipient has the key to open.',
    points: ['HTTPS protects data in transit, not the site’s honesty.', 'Scam sites can have a padlock too.', 'Never enter passwords on pages that show a “Not secure” warning.'] },
  { id: 5, title: 'Page Render', short: 'The page appears',
    plain: 'The server sends back HTML, CSS and JavaScript. Your browser assembles them into the page you see, then loads images, fonts and often third-party trackers and ads in the background.',
    analogy: 'It is like flat-pack furniture: the instructions and parts arrive, and your browser builds the finished piece in front of you.',
    points: ['Cookies are set and read during this step.', 'Third-party scripts can follow you between sites.', 'Browser extensions can block many trackers.'] },
]

const CATS: Cat[] = ['Accounts & 2FA', 'Browser & Tracking', 'Scams & Phishing', 'Public Wi-Fi']
const ITEMS: { id: string; cat: Cat; title: string; body: string; priority: 'Essential' | 'Recommended' }[] = [
  { id: 'a1', cat: 'Accounts & 2FA', title: 'Turn on two-factor authentication', priority: 'Essential',
    body: 'A second step, like a code from an app, stops attackers even if they steal your password. Start with email, banking, and social accounts.' },
  { id: 'a2', cat: 'Accounts & 2FA', title: 'Use a password manager', priority: 'Essential',
    body: 'A manager creates and remembers a unique password for every site. That way one breach cannot unlock your other accounts.' },
  { id: 'b1', cat: 'Browser & Tracking', title: 'Keep your browser updated', priority: 'Essential',
    body: 'Updates patch security holes that attackers actively exploit. Enable automatic updates so you never have to think about it.' },
  { id: 'b2', cat: 'Browser & Tracking', title: 'Block third-party cookies and trackers', priority: 'Recommended',
    body: 'Trackers build a profile of what you browse across sites. Your browser’s privacy settings or a trusted blocker can cut most of it.' },
  { id: 's1', cat: 'Scams & Phishing', title: 'Check links before you click', priority: 'Essential',
    body: 'Hover over a link to preview where it really goes. If the domain looks odd, type the official address yourself instead.' },
  { id: 's2', cat: 'Scams & Phishing', title: 'Never share codes or passwords by message', priority: 'Essential',
    body: 'Real companies never ask for your password or one-time codes by email, text, or phone. Anyone who does is trying to take over your account.' },
  { id: 'w1', cat: 'Public Wi-Fi', title: 'Avoid sensitive logins on open Wi-Fi', priority: 'Recommended',
    body: 'Anyone on the same open network may be able to watch or tamper with your traffic. Use mobile data for banking and important accounts.' },
  { id: 'w2', cat: 'Public Wi-Fi', title: 'Use a VPN on networks you do not trust', priority: 'Recommended',
    body: 'A VPN encrypts traffic between your device and the VPN server, which protects you from snooping on the local network. Choose a reputable paid provider.' },
]

const CLUES = [
  { id: 'sender', label: 'Fake sender domain', why: 'The sender looks like PayPal, but the domain is paypa1-secure-alerts.com, with a number 1 in place of the letter l. Real companies send from their own domain.' },
  { id: 'urgent', label: 'Urgent threat', why: 'Scammers create panic with deadlines and threats of account closure. Real services give you time and let you sign in on their official site.' },
  { id: 'link', label: 'Mismatched link', why: 'The link text claims to go to paypal.com, but hovering reveals a different address. Always check where a link really leads before clicking.' },
  { id: 'greeting', label: 'Generic greeting', why: 'Mass phishing emails say “Dear Customer” because the sender does not know your name. Companies you do business with usually address you personally.' },
]

const QUIZ = [
  { q: 'What does the padlock and “https” in your browser tell you?', opts: ['The website is definitely trustworthy', 'Your connection to the site is encrypted', 'The site has no ads or trackers', 'The site is owned by a large company'], a: 1,
    why: 'HTTPS encrypts data between you and the site. It does not prove the site is honest, since scam sites can use it too.' },
  { q: 'What is a cookie in web browsing?', opts: ['A virus hidden in a download', 'A small file a site stores to remember you', 'A type of browser extension', 'A built-in password manager'], a: 1,
    why: 'Cookies are small pieces of data that keep you signed in and remember settings. Third-party cookies can also be used to track you across sites.' },
  { q: 'What does DNS do?', opts: ['Encrypts your passwords', 'Blocks malicious websites', 'Translates domain names into IP addresses', 'Speeds up your Wi-Fi'], a: 2,
    why: 'DNS works like the internet’s phone book, turning names like example.com into the numbers computers use to connect.' },
  { q: 'You get an email saying your account will close in 24 hours unless you click a link. What should you do?', opts: ['Click quickly before it closes', 'Reply with your details to verify', 'Go to the official site yourself, or contact the company', 'Forward it to your contacts as a warning'], a: 2,
    why: 'Urgency is a classic phishing tactic. Visiting the official site directly keeps you away from fake links.' },
  { q: 'Which password is the strongest?', opts: ['Password123!', 'MyDogMax2020', 'Blue-Tractor-Lamp-Seven-Ocean', 'qwerty12345'], a: 2,
    why: 'Long, random passphrases are hard to guess and easy to remember. Common patterns and substitutions are cracked quickly.' },
]

/* ───────────── helpers ───────────── */
const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
function cleanSaved(x: Saved): Saved {
  const flags = (o: unknown) => (isObj(o) ? Object.fromEntries(Object.entries(o).filter(([, v]) => v === true)) as Record<string, boolean> : {})
  const best = typeof x.best === 'number' && isFinite(x.best) ? Math.min(QUIZ.length, Math.max(0, Math.floor(x.best))) : 0
  const inspected = Array.isArray(x.inspected) ? x.inspected.filter((v): v is string => typeof v === 'string').slice(-20) : []
  return { done: flags(x.done), clues: flags(x.clues), best, inspected }
}
function usePersisted<T>(key: string, init: T, clean?: (x: T) => T): [T, Dispatch<SetStateAction<T>>] {
  const [v, setV] = useState<T>(() => {
    try {
      const r = localStorage.getItem(key)
      const merged = r ? { ...init, ...JSON.parse(r) } : init
      return clean ? clean(merged) : merged
    } catch { return init }
  })
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(v)) } catch { /* storage unavailable */ } }, [key, v])
  return [v, setV]
}

const COMMON = ['password', '123456', 'qwerty', 'letmein', 'welcome', 'admin', 'iloveyou', 'abc123', 'monkey', 'dragon', 'summer', 'winter', 'sunshine', 'princess', 'football', 'master', 'shadow']
function fmtTime(sec: number): string {
  if (sec < 1) return 'Instantly'
  const units: [number, string][] = [[60, 'second'], [3600, 'minute'], [86400, 'hour'], [31557600, 'day']]
  if (sec < 60) return `${Math.round(sec)} seconds`
  if (sec < 3600) return `${Math.round(sec / 60)} minutes`
  if (sec < 86400) return `${Math.round(sec / 3600)} hours`
  if (sec < 31557600) return `${Math.round(sec / 86400)} days`
  void units
  const y = sec / 31557600
  if (y < 1000) return `${Math.round(y).toLocaleString()} years`
  if (y < 1e6) return `${Math.round(y / 1e3).toLocaleString()} thousand years`
  if (y < 1e9) return `${Math.round(y / 1e6).toLocaleString()} million years`
  if (y < 1e12) return `${Math.round(y / 1e9).toLocaleString()} billion years`
  return 'Longer than the age of the universe'
}
function analyze(pw: string) {
  const checks = { len: pw.length >= 12, upper: /[A-Z]/.test(pw), num: /\d/.test(pw), sym: /[^A-Za-z0-9]/.test(pw) }
  if (!pw) return { checks, level: -1, time: '', pct: 0 }
  const pool = (/[a-z]/.test(pw) ? 26 : 0) + (checks.upper ? 26 : 0) + (checks.num ? 10 : 0) + (checks.sym ? 33 : 0)
  let bits = pw.length * Math.log2(pool || 1)
  const low = pw.toLowerCase()
  if (COMMON.some(c => low.includes(c))) bits = Math.min(bits, 24)
  if (new Set(pw).size < pw.length / 2) bits *= 0.6
  if (/(0123|1234|2345|abcd|qwer|asdf)/i.test(pw)) bits -= 10
  bits = Math.max(bits, 1)
  const sec = Math.pow(2, bits) / 2 / 1e10 // 10 billion guesses per second, offline attack
  const level = bits < 28 ? 0 : bits < 40 ? 1 : bits < 60 ? 2 : bits < 80 ? 3 : 4
  return { checks, level, time: fmtTime(sec), pct: Math.min(100, Math.round((bits / 90) * 100)) }
}
const LEVELS = [
  { name: 'Very weak', color: '#F87171' }, { name: 'Weak', color: '#FB923C' }, { name: 'Fair', color: '#FBBF24' },
  { name: 'Strong', color: '#10B981' }, { name: 'Excellent', color: '#38BDF8' },
]

/* ───────────── app ───────────── */
function ResetControl({ onReset, disabled, label = 'Reset' }: { onReset: () => void; disabled?: boolean; label?: string }) {
  const [ask, setAsk] = useState(false)
  useEffect(() => {
    if (!ask) return
    const t = setTimeout(() => setAsk(false), 5000)
    return () => clearTimeout(t)
  }, [ask])
  if (ask) {
    return (
      <span className="confirm">
        <button className="btn danger small" onClick={() => { setAsk(false); onReset() }}>Confirm</button>
        <button className="btn ghost small" onClick={() => setAsk(false)}>Cancel</button>
      </span>
    )
  }
  return <button className="btn ghost small" disabled={disabled} onClick={() => setAsk(true)} title="Clear all saved progress">{label}</button>
}

export default function App() {
  const [s, setS] = usePersisted<Saved>('webguide:v1', DEFAULT, cleanSaved)
  const [tab, setTab] = useState<Tab>('web')
  const [runKey, setRunKey] = useState(0)

  const parts = [
    ITEMS.filter(x => s.done[x.id]).length,
    CLUES.filter(c => s.clues[c.id]).length,
    Math.min(s.best, QUIZ.length),
    Math.min(s.inspected.length, LINK_GOAL),
  ]
  const total = ITEMS.length + CLUES.length + QUIZ.length + LINK_GOAL
  const doneCount = parts.reduce((a, b) => a + b, 0)
  const pct = Math.round((doneCount / total) * 100)
  const complete = doneCount >= total
  const reset = () => { setS(DEFAULT); setRunKey(k => k + 1) }
  const tabs: [Tab, string][] = [['web', 'How the Web Works'], ['checklist', 'Safety Checklist'], ['lab', 'Safety Lab'], ['quiz', 'Knowledge Check']]

  return (
    <div className="app">
      <header className="nav">
        <div className="nav-inner">
          <div className="logo">
            <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
              <path d="M16 3l11 4v8c0 7-4.5 11.5-11 14C9.5 26.5 5 22 5 15V7l11-4z" fill="none" stroke="#38BDF8" strokeWidth="2" strokeLinejoin="round" />
              <path d="M11 16l4 4 7-8" fill="none" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>NetSafe Guide</span>
          </div>
          <nav className="tabs" role="tablist" aria-label="Sections">
            {tabs.map(([id, label]) => (
              <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'tab on' : 'tab'} onClick={() => setTab(id)}>{label}</button>
            ))}
          </nav>
          <div className="status">
            <div className="pill-score" title={`Checklist ${parts[0]}/${ITEMS.length} · Phishing clues ${parts[1]}/${CLUES.length} · Quiz ${parts[2]}/${QUIZ.length} · Links inspected ${parts[3]}/${LINK_GOAL}`}>
              <span className="pill-label">Readiness</span>
              <div className="meter" role="progressbar" aria-label="Readiness score" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${pct}%` }} /></div>
              <strong>{pct}%</strong>
            </div>
            <ResetControl onReset={reset} disabled={doneCount === 0} />
          </div>
        </div>
      </header>

      <main className="container">
        {complete && (
          <div className="banner" role="status">
            <span className="banner-icon" aria-hidden="true">✓</span>
            <div className="banner-text">
              <h2>100% ready. You completed every milestone.</h2>
              <p>Checklist, phishing clues, link inspections and the quiz are all done. Revisit the guide any time, or start over to practice again.</p>
            </div>
            <ResetControl onReset={reset} label="Reset progress" />
          </div>
        )}
        <div key={runKey}>
          {tab === 'web' && <WebTab />}
          {tab === 'checklist' && <Checklist done={s.done} onToggle={id => setS(p => ({ ...p, done: { ...p.done, [id]: !p.done[id] } }))} />}
          {tab === 'lab' && (
            <Lab clues={s.clues} inspected={s.inspected}
              onClue={id => setS(p => ({ ...p, clues: { ...p.clues, [id]: true } }))}
              onInspect={href => setS(p => (p.inspected.includes(href) ? p : { ...p, inspected: [...p.inspected, href].slice(-20) }))} />
          )}
          {tab === 'quiz' && <Quiz best={s.best} onFinish={n => setS(p => ({ ...p, best: Math.max(p.best, n) }))} />}
        </div>
      </main>
      <footer className="foot">Everything on this page runs in your browser. Nothing you type is sent anywhere.</footer>
    </div>
  )
}

function Head({ title, text }: { title: string; text: string }) {
  return <div className="head"><h1>{title}</h1><p>{text}</p></div>
}

/* ───────────── tab 1 ───────────── */
function WebTab() {
  const [i, setI] = useState(0)
  const st = STEPS[i]
  return (
    <section>
      <Head title="How the web works" text="Follow a single page request from your keyboard to your screen. Select any step to explore it." />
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
        <div className="badge-row"><span className="badge cyan">Step {st.id} of 5</span></div>
        <h2>{st.title}</h2>
        <p className="lead">{st.plain}</p>
        <div className="detail-grid">
          <div className="inset">
            <h3>Real-world analogy</h3>
            <p>{st.analogy}</p>
          </div>
          <div className="inset">
            <h3>Key takeaways</h3>
            <ul>{st.points.map(p => <li key={p}>{p}</li>)}</ul>
          </div>
        </div>
        <div className="step-nav">
          <button className="btn ghost" disabled={i === 0} onClick={() => setI(i - 1)}>Previous step</button>
          <button className="btn" disabled={i === STEPS.length - 1} onClick={() => setI(i + 1)}>Next step</button>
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
      <Head title="Security & privacy checklist" text={`Small habits that block most attacks. You have completed ${n} of ${ITEMS.length}.`} />
      <div className="filters">
        {(['All', ...CATS] as const).map(c => <button key={c} className={f === c ? 'chip on' : 'chip'} onClick={() => setF(c)}>{c}</button>)}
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
            <button className={done[x.id] ? 'btn big done' : 'btn big'} onClick={() => onToggle(x.id)} aria-pressed={!!done[x.id]}>
              {done[x.id] ? '✓ Completed' : 'Mark Complete'}
            </button>
          </article>
        ))}
      </div>
    </section>
  )
}

/* ───────────── tab 3 ───────────── */
function Lab({ clues, onClue, inspected, onInspect }: { clues: Record<string, boolean>; onClue: (id: string) => void; inspected: string[]; onInspect: (href: string) => void }) {
  return (
    <section>
      <Head title="Safety lab" text="Three hands-on tools. Test a password, spot a scam email, then take a link apart to see where it really goes." />
      <div className="grid2 lab">
        <PasswordTool />
        <PhishingTool clues={clues} onClue={onClue} />
        <LinkTool inspected={inspected} onInspect={onInspect} />
      </div>
    </section>
  )
}

const PW_SAMPLES = ['password123', 'Summer2024!', 'Tr0ub4dor&3', 'correct-horse-battery-staple']

function PasswordTool() {
  const [pw, setPw] = useState('')
  const [show, setShow] = useState(false)
  const r = useMemo(() => analyze(pw), [pw])
  const lv = r.level >= 0 ? LEVELS[r.level] : null
  const rows: [boolean, string][] = [[r.checks.len, '12 or more characters'], [r.checks.upper, 'An uppercase letter'], [r.checks.num, 'A number'], [r.checks.sym, 'A symbol']]
  return (
    <article className="card tool">
      <h2>Password strength tester</h2>
      <p className="muted intro">Try a sample password. It stays in this page and is never stored.</p>
      <div className="field">
        <input type={show ? 'text' : 'password'} value={pw} onChange={e => setPw(e.target.value)} placeholder="Type a sample password" autoComplete="off" spellCheck={false} aria-label="Sample password" />
        <button className="btn ghost small" onClick={() => setShow(!show)} aria-pressed={show}>{show ? 'Hide' : 'Show'}</button>
      </div>
      <div className="samples">
        <span className="muted">Try:</span>
        {PW_SAMPLES.map(x => <button key={x} className="chip tiny" onClick={() => { setPw(x); setShow(true) }}>{x}</button>)}
      </div>
      <div className="strength">
        <div className="sbar"><i style={{ width: `${r.pct}%`, background: lv?.color ?? 'transparent' }} /></div>
        <div className="srow">
          <strong style={{ color: lv?.color ?? '#CBD5E1' }}>{lv ? lv.name : 'Waiting for input'}</strong>
          <span>{lv ? `Crack time: ${r.time}` : 'Start typing to see an estimate'}</span>
        </div>
      </div>
      <ul className="checks">
        {rows.map(([ok, t]) => <li key={t} className={ok ? 'ok' : ''}><span aria-hidden="true">{ok ? '✓' : '○'}</span>{t}</li>)}
      </ul>
      <p className="muted note">Assumes an offline attacker making 10 billion guesses per second.</p>
    </article>
  )
}

function PhishingTool({ clues, onClue }: { clues: Record<string, boolean>; onClue: (id: string) => void }) {
  const [last, setLast] = useState<string | null>(null)
  const found = CLUES.filter(c => clues[c.id]).length
  const pick = (id: string) => { onClue(id); setLast(id) }
  const cls = (id: string) => `clue ${clues[id] ? 'found' : ''} ${last === id ? 'active' : ''}`
  const active = CLUES.find(c => c.id === last)
  return (
    <article className="card tool">
      <div className="tool-head">
        <h2>Spot the phishing email</h2>
        <span className="badge emerald">{found}/4 found</span>
      </div>
      <p className="muted intro">Select the four suspicious parts of this email. Hover the link to preview its real destination.</p>
      <div className="mail">
        <div className="mail-meta">
          <div><span>From</span>
            <button className={cls('sender')} onClick={() => pick('sender')}>PayPal Support &lt;security@paypa1-secure-alerts.com&gt;</button></div>
          <div><span>Subject</span>
            <button className={cls('urgent')} onClick={() => pick('urgent')}>URGENT: Your account will be closed in 24 hours</button></div>
        </div>
        <div className="mail-body">
          <p><button className={cls('greeting')} onClick={() => pick('greeting')}>Dear Customer,</button></p>
          <p>We noticed unusual activity on your account. To avoid permanent suspension, please confirm your details now.</p>
          <p className="linkwrap">
            <button className={`${cls('link')} link`} onClick={() => pick('link')}>https://www.paypal.com/verify-account</button>
            <span className="tip" role="tooltip">Real destination: http://paypa1-secure-alerts.com/login</span>
          </p>
          <p className="muted">Thank you,<br />Security Team</p>
        </div>
      </div>
      <ul className="legend">
        {CLUES.map(c => <li key={c.id} className={clues[c.id] ? 'ok' : ''}><span aria-hidden="true">{clues[c.id] ? '✓' : '○'}</span>{c.label}</li>)}
      </ul>
      <div className={`reveal ${active ? 'on' : ''}`} aria-live="polite">
        {active ? <><strong>{active.label}</strong><p>{active.why}</p></> : <p>Select a part of the email to learn why it is suspicious.</p>}
      </div>
      {found === 4 && <p className="success">Nice work. You found every red flag.</p>}
    </article>
  )
}

/* URL & link anatomy inspector */
const SAMPLES = [
  { label: 'Normal page', url: 'https://www.example.com/account/settings?tab=security#privacy' },
  { label: 'Fake PayPal', url: 'http://paypal.com.secure-login.account-verify.net/signin?id=8391' },
  { label: 'Lookalike domain', url: 'https://www.paypa1-support.com/verify' },
  { label: 'Hidden @ trick', url: 'https://accounts.google.com@198.51.100.23/login' },
  { label: 'Shortened link', url: 'https://bit.ly/3xAmPle' },
]
const TWO_LEVEL = new Set(['co.uk', 'org.uk', 'ac.uk', 'gov.uk', 'com.au', 'net.au', 'co.jp', 'co.in', 'com.br', 'co.nz', 'co.za'])
const BRANDS = ['paypal', 'google', 'apple', 'microsoft', 'amazon', 'netflix', 'facebook', 'instagram', 'chase', 'dhl', 'fedex']
const SHORTENERS = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'cutt.ly']
const RISKY_TLDS = ['zip', 'mov', 'top', 'xyz', 'click', 'tk', 'gq', 'ml', 'cf']
interface Seg { text: string; cls: string }
interface Part { label: string; value: string; cls: string; note: string }
interface Flag { level: 'warn' | 'bad'; text: string }
type Inspection = { error: string } | { href: string; segs: Seg[]; parts: Part[]; flags: Flag[]; verdict: 'ok' | 'warn' | 'bad' }

function inspect(raw: string): Inspection | null {
  const input = raw.trim()
  if (!input) return null
  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(input)
  let u: URL
  try { u = new URL(hasScheme ? input : 'https://' + input) } catch { return { error: 'That does not look like a valid link. Try something like https://example.com/page.' } }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return { error: 'Only web links (http and https) can be inspected here.' }

  const host = u.hostname
  const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith('[')
  const labels = host.split('.')
  let domain = host, sub = ''
  if (!isIp) {
    const n = labels.length >= 3 && TWO_LEVEL.has(labels.slice(-2).join('.')) ? 3 : 2
    domain = labels.slice(-n).join('.')
    sub = labels.slice(0, -n).join('.')
  }
  const tld = labels[labels.length - 1]
  const dLabel = domain.split('.')[0]
  const user = u.username ? `${u.username}${u.password ? ':' + u.password : ''}@` : ''
  const secure = u.protocol === 'https:'

  const segs: Seg[] = [{ text: `${u.protocol}//`, cls: 'proto' }]
  const parts: Part[] = [{ label: 'Protocol', value: u.protocol.replace(':', ''), cls: 'proto',
    note: secure ? 'Encrypts the connection. It does not prove the site is honest.' : 'No encryption. Others on the network can read or change what you send.' }]
  if (user) { segs.push({ text: user, cls: 'user' }); parts.push({ label: 'User info', value: user, cls: 'user', note: 'Browsers ignore this when choosing the site, which scammers abuse to hide the real destination.' }) }
  if (sub) { segs.push({ text: sub + '.', cls: 'sub' }); parts.push({ label: 'Subdomain', value: sub, cls: 'sub', note: 'Chosen freely by the domain owner. It can contain familiar brand names.' }) }
  segs.push({ text: domain, cls: 'domain' })
  parts.push({ label: isIp ? 'IP address' : 'Domain', value: domain, cls: 'domain', note: isIp ? 'A raw number instead of a name. Legitimate services rarely link this way.' : 'The part that decides who really owns the site. Read this first.' })
  if (u.port) { segs.push({ text: ':' + u.port, cls: 'port' }); parts.push({ label: 'Port', value: u.port, cls: 'port', note: 'A non-standard network port. Uncommon on everyday links.' }) }
  segs.push({ text: u.pathname, cls: 'path' })
  if (u.pathname.length > 1) parts.push({ label: 'Path', value: u.pathname, cls: 'path', note: 'The specific page or file on the site.' })
  if (u.search) { segs.push({ text: u.search, cls: 'query' }); parts.push({ label: 'Query', value: u.search, cls: 'query', note: 'Extra data passed to the page, such as tracking or session details.' }) }
  if (u.hash) { segs.push({ text: u.hash, cls: 'hash' }); parts.push({ label: 'Fragment', value: u.hash, cls: 'hash', note: 'Jumps to a spot on the page. It is never sent to the server.' }) }

  const flags: Flag[] = []
  if (!secure) flags.push({ level: 'warn', text: 'The link uses http, so the connection is not encrypted. Do not enter passwords or card details.' })
  if (user) flags.push({ level: 'bad', text: `The @ sign hides the real destination. Everything before it is ignored, and the browser actually goes to ${host}.` })
  if (isIp) flags.push({ level: 'bad', text: 'The address is a raw IP number instead of a domain name.' })
  if (host.includes('xn--')) flags.push({ level: 'warn', text: 'The domain uses punycode (xn--), which can imitate familiar letters from other alphabets.' })
  if (sub && sub.split('.').length >= 3) flags.push({ level: 'warn', text: 'Many subdomains are stacked in front of the domain. Scammers use this to bury the real name.' })
  const norm = dLabel.replace(/1/g, 'l').replace(/0/g, 'o').replace(/rn/g, 'm')
  const lookalike = BRANDS.find(b => norm.includes(b) && !dLabel.includes(b))
  const brand = BRANDS.find(b => host.includes(b) && !dLabel.includes(b))
  if (lookalike) flags.push({ level: 'bad', text: `The domain ${domain} imitates “${lookalike}” by swapping in lookalike characters.` })
  else if (brand) flags.push({ level: 'bad', text: `The link mentions “${brand}”, but the real domain is ${domain}, which is not ${brand}’s.` })
  if (SHORTENERS.includes(domain)) flags.push({ level: 'warn', text: 'This is a shortened link, so the final destination is hidden until you open it.' })
  if (RISKY_TLDS.includes(tld)) flags.push({ level: 'warn', text: `The .${tld} ending is frequently used in scams. That alone proves nothing, but be careful.` })
  if ((dLabel.match(/-/g) ?? []).length >= 2) flags.push({ level: 'warn', text: 'The domain name contains several hyphens, a common pattern in throwaway scam sites.' })
  if (u.href.length > 100) flags.push({ level: 'warn', text: 'The link is unusually long, which can hide the important parts.' })

  const verdict = flags.some(f => f.level === 'bad') ? 'bad' : flags.length ? 'warn' : 'ok'
  return { href: u.href, segs, parts, flags, verdict }
}

function LinkTool({ inspected, onInspect }: { inspected: string[]; onInspect: (href: string) => void }) {
  const [value, setValue] = useState(SAMPLES[1].url)
  const [active, setActive] = useState(SAMPLES[1].url)
  const result = useMemo(() => inspect(active), [active])
  const run = (u: string) => {
    setValue(u); setActive(u)
    const r = inspect(u)
    if (r && 'href' in r) onInspect(r.href)
  }
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => { if (e.key === 'Enter') run(value) }
  const vt = { ok: ['Looks normal', 'No red flags found. This check cannot verify a site’s reputation, so still be careful with sign-in pages.'], warn: ['Be cautious', 'Some details deserve a second look before you click.'], bad: ['Likely suspicious', 'Do not click or sign in. Go to the official site by typing its address yourself.'] } as const
  return (
    <article className="card tool span2">
      <div className="tool-head">
        <h2>URL & link anatomy inspector</h2>
        <span className="badge emerald">{Math.min(inspected.length, LINK_GOAL)}/{LINK_GOAL} inspected</span>
      </div>
      <p className="muted intro">Pick a sample or paste any link to see its parts and what stands out. The link is only analyzed as text and is never opened.</p>
      <div className="samples">
        {SAMPLES.map(x => <button key={x.label} className={`chip tiny ${active === x.url ? 'on' : ''}`} onClick={() => run(x.url)}>{x.label}</button>)}
      </div>
      <div className="field">
        <input type="text" value={value} onChange={e => setValue(e.target.value)} onKeyDown={onKey} placeholder="Paste a link, e.g. https://example.com/login" spellCheck={false} autoComplete="off" aria-label="Link to inspect" />
        <button className="btn" onClick={() => run(value)} disabled={!value.trim()}>Inspect</button>
      </div>

      {result === null && <div className="reveal"><p>Enter a link above to see its anatomy.</p></div>}
      {result && 'error' in result && <div className="reveal bad-box" role="alert"><p>{result.error}</p></div>}
      {result && 'href' in result && (
        <div className="inspect" aria-live="polite">
          <div className="url-line" aria-label="Link broken into colored parts">
            {result.segs.map((g, i) => <span key={i} className={`seg ${g.cls}`}>{g.text}</span>)}
          </div>
          <div className={`verdict ${result.verdict}`}>
            <strong>{vt[result.verdict][0]}</strong>
            <span>{vt[result.verdict][1]}</span>
          </div>
          <div className="inspect-grid">
            <div>
              <h3>Anatomy</h3>
              <ul className="parts">
                {result.parts.map(p => (
                  <li key={p.label}>
                    <span className={`dot ${p.cls}`} aria-hidden="true" />
                    <div><div className="part-top"><strong>{p.label}</strong><code>{p.value}</code></div><p>{p.note}</p></div>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3>What stands out</h3>
              {result.flags.length === 0
                ? <p className="muted">Nothing unusual in the structure of this link.</p>
                : <ul className="flags">{result.flags.map(f => <li key={f.text} className={f.level}><span aria-hidden="true">{f.level === 'bad' ? '!' : '•'}</span>{f.text}</li>)}</ul>}
            </div>
          </div>
        </div>
      )}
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

  const answer = (n: number) => { if (pick === null) { setPick(n); if (n === q.a) setScore(s => s + 1) } }
  const next = () => {
    if (i === QUIZ.length - 1) { setEnd(true); onFinish(score) } else { setI(i + 1); setPick(null) }
  }
  const restart = () => { setI(0); setPick(null); setScore(0); setEnd(false) }

  if (end) {
    const msg = score === 5 ? 'Perfect. You are well prepared.' : score >= 3 ? 'Solid foundation. Review the missed topics to sharpen up.' : 'A good start. Revisit the guide and try again.'
    return (
      <section>
        <Head title="Knowledge check" text="Quiz complete." />
        <article className="card summary">
          <div className="summary-row">
            <div className="ring" style={{ ['--p' as string]: `${(score / 5) * 100}%` }}><strong>{score}/5</strong></div>
            <div>
              <h2>{msg}</h2>
              <p className="muted">Your best score so far is {Math.max(best, score)}/5, and it counts toward your Readiness Score.</p>
            </div>
          </div>
          <button className="btn" onClick={restart}>Retake quiz</button>
        </article>
      </section>
    )
  }
  return (
    <section>
      <Head title="Knowledge check" text="Five questions on the essentials. You get an explanation after each answer." />
      <article className="card quiz">
        <div className="quiz-top">
          <span className="badge cyan">Question {i + 1} of {QUIZ.length}</span>
          <div className="meter thin"><i style={{ width: `${((i + (pick !== null ? 1 : 0)) / QUIZ.length) * 100}%` }} /></div>
        </div>
        <h2>{q.q}</h2>
        <div className="opts">
          {q.opts.map((o, n) => {
            const state = pick === null ? '' : n === q.a ? 'right' : n === pick ? 'wrong' : 'dim'
            return (
              <button key={o} className={`opt ${state}`} onClick={() => answer(n)} disabled={pick !== null}>
                <span className="letter">{pick !== null && n === q.a ? '✓' : pick === n ? '✕' : String.fromCharCode(65 + n)}</span>{o}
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
        <div className="step-nav"><span className="muted">Score: {score}</span>
          <button className="btn" onClick={next} disabled={pick === null}>{i === QUIZ.length - 1 ? 'See results' : 'Next question'}</button>
        </div>
      </article>
    </section>
  )
}

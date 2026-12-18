// Quang Thong · musician one-pager. No build step, no dependencies.

// ---------------------------------------------------------------
// Settings you may want to change
// ---------------------------------------------------------------
const CONFIG = {
  // Contact (built from parts so simple scrapers don't pick it up)
  email: ['quangthong3005', 'gmail.com'].join('@'),
  phone: '0775525482', // Vietnamese number, used for Zalo and WhatsApp
  // Social links. Add yours and they appear under "Reach me directly", e.g.
  // { label: 'Instagram', url: 'https://instagram.com/...' }
  socials: [],
  // Live data from the same Firebase project as the Dynamites site and the old portfolio.
  firebase: {
    projectId: 'dynamite-d6601',
    apiKey: 'AIzaSyBl5PzpYJgXfVh4NGHiSq_DYXYd_9DVCKc',
  },
  // Which shows from the shared calendar to list here: personal ('qt'), shared ('both') and band shows.
  showScopes: ['qt', 'both', 'band'],
}

const $ = (s, r = document) => r.querySelector(s)
const $$ = (s, r = document) => [...r.querySelectorAll(s)]
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e }
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches

$('#year').textContent = new Date().getFullYear()

// ---------- reveal on scroll ----------
const rv = $$('.rv')
rv.forEach((n) => {
  const sibs = [...n.parentElement.children].filter((c) => c.classList.contains('rv'))
  n.style.setProperty('--d', Math.min(sibs.indexOf(n), 6) * 0.08 + 's')
})
if (reduce || !('IntersectionObserver' in window)) rv.forEach((n) => n.classList.add('in'))
else {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.06 })
  rv.forEach((n) => io.observe(n))
}

// ---------- nav: solid on scroll, highlight current section ----------
const nav = $('#nav')
const onScroll = () => nav.classList.toggle('solid', scrollY > 40)
addEventListener('scroll', onScroll, { passive: true }); onScroll()
if ('IntersectionObserver' in window) {
  const links = new Map($$('.nav nav a').map((a) => [a.getAttribute('href').slice(1), a]))
  const so = new IntersectionObserver((es) => es.forEach((e) => {
    const a = links.get(e.target.id); if (!a) return
    if (e.isIntersecting) { links.forEach((l) => l.classList.remove('on')); a.classList.add('on') }
  }), { rootMargin: '-45% 0px -50% 0px' })
  $$('main section[id]').forEach((s) => so.observe(s))
}

// ---------- spotlight follows the pointer in the hero ----------
const spot = $('.hero .spot')
if (spot && !reduce && matchMedia('(pointer: fine)').matches) {
  $('.hero').addEventListener('pointermove', (e) => {
    const x = (e.clientX / innerWidth - 0.5) * 18, y = (e.clientY / innerHeight - 0.5) * 12
    spot.style.setProperty('--mx', x + 'vw'); spot.style.setProperty('--my', y + 'vh')
  })
}

// ---------- the little piano ----------
const keysBox = $('#keys')
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const START = 48 // C3 (MIDI 48)
const COUNT = 25 // two octaves + top C
const LETTERS = 'awsedftgyhujk' // computer keys play C4 to C5
let ctx, bus
function audio() {
  if (ctx) return ctx
  ctx = new (window.AudioContext || window.webkitAudioContext)()
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4
  bus = ctx.createGain(); bus.gain.value = 0.55
  // a short, warm room
  const verb = ctx.createConvolver(); const len = ctx.sampleRate * 1.6
  const ir = ctx.createBuffer(2, len, ctx.sampleRate)
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3) }
  verb.buffer = ir; const wet = ctx.createGain(); wet.gain.value = 0.22
  bus.connect(comp); bus.connect(verb); verb.connect(wet); wet.connect(comp); comp.connect(ctx.destination)
  return ctx
}
function playNote(midi) { // a soft electric-piano tone
  const a = audio(); if (a.state === 'suspended') a.resume()
  const f = 440 * Math.pow(2, (midi - 69) / 12), t = a.currentTime
  const out = a.createGain(); out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(0.5, t + 0.006); out.gain.exponentialRampToValueAtTime(0.18, t + 0.35); out.gain.exponentialRampToValueAtTime(0.0001, t + 2.4)
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(Math.min(6000, f * 9), t); lp.frequency.exponentialRampToValueAtTime(Math.max(500, f * 2), t + 1.2)
  ;[[1, 1, 'sine'], [2, 0.32, 'sine'], [3.99, 0.08, 'triangle'], [1.003, 0.4, 'triangle']].forEach(([m, g, type]) => {
    const o = a.createOscillator(); o.type = type; o.frequency.value = f * m
    const og = a.createGain(); og.gain.value = g
    o.connect(og); og.connect(lp); o.start(t); o.stop(t + 2.5)
  })
  lp.connect(out); out.connect(bus)
}
if (keysBox) {
  const whites = []
  for (let i = 0; i < COUNT; i++) { const n = START + i; if (!NAMES[n % 12].includes('#')) whites.push(n) }
  const byMidi = new Map()
  whites.forEach((n) => {
    const b = el('button', 'key w'); b.type = 'button'; b.dataset.midi = n
    b.setAttribute('aria-label', NAMES[n % 12] + (Math.floor(n / 12) - 1)); b.tabIndex = -1
    keysBox.append(b); byMidi.set(n, b)
  })
  whites.forEach((n, i) => {
    const s = n + 1
    if (s < START + COUNT && NAMES[s % 12].includes('#')) {
      const b = el('button', 'key b'); b.type = 'button'; b.dataset.midi = s
      b.setAttribute('aria-label', NAMES[s % 12] + (Math.floor(s / 12) - 1)); b.tabIndex = -1
      b.style.left = ((i + 1) / whites.length) * 100 + '%'
      keysBox.append(b); byMidi.set(s, b)
    }
  })
  byMidi.get(60).tabIndex = 0 // middle C is the one tab stop; arrows move along
  const hit = (k) => { if (!k) return; playNote(+k.dataset.midi); k.classList.add('on'); clearTimeout(k._t); k._t = setTimeout(() => k.classList.remove('on'), 260) }
  let down = false, last = null
  keysBox.addEventListener('pointerdown', (e) => { const k = e.target.closest('.key'); if (!k) return; down = true; last = k; hit(k); keysBox.setPointerCapture?.(e.pointerId) })
  keysBox.addEventListener('pointermove', (e) => {
    if (!down) return
    const k = document.elementFromPoint(e.clientX, e.clientY)?.closest('.key')
    if (k && k !== last && keysBox.contains(k)) { last = k; hit(k) }
  })
  const up = () => { down = false; last = null }
  addEventListener('pointerup', up); addEventListener('pointercancel', up)
  keysBox.addEventListener('keydown', (e) => {
    const k = e.target.closest('.key'); if (!k) return
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hit(k) }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      const next = byMidi.get(+k.dataset.midi + (e.key === 'ArrowRight' ? 1 : -1))
      if (next) { k.tabIndex = -1; next.tabIndex = 0; next.focus(); hit(next) }
    }
  })
  // computer keyboard plays while the piano is on screen
  let pianoVisible = true
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { pianoVisible = e.isIntersecting }).observe(keysBox)
  addEventListener('keydown', (e) => {
    if (!pianoVisible || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
    if (e.target.closest('input, textarea, button, a, video')) return
    const i = LETTERS.indexOf(e.key.toLowerCase())
    if (i >= 0) hit(byMidi.get(START + 12 + i))
  })
}

// ---------- video ----------
const player = $('#player'), video = $('#video'), playBtn = $('#playBtn')
playBtn?.addEventListener('click', () => { player.classList.add('playing'); video.play().catch(() => {}); video.focus() })
video?.addEventListener('ended', () => player.classList.remove('playing'))

// ---------- live data (Firestore REST, public reads) ----------
const FS = `https://firestore.googleapis.com/v1/projects/${CONFIG.firebase.projectId}/databases/(default)/documents`
const val = (f) => (f ? f.stringValue ?? f.integerValue ?? f.timestampValue ?? f.booleanValue ?? '' : '')
const flat = (doc) => Object.fromEntries(Object.entries(doc.fields || {}).map(([k, v]) => [k, val(v)]))
const pad = (n) => String(n).padStart(2, '0')
const dkey = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
const parse = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d) }
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const KINDS = { band: 'Live band', collab: 'Collab', solo: 'Solo', session: 'Session' }
const safeLink = (u) => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : '' } catch { return '' } }
const when = (s) => { const d = parse(s.date); const [h, m] = (s.start || '23:59').split(':').map(Number); d.setHours(h || 0, m || 0); return d }

const SHOW_CACHE = 'qt-shows-v1'
function renderShows(rows) {
  const list = $('#showList'), pill = $('#nextShow')
  const now = new Date(), today = dkey(now), to = dkey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7)) // next 7 days only, like the band site
  const empty = (html) => { const li = el('li', 'show-empty'); li.innerHTML = html; list.replaceChildren(li) }
  const shows = rows
    .filter((s) => CONFIG.showScopes.includes(s.scope || 'band') && s.date && s.date >= today && s.date <= to)
    .filter((s) => (s.start ? when(s) > new Date(now - 3 * 3600e3) : true))
    .sort((a, b) => when(a) - when(b))
    .slice(0, 8)
  if (!shows.length) { empty('No dates posted right now. <a href="#contact">Ask me about yours.</a>'); if (pill) pill.hidden = true; return }
  list.replaceChildren(...shows.map((s) => {
    const href = safeLink(s.link)
    const li = el('li')
    const row = el(href ? 'a' : 'div', 'show-row' + (s.date === today ? ' today' : ''))
    if (href) { row.href = href; row.target = '_blank'; row.rel = 'noopener' }
    const d = parse(s.date)
    const date = el('div', 'show-date'); date.append(el('b', '', pad(d.getDate())), el('small', '', DAYS[d.getDay()] + ' · ' + MONTHS[d.getMonth()]))
    const main = el('div', 'show-main'); main.append(el('b', '', s.title || 'Live show'))
    const sub = [s.with && s.with !== s.title ? 'with ' + s.with : '', [s.venue, s.city].filter(Boolean).join(', '), s.start ? s.start + (s.end ? '–' + s.end : '') : ''].filter(Boolean).join('  ·  ')
    if (sub) main.append(el('small', '', sub))
    const tag = el('span', 'show-tag', s.date === today ? 'Tonight' : (s.scope === 'band' && !s.with ? 'Dynamites' : KINDS[s.kind] || 'Live'))
    row.append(date, main, tag); li.append(row); return li
  }))
  const next = shows[0]
  if (next && pill) {
    const d = parse(next.date), diff = Math.round((parse(next.date) - parse(today)) / 864e5)
    const label = diff === 0 ? 'Tonight' : diff === 1 ? 'Tomorrow' : DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()]
    pill.replaceChildren(el('i', 'live-dot'), el('b', '', 'Next show · ' + label), el('span', '', next.title || ''))
    pill.hidden = false
  }
}
async function loadShows() {
  // 1. Show the last list this visitor saw right away (kept for 3 days), so the section is never empty.
  let cached = null
  try { cached = JSON.parse(localStorage.getItem(SHOW_CACHE) || 'null') } catch {}
  if (cached && Date.now() - cached.at < 3 * 864e5 && Array.isArray(cached.rows)) renderShows(cached.rows)
  // 2. Use the request started in the page head (index.html), or start one now.
  const now = new Date()
  const req = window.__shows || fetch(`${FS}:runQuery?key=${CONFIG.firebase.apiKey}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'shows' }], where: { compositeFilter: { op: 'AND', filters: [
      { fieldFilter: { field: { fieldPath: 'date' }, op: 'GREATER_THAN_OR_EQUAL', value: { stringValue: dkey(now) } } },
      { fieldFilter: { field: { fieldPath: 'date' }, op: 'LESS_THAN_OR_EQUAL', value: { stringValue: dkey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7)) } } },
    ] } }, limit: 100 } }),
  }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json() })
  try {
    const rows = (await req).filter((x) => x.document).map((x) => flat(x.document))
    renderShows(rows)
    try { localStorage.setItem(SHOW_CACHE, JSON.stringify({ at: Date.now(), rows })) } catch {}
  } catch {
    if (cached) return
    const note = $('#liveNote'); note.classList.add('off'); note.lastChild.textContent = ' Calendar offline'
    const li = el('li', 'show-empty'); li.innerHTML = 'Dates are on their way. <a href="#contact">Ask me about yours.</a>'; $('#showList').replaceChildren(li)
  }
}

async function loadVideos() {
  try {
    const r = await fetch(`${FS}/qtvideos?key=${CONFIG.firebase.apiKey}&pageSize=12`)
    if (!r.ok) return
    const docs = ((await r.json()).documents || []).map(flat).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    const grid = $('#ytGrid')
    docs.forEach(({ ytId: id, title }) => {
      if (!/^[\w-]{11}$/.test(id || '')) return
      const b = el('button', 'yt'); b.type = 'button'; b.setAttribute('aria-label', 'Play ' + (title || 'video'))
      b.style.backgroundImage = `url(https://i.ytimg.com/vi/${id}/hqdefault.jpg)`
      b.append(el('span', 't', title || 'Video'))
      b.addEventListener('click', () => {
        const f = document.createElement('iframe')
        f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`; f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true; f.title = title || 'Video'
        b.replaceChildren(f)
      }, { once: true })
      grid.append(b)
    })
    grid.hidden = !grid.children.length
  } catch { /* the local video is enough */ }
}

const idle = window.requestIdleCallback || ((f) => setTimeout(f, 400))
loadShows()
idle(loadVideos)

// ---------- contact ----------
const mail = $('#mailLink'), zalo = $('#zaloLink')
function applyContact() {
  mail.href = 'mailto:' + CONFIG.email; $('#mailText').textContent = CONFIG.email
  zalo.href = 'https://zalo.me/' + CONFIG.phone; $('#phoneText').textContent = CONFIG.phone.replace(/(\d{4})(\d{3})(\d{3})/, '$1 $2 $3')
  const box = $('#socials'); box.replaceChildren()
  CONFIG.socials.forEach((s) => { const u = safeLink(s.url); if (!u) return; const a = el('a', 'btn btn-ghost btn-sm', s.label + ' ↗'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; box.append(a) })
  box.hidden = !box.children.length
}
applyContact()

// ---------- texts, contacts and photos set on the admin page ----------
const BAND_URL = 'https://quangthong3005-ai.github.io/Dynamite-band/'
function setText(node, text, linkBand) {
  if (!linkBand || !text.includes('Dynamites Band')) { node.textContent = text; return }
  node.replaceChildren()
  text.split('Dynamites Band').forEach((t, i, all) => {
    node.append(t)
    if (i < all.length - 1) { const a = el('a', '', 'Dynamites Band'); a.href = BAND_URL; a.target = '_blank'; a.rel = 'noopener'; node.append(a) }
  })
}
async function loadContent() {
  try {
    const r = await fetch(`${FS}/site/qt?key=${CONFIG.firebase.apiKey}`)
    if (!r.ok) return
    const c = flat(await r.json())
    $$('[data-k]').forEach((n) => { const t = String(c[n.dataset.k] || '').trim(); if (t) setText(n, t, n.dataset.k === 'about1') })
    const em = String(c.email || '').trim()
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) CONFIG.email = em
    const ph = String(c.phone || '').replace(/\D/g, '')
    if (/^0\d{9}$/.test(ph)) CONFIG.phone = ph
    if (typeof c.socials === 'string') {
      CONFIG.socials = c.socials.split('\n').map((l) => l.split('|').map((x) => x.trim())).filter(([a, b]) => a && b).map(([label, url]) => ({ label, url }))
    }
    applyContact()
  } catch { /* keep the built-in texts */ }
}
async function loadPhotos() {
  try {
    const r = await fetch(`${FS}/qtphotos?key=${CONFIG.firebase.apiKey}&pageSize=40`)
    if (!r.ok) return
    const docs = ((await r.json()).documents || []).map(flat).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    const gal = $('#gal')
    docs.forEach((p) => {
      if (!/^data:image\/(jpeg|png|webp);base64,/.test(p.src || '')) return
      const f = el('figure', 'g rv in'); const img = el('img'); img.src = p.src; img.alt = p.caption || 'Photo of Quang Thong'; img.loading = 'lazy'
      f.append(img); if (p.caption) f.append(el('figcaption', '', p.caption))
      gal.append(f)
    })
  } catch { /* the built-in photos are enough */ }
}
loadContent()
idle(loadPhotos)

const form = $('#contactForm'), fnote = $('#formNote')
const SUBJECT = 'Hi Quang Thong, about a show'
function compose() {
  const d = new FormData(form)
  const v = { name: String(d.get('name') || '').trim(), contact: String(d.get('contact') || '').trim(), message: String(d.get('message') || '').trim() }
  if (!v.name || !v.contact || !v.message) { fnote.textContent = 'Please add your name, how to reach you and a few words about the gig.'; return null }
  return 'Hi Quang Thong,\n\n' + v.message + '\n\n' + v.name + '\n' + v.contact
}
function send(via) {
  const body = compose(); if (!body) return
  const intl = '84' + CONFIG.phone.slice(1)
  if (via === 'email') { location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(SUBJECT)}&body=${encodeURIComponent(body)}`; fnote.textContent = 'Your email app should open with the message ready.' }
  if (via === 'gmail') { open(`https://mail.google.com/mail/?view=cm&fs=1&to=${CONFIG.email}&su=${encodeURIComponent(SUBJECT)}&body=${encodeURIComponent(body)}`, '_blank', 'noopener'); fnote.textContent = 'Gmail opened in a new tab. Press Send there.' }
  if (via === 'whatsapp') { open(`https://wa.me/${intl}?text=${encodeURIComponent(body)}`, '_blank', 'noopener'); fnote.textContent = 'WhatsApp opened with your message ready.' }
  if (via === 'zalo') { navigator.clipboard?.writeText(body).catch(() => {}); open('https://zalo.me/' + CONFIG.phone, '_blank', 'noopener'); fnote.textContent = 'Zalo opened. Your message is copied, just paste it into the chat.' }
}
form.addEventListener('submit', (e) => { e.preventDefault(); send('email') })
$$('[data-via]', form).forEach((b) => { if (b.type !== 'submit') b.addEventListener('click', () => send(b.dataset.via)) })

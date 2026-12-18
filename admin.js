// Admin page for the musician one-pager. Same Firebase project and rules as the Dynamites site.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js'
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js'
import {
  getFirestore, doc, getDoc, setDoc, addDoc, updateDoc, deleteDoc, collection, query, where, orderBy, onSnapshot, serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js'

const app = initializeApp({
  apiKey: 'AIzaSyBl5PzpYJgXfVh4NGHiSq_DYXYd_9DVCKc',
  authDomain: 'dynamite-d6601.firebaseapp.com',
  projectId: 'dynamite-d6601',
  appId: '1:500239757346:web:b4f45ef228306c628eda7b',
})
const auth = getAuth(app)
const db = getFirestore(app)
const OWNER = ['quangthong3005', 'gmail.com'].join('@')

const $ = (s, r = document) => r.querySelector(s)
const $$ = (s, r = document) => [...r.querySelectorAll(s)]
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e }
const say = (id, text, bad) => { const m = $('#' + id); m.textContent = text; m.classList.toggle('bad', !!bad) }
const pad = (n) => String(n).padStart(2, '0')
const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) }

// ---------- sign in ----------
$('#signIn').addEventListener('click', () => signInWithPopup(auth, new GoogleAuthProvider()).catch((e) => {
  if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') $('#gateMsg').textContent = 'Không đăng nhập được: ' + (e.code || e.message)
}))
$('#signOut').addEventListener('click', () => signOut(auth))

async function allowed(user) {
  if (!user || !user.email || !user.emailVerified) return false
  const email = user.email.toLowerCase()
  if (email === OWNER) return true
  try { return (await getDoc(doc(db, 'editors', email))).exists() } catch { return false }
}

let stops = []
onAuthStateChanged(auth, async (user) => {
  stops.forEach((f) => f()); stops = []
  $('#signOut').hidden = !user
  $('#who').textContent = user?.email || ''
  if (!user) { $('#app').hidden = true; $('#gate').hidden = false; $('#signIn').hidden = false; $('#gateMsg').textContent = 'Đăng nhập bằng tài khoản Google bạn dùng cho trang admin Dynamites.'; return }
  if (!(await allowed(user))) {
    $('#app').hidden = true; $('#gate').hidden = false; $('#signIn').hidden = true
    $('#gateMsg').textContent = 'Tài khoản ' + user.email + ' chưa có quyền sửa trang này. Đăng xuất rồi đăng nhập bằng tài khoản khác.'
    return
  }
  $('#gate').hidden = true; $('#app').hidden = false
  loadTexts(); watchShows(); watchVideos(); watchPhotos()
})

// ---------- tabs ----------
$$('[data-tab]').forEach((b) => b.addEventListener('click', () => {
  $$('[data-tab]').forEach((x) => x.setAttribute('aria-selected', String(x === b)))
  $$('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== b.dataset.tab })
}))

// ---------- texts ----------
const TEXT_KEYS = ['roles', 'lead', 'about1', 'about2', 'about3', 'f1l', 'f1v', 'f2l', 'f2v', 'f3l', 'f3v', 'f4l', 'f4v', 'contactLead']
const tf = $('#textForm')
async function pageDefaults() {
  try {
    const html = await (await fetch('./?admin=' + Date.now())).text()
    const page = new DOMParser().parseFromString(html, 'text/html')
    const out = {}
    $$('[data-k]', page).forEach((n) => { out[n.dataset.k] = n.textContent.replace(/\s+/g, ' ').trim() })
    return out
  } catch { return {} }
}
async function loadTexts() {
  say('textMsg', 'Đang tải…')
  const [snap, defs] = await Promise.all([getDoc(doc(db, 'site', 'qt')).catch(() => null), pageDefaults()])
  const saved = snap?.exists() ? snap.data() : {}
  TEXT_KEYS.forEach((k) => { tf.elements[k].value = saved[k] || defs[k] || '' })
  tf.elements.email.value = saved.email || OWNER
  tf.elements.phone.value = saved.phone || '0775525482'
  tf.elements.socials.value = saved.socials || ''
  say('textMsg', snap?.exists() ? '' : 'Đang hiện chữ mặc định của trang.')
}
tf.addEventListener('submit', async (e) => {
  e.preventDefault()
  const data = {}
  TEXT_KEYS.forEach((k) => { data[k] = tf.elements[k].value.trim() })
  data.email = tf.elements.email.value.trim()
  data.phone = tf.elements.phone.value.replace(/\D/g, '')
  if (data.phone && !/^0\d{9}$/.test(data.phone)) return say('textMsg', 'Số điện thoại cần 10 số, bắt đầu bằng 0.', true)
  const lines = tf.elements.socials.value.split('\n').map((l) => l.trim()).filter(Boolean)
  for (const l of lines) {
    const [label, url] = l.split('|').map((x) => (x || '').trim())
    if (!label || !/^https?:\/\/\S+$/.test(url || '')) return say('textMsg', 'Dòng mạng xã hội chưa đúng: "' + l + '". Viết dạng Tên | https://...', true)
  }
  data.socials = lines.join('\n')
  data.updatedAt = serverTimestamp()
  $('#textSave').disabled = true; say('textMsg', 'Đang lưu…')
  try { await setDoc(doc(db, 'site', 'qt'), data); say('textMsg', 'Đã lưu. Tải lại trang chính để thấy thay đổi.') } catch (err) { say('textMsg', 'Không lưu được: ' + (err.code || err.message), true) }
  $('#textSave').disabled = false
})

// ---------- shows ----------
const sf = $('#showForm')
const SCOPES = { qt: 'Riêng tôi', both: 'Cả hai', band: 'Dynamites' }
const SHOW_FIELDS = ['title', 'date', 'start', 'end', 'with', 'venue', 'city', 'link', 'note', 'scope', 'kind']
let editing = null
function resetShow() {
  editing = null; sf.reset(); sf.elements.scope.value = 'qt'; sf.elements.kind.value = 'solo'
  $('#showSave').textContent = 'Thêm show'; $('#showCancel').hidden = true
}
$('#showCancel').addEventListener('click', () => { resetShow(); say('showMsg', '') })
sf.addEventListener('submit', async (e) => {
  e.preventDefault()
  const data = {}
  SHOW_FIELDS.forEach((k) => { const v = sf.elements[k].value.trim(); if (v) data[k] = v })
  if (data.link && !/^https?:\/\//.test(data.link)) return say('showMsg', 'Link cần bắt đầu bằng https://', true)
  $('#showSave').disabled = true; say('showMsg', 'Đang lưu…')
  try {
    if (editing) {
      const clear = Object.fromEntries(SHOW_FIELDS.filter((k) => !(k in data)).map((k) => [k, '']))
      await updateDoc(doc(db, 'shows', editing), { ...clear, ...data })
      say('showMsg', 'Đã sửa show.')
    } else {
      await addDoc(collection(db, 'shows'), { ...data, createdAt: serverTimestamp() })
      say('showMsg', 'Đã thêm show.')
    }
    resetShow()
  } catch (err) { say('showMsg', 'Không lưu được: ' + (err.code || err.message), true) }
  $('#showSave').disabled = false
})
function watchShows() {
  const q = query(collection(db, 'shows'), where('date', '>=', today()), orderBy('date'))
  stops.push(onSnapshot(q, (snap) => {
    const box = $('#showList'); box.replaceChildren()
    snap.docs.forEach((d) => {
      const s = d.data()
      const li = el('li', 'row')
      const info = el('div', 'info')
      info.append(el('b', '', s.title || 'Show'))
      info.append(el('small', '', [s.date, s.start ? s.start + (s.end ? '–' + s.end : '') : '', [s.venue, s.city].filter(Boolean).join(', ')].filter(Boolean).join(' · ')))
      const tags = el('div', 'tags')
      tags.append(el('span', 'tag ' + (s.scope || 'band'), SCOPES[s.scope || 'band']))
      if (s.seriesId) tags.append(el('span', 'tag', 'Hàng tuần'))
      const act = el('div', 'act')
      const edit = el('button', 'btn ghost sm', 'Sửa')
      edit.addEventListener('click', () => {
        editing = d.id
        SHOW_FIELDS.forEach((k) => { sf.elements[k].value = s[k] || '' })
        if (!s.scope) sf.elements.scope.value = 'band'
        if (!s.kind) sf.elements.kind.value = 'band'
        $('#showSave').textContent = 'Lưu thay đổi'; $('#showCancel').hidden = false
        say('showMsg', s.seriesId ? 'Show này thuộc chuỗi hàng tuần. Sửa ở đây chỉ đổi riêng ngày này.' : '')
        sf.scrollIntoView({ behavior: 'smooth' })
      })
      const del = el('button', 'btn ghost sm danger', 'Xoá')
      del.addEventListener('click', async () => {
        if (!confirm('Xoá show "' + (s.title || '') + '" ngày ' + s.date + '? Show này cũng biến mất khỏi web Dynamites nếu đang hiện ở đó.')) return
        try { await deleteDoc(doc(db, 'shows', d.id)) } catch (err) { alert('Không xoá được: ' + (err.code || err.message)) }
      })
      act.append(edit, del)
      li.append(info, tags, act); box.append(li)
    })
    if (!snap.size) box.append(el('li', 'empty', 'Chưa có show nào sắp tới.'))
  }, () => { $('#showList').replaceChildren(el('li', 'empty', 'Không tải được lịch.')) }))
}

// ---------- videos ----------
const vf = $('#videoForm')
function ytId(s) {
  s = s.trim()
  if (/^[\w-]{11}$/.test(s)) return s
  try {
    const u = new URL(s)
    if (u.hostname.endsWith('youtu.be')) return u.pathname.slice(1, 12)
    if (u.searchParams.get('v')) return u.searchParams.get('v').slice(0, 11)
    const m = u.pathname.match(/\/(?:embed|shorts|live)\/([\w-]{11})/)
    return m ? m[1] : ''
  } catch { return '' }
}
vf.addEventListener('submit', async (e) => {
  e.preventDefault()
  const id = ytId(vf.elements.url.value)
  if (!/^[\w-]{11}$/.test(id)) return say('videoMsg', 'Không đọc được link YouTube này.', true)
  $('#videoSave').disabled = true; say('videoMsg', 'Đang lưu…')
  try {
    await addDoc(collection(db, 'qtvideos'), { ytId: id, title: vf.elements.title.value.trim().slice(0, 100), createdAt: serverTimestamp() })
    vf.reset(); say('videoMsg', 'Đã thêm video.')
  } catch (err) { say('videoMsg', 'Không lưu được: ' + (err.code || err.message), true) }
  $('#videoSave').disabled = false
})
function watchVideos() {
  stops.push(onSnapshot(query(collection(db, 'qtvideos'), orderBy('createdAt', 'desc')), (snap) => {
    const box = $('#videoList'); box.replaceChildren()
    snap.docs.forEach((d) => {
      const v = d.data()
      const li = el('li', 'card')
      const img = el('img'); img.src = `https://i.ytimg.com/vi/${v.ytId}/mqdefault.jpg`; img.alt = ''
      const del = el('button', 'btn ghost sm danger', 'Xoá')
      del.addEventListener('click', async () => { if (confirm('Xoá video này khỏi trang?')) { try { await deleteDoc(doc(db, 'qtvideos', d.id)) } catch (err) { alert('Không xoá được: ' + (err.code || err.message)) } } })
      li.append(img, el('b', '', v.title || v.ytId), del); box.append(li)
    })
    if (!snap.size) box.append(el('li', 'empty', 'Chưa có video nào. Trang đang dùng video có sẵn.'))
  }))
}

// ---------- photos ----------
const pf = $('#photoForm')
const LIMIT = 900000 // rules allow < 950000 characters
function loadImage(file) {
  return new Promise((ok, bad) => {
    const url = URL.createObjectURL(file); const img = new Image()
    img.onload = () => { URL.revokeObjectURL(url); ok(img) }
    img.onerror = () => { URL.revokeObjectURL(url); bad(new Error('not an image')) }
    img.src = url
  })
}
async function toDataUrl(file) {
  const img = await loadImage(file)
  for (const max of [1600, 1280, 1024, 800]) {
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight))
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k)
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
    for (const q of [0.85, 0.75, 0.65, 0.55]) { const s = c.toDataURL('image/jpeg', q); if (s.length < LIMIT) return s }
  }
  throw new Error('too big')
}
pf.addEventListener('submit', async (e) => {
  e.preventDefault()
  const files = [...pf.elements.files.files]; if (!files.length) return
  const caption = pf.elements.caption.value.trim().slice(0, 80)
  $('#photoSave').disabled = true
  let done = 0
  for (const f of files) {
    say('photoMsg', 'Đang tải ' + (done + 1) + '/' + files.length + '…')
    try { await addDoc(collection(db, 'qtphotos'), { src: await toDataUrl(f), caption, createdAt: serverTimestamp() }); done++ } catch (err) { say('photoMsg', 'Không tải được ' + f.name + ': ' + (err.code || err.message), true); $('#photoSave').disabled = false; return }
  }
  pf.reset(); say('photoMsg', 'Đã thêm ' + done + ' ảnh.'); $('#photoSave').disabled = false
})
function watchPhotos() {
  stops.push(onSnapshot(query(collection(db, 'qtphotos'), orderBy('createdAt', 'desc')), (snap) => {
    const box = $('#photoList'); box.replaceChildren()
    snap.docs.forEach((d) => {
      const p = d.data()
      const li = el('li', 'card')
      const img = el('img'); img.src = p.src; img.alt = ''
      const cap = el('input'); cap.value = p.caption || ''; cap.maxLength = 80; cap.placeholder = 'Chú thích'; cap.setAttribute('aria-label', 'Chú thích')
      const save = el('button', 'btn ghost sm', 'Lưu chú thích')
      save.addEventListener('click', async () => { try { await updateDoc(doc(db, 'qtphotos', d.id), { caption: cap.value.trim().slice(0, 80) }); save.textContent = 'Đã lưu' } catch (err) { alert('Không lưu được: ' + (err.code || err.message)) } })
      cap.addEventListener('input', () => { save.textContent = 'Lưu chú thích' })
      const del = el('button', 'btn ghost sm danger', 'Xoá')
      del.addEventListener('click', async () => { if (confirm('Xoá ảnh này khỏi trang?')) { try { await deleteDoc(doc(db, 'qtphotos', d.id)) } catch (err) { alert('Không xoá được: ' + (err.code || err.message)) } } })
      const row = el('div', 'act'); row.append(save, del)
      li.append(img, cap, row); box.append(li)
    })
    if (!snap.size) box.append(el('li', 'empty', 'Chưa có ảnh nào tải lên. Trang đang dùng 4 ảnh có sẵn.'))
  }))
}

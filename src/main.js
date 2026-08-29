import './style.css'

const prompts = ['休日にしていそうなこと','似合いそうなあだ名','映画で演じていそうな役','持っていそうな特殊能力','頼んでいそうなドリンク']
const blocked = [/死ね|消えろ|きもい|キモい|醜い|ブス|不細工|デブ|ハゲ/iu,/障害|ガイジ|猿|ゴリラ/iu]
const app = document.querySelector('#app')
const state = { screen: 'home', role: '', room: '', draftPhoto: '', draftPrompt: prompts[0], roomData: null, error: '' }
const keyFor = code => `kao-room:${code}`
const makeCode = () => Math.random().toString(36).slice(2, 8).toUpperCase()
const safe = text => text.replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[c])

function loadRoom(code) {
  try { return JSON.parse(localStorage.getItem(keyFor(code))) } catch { return null }
}
function saveRoom(data) {
  data.updatedAt = Date.now()
  localStorage.setItem(keyFor(data.code), JSON.stringify(data))
  state.roomData = data
}
function render() {
  const content = state.screen === 'home' ? home() : state.screen === 'create' ? create() : state.screen === 'join' ? join() : room()
  app.innerHTML = `<header class="topbar"><button class="brand" data-go="home">KAO<span>!</span></button><div class="privacy">このブラウザ内だけで共有</div></header><main>${content}</main><footer>本人の同意がある写真だけ。スクショ・転載は禁止転載禁止。</footer>`
  bind()
}
function home() {
  return `<section class="hero"><p class="eyebrow">CLOSED FRIENDS ONLY</p><h1>顔をネタにしない。<br><em>第一印象</em>で遊ぼう。</h1><p class="lead">本人が選んだお題に、友だちがひとこと。外見の採点や属性の決めつけは禁止です。</p><div class="actions"><button class="primary" data-go="create">写真を出して遊ぶ <b>→</b></button><button class="secondary" data-go="join">参加コードを入力</button></div></section><section class="rules"><article><b>01</b><h2>本人だけが投稿</h2><p>写真の人物本人が、公開範囲とお題を選びます。</p></article><article><b>02</b><h2>お題の範囲で回答</h2><p>容姿の採点、身体的特徴、属性の決めつけは書けません。</p></article><article><b>03</b><h2>いつでも終了</h2><p>投稿者は回答の削除とルーム終了をいつでも行えます。</p></article></section>`
}
function create() {
  return `<section class="setup"><p class="eyebrow">CREATE A ROOM</p><h1>あなたの一枚で始める</h1><div class="setup-grid"><label class="photo ${state.draftPhoto ? 'has-photo' : ''}">${state.draftPhoto ? `<img src="${state.draftPhoto}" alt="選択した顔写真">` : '<span>＋</span><b>顔写真を選ぶ</b><small>長辺1000px以下に縮小して保存します</small>'}<input id="photo" type="file" accept="image/*" capture="user"></label><div class="setup-fields"><p class="label">お題を選ぶ</p><div class="prompt-list">${prompts.map(p => `<label><input type="radio" name="prompt" value="${p}" ${p === state.draftPrompt ? 'checked' : ''}><span>${p}</span></label>`).join('')}</div><label class="consent dark"><input id="consent" type="checkbox"><span>写真に写っているのは私本人です。参加者に見せることに同意します。</span></label><button class="primary full" id="create-room">ルームを作る <b>→</b></button><p class="error">${safe(state.error)}</p></div></div></section>`
}
function join() {
  return `<section class="join-box"><p class="eyebrow">JOIN A ROOM</p><h1>参加コードを入力</h1><form id="join-form"><input id="room-code" maxlength="6" autocomplete="off" placeholder="ABC123" aria-label="6桁の参加コード"><button class="primary">参加する →</button></form><p class="error">${safe(state.error)}</p><p class="hint">同じブラウザの別タブで作成されたルームに参加できます。</p></section>`
}
function room() {
  const data = state.roomData
  if (!data) return '<section class="join-box"><h1>ルームが終了しました</h1><button class="secondary" data-go="join">コードを入力し直す</button></section>'
  return `<section class="game"><div class="game-head"><div><p class="eyebrow">${state.role === 'owner' ? 'YOUR ROOM' : 'JOINED'}</p><h1>第一印象をひとこと</h1></div><div class="code">ROOM <strong>${data.code}</strong><button id="copy-code">コードをコピー</button></div></div><div class="board"><section class="photo-panel"><div class="photo has-photo"><img src="${data.photo}" alt="投稿者本人が選んだ顔写真"></div><p class="expires">このルームはブラウザ内に一時保存されます</p>${state.role === 'owner' ? '<button class="danger" id="close-room">ルームを終了して削除</button>' : ''}</section><section class="talk-panel"><p class="label">TODAY'S PROMPT</p><div class="question">「${safe(data.prompt)}」</div><form id="comment-form"><textarea id="comment" maxlength="60" placeholder="例：休みの日は喫茶店で小説を書いてそう"></textarea><div class="form-bottom"><small>人物ではなく、お題への楽しい想像を書こう</small><button>送る</button></div><p id="comment-error" class="error"></p></form><div class="comments">${data.comments.length ? data.comments.map((c, i) => `<article><div class="avatar">${String.fromCharCode(65 + i % 26)}</div><p>${safe(c.text)}</p>${state.role === 'owner' ? `<button data-hide="${c.id}" title="回答を削除">×</button>` : ''}</article>`).join('') : '<div class="empty">まだ回答はありません。最初のひとことをどうぞ。</div>'}</div></section></div></section>`
}
function resizeImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = reject
    reader.onload = () => {
      const image = new Image()
      image.onerror = reject
      image.onload = () => {
        const scale = Math.min(1, 1000 / Math.max(image.width, image.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale)
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', .82))
      }
      image.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}
function openRoom(code, role) {
  const data = loadRoom(code)
  if (!data) return false
  Object.assign(state, { room: code, role, roomData: data, screen: 'room', error: '' }); render(); return true
}
function bind() {
  document.querySelectorAll('[data-go]').forEach(el => el.onclick = () => { state.screen = el.dataset.go; state.error = ''; render() })
  document.querySelectorAll('[name="prompt"]').forEach(el => el.onchange = () => { state.draftPrompt = el.value })
  const photo = document.querySelector('#photo')
  if (photo) photo.onchange = async e => {
    const file = e.target.files[0]
    if (!file || !file.type.startsWith('image/')) return
    if (file.size > 12_000_000) { state.error = '画像は12MB以下を選んでください。'; return render() }
    try { state.draftPhoto = await resizeImage(file); state.error = '' } catch { state.error = '画像を読み込めませんでした。' }
    render()
  }
  const createButton = document.querySelector('#create-room')
  if (createButton) createButton.onclick = () => {
    if (!state.draftPhoto) { state.error = '本人の顔写真を選んでください。'; return render() }
    if (!document.querySelector('#consent').checked) { state.error = '本人確認と同意が必要です。'; return render() }
    let code = makeCode(); while (loadRoom(code)) code = makeCode()
    saveRoom({ code, photo: state.draftPhoto, prompt: state.draftPrompt, comments: [], createdAt: Date.now() })
    Object.assign(state, { role: 'owner', room: code, screen: 'room' }); render()
  }
  const joinForm = document.querySelector('#join-form')
  if (joinForm) joinForm.onsubmit = e => {
    e.preventDefault(); const code = document.querySelector('#room-code').value.trim().toUpperCase()
    if (!/^[A-Z0-9]{6}$/.test(code) || !openRoom(code, 'guest')) { state.error = '有効な6桁の参加コードを入力してください。'; render() }
  }
  const form = document.querySelector('#comment-form')
  if (form) form.onsubmit = e => {
    e.preventDefault(); const input = document.querySelector('#comment'); const error = document.querySelector('#comment-error'); const value = input.value.trim()
    if (value.length < 2) return error.textContent = 'もう少しだけ書いてください。'
    if (blocked.some(rule => rule.test(value))) return error.textContent = '外見への攻撃や傷つける表現は投稿できません。'
    const data = loadRoom(state.room); if (!data) return error.textContent = 'ルームが終了しました。'
    data.comments.unshift({ id: crypto.randomUUID(), text: value, createdAt: Date.now() }); saveRoom(data); render()
  }
  document.querySelectorAll('[data-hide]').forEach(el => el.onclick = () => {
    const data = loadRoom(state.room); if (!data || state.role !== 'owner') return
    data.comments = data.comments.filter(c => c.id !== el.dataset.hide); saveRoom(data); render()
  })
  const copy = document.querySelector('#copy-code')
  if (copy) copy.onclick = async () => { await navigator.clipboard.writeText(state.room); copy.textContent = 'コピーしました' }
  const close = document.querySelector('#close-room')
  if (close) close.onclick = () => { localStorage.removeItem(keyFor(state.room)); Object.assign(state, { screen: 'home', role: '', room: '', roomData: null, draftPhoto: '' }); render() }
}
window.addEventListener('storage', event => {
  if (state.screen !== 'room' || event.key !== keyFor(state.room)) return
  state.roomData = event.newValue ? JSON.parse(event.newValue) : null; render()
})
render()

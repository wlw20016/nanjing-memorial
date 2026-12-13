import { exhibits, memorial, sections } from './archive.js'
import { reactions, zones } from './common.js'

const paths = {
  muted: 'M11 4 5.5 9H2v6h3.5l5.5 5ZM16 9l6 6m0-6-6 6',
  sound: 'M11 4 5.5 9H2v6h3.5l5.5 5ZM15 8c2.7 2.2 2.7 5.8 0 8m3.2-11c4.5 3.8 4.5 10.2 0 14',
  expand: 'M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5',
  shrink: 'M3 8h5V3m8 0v5h5M3 16h5v5m8 0v-5h5',
  map: 'M3 5.4 9 3l6 2.4L21 3v15.6L15 21l-6-2.4L3 21ZM9 3v15.6M15 5.4V21',
  right: 'm9 6 6 6-6 6',
  back: 'M20 12H4m7-7-7 7 7 7',
  mouse: 'M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0Zm7-3v4',
  smile: 'M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0ZM8 14.5a4.8 4.8 0 0 0 8 0M9 9h.1M15 9h.1',
  flower:
    'M12 22v-9M12 21c0-5 3.5-6.3 7.5-6.5-.5 3-3.4 6.3-7.5 6.5ZM12 19c0-3-2.5-5-7-5.5.5 3.3 3.4 5.5 7 5.5ZM12 4C7.8-.5 5 4 7.4 6.3 2 7 4.3 12.2 8.5 10.6 8 15 14.7 15.8 14.9 11c5.7 2.3 6.5-4.5 1.7-4.6C19 2.1 13.9.5 12 4ZM13.55 8A1.55 1.55 0 1 1 10.45 8a1.55 1.55 0 0 1 3.1 0Z',
  close: 'M6 6l12 12M6 18 18 6',
  zoom: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5M7 10.5h7M10.5 7v7',
  headphones:
    'M3 14v-2a9 9 0 0 1 18 0v2M3 14a2 2 0 0 1 2-2h2v8H5a2 2 0 0 1-2-2zM21 14a2 2 0 0 0-2-2h-2v8h2a2 2 0 0 0 2-2z',
  pause: 'M8 5v14M16 5v14',
  play: 'M6 4l13 8-13 8Z',
  pin: 'M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 0 1 14 0ZM14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
}
export const $ = (query) => document.querySelector(query)
function icon(name) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    paths[name] +
    '"/></svg>'
  )
}
function toggleButton(el, name, action) {
  el.innerHTML = icon(name)
  el.setAttribute('aria-label', action)
  el.title = action
}
document
  .querySelectorAll('[data-icon]')
  .forEach((el) => el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon)))
let toastTimer
export function toast(text) {
  clearTimeout(toastTimer)
  $('#toast').textContent = text
  $('#toast').classList.add('visible')
  toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 2900)
}

const ambience = $('#ambience')
const film = $('#film')
const filmDialog = $('#filmDialog')
let ambienceEnabled = false

function setAmbience(enabled) {
  ambienceEnabled = enabled
  toggleButton($('#audio'), enabled ? 'sound' : 'muted', enabled ? '关闭防空警报声' : '开启防空警报声')
  syncAmbience()
}

function syncAmbience() {
  // Keep the visitor's choice separate from temporary pauses.
  if (
    !ambienceEnabled ||
    document.hidden ||
    filmDialog.open ||
    !film.paused ||
    $('#voice')?.paused === false
  ) {
    ambience.pause()
    return
  }
  if (!ambience.paused) return
  ambience.play().catch((error) => {
    if (error.name === 'AbortError' || !ambienceEnabled) return
    setAmbience(false)
    toast('暂时无法播放防空警报声')
  })
}

function link(url, title) {
  return `<a target="_blank" rel="noopener noreferrer" href="${url}">${title} ↗</a>`
}
function filmControls(stop) {
  const button = $('#watchFilm')
  const time = $('#filmTime')
  function update() {
    const action = film.ended
      ? '重播短片'
      : film.paused
        ? film.currentTime
          ? '继续播放'
          : '播放短片'
        : '暂停短片'
    button.innerHTML = icon(film.paused ? 'play' : 'pause') + action
    button.title = action + ' (V)'
    progress()
    syncAmbience()
  }
  function progress() {
    const seconds = Math.ceil((film.duration || 99) - (film.ended ? 0 : film.currentTime))
    time.textContent =
      String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0')
  }
  function stopFilm() {
    if (filmDialog.open) filmDialog.close()
    film.pause()
    if (film.currentTime) film.currentTime = 0
    update()
    progress()
  }
  async function play() {
    $('#voice')?.pause()
    try {
      await film.play()
    } catch (error) {
      if (error.name === 'AbortError') return
      film.pause()
      update()
      toast('暂时无法播放短片，请放大后查看原视频链接')
    }
  }
  function toggleFilm() {
    if (film.paused) play()
    else film.pause()
  }
  function expandFilm() {
    stop()
    filmDialog.showModal()
    syncAmbience()
    if (film.paused) play()
  }
  button.onclick = toggleFilm
  $('#expandFilm').onclick = expandFilm
  $('#closeFilm').onclick = () => filmDialog.close()
  filmDialog.onclick = (e) => {
    if (e.target === filmDialog) filmDialog.close()
  }
  filmDialog.onclose = () => {
    if ($('#modal').open || $('#filmTools').hidden) stopFilm()
    syncAmbience()
  }
  film.onplay = film.onpause = film.onended = update
  film.ontimeupdate = progress
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) film.pause()
    syncAmbience()
  })
  return { toggleFilm, expandFilm, stopFilm }
}

const records = [...exhibits, memorial]

function attachAudio(item) {
  const audio = $('#voice')
  const button = $('#listen')
  const progress = $('#elapsed')
  const seek = $('#seek')
  const clock = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0')
  function update() {
    const duration = Number.isFinite(audio.duration) ? audio.duration : 0
    seek.value = duration ? (audio.currentTime * 100) / duration : 0
    progress.textContent = clock(audio.currentTime) + ' / ' + clock(duration)
  }
  audio.ontimeupdate = audio.onloadedmetadata = update
  audio.onplay = () => {
    syncAmbience()
    button.innerHTML = icon('pause') + '暂停讲解'
  }
  audio.onpause = () => {
    syncAmbience()
    button.innerHTML = icon('headphones') + (audio.ended ? '重听讲解' : '继续收听')
  }
  seek.oninput = () => {
    if (audio.duration) audio.currentTime = (seek.value / 100) * audio.duration
  }
  button.onclick = async () => {
    if (!audio.paused) return audio.pause()
    try {
      await audio.play()
    } catch (error) {
      if (!button.isConnected || error.name === 'AbortError') return
      audio.pause()
      button.textContent = '暂无法播放'
      $('.script').open = true
    }
  }
  audio.src = 'audio/' + item.id + '.mp3'
}

function enlarge(item, locate = false) {
  const zoom = document.createElement('dialog')
  zoom.className = 'archiveZoom'
  zoom.setAttribute('aria-label', item.title + ' · 史料大图')
  zoom.innerHTML = `<div class="imageWindow"><img src="${item.image}" alt="${item.caption}"></div>
    <div class="scaler glass"><button aria-label="缩小">−</button><span>100%</span><button aria-label="放大">＋</button></div>
    <button class="circle close" aria-label="关闭大图">${icon('close')}</button>`
  document.body.append(zoom)
  let factor = 1
  const area = zoom.querySelector('.imageWindow')
  const image = area.querySelector('img')
  const [minus, plus, close] = zoom.querySelectorAll('button')
  // The optional reading aid is an overlay. It never alters the archival scan.
  let mark
  function placeMark(center = false) {
    if (!mark || !image.naturalWidth) return
    const scale = Math.min(image.clientWidth / image.naturalWidth, image.clientHeight / image.naturalHeight)
    const w = image.naturalWidth * scale,
      h = image.naturalHeight * scale
    const left = (image.clientWidth - w) / 2 + w * 0.65,
      top = (image.clientHeight - h) / 2 + h * 0.303
    Object.assign(mark.style, {
      left: left + 'px',
      top: top + 'px',
      width: w * 0.042 + 'px',
      height: h * 0.209 + 'px',
    })
    if (center) {
      area.scrollLeft = left + w * 0.021 - area.clientWidth / 2
      area.scrollTop = top + h * 0.104 - area.clientHeight / 2
    }
  }
  function scale(delta) {
    const x = (area.scrollLeft + area.clientWidth / 2) / area.scrollWidth
    const y = (area.scrollTop + area.clientHeight / 2) / area.scrollHeight
    factor = Math.max(1, Math.min(4, factor + delta))
    image.style.width = image.style.height = factor * 100 + '%'
    zoom.querySelector('span').textContent = factor * 100 + '%'
    area.scrollLeft = x * area.scrollWidth - area.clientWidth / 2
    area.scrollTop = y * area.scrollHeight - area.clientHeight / 2
    minus.disabled = factor === 1
    plus.disabled = factor === 4
    image.style.cursor = factor === 4 ? 'zoom-out' : 'zoom-in'
    placeMark()
  }
  minus.onclick = () => scale(-0.5)
  plus.onclick = () => scale(0.5)
  image.onclick = () => scale(factor === 4 ? -3 : 1)
  close.onclick = () => zoom.close()
  const onResize = () => placeMark(true)
  zoom.onclose = () => {
    window.removeEventListener('resize', onResize)
    zoom.remove()
  }
  zoom.onkeydown = (e) => {
    e.stopPropagation()
    if (e.key === '+' || e.key === '=') scale(0.5)
    if (e.key === '-') scale(-0.5)
  }
  zoom.showModal()
  scale(0)
  if (locate) {
    mark = document.createElement('div')
    mark.className = 'readingGuide'
    area.append(mark)
    scale(1.5)
    image
      .decode()
      .then(() => placeMark(true))
      .catch(() => mark.remove())
    window.addEventListener('resize', onResize)
  }
}

export function setupUI({ pose, action, go, stop }) {
  const { toggleFilm, expandFilm, stopFilm } = filmControls(stop)
  const dialog = $('#modal'),
    picker = $('.picker'),
    content = $('#content')
  const react = $('#react')
  const solo = import.meta.env.MODE === 'pages'
  react.hidden = solo
  let index = -1
  function pick(open) {
    picker.hidden = !open
    react.setAttribute('aria-expanded', String(open))
  }
  function stopVoice() {
    $('#voice')?.pause()
  }
  dialog.addEventListener('close', stopVoice)
  function show(html) {
    stopVoice()
    stopFilm()
    pick(false)
    stop()
    content.innerHTML = html
    if (!dialog.open) dialog.showModal()
    content.scrollTop = 0
  }
  function guide() {
    index = -1
    show(`<div class="guide"><h2>参观导览</h2>
      <div class="route">${zones.map((z, i) => `<button class="${pose.room === i ? 'current' : ''}">${z}</button>`).join('')}</div>
      <p>按 W A S D 或方向键行走，拖动画面环顾四周，滚轮缩放。触屏可用左下角摇杆移动。按空格键重置视角。</p>
      <p>走向入口或按 E 进馆。点击展板看原图、听讲解。点击雕塑看实景照片，按 F 在广场献花。${solo ? '' : '按 R 向同在场的访客发送表情。'}</p>
      <p>在终章纪念墙点击银幕或按 V 播放新华社短片《请留一分钟》。右上角可开启模拟防空警报声，收听讲解或观影时会自动暂停。</p>
      <div class="list">${sections
        .map(
          (section, i) => `
        <h3>${section}</h3>
        ${exhibits
          .filter((e) => e.section === section)
          .map((e) => `<button><small>${e.id}</small>${e.title}</button>`)
          .join('')}`,
        )
        .join('')}
        <button class="memorialLink"><small>终章</small>遇难同胞纪念墙 · 30万人以上 ${icon('right')}</button>
      </div>
      <details><summary>关于纪念馆与素材来源</summary>
      <p>12 月 13 日是南京大屠杀死难者国家公祭日。本网站是独立制作的线上纪念空间。广场和展厅为艺术化重建，布局和尺寸与实地有别。</p>
      <p>入口雕塑《家破人亡》由吴为山创作。立体形象以 Lauren yeechau 的${link('https://commons.wikimedia.org/wiki/File:Memorial_Hall_of_the_Victims_in_Nanjing_Massacre_by_Japanese_Invaders.jpg', '实地摄影')}为基础，经过抠图、调色和深度造型。原照与改编素材均按 ${link('https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY-SA 4.0')} 许可使用。</p>
      <p>展厅史料逐幅标注出处，部分外部资料含战争暴行记录。天空和建筑纹理改编自 ${link('https://polyhaven.com/', 'Poly Haven')} 的 CC0 素材。馆名题字使用${link('art/OFL.txt', '马善政毛笔楷书')}。</p>
      </details></div>`)
    document.querySelectorAll('.route button').forEach(
      (el, i) =>
        (el.onclick = () => {
          dialog.close()
          go(i, true)
        }),
    )
    document.querySelectorAll('.list button').forEach((el, i) => (el.onclick = () => detail(i)))
  }
  function sculpture() {
    index = -1
    show(`<article>
      <figure><img src="images/entrance.jpg" alt="南京纪念馆前的《家破人亡》雕塑实景"><figcaption>侵华日军南京大屠杀遇难同胞纪念馆入口实景</figcaption></figure>
      <section class="story"><em>纪念广场 · 雕塑</em><h2>家破人亡</h2>
        <p>母亲仰面向天，双手托着失去生命的孩子。雕塑家吴为山以这对母子的形象，表现南京大屠杀中无数家庭经历的离散与丧亲之痛。</p>
        <p>1937 年 12 月 13 日，侵华日军攻占南京。每年 12 月 13 日是南京大屠杀死难者国家公祭日。</p>
        <small>摄影　Lauren yeechau<br>线上雕塑根据这幅照片裁剪、调色并制作立体造型。原照与改编素材均采用 CC BY-SA 4.0 许可。</small>
        <div class="source">${link('https://commons.wikimedia.org/wiki/File:Memorial_Hall_of_the_Victims_in_Nanjing_Massacre_by_Japanese_Invaders.jpg', '照片出处')}${link('https://creativecommons.org/licenses/by-sa/4.0/', '使用许可')}</div>
        <div class="page"><button id="toPlaza">← 返回广场</button><button id="dedicate">${icon('flower')} 献花</button></div>
      </section></article>`)
    $('#dedicate').onclick = () => {
      dialog.close()
      action('flower')
    }
    $('#toPlaza').onclick = () => dialog.close()
  }
  function detail(i) {
    index = (i + records.length) % records.length
    const e = records[index]
    const wall = e === memorial
    show(`<article class="record">
      <figure>
        <button class="enlarge" aria-label="放大史料"><img src="${e.image}" alt="${e.caption}"><span>${icon('zoom')}放大</span></button>
        <figcaption>${e.caption}${wall ? '<button id="findPhrase">定位判决原文 ↗</button>' : ''}</figcaption>
      </figure>
      <section class="story">
        <em>${e.section}　/　${e.date}</em>
        <h2>${e.title}</h2>
        <div class="narration">
          <audio id="voice" preload="metadata"></audio>
          <button id="listen">${icon('headphones')}收听讲解</button>
          <input id="seek" type="range" min="0" max="100" step=".1" value="0" aria-label="讲解进度">
          <span id="elapsed">0:00</span>
        </div>
        <p>${e.text}</p>
        ${wall ? `<p>${e.explanation}</p>` : ''}
        ${wall ? `<button id="filmInRecord">${icon('play')}新华社短片《请留一分钟》<span>01:39</span></button>` : ''}
        <details class="script"><summary>讲解词 · 普通话合成语音</summary><p>${e.narration}</p></details>
        <small>来源　${e.source}<br>${e.credit}</small>
        <div class="source">${link(e.url, wall ? '判决书原件' : '史料出处')}${link(e.reference, wall ? '纪念馆说明' : '延伸史料')}${wall ? link(e.names, '名单墙') : ''}</div>
        <div class="page">
          <button id="prev">← ${index === 0 ? '纪念墙' : '上一页'}</button>
          <button id="locate" title="前往展厅中的对应位置">${icon('pin')}${wall ? '前往纪念墙' : '展板 ' + e.id + ' / ' + exhibits.length}</button>
          <button id="next">${wall ? '回到开篇' : index === exhibits.length - 1 ? '纪念墙' : '下一页'} →</button>
        </div>
      </section>
    </article>`)
    attachAudio(e)
    $('.enlarge').onclick = () => enlarge(e)
    if (wall) {
      $('#findPhrase').onclick = () => enlarge(e, true)
      $('#filmInRecord').onclick = expandFilm
    }
    $('#locate').onclick = () => {
      dialog.close()
      go(1, true, Math.floor(index / 2), index % 2)
    }
    $('#prev').onclick = () => detail(index - 1)
    $('#next').onclick = () => detail(index + 1)
  }
  $('#guide').onclick = guide
  $('#close').onclick = () => dialog.close()
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close()
  })
  window.addEventListener('keydown', (e) => {
    if (!dialog.open || filmDialog.open || index < 0 || e.target.id === 'seek') return
    if (e.key === 'ArrowRight') detail(index + 1)
    if (e.key === 'ArrowLeft') detail(index - 1)
  })
  $('#enter').onclick = () => go(1)
  $('#back').onclick = () => go(0)
  $('#offer').onclick = () => action('flower')
  if (!solo) {
    react.onclick = () => pick(picker.hidden)
    reactions.forEach(({ emoji, label }, i) => {
      const b = document.createElement('button')
      b.innerHTML = '<span>' + emoji + '</span>' + label
      b.onclick = () => {
        pick(false)
        action(i)
      }
      picker.appendChild(b)
    })
    document.addEventListener('pointerdown', (e) => {
      if (!e.target.closest('.actions')) pick(false)
    })
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') pick(false)
    })
  }
  $('#audio').onclick = () => {
    setAmbience(!ambienceEnabled)
    toast(ambienceEnabled ? '已开启模拟防空警报声' : '已关闭防空警报声')
  }
  if (!document.fullscreenEnabled) $('#full').hidden = true
  $('#full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      toast('当前浏览器不支持全屏')
    }
  }
  document.addEventListener('fullscreenchange', () => {
    const on = !!document.fullscreenElement
    toggleButton($('#full'), on ? 'shrink' : 'expand', on ? '退出全屏' : '全屏')
  })
  return { detail, guide, sculpture, toggleFilm, expandFilm, stopFilm, closePicker: () => pick(false) }
}

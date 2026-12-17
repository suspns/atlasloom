import {
  places,
  themes,
  palette,
  defaults,
  formats,
  fonts,
  tilesFor,
  loadTile,
  xy,
  ll,
  clamp,
  span,
} from './data'
import { draw, point, position, offset, face, esc, types } from './render'
import {
  panel,
  nav,
  icon,
  btn,
  ib,
  check,
  field,
  inp,
  select,
  row,
  div,
  sect,
  templates,
  result,
  $,
  all,
} from './ui'
import { strToU8, strFromU8, zlibSync, unzlibSync } from 'fflate'
const clone = structuredClone,
  store = (k, v) => {
    try {
      localStorage.setItem('atlas-' + k, JSON.stringify(v))
      return true
    } catch {
      return false
    }
  },
  read = (k, d) => {
    try {
      return JSON.parse(localStorage.getItem('atlas-' + k)) ?? d
    } catch {
      return d
    }
  }
const validImage = (v) =>
  typeof v === 'string' && v.length < 190000 && /^data:image\/(?:jpeg|png);base64,[a-zA-Z0-9+/=]+$/.test(v)
const colorOk = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)
function clean(obj) {
  let r: any = clone(defaults)
  if (!obj || typeof obj !== 'object') throw Error('Invalid project')
  for (let k of Object.keys(r)) {
    let v = obj[k]
    if (typeof v !== typeof r[k]) continue
    if (typeof v === 'string') r[k] = v.slice(0, 95)
    if (typeof v === 'number' && Number.isFinite(v)) r[k] = clamp(v, -1000, 1000)
    if (typeof v === 'boolean') r[k] = v
  }
  const bounds = {
    zoom: [2, 17],
    lat: [-85, 85],
    lon: [-180, 180],
    angle: [-180, 180],
    ratio: [1 / 3, 3],
    scale: [60, 140],
    width: [20, 260],
    intensity: [0, 100],
    fade: [0, 100],
    pad: [1, 8],
    duration: [3, 15],
    pinSize: [20, 130],
    spacing: [0, 34],
    offset: [-65, 65],
  }
  for (let [key, [min, max]] of Object.entries(bounds)) r[key] = clamp(r[key], min, max)
  if (!Number.isInteger(r.theme) || !themes[r.theme]) r.theme = 0
  if (!Number.isInteger(r.font) || !fonts[r.font]) r.font = 0
  if (!colorOk(r.pin)) r.pin = defaults.pin
  if (!types.includes(r.icon)) r.icon = 'Heart'
  if (Array.isArray(obj.colors) && obj.colors.length === 7 && obj.colors.every(colorOk)) r.colors = obj.colors
  if (Array.isArray(obj.markers))
    r.markers = obj.markers
      .slice(0, 60)
      .filter(
        (m) =>
          m &&
          Number.isFinite(m.lat) &&
          Number.isFinite(m.lon) &&
          types.includes(m.icon) &&
          colorOk(m.color) &&
          Number.isFinite(m.size),
      )
      .map((m) => ({
        icon: m.icon,
        lat: clamp(m.lat, -85, 85),
        lon: clamp(m.lon, -180, 180),
        color: m.color,
        photo: validImage(m.photo) ? m.photo : '',
        label: String(m.label || '').slice(0, 60),
        size: clamp(m.size, 20, 130),
      }))
  if (
    obj.origin &&
    Number.isFinite(obj.origin.lat) &&
    Number.isFinite(obj.origin.lon) &&
    Number.isFinite(obj.origin.zoom)
  )
    r.origin = {
      lat: clamp(obj.origin.lat, -85, 85),
      lon: clamp(obj.origin.lon, -180, 180),
      zoom: clamp(obj.origin.zoom, 2, 17),
    }
  if (r.format === 'Custom') {
    r.ch = clamp(+obj.ch || 1000, 1, 9999)
    r.cw = clamp(+obj.cw || Math.round(r.ratio * r.ch), 1, 9999)
  }
  return r
}
let s = clean(read('draft', defaults)),
  u: any = {
    tool: 'Themes',
    tab: 0,
    category: 0,
    playing: false,
    placing: false,
    active: -1,
    palettes: read('palettes', []),
    audio: null,
  },
  historyBack = [],
  future = [],
  tiles = [],
  serial = 0,
  toastId,
  busy = false,
  activeFetch = false,
  failed = false,
  anim,
  previewToken = 0,
  samples = [],
  timer,
  thumbWatcher,
  exporting = false,
  results = []
const canvas = $('#poster'),
  modal = $('#modal'),
  mobile = () => matchMedia('(max-width:800px)').matches
const toast = (t) => {
  clearTimeout(toastId)
  $('#toast').textContent = t
  $('#toast').hidden = false
  toastId = setTimeout(() => ($('#toast').hidden = true), 3000)
}
function decodeLink(data) {
  if (data.length > 40000) throw Error()
  return clean(
    JSON.parse(
      strFromU8(
        unzlibSync(
          Uint8Array.from(atob(data), (c) => c.charCodeAt(0)),
          { out: new Uint8Array(120000) },
        ),
      ),
    ),
  )
}
if (location.hash.startsWith('#d=')) {
  try {
    s = decodeLink(location.hash.slice(3))
    toast('Shared design opened')
  } catch {
    toast('Could not read this project link')
  }
  history.replaceState(null, '', location.pathname)
}
function notice() {
  $('#status').hidden = !(activeFetch || failed || u.placing)
  $('#status').innerHTML = u.placing
    ? 'Tap the map to place your marker'
    : failed
      ? 'Map unavailable. ' + btn('retry', 'Retry', '', 'on') + btn('fit', 'Recenter', '', 'on')
      : activeFetch
        ? 'Loading map…'
        : ''
  canvas.classList.toggle('placing', u.placing)
}
function frame() {
  let { width, height } = $('#desk').getBoundingClientRect(),
    w = Math.max(1, Math.min(width, height * s.ratio))
  Object.assign($('#art').style, { width: w + 'px', height: w / s.ratio + 'px' })
  let res = Math.min(2400, Math.max(980, Math.round(w * Math.max(2, devicePixelRatio))))
  if (canvas.width !== res || canvas.height !== Math.round(res / s.ratio)) {
    canvas.width = res
    canvas.height = Math.round(res / s.ratio)
    paint()
  }
}
new ResizeObserver(frame).observe($('#desk'))
// Keep the vector basemap independent of live text, marker and photo edits.
let lastMapKey = '',
  baseMap
function paint() {
  if (!u.playing) {
    const key = [
      canvas.width,
      canvas.height,
      s.lat,
      s.lon,
      s.zoom,
      s.angle,
      s.ratio,
      ...s.colors.slice(0, 6),
      s.parks,
      s.roads,
      s.major,
      s.water,
      s.rail,
      s.buildings,
      s.width,
      s.intensity,
      ...tiles.filter((t) => t.data).map((t) => t.key),
    ].join(':')
    if (lastMapKey !== key) {
      if (!baseMap || baseMap.width !== canvas.width || baseMap.height !== canvas.height)
        baseMap = sheet(canvas.width, canvas.height)
      draw(baseMap, s, tiles, 'map')
      lastMapKey = key
    }
    draw(canvas, s, tiles, 'preview', { canvas: baseMap, x: 0, y: 0, w: 1000 })
  }
  $('#zoom').textContent = Math.round(100 * 2 ** (s.zoom - (s.origin?.zoom ?? defaults.zoom))) + '%'
  $('#where').textContent = [s.city, s.country].filter(Boolean).join(', ') || 'Location'
  $('#project').textContent = s.project || 'Untitled'
}
let tick
function soon() {
  if (!tick)
    tick = requestAnimationFrame(() => {
      tick = 0
      paint()
    })
}
async function refresh(delay = 0) {
  let version = ++serial,
    list = tilesFor(s)
  clearTimeout(timer)
  let missing = list.filter((t) => !t.data)
  activeFetch = missing.length > 0
  failed = false
  notice()
  if (!activeFetch || !tiles.length || tiles[0]?.n === list[0]?.n) tiles = list
  soon()
  if (!missing.length) return
  timer = setTimeout(async () => {
    await Promise.allSettled(
      missing.map(async (t) => {
        t.data = await loadTile(t.key)
        if (version === serial) {
          tiles = list
          if (!list.every((item) => item.data)) soon()
        }
      }),
    )
    if (version !== serial) return
    tiles = list
    activeFetch = false
    failed = tiles.some((t) => !t.data)
    notice()
    paint()
    layouts()
  }, delay)
}
function save() {
  if (!store('draft', s)) toast('Browser storage full. Download your project in My designs.')
  $('[data-do=undo]').disabled = !historyBack.length
  $('[data-do=redo]').disabled = !future.length
}
function push(before = clone(s)) {
  lastEl = null
  if (historyBack.length > 64) historyBack.shift()
  historyBack.push(before)
  future = []
}
function step(back) {
  let a = back ? historyBack : future,
    b = back ? future : historyBack
  if (!a.length) return
  b.push(clone(s))
  s = a.pop()
  u.active = -1
  u.placing = false
  commit()
}
function commit(keep = false) {
  stop()
  frame()
  refresh()
  display(keep)
  save()
}
function changeTool(tool, repeat = false) {
  if (mobile() && repeat && u.tool === tool && !document.body.classList.contains('closed')) {
    document.body.classList.add('closed')
    return
  }
  document.body.classList.remove('closed')
  u.tool = tool
  u.placing = false
  notice()
  if (tool !== 'Motion') stop()
  display()
}
function display(keep = false) {
  let scroll = keep ? $('.scroll')?.scrollTop || 0 : 0
  $('#nav').innerHTML = Object.entries(nav)
    .map(([k, i]) =>
      btn('nav:' + k, k, i, k === u.tool ? 'active' : '', 'aria-pressed="' + (k === u.tool) + '"'),
    )
    .join('')
  panel(s, u)
  $('.scroll').scrollTop = scroll
  thumbWatcher?.disconnect()
  if (u.tool === 'Themes' && samples.length) {
    thumbWatcher = new IntersectionObserver(
      (records) => {
        for (let { isIntersecting, target } of records)
          if (isIntersecting) {
            let idx = +target.dataset.thumb
            draw(
              target,
              {
                ...defaults,
                ratio: target.width / target.height,
                lat: 40.727,
                lon: -73.98,
                zoom: 11.81,
                angle: -12,
                colors: palette(idx),
              },
              samples,
              'thumb',
            )
            thumbWatcher.unobserve(target)
          }
      },
      { root: $('.scroll'), rootMargin: '100px' },
    )
    all('[data-thumb]').forEach((el) => thumbWatcher.observe(el))
  }
  layouts()
}
function template(v, i) {
  Object.assign(v, {
    template: templates[i],
    frame: ['Fine line', 'Paper', 'None', 'Double', 'None', 'None'][i],
    scale: 100,
    offset: 0,
    top: false,
    fade: 95,
    showTitle: i !== 5,
    showSub: i !== 5,
    showCoords: i < 2,
    ornament: [0, 2, 3].includes(i),
    font: [0, 2, 6, 5, 1, 0][i],
    upper: i !== 2,
    spacing: i === 2 ? 0 : 13,
  })
  if ((i === 2 || i === 3) && !v.markers.length)
    v.markers.push({ lat: v.lat, lon: v.lon, label: '', color: '#ff696d', size: 64, icon: 'Heart' })
  if (i === 2 || i === 3) {
    v.caption = i === 2 ? 'Where we first met' : 'Our anniversary'
  } else v.caption = ''
}
function layouts() {
  for (let el of all('[data-layout]')) {
    let copy = clone(s)
    template(copy, +el.dataset.layout)
    copy.ratio = el.width / el.height
    draw(el, copy, tiles)
  }
}
async function init() {
  all('[i]').forEach((node) => (node.outerHTML = icon(node.getAttribute('i'))))
  all('button[title]').forEach((el) => el.setAttribute('aria-label', el.title))
  frame()
  display()
  refresh()
  save()
  let st = tilesFor({ ...defaults, ratio: 340 / 248, lat: 40.727, lon: -73.98, zoom: 11.81, angle: -12 })
  await Promise.allSettled(st.map(async (t) => (t.data = await loadTile(t.key))))
  samples = st
  if (u.tool === 'Themes') display(true)
}
init()
Promise.allSettled(fonts.map((_, i) => document.fonts.load('400 18px ' + face(i)))).then(() => {
  paint()
  layouts()
})
function open(title, html) {
  stop()
  modal.innerHTML = div('<h2>' + title + '</h2>' + ib('close', 'X', 'Close'), 'heading') + html
  if (!modal.open) modal.showModal()
}
function go(p) {
  let [city, country, lat, lon] = p
  lat = clamp(lat, -85, 85)
  push()
  let zoom = 11.4
  Object.assign(s, {
    city,
    country,
    lat,
    lon,
    project: city + ' Poster',
    angle: 0,
    zoom,
    origin: { lat, lon, zoom },
    markers: [],
  })
  if (['First met', 'Anniversary'].includes(s.template))
    s.markers.push({ lat, lon, label: '', color: '#ff696d', size: 64, icon: 'Heart' })
  u.active = -1
  u.placing = false
  commit()
  if (mobile()) document.body.classList.add('closed')
}
let lastRequest = 0
async function search(q) {
  const matches = places.filter((p) => p.slice(0, 2).join(', ').toLowerCase().includes(q.toLowerCase()))
  let exact = matches.find(
    (p) =>
      p[0].toLowerCase() === q.toLowerCase() || p.slice(0, 2).join(', ').toLowerCase() === q.toLowerCase(),
  )
  if (exact) return go(exact)
  let pair = q.split(/[,\s]+/).map(Number)
  if (pair.length === 2 && Math.abs(pair[0]) <= 85 && Math.abs(pair[1]) <= 180)
    return go(['My Place', '', ...pair])
  let list = $('#results')
  if (Date.now() - lastRequest < 1100) {
    list.innerHTML = '<p>Wait a moment before searching again.</p>'
    return
  }
  lastRequest = Date.now()
  list.innerHTML = '<p>Finding places…</p>'
  try {
    let r = await fetch(
      'https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&accept-language=en&q=' +
        encodeURIComponent(q),
      { signal: AbortSignal.timeout(12000) },
    )
    if (!r.ok) throw Error()
    let data = await r.json()
    if (!list.isConnected || $('#search input').value.trim() !== q) return
    results = data.map((p) => [
      p.name || p.display_name.split(',')[0],
      p.address?.country || '',
      +p.lat,
      +p.lon,
    ])
    list.innerHTML = results.length
      ? results.map((p, i) => result([p[0], data[i].display_name], 100 + i)).join('')
      : '<p>No results. Try another name or latitude, longitude.</p>'
  } catch {
    results = matches
    list.innerHTML =
      '<p>Live search is unavailable. Try a featured city or coordinates.</p>' +
      matches.map((p, i) => result(p, 100 + i)).join('')
  }
}
document.addEventListener('submit', (e) => {
  e.preventDefault()
  if (e.target.id === 'search') search(e.target.elements.q.value.trim())
})
let lastEl,
  editAt = 0
document.addEventListener('input', (e) => {
  let el = e.target,
    k = el.dataset.key
  if (el.name === 'q') {
    let q = el.value.trim().toLowerCase()
    $('#results').innerHTML = q
      ? places
          .map((p, i) => (p[0].toLowerCase().includes(q) ? result(p, i) : ''))
          .filter(Boolean)
          .slice(0, 4)
          .join('')
      : ''
    return
  }
  if (!k || el.closest('dialog')) return
  if (k === 'lat' || k === 'lon' || k === 'cw' || k === 'ch') return
  if (lastEl !== el || Date.now() - editAt > 1300) {
    push()
    lastEl = el
  }
  editAt = Date.now()
  stop()
  let v = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value
  if (el.type === 'range') {
    let output = el.closest('label').querySelector('output')
    output.textContent = v + output.dataset.unit
  }
  if (el.type === 'color') el.previousElementSibling.textContent = v.toUpperCase()
  if (k.startsWith('colors.')) s.colors[k.split('.')[1]] = v
  else if (k === 'markerLabel') s.markers[u.active].label = v
  else if (k === 'font') s.font = fonts.indexOf(v)
  else s[k] = v
  if (['pin', 'pinSize'].includes(k) && s.markers[u.active])
    s.markers[u.active][k === 'pin' ? 'color' : 'size'] = v
  if (k === 'format') {
    if (v !== 'Custom') s.ratio = formats[v]
    else {
      s.cw = Math.round(1000 * s.ratio)
      s.ch = 1000
    }
    commit()
    return
  }
  if (['angle', 'zoom'].includes(k)) refresh(140)
  else soon()
  save()
})
document.addEventListener('change', async (e) => {
  let el = e.target,
    k = el.dataset.key
  if (['lat', 'lon', 'cw', 'ch'].includes(k)) {
    push()
    if (Number.isFinite(+el.value))
      s[k] = clamp(+el.value, ...(k === 'lat' ? [-85, 85] : k === 'lon' ? [-180, 180] : [1, 9999]))
    if (k === 'cw' || k === 'ch') s.ratio = clamp(s.cw / s.ch, 1 / 3, 3)
    commit(true)
  }
  if (el.id === 'photo' && el.files.length) {
    if (u.active < 0 && s.markers.length >= 60) return toast('This design has 60 markers.')
    try {
      const file = el.files[0]
      if (file.size > 18000000 || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type))
        throw Error()
      const img = await createImageBitmap(file)
      let p = sheet(280, 280),
        c = p.getContext('2d'),
        k = 280 / Math.min(img.width, img.height)
      c.fillStyle = s.pin
      c.fillRect(0, 0, 280, 280)
      c.drawImage(img, (280 - img.width * k) / 2, (280 - img.height * k) / 2, img.width * k, img.height * k)
      img.close()
      const photo = p.toDataURL('image/jpeg', 0.9)
      if (!validImage(photo)) throw Error()
      push()
      if (s.markers[u.active]) Object.assign(s.markers[u.active], { photo, size: Math.max(90, s.pinSize) })
      else {
        s.markers.push({ lat: s.lat, lon: s.lon, icon: 'Pin', color: s.pin, size: 100, label: '', photo })
        u.active = s.markers.length - 1
      }
      u.placing = false
      s.pinSize = s.markers[u.active].size
      commit(true)
      toast('Drag the photo to position it.')
    } catch {
      toast('Choose a PNG, WebP or JPEG under 18 MB.')
    }
  }
  if (el.id === 'audio' && el.files.length) {
    u.audio = el.files[0]
    display(true)
  }
  if (el.id === 'import' && el.files.length) {
    try {
      let file = el.files[0]
      if (file.size > 3750000) throw Error()
      let data = JSON.parse(await file.text())
      if (!data.colors || !data.project) throw Error()
      loadProject(clean(data))
    } catch {
      open('Import failed', '<p>Choose a valid Atlasloom project JSON file.</p>')
    }
  }
  if (el.id === 'outType' || el.id === 'resolution') dimensions()
})
const fingers = new Map()
let gesture,
  gestureBefore,
  wheelAt = 0
function pointer(e) {
  let r = canvas.getBoundingClientRect()
  return [((e.clientX - r.left) * 1000) / r.width, ((e.clientY - r.top) * 1000) / r.width]
}
const center = () => {
  let [a, b] = [...fingers.values()]
  return b ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1])] : [...a, 0]
}
function reposition(start, oldPos, newPos, z) {
  let [x, y] = xy(start.lat, start.lon),
    [dx, dy] = offset(start, oldPos[0] - 500, oldPos[1] - 500 / s.ratio)
  s.zoom = clamp(z, 2, 17)
  let [a, b] = offset(s, newPos[0] - 500, newPos[1] - 500 / s.ratio)
  ;[s.lat, s.lon] = ll(x + dx - a, clamp(y + dy - b, 0.001, 0.999))
  refresh(100)
}
canvas.onpointerdown = (e) => {
  if (e.button !== 0) return
  stop()
  let pos = pointer(e)
  if (u.placing) {
    if (s.markers.length >= 60) return toast('This design has 60 markers.')
    let [lat, lon] = point(s, ...pos)
    push()
    s.markers.push({ lat, lon, icon: s.icon, color: s.pin, size: s.pinSize, label: '' })
    u.active = s.markers.length - 1
    u.placing = false
    commit()
    return
  }
  canvas.setPointerCapture(e.pointerId)
  if (!fingers.size) gestureBefore = clone(s)
  fingers.set(e.pointerId, pos)
  let m =
    fingers.size === 1
      ? s.markers.findIndex((m) => {
          let [x, y] = position(s, m)
          return Math.hypot(x - pos[0], y - pos[1]) < Math.max(m.size * 0.7, 28)
        })
      : -1
  gesture = { start: clone(s), pos: center(), m }
}
canvas.onpointermove = (e) => {
  if (!fingers.has(e.pointerId)) return
  fingers.set(e.pointerId, pointer(e))
  let pos = center(),
    { start, pos: origin, m } = gesture
  if (m >= 0) {
    let [lat, lon] = point(s, ...pos)
    Object.assign(s.markers[m], { lat, lon })
    soon()
    return
  }
  reposition(start, origin, pos, start.zoom + (pos[2] && origin[2] ? Math.log2(pos[2] / origin[2]) : 0))
}
canvas.onpointerup = canvas.onpointercancel = (e) => {
  if (!fingers.delete(e.pointerId)) return
  if (fingers.size) {
    gesture = { start: clone(s), pos: center(), m: -1 }
    return
  }
  if (JSON.stringify(gestureBefore) !== JSON.stringify(s)) {
    push(gestureBefore)
    save()
  }
  if (gesture.m >= 0) editMarker(gesture.m)
  else if (u.tool === 'Location' || u.tool === 'Markers') display(true)
}
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault()
    stop()
    if (Date.now() - wheelAt > 350) push()
    wheelAt = Date.now()
    const pos = pointer(e)
    reposition(clone(s), pos, pos, s.zoom - clamp(e.deltaY * 0.002, -0.5, 0.5))
    save()
    if (u.tool === 'Location' || u.tool === 'Markers') display(true)
  },
  { passive: false },
)
let drag
$('#grip').onpointerdown = (e) => {
  drag = { y: e.clientY, h: $('aside').offsetHeight }
  e.target.setPointerCapture(e.pointerId)
}
$('#grip').onpointermove = (e) => {
  if (drag) $('aside').style.height = clamp(drag.h + drag.y - e.clientY, 166, innerHeight * 0.6) + 'px'
}
$('#grip').onpointerup = $('#grip').onpointercancel = () => (drag = null)
function editMarker(i) {
  let m = s.markers[i]
  u.active = i
  s.icon = m.icon
  s.pin = m.color
  s.pinSize = m.size
  changeTool('Markers')
}
function loadProject(v) {
  push()
  s = clean(v)
  u.active = -1
  u.placing = false
  u.audio = null
  modal.close()
  commit()
}
function library() {
  const items = read('saved', [])
  open(
    'My designs',
    row(btn('save', 'Save a copy', 'Save', 'btn gold'), btn('new', 'New poster', 'FilePlus'), 'split') +
      '<p>Drafts and saved designs stay in this browser. Download a project to keep a portable copy.</p>' +
      items
        .map((v, i) =>
          row(
            btn(
              'load:' + i,
              '<span class="ellipsis">' +
                esc(v.project) +
                '<small>' +
                esc(v.city) +
                ' · ' +
                esc(v.format) +
                '</small></span>',
              'Map',
              'place',
            ),
            ib('delete:' + i, 'Trash2', 'Remove saved design'),
          ),
        )
        .join('') +
      '<hr>' +
      btn('json', 'Download project', 'Download', 'btn full') +
      '<br><br>' +
      btn('upload', 'Import project', 'Upload', 'btn full') +
      '<input type="file" id="import" accept=".json" hidden>' +
      btn('rename', 'Rename current design', 'Pencil', 'full'),
  )
}
function share() {
  if (s.markers.some((m) => m.photo) || JSON.stringify(s).length > 12000)
    return open(
      'Share design',
      '<p>For designs with photos or many markers, share the finished image or send someone the editable project file. Both include your markers and labels.</p>' +
        btn('shareImage', 'Share as image', 'Share2', 'gold full') +
        '<hr>' +
        btn('json', 'Download project', 'Download', 'btn full'),
    )
  let url =
    location.origin +
    location.pathname +
    '#d=' +
    btoa(String.fromCharCode(...zlibSync(strToU8(JSON.stringify(s)))))
  open(
    'Share design',
    '<p>This link includes the design, labels and coordinates. Audio stays on your device. Recipients need access to this site.</p><input aria-label="Project link" id="link" readonly value="' +
      esc(url) +
      '"><br><br>' +
      btn('copy', 'Copy link', 'Copy', 'btn gold full') +
      '<hr>' +
      btn('shareImage', 'Share as image', 'Share2', 'btn full'),
  )
}
const saveBlob = (blob, name) => {
  let a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}
const filename = () =>
  s.project
    .replace(/[^\p{L}\p{N} _-]/gu, '')
    .trim()
    .slice(0, 52) || 'Atlasloom'
function stop() {
  if (!u.playing) return
  u.playing = false
  cancelAnimationFrame(anim)
  $('#play').innerHTML = icon('Play')
  paint()
  if (u.tool === 'Motion') display(true)
}
function action(act) {
  const [a, b] = act.split(':'),
    i = +b
  if (a === 'close') {
    if (!exporting) modal.close()
    return
  }
  if (a === 'nav') return changeTool(b, true)
  if (a === 'place') return changeTool('Location')
  if (a === 'theme' || a === 'shuffle') {
    push()
    s.theme =
      a === 'theme' ? i : (s.theme + 1 + Math.floor(Math.random() * (themes.length - 1))) % themes.length
    s.colors = palette(s.theme)
    if (a === 'shuffle') {
      u.category = 0
      u.tab = 0
    }
    stop()
    paint()
    save()
    if (a === 'theme') {
      all('.theme').forEach((el) => {
        el.classList.toggle('selected', el.dataset.do === act)
        el.querySelector('.check')?.remove()
        if (el.dataset.do === act) el.querySelector('.tile').insertAdjacentHTML('beforeend', check)
      })
    } else {
      display()
      $('.theme.selected')?.scrollIntoView({ block: 'nearest' })
    }
    return
  }
  if (a === 'cat' || a === 'tab') {
    if (a === 'tab') {
      u.tab = i
      u.category = 0
    } else u.category = i
    return display()
  }
  if (a === 'savePalette' || a === 'forgetPalette') {
    if (a === 'savePalette') u.palettes.unshift([...s.colors])
    else u.palettes.splice(i, 1)
    store('palettes', u.palettes)
    return display(true)
  }
  if (a === 'restore' || a === 'palette') {
    push()
    s.colors = a === 'restore' ? palette(s.theme) : [...u.palettes[i]]
    return commit(true)
  }
  if (a === 'template') {
    push()
    template(s, i)
    commit(true)
    if ([2, 3, 4].includes(i)) toast('Customize your wording in Text')
    return
  }
  if (a === 'city') return go(i >= 100 ? results[i - 100] : places[i])
  if (a === 'gps') {
    if (!navigator.geolocation) return toast('Location unavailable. Use city search instead.')
    return navigator.geolocation.getCurrentPosition(
      (p) => go(['My Place', '', p.coords.latitude, p.coords.longitude]),
      () => toast('Location unavailable. Use city search instead.'),
      { timeout: 10000 },
    )
  }
  if (a === 'undo' || a === 'redo') return step(a === 'undo')
  if (['plus', 'minus', 'resetZoom', 'fit', 'rotate'].includes(a)) {
    push()
    let home = s.origin || defaults
    if (a === 'fit') Object.assign(s, { lat: home.lat, lon: home.lon, zoom: home.zoom, angle: 0 })
    else if (a === 'rotate') s.angle = ((s.angle + 195) % 360) - 180
    else s.zoom = a === 'resetZoom' ? home.zoom : clamp(s.zoom + (a === 'plus' ? 0.25 : -0.25), 2, 17)
    stop()
    refresh()
    save()
    if (u.tool === 'Location' || u.tool === 'Markers') display(true)
    return
  }
  if (a === 'focus') {
    let on = document.body.classList.toggle('focus')
    $('[data-do=focus]').innerHTML = icon(on ? 'Minimize' : 'Maximize')
    return
  }
  if (a === 'retry') return refresh()
  if (a === 'photo') return $('#photo').click()
  if (a === 'removePhoto') {
    push()
    delete s.markers[u.active].photo
    return commit(true)
  }
  if (a === 'icon') {
    push()
    s.icon = b
    if (s.markers[u.active]) {
      s.markers[u.active].icon = b
      delete s.markers[u.active].photo
    }
    return commit(true)
  }
  if (a === 'deselect') {
    u.active = -1
    u.placing = false
    notice()
    return display(true)
  }
  if (a === 'placePin') {
    u.active = -1
    u.placing = !u.placing
    notice()
    return display(true)
  }
  if (a === 'marker') return editMarker(i)
  if (a === 'remove') {
    push()
    s.markers.splice(i, 1)
    u.active = -1
    return commit(true)
  }
  if (a === 'rename') {
    open(
      'Rename design',
      field('Design name', inp('project', s.project, 'id="nameInput"')) +
        btn('named', 'Done', 'Check', 'gold full'),
    )
    $('#nameInput').select()
    return
  }
  if (a === 'named') {
    push()
    s.project = $('#nameInput').value.trim() || 'Untitled'
    modal.close()
    save()
    return paint()
  }
  if (a === 'library') return library()
  if (a === 'new') {
    u.tab = 0
    u.category = 0
    u.tool = 'Themes'
    return loadProject(defaults)
  }
  if (a === 'save') {
    let items = read('saved', [])
    items.unshift(s)
    if (!store('saved', items)) return open('Storage full', 'Download a project copy instead.')
    return library()
  }
  if (a === 'load') return loadProject(read('saved', [])[i])
  if (a === 'delete')
    return open(
      'Remove saved design?',
      '<p>This removes this copy from your browser.</p>' +
        row(btn('library', 'Cancel'), btn('confirmDelete:' + i, 'Remove', 'Trash2', 'btn gold'), 'split'),
    )
  if (a === 'confirmDelete') {
    let items = read('saved', [])
    items.splice(i, 1)
    store('saved', items)
    return library()
  }
  if (a === 'upload') return $('#import').click()
  if (a === 'json')
    return saveBlob(
      new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' }),
      filename() + '.json',
    )
  if (a === 'share') return share()
  if (a === 'copy') {
    let link = $('#link')
    link.select()
    const button = $('[data-do=copy]')
    const fallback = () => {
      button.textContent = document.execCommand('copy') ? 'Link copied' : 'Link selected'
    }
    if (navigator.clipboard)
      navigator.clipboard
        .writeText(link.value)
        .then(() => {
          button.textContent = 'Link copied'
        })
        .catch(fallback)
    else fallback()
    return
  }
  if (a === 'silence') {
    u.audio = null
    return display(true)
  }
  if (a === 'play') return play()
  if (a === 'export' || a === 'video') return exportDialog(a === 'video')
  if (a === 'download' || a === 'shareImage') return download(a === 'shareImage')
  if (a === 'cancel') {
    busy = true
    return
  }
  if (a === 'help')
    return open(
      'Using Atlasloom',
      '<p>Drag the poster to pan. Pinch, scroll or use + and − to zoom. Recenter resets the map to the last searched place. Double tap a tool on mobile to collapse its panel.</p><p>Undo with Ctrl / ⌘ Z. Redo with Shift + Ctrl / ⌘ Z. Use Esc to exit preview. Audio is used only for video export.</p><p>Location search and new map areas need internet. Featured city centers are included. Map data availability varies by area.</p><hr><p>Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap contributors</a> (ODbL). Vector tiles by <a href="https://openfreemap.org/" target="_blank">OpenFreeMap</a> and <a href="https://openmaptiles.org/" target="_blank">OpenMapTiles</a>. Place search by Nominatim. Keep map credits on shared artwork.</p>',
    )
}
document.addEventListener('click', (e) => {
  let el = e.target.closest('[data-do]')
  if (el) action(el.dataset.do)
})
modal.addEventListener('cancel', (e) => {
  if (exporting) {
    e.preventDefault()
    busy = true
  }
})
modal.addEventListener('click', (e) => {
  if (e.target === modal && !exporting) {
    let b = modal.getBoundingClientRect()
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) modal.close()
  }
})
document.addEventListener('keydown', (e) => {
  if (modal.open) {
    if (e.target.id === 'nameInput' && e.key === 'Enter') action('named')
    return
  }
  if (e.target.matches('input,select,textarea')) return
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault()
    step(!e.shiftKey)
  }
  if (e.key === 'Escape') {
    stop()
    u.placing = false
    notice()
    if (document.body.classList.contains('focus')) action('focus')
    else display(true)
  }
  if (e.key === '+' || e.key === '=') action('plus')
  if (e.key === '-') action('minus')
  if (e.key === ' ' && e.target === canvas) {
    e.preventDefault()
    play()
  }
})
function sheet(w, h) {
  let el = document.createElement('canvas')
  el.width = w
  el.height = h
  return el
}
function motionFrame(target, map, t) {
  let f = (1 - Math.cos(t * Math.PI)) * 0.5,
    scale = 1 + 0.23 * f,
    dx = 0,
    dy = 0
  switch (s.motion) {
    case 'Pull back':
      scale = 1 + 0.23 * (1 - f)
      break
    case 'Pan east':
      scale = 1.26
      dx = (0.5 - f) * 245
      break
    case 'Pan north':
      scale = 1.26
      dy = (f - 0.5) * 245
      break
    case 'Orbit':
      scale = 1.17
      dx = Math.sin(2 * Math.PI * t) * 78
      dy = Math.cos(2 * Math.PI * t) * 78
      break
    case 'Breathing loop':
      scale = 1 + 0.085 * (1 - Math.cos(2 * Math.PI * t))
      break
  }
  draw(target, s, tiles, 'preview', {
    canvas: map,
    w: scale * 1000,
    x: 500 * (1 - scale) + dx,
    y: (500 * (1 - scale) + dy) / s.ratio,
  })
}
function play() {
  if (u.playing) return stop()
  if (activeFetch || failed) return toast('Wait for all map details to load.')
  const map = sheet(canvas.width, canvas.height)
  draw(map, s, tiles, 'map')
  u.playing = true
  $('#play').innerHTML = icon('Pause')
  if (u.tool === 'Motion') display(true)
  const start = performance.now()
  function loop(ts) {
    if (!u.playing) return
    let t = (ts - start) / (1000 * s.duration)
    if (t >= 1 && s.motion !== 'Breathing loop' && s.motion !== 'Orbit') return stop()
    motionFrame(canvas, map, t % 1)
    anim = requestAnimationFrame(loop)
  }
  anim = requestAnimationFrame(loop)
}
const mime = () =>
  window.MediaRecorder &&
  [
    'video/mp4;codecs=avc1.42E028' + (u.audio ? ',mp4a.40.2' : ''),
    'video/webm;codecs=vp9' + (u.audio ? ',opus' : ''),
    'video/webm',
    'video/mp4',
  ].find((x) => MediaRecorder.isTypeSupported(x))
const videoExt = () => (mime()?.includes('mp4') ? 'mp4' : 'webm')
function exportDialog(video = false) {
  if (activeFetch || failed)
    return toast(activeFetch ? 'Map is still loading.' : 'Retry loading the map before exporting.')
  let out = ['PNG', 'JPEG', 'PDF', 'SVG', 'Video']
  open(
    'Export design',
    field(
      'File format',
      '<select id="outType">' +
        out
          .map(
            (type) => '<option ' + (type === 'Video' && video ? 'selected' : '') + '>' + type + '</option>',
          )
          .join('') +
        '</select>',
    ) +
      field(
        'Resolution',
        '<select id="resolution"><option value="1280">HD · 1280 px</option><option value="1920" selected>Full HD · 1920 px</option><option value="2560">2K · 2560 px</option><option value="3840">4K · 3840 px</option><option value="4096">Print · 4096 px</option></select>',
      ) +
      '<div id="size" class="box"></div><p id="detail"></p>' +
      btn('download', 'Download', 'Download', 'gold full'),
  )
  dimensions()
}
function dimensions() {
  let type = $('#outType').value,
    video = type === 'Video',
    res = $('#resolution')
  for (let o of res.options) o.disabled = video && +o.value > 1920
  if (video && +res.value > 1920) res.value = '1920'
  let [w, h] = size(+res.value, video)
  $('#size').innerHTML = row('<strong>' + esc(s.format) + '</strong>', w + ' × ' + h + ' px')
  $('#detail').textContent = video
    ? mime()
      ? s.motion +
        ' · ' +
        s.duration +
        ' seconds · ' +
        videoExt().toUpperCase() +
        (u.audio ? ' with audio' : '') +
        '. Keep this tab open while recording.'
      : 'Video recording is unavailable in this browser. Try Chrome or Safari.'
    : type === 'SVG'
      ? 'Editable paths with embedded fonts. Best for large prints.'
      : type === 'PDF'
        ? 'Single-page PDF with a high-resolution image. ' +
          (s.format === 'A4 print' ? 'A4 paper size.' : 'Page sized at 300 pixels per inch.')
        : 'Your design will be rendered at the selected size.'
  $('[data-do=download]').disabled = !!(video && !mime())
}
function size(n, even = false) {
  let r = (x) => (even ? Math.round(x / 2) * 2 : Math.round(x))
  return [r(n * Math.min(s.ratio, 1)), r(n / Math.max(s.ratio, 1))]
}
async function makeVideo(target) {
  const map = sheet(target.width, target.height)
  draw(map, s, tiles, 'map')
  motionFrame(target, map, 0)
  const stream = target.captureStream(30),
    chunks = []
  let audio, source, rec
  try {
    if (u.audio) {
      audio = new AudioContext()
      await audio.resume()
      source = audio.createBufferSource()
      source.buffer = await audio.decodeAudioData(await u.audio.arrayBuffer())
      let dest = audio.createMediaStreamDestination()
      source.connect(dest)
      stream.addTrack(dest.stream.getAudioTracks()[0])
    }
    rec = new MediaRecorder(stream, { mimeType: mime(), videoBitsPerSecond: 9500000 })
    let done = new Promise((resolve, reject) => {
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data)
      }
      rec.onerror = () => reject(Error('Video recording failed'))
      rec.onstop = () => resolve(new Blob(chunks, { type: rec.mimeType }))
    })
    rec.start()
    source?.start(0)
    let start = performance.now()
    await new Promise((resolve) => {
      function next() {
        const t = Math.min(1, (performance.now() - start) / (1000 * s.duration))
        if (busy || rec.state === 'inactive') return resolve()
        motionFrame(target, map, t)
        $('#progress').value = t
        if (t < 1) requestAnimationFrame(next)
        else setTimeout(resolve, 65)
      }
      requestAnimationFrame(next)
    })
    if (rec.state !== 'inactive') rec.stop()
    return await done
  } finally {
    stream.getTracks().forEach((t) => t.stop())
    audio?.close()
  }
}
async function embed(svg) {
  let css = ''
  for (let i of new Set([0, 1, s.font])) {
    let name = face(i),
      res = await fetch('./fonts/' + name + '.woff2')
    let data = new Uint8Array(await res.arrayBuffer()),
      string = ''
    for (let j = 0; j < data.length; j += 8192) string += String.fromCharCode(...data.slice(j, j + 8192))
    css +=
      '@font-face{font-family:' +
      name +
      ';font-weight:' +
      (i < 2 ? '100 900' : '400') +
      ';src:url(data:font/woff2;base64,' +
      btoa(string) +
      ') format("woff2")}'
  }
  return new Blob([svg.replace('<defs>', '<defs><style>' + css + '</style>')], {
    type: 'image/svg+xml;charset=utf-8',
  })
}
async function download(share = false) {
  if (exporting) return
  if (activeFetch || failed) {
    modal.close()
    return toast('Wait for all map details to load.')
  }
  let type = share ? 'PNG' : $('#outType').value,
    video = type === 'Video',
    ext = video ? videoExt() : type.toLowerCase()
  let [w, h] = size(share ? 1920 : +$('#resolution').value, video)
  busy = false
  exporting = true
  modal.innerHTML =
    '<h2>' +
    (video ? 'Recording video' : 'Rendering design') +
    '</h2><p>' +
    w +
    ' × ' +
    h +
    ' px · ' +
    ext.toUpperCase() +
    '</p><progress id="progress" max="1"></progress>' +
    (video ? btn('cancel', 'Cancel', '', 'btn full') : '')
  try {
    await document.fonts.ready
    await new Promise((r) => setTimeout(r, 70))
    let target = sheet(w, h),
      blob
    if (video) blob = await makeVideo(target)
    else if (type === 'SVG') blob = await embed(draw(target, s, tiles, 'svg'))
    else {
      draw(target, s, tiles)
      if (type === 'PDF') {
        const { jsPDF } = await import('jspdf')
        let pw = s.format === 'A4 print' ? 210 : (w * 25.4) / 300,
          ph = s.format === 'A4 print' ? 297 : (h * 25.4) / 300
        let pdf = new jsPDF({ unit: 'mm', format: [pw, ph], orientation: w > h ? 'l' : 'p', compress: true })
        pdf.addImage(target.toDataURL('image/jpeg', 0.98), 'JPEG', 0, 0, pw, ph)
        blob = pdf.output('blob')
      } else blob = await new Promise((r) => target.toBlob(r, 'image/' + ext, 0.97))
    }
    if (busy) {
      modal.close()
      return
    }
    if (!blob?.size) throw Error('Rendering failed.')
    let name = filename() + '.' + ext
    if (share && navigator.share) {
      let files = [new File([blob], name, { type: blob.type })]
      if (navigator.canShare?.({ files })) {
        try {
          await navigator.share({ files, title: s.project })
          modal.close()
          return
        } catch (e) {
          if (e.name === 'AbortError') {
            modal.close()
            return
          }
        }
      }
    }
    saveBlob(blob, name)
    modal.close()
    toast(
      (share ? 'Image download started' : ext.toUpperCase() + ' download started') +
        ' · ' +
        (blob.size / 1048576).toFixed(2) +
        ' MB',
    )
  } catch (e) {
    open(
      'Export failed',
      '<p>' +
        (video ? 'Try HD video or remove the audio track.' : 'Try a lower resolution or another format.') +
        '</p>' +
        btn('export', 'Export options', '', 'btn full'),
    )
  } finally {
    exporting = false
  }
}
window.addEventListener('markerLoaded', soon)

// Follow a second shared link even when it points to the already open page.
window.addEventListener('hashchange', () => {
  if (!location.hash.startsWith('#d=')) return
  try {
    loadProject(decodeLink(location.hash.slice(3)))
    toast('Shared design opened')
  } catch {
    toast('Could not read this project link')
  }
  history.replaceState(null, '', location.pathname)
})

import { xy, ll, span, fonts, coords, clamp } from './data'
export const esc = (v) =>
  String(v)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
export const face = (i) => fonts[i].toLowerCase().replaceAll(' ', '-')
export function offset(s, dx, dy) {
  let a = (s.angle * Math.PI) / 180,
    c = Math.cos(a),
    b = Math.sin(a),
    d = span(s) / 1000
  return [(dx * c + dy * b) * d, (-dx * b + dy * c) * d]
}
export function point(s, x, y) {
  let [a, b] = offset(s, x - 500, y - 500 / s.ratio),
    [cx, cy] = xy(s.lat, s.lon)
  return ll(cx + a, cy + b)
}
export function position(s, m) {
  let [cx, cy] = xy(s.lat, s.lon),
    [a, b] = xy(m.lat, m.lon),
    q = (s.angle * Math.PI) / 180,
    k = 1000 / span(s)
  let dx = a - cx - Math.round(a - cx)
  return [
    500 + (dx * Math.cos(q) - (b - cy) * Math.sin(q)) * k,
    500 / s.ratio + (dx * Math.sin(q) + (b - cy) * Math.cos(q)) * k,
  ]
}
const photos = new Map()
const icons = {
  Heart: 'M0 11 C-3 8 -15 1 -11 -7 Q-6 -14 0 -7 Q6 -14 11 -7 C15 1 3 8 0 11Z',
  Pin: 'M0 12Q-10 1 -10 -3 A10 10 0 0 1 10 -3 Q10 2 0 12Z M-4 -3 A4 4 0 1 0 4 -3 A4 4 0 1 0 -4 -3Z',
  Star: 'M0 -12L3.7 -4 12 -4 5.5 2 7.5 11 0 6 -7.5 11 -5.5 2 -12 -4 -3.7 -4Z',
  Dot: 'M-10 0a10 10 0 1 0 20 0a10 10 0 1 0 -20 0',
  Home: 'M-12 -1L0 -12 12 -1H9V10H3V3H-3V10H-9V-1Z',
  Plane: 'M-12 0L-2 -4V-9Q0 -16 2 -9V-4L12 0V3L2 1V7L5 10V12L0 11L-5 12V10L-2 7V1L-12 3Z',
}
export const types = Object.keys(icons)
export function draw(canvas, s, tiles, mode = 'preview', motion = null) {
  const svg = mode === 'svg',
    thumb = mode === 'thumb',
    mapOnly = mode === 'map',
    ctx = canvas.getContext('2d'),
    W = canvas.width,
    H = canvas.height,
    h = 1000 / s.ratio,
    [land, sea, green, bld, road, main, ink] = s.colors
  let out = '',
    defs = ''
  const add = (x) => {
    if (svg) out += x
  }
  function group(t) {
    ctx.save()
    if (svg) add('<g transform="' + t + '">')
  }
  function end() {
    ctx.restore()
    if (svg) add('</g>')
  }
  function rect(x, y, w, l, color, line = 0, op = 1) {
    ctx.globalAlpha = op
    if (line) {
      ctx.lineWidth = line
      ctx.strokeStyle = color
      ctx.strokeRect(x, y, w, l)
    } else {
      ctx.fillStyle = color
      ctx.fillRect(x, y, w, l)
    }
    if (svg)
      add(
        '<rect x="' +
          x +
          '" y="' +
          y +
          '" width="' +
          w +
          '" height="' +
          l +
          '" opacity="' +
          op +
          '" ' +
          (line ? 'fill="none" stroke="' + color + '" stroke-width="' + line + '"' : 'fill="' + color + '"') +
          '/>',
      )
    ctx.globalAlpha = 1
  }
  function path(d, color, width = 0, op = 1, dash = false) {
    let p = new Path2D(d)
    ctx.globalAlpha = op
    if (width) {
      ctx.lineWidth = width
      ctx.strokeStyle = color
      if (dash) ctx.setLineDash([5, 11])
      ctx.stroke(p)
      ctx.setLineDash([])
    } else {
      ctx.fillStyle = color
      ctx.fill(p, 'evenodd')
    }
    ctx.globalAlpha = 1
    if (svg)
      add(
        '<path d="' +
          d +
          '" opacity="' +
          op +
          '" ' +
          (width
            ? 'fill="none" stroke="' +
              color +
              '" stroke-width="' +
              width +
              '"' +
              (dash ? ' stroke-dasharray="5 11"' : '')
            : 'fill="' + color + '" fill-rule="evenodd"') +
          '/>',
      )
  }
  function label(
    txt,
    x,
    y,
    size,
    tracking,
    font = 1,
    weight = 400,
    color = ink,
    max = 844,
    align = 'center',
  ) {
    if (!txt) return
    let name = face(font),
      chars = Array.from(txt)
    if (/[^\u0000-\u024f\u2000-\u206f]/.test(txt)) {
      chars = [txt]
      tracking = 0
    }
    const setfont = () => {
      ctx.font = weight + ' ' + size + 'px ' + name + ', sans-serif'
    }
    setfont()
    let length = chars.reduce((a, c) => a + ctx.measureText(c).width, 0) + tracking * (chars.length - 1)
    if (length > max) {
      tracking *= max / length
      size *= max / length
      length = max
      setfont()
    }
    let pen = x - (align === 'center' ? length / 2 : 0)
    ctx.textBaseline = 'alphabetic'
    ctx.textAlign = 'left'
    ctx.fillStyle = color
    let xx = []
    for (let c of chars) {
      xx.push(pen.toFixed(2))
      ctx.fillText(c, pen, y)
      pen += ctx.measureText(c).width + tracking
    }
    if (svg)
      add(
        '<text fill="' +
          color +
          '" x="' +
          xx.join(' ') +
          '" y="' +
          y +
          '" font-family="' +
          name +
          ', sans-serif" font-size="' +
          size +
          '" font-weight="' +
          weight +
          '" xml:space="preserve">' +
          esc(txt) +
          '</text>',
      )
  }
  ctx.setTransform(W / 1000, 0, 0, H / h, 0, 0)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  if (motion) ctx.drawImage(motion.canvas, motion.x, motion.y, motion.w, motion.w / s.ratio)
  else {
    rect(0, 0, 1000, h, land)
    let [cx, cy] = xy(s.lat, s.lon),
      k = 1000 / span(s)
    group('translate(500 ' + h / 2 + ') rotate(' + s.angle + ')')
    ctx.translate(500, h / 2)
    ctx.rotate((s.angle * Math.PI) / 180)
    let styles = [
      ['park', green, 0, 1, s.parks],
      ['water', sea, 0, 1, s.water],
      ['waterway', sea, 1.9, 1, s.water],
      ['building', bld, 0, 0.9, s.buildings],
      ['rail', road, 0.9, 0.63, s.rail],
      ['street', road, thumb ? 2.9 : 1.06, s.intensity / 100, s.roads],
      ['main', main, thumb ? 4.6 : 1.95, 0.95, s.major],
      ['highway', main, thumb ? 6.7 : 3.05, 1, s.major],
    ]
    for (let [i, t] of tiles.entries()) {
      if (!t.data) continue
      let dx = (t.x - cx) * k,
        dy = (t.y - cy) * k,
        u = k / t.n / 4096
      ctx.save()
      ctx.translate(dx, dy)
      ctx.scale(u, u)
      let extra = (0.42 * 1000) / W / u
      ctx.beginPath()
      ctx.rect(-extra, -extra, 4096 + extra * 2, 4096 + extra * 2)
      ctx.clip()
      if (svg) {
        defs += '<clipPath id="c' + i + '"><rect width="4096" height="4096"/></clipPath>'
        add('<g transform="translate(' + dx + ' ' + dy + ') scale(' + u + ')" clip-path="url(#c' + i + ')">')
      }
      for (let [key, color, w, op, on] of styles) {
        let item = t.data[key]
        if (!item || !on) continue
        ctx.globalAlpha = op
        if (w) {
          ctx.lineWidth = ((w / u) * s.width) / 100
          ctx.strokeStyle = color
          ctx.stroke(item.path)
        } else {
          ctx.fillStyle = color
          ctx.fill(item.path)
        }
        if (svg)
          add(
            '<path data-layer="' +
              key +
              '" opacity="' +
              op +
              '" ' +
              (w
                ? 'stroke-width="' + ctx.lineWidth + '" fill="none" stroke="' + color + '"'
                : 'fill="' + color + '"') +
              ' d="' +
              item.d +
              '"/>',
          )
      }
      end()
    }
    end()
    if (thumb || mapOnly) return
  }
  let markers = s.markers.map((m) => {
    let [x, y] = position(s, m)
    if (motion) {
      x = motion.x + (x * motion.w) / 1000
      y = motion.y + (y * motion.w) / 1000
    }
    return { ...m, x, y }
  })
  if (s.route && markers.length > 1)
    path('M' + markers.map((m) => m.x + ' ' + m.y).join('L'), s.pin, 4, 1, s.routeStyle === 'Dotted')
  for (let [idx, m] of markers.entries()) {
    group('translate(' + m.x + ' ' + m.y + ') scale(' + m.size / 24 + ')')
    ctx.translate(m.x, m.y)
    ctx.scale(m.size / 24, m.size / 24)
    if (m.photo) {
      let img = photos.get(m.photo)
      if (!img) {
        img = new Image()
        img.onload = () => window.dispatchEvent(new Event('markerLoaded'))
        img.src = m.photo
        if (photos.size > 70) photos.delete(photos.keys().next().value)
        photos.set(m.photo, img)
      }
      ctx.save()
      ctx.beginPath()
      ctx.arc(0, 0, 11, 0, Math.PI * 2)
      ctx.clip()
      if (img.complete && img.naturalWidth) ctx.drawImage(img, -11, -11, 22, 22)
      ctx.restore()
      if (svg) {
        defs += '<clipPath id="img' + idx + '"><circle r="11"/></clipPath>'
        add(
          '<image href="' +
            m.photo +
            '" x="-11" y="-11" width="22" height="22" clip-path="url(#img' +
            idx +
            ')"/>',
        )
      }
      path('M-11 0a11 11 0 1 0 22 0a11 11 0 1 0 -22 0', m.color, 1.1)
    } else {
      path(icons[m.icon], sea, 2)
      path(icons[m.icon], m.color)
    }
    end()
    if (m.label) {
      rect(m.x - 87, m.y + m.size / 2 + 6, 174, 33, land, 0, 0.94)
      label(m.label, m.x, m.y + m.size / 2 + 29, 19, 0.5, 1, 600, ink, 156)
    }
  }
  let p = s.pad * 10,
    small = Math.min(1, h / 1020),
    textbox = s.showTitle || s.showSub || s.showCoords || s.caption || s.template === 'Mixtape',
    unit = (small * s.scale) / 100
  if (textbox) {
    const top = s.top,
      bg = s.water ? sea : land,
      band = s.template === 'Gallery' || s.template === 'Mixtape',
      tall = s.template === 'Mixtape' ? 325 : 300
    let bottom = top ? p + unit * tall : h - p,
      baseline = clamp(bottom - 158 * unit + (s.offset * h) / 100, p + 119 * unit, h - p - 112 * unit)
    let start = top ? baseline + 330 * unit : baseline - 330 * unit,
      finish = top ? baseline - 80 * unit : baseline + 40 * unit
    if (band) {
      let line = top ? baseline + 143 * unit : baseline - 124 * unit
      rect(0, top ? 0 : line, 1000, top ? line : h - line, land, 0, s.fade / 100)
    } else {
      const gradient = ctx.createLinearGradient(0, start, 0, finish)
      let stops = [
        [0, 0],
        [0.28, 0.22],
        [0.57, 0.79],
        [0.85, 0.98],
        [1, 1],
      ]
      for (let [at, a] of stops)
        gradient.addColorStop(
          at,
          bg +
            Math.round(a * 255)
              .toString(16)
              .padStart(2, '0'),
        )
      ctx.globalAlpha = s.fade / 100
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, 1000, h)
      ctx.globalAlpha = 1
      if (svg) {
        defs +=
          '<linearGradient id="fade" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="' +
          start +
          '" y2="' +
          finish +
          '">' +
          stops
            .map(([at, a]) => '<stop offset="' + at + '" stop-color="' + bg + '" stop-opacity="' + a + '"/>')
            .join('') +
          '</linearGradient>'
        add('<rect width="1000" height="' + h + '" fill="url(#fade)" opacity="' + s.fade / 100 + '"/>')
      }
    }
    let title = s.upper ? s.city.toUpperCase() : s.city,
      sub = s.upper ? s.country.toUpperCase() : s.country
    if (s.template === 'Mixtape') {
      label(s.song, 87, baseline - 23 * unit, 61 * unit, 0, s.font, 700, ink, 750, 'left')
      label(s.artist, 88, baseline + 25 * unit, 26 * unit, 1, 1, 500, ink, 700, 'left')
      for (let j = 0; j < 116; j++) {
        let a = unit * (5 + 26 * Math.abs(Math.sin(j * 9.32) * Math.cos(j * 0.163)))
        rect(87 + j * 7.1, baseline + 78 * unit - a, 4, 2 * a, ink, 0, j < 54 ? 1 : 0.45)
      }
      path('M866 ' + (baseline - 60 * unit) + 'v' + 60 * unit + 'l' + 51 * unit + ' ' + -30 * unit + 'Z', ink)
      if (s.showTitle)
        label(
          [title, s.showSub ? sub : ''].filter(Boolean).join('  /  '),
          500,
          baseline + 142 * unit,
          16 * unit,
          4,
          1,
          500,
        )
    } else {
      let y = baseline
      if (s.ornament) {
        let a = y - 125 * unit
        path('M402 ' + a + 'H475 M525 ' + a + 'H598', main, 1.6)
        group('translate(500 ' + a + ') scale(' + unit + ')')
        ctx.translate(500, a)
        ctx.scale(unit, unit)
        path(
          ['First met', 'Anniversary'].includes(s.template)
            ? icons.Heart
            : 'M0 -18L3.5 -3.5 14 0 3.5 3.5 0 18 -3.5 3.5 -14 0 -3.5 -3.5Z',
          main,
        )
        end()
      }
      if (s.showTitle) label(title, 500, y, 91 * unit, s.spacing * unit, s.font, 600)
      if (s.showSub) label(sub, 500, y + 57 * unit, 25 * unit, 8 * unit, 0, 500)
      if (s.showCoords) label(coords(s.lat, s.lon), 500, y + 105 * unit, 19 * unit, 2.7 * unit, 1, 400)
      if (s.caption) label(s.caption, 500, y + (s.showCoords ? 141 : 106) * unit, 22 * unit, 2, 1, 500)
    }
  }
  if (s.frame === 'Fine line' || s.frame === 'Double') {
    rect(p, p, 1000 - p * 2, h - p * 2, ink, 1.8, 0.84)
    if (s.frame === 'Double') rect(p + 9, p + 9, 982 - p * 2, h - p * 2 - 18, ink, 1, 0.7)
  }
  if (s.frame === 'Paper') rect(p / 2, p / 2, 1000 - p, h - p, '#fffaf1', p)
  label(
    '© OpenStreetMap contributors  ·  OpenFreeMap  ·  OpenMapTiles',
    500,
    h - (s.frame === 'Paper' ? p + 7 : 6),
    12,
    0,
    1,
    400,
    ink,
    770,
  )
  if (svg)
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      W +
      '" height="' +
      H +
      '" viewBox="0 0 1000 ' +
      h +
      '" stroke-linecap="round" stroke-linejoin="round"><defs>' +
      defs +
      '</defs>' +
      out +
      '</svg>'
    )
}

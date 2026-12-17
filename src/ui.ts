import {
  MapPin,
  Palette,
  PanelsTopLeft,
  Type,
  Layers,
  MapPinned,
  Clapperboard,
  Pencil,
  FolderOpen,
  Share2,
  Download,
  ChevronDown,
  Maximize,
  Minimize,
  Minus,
  Plus,
  RotateCw,
  Scan,
  Play,
  Pause,
  CircleHelp,
  Undo2,
  Redo2,
  Check,
  Shuffle,
  Heart,
  Star,
  Plane,
  House,
  Map,
  LocateFixed,
  X,
  Search,
  Trash2,
  Copy,
  Save,
  FilePlus,
  Upload,
  SlidersHorizontal,
  Navigation,
  Pin,
  Dot,
  Route,
  RefreshCcw,
  Blend,
  Bookmark,
  CheckCheck,
  LayoutTemplate,
  Shapes,
  Film,
  MapPinPlus,
  Image,
  Compass,
} from 'lucide'
import { themes, fonts, formats, places } from './data'
import { esc, types } from './render'
let icons = {
  MapPin,
  Palette,
  PanelsTopLeft,
  Type,
  Layers,
  MapPinned,
  Clapperboard,
  Pencil,
  FolderOpen,
  Share2,
  Download,
  ChevronDown,
  Maximize,
  Minimize,
  Minus,
  Plus,
  RotateCw,
  Scan,
  Play,
  Pause,
  CircleHelp,
  Undo2,
  Redo2,
  Check,
  Shuffle,
  Heart,
  Star,
  Plane,
  Home: House,
  Map,
  LocateFixed,
  X,
  Search,
  Trash2,
  Copy,
  Save,
  FilePlus,
  Upload,
  SlidersHorizontal,
  Navigation,
  Pin: MapPin,
  Dot,
  Route,
  RefreshCcw,
  Blend,
  Bookmark,
  CheckCheck,
  LayoutTemplate,
  Shapes,
  Film,
  MapPinPlus,
  Image,
  Compass,
}
export const icon = (name) => {
  let [tag, a, children] = icons[name]
  let attrs = (o) =>
    Object.entries(o)
      .map(([k, v]) => k + '="' + v + '"')
      .join(' ')
  return (
    '<svg aria-hidden="true" ' +
    attrs(a) +
    '>' +
    children.map(([t, b]) => '<' + t + ' ' + attrs(b) + '/>').join('') +
    '</svg>'
  )
}
export const $ = (q) => document.querySelector(q),
  all = (q) => [...document.querySelectorAll(q)]
export const btn = (act, label, ic = '', cls = 'btn', attr = '') =>
  '<button class="' +
  cls +
  '" data-do="' +
  act +
  '" ' +
  attr +
  '>' +
  (ic ? icon(ic) : '') +
  label +
  '</button>'
export const ib = (a, i, label, cls = 'icon') =>
  btn(a, '', i, cls, 'title="' + label + '" aria-label="' + label + '"')
export const nav = {
  Location: 'MapPin',
  Themes: 'Palette',
  Layout: 'LayoutTemplate',
  Text: 'Type',
  Layers: 'Layers',
  Markers: 'MapPinPlus',
  Motion: 'Clapperboard',
}
export const field = (name, el, end = '') =>
  '<label class="field"><span class="fieldtop">' + name + end + '</span>' + el + '</label>'
export const inp = (name, value, attr = '') =>
  '<input type="text" data-key="' + name + '" value="' + esc(value) + '" maxlength="95" ' + attr + '>'
export const select = (key, val, opts) =>
  '<select data-key="' +
  key +
  '">' +
  opts
    .map(
      (o, i) =>
        '<option value="' + esc(o) + '" ' + (o === val ? 'selected' : '') + '>' + esc(o) + '</option>',
    )
    .join('') +
  '</select>'
export const row = (a, b, cls = '') => '<div class="row ' + cls + '">' + a + b + '</div>'
export const div = (c, cls = '') => '<div class="' + cls + '">' + c + '</div>'
export const sect = (t) => div(t, 'section')
export const check = '<span class="check">' + icon('Check') + '</span>'
export const tabs = (items, sel, action, cls = 'tabs') =>
  div(items.map((t, i) => btn(action + ':' + i, t, '', sel === i ? 'selected' : '')).join(''), cls)
export const templates = ['Classic', 'Gallery', 'First met', 'Anniversary', 'Mixtape', 'Minimal']
export const result = (p, i) =>
  btn('city:' + i, '<span>' + esc(p[0]) + '<small>' + esc(p[1]) + '</small></span>', 'MapPin', 'place full')
export const colors = ['Land', 'Water', 'Parks', 'Buildings', 'Streets', 'Main roads', 'Lettering']
export function panel(s, u) {
  let { tool, tab, category, placing, active } = u
  let el = $('#panel'),
    action =
      tool === 'Themes'
        ? ib('shuffle', 'Shuffle', 'Surprise me')
        : tool === 'Location'
          ? ib('fit', 'Scan', 'Recenter')
          : ''
  let title = div('<h1>' + tool + '</h1>' + action, 'heading'),
    body = '',
    pre = ''
  const range = (k, n, a, b, step = 1, unit = '') =>
    field(
      n,
      '<input type="range" min="' +
        a +
        '" max="' +
        b +
        '" step="' +
        step +
        '" data-key="' +
        k +
        '" value="' +
        s[k] +
        '">',
      '<output data-unit="' + unit + '">' + +s[k].toFixed(2) + unit + '</output>',
    )
  const toggle = (k, n) =>
    '<label class="row">' +
    n +
    '<input data-key="' +
    k +
    '" type="checkbox" ' +
    (s[k] ? 'checked' : '') +
    '></label>'
  const text = (k, n) => field(n, inp(k, s[k]))
  const picker = (k, n, opts) => field(n, select(k, s[k], opts))
  const color = (k, n, v) =>
    '<label class="row">' +
    n +
    '<span class="space"></span><span class="colorval">' +
    v.toUpperCase() +
    '</span><input type="color" data-key="' +
    k +
    '" value="' +
    v +
    '"></label>'
  const colorList = () => colors.map((n, i) => color('colors.' + i, n, s.colors[i])).join('')
  el.className = ''
  if (tool === 'Themes') {
    pre = tabs(['Presets', 'Custom'], tab, 'tab')
    if (!tab) {
      el.className = 'preset'
      pre += tabs(['All', 'Dark', 'Light', 'Color'], category, 'cat', 'chips')
      body = div(
        themes
          .map(([name, cat, pal], i) =>
            category && ['', 'Dark', 'Light', 'Color'][category] !== cat
              ? ''
              : btn(
                  'theme:' + i,
                  '<span class="tile" style="background:#' +
                    pal.slice(0, 6) +
                    '"><canvas width="340" height="248" data-thumb="' +
                    i +
                    '"></canvas>' +
                    (i === s.theme ? check : '') +
                    '</span>' +
                    name,
                  '',
                  'theme ' + (i === s.theme ? 'selected' : ''),
                ),
          )
          .join(''),
        'grid',
      )
    } else
      body =
        sect('Custom palette') +
        colorList() +
        '<hr>' +
        btn('restore', 'Reset to preset', 'RefreshCcw', 'btn full') +
        sect('Saved palettes') +
        btn('savePalette', 'Save palette', 'Bookmark', 'btn full') +
        u.palettes
          .map((c, i) =>
            row(
              btn(
                'palette:' + i,
                c
                  .map(
                    (v) =>
                      '<span style="width:19px;height:22px;border-radius:3px;background:' + v + '"></span>',
                  )
                  .join(''),
                '',
                'btn',
                'title="Use palette"',
              ),
              ib('forgetPalette:' + i, 'Trash2', 'Remove palette'),
            ),
          )
          .join('')
  }
  if (tool === 'Location') {
    body =
      '<form id="search"><input name="q" autocomplete="off" placeholder="City or coordinates" required aria-label="City or coordinates"><button class="gold" title="Find place">' +
      icon('Search') +
      '</button></form><div id="results"></div>' +
      btn('gps', 'Use my location', 'LocateFixed', 'btn full') +
      '<hr>' +
      range('zoom', 'Map zoom', 2, 17, 0.05) +
      range('angle', 'Rotation', -180, 180, 1, '°') +
      '<details><summary>Exact coordinates</summary>' +
      row(
        field('Latitude', inp('lat', s.lat.toFixed(5), 'inputmode="decimal"')),
        field('Longitude', inp('lon', s.lon.toFixed(5), 'inputmode="decimal"')),
        'split',
      ) +
      '</details>' +
      sect('Explore cities') +
      places.slice(0, 7).map(result).join('')
  }
  if (tool === 'Layout') {
    body =
      picker('format', 'Canvas size', Object.keys(formats).concat('Custom')) +
      (s.format === 'Custom'
        ? row(
            field('Width', inp('cw', s.cw || 750, 'inputmode="numeric"')),
            field('Height', inp('ch', s.ch || 1000, 'inputmode="numeric"')),
            'split',
          ) + '<small>Aspect ratios from 1:3 to 3:1</small>'
        : '') +
      sect('Templates') +
      div(
        templates
          .map((t, i) =>
            btn(
              'template:' + i,
              '<span class="tile"><canvas width="302" height="224" data-layout="' +
                i +
                '"></canvas>' +
                (t === s.template ? check : '') +
                '</span>' +
                t,
              '',
              'layoutcard ' + (t === s.template ? 'selected' : ''),
            ),
          )
          .join(''),
        'grid',
      ) +
      '<hr>' +
      picker('frame', 'Border', ['None', 'Fine line', 'Double', 'Paper']) +
      range('pad', 'Border inset', 1, 8, 0.1, '%') +
      range('fade', 'Text background', 0, 100, 1, '%')
  }
  if (tool === 'Text') {
    body =
      (s.template === 'Mixtape' ? text('song', 'Track') + text('artist', 'Artist') : '') +
      text('city', 'Title') +
      text('country', 'Subtitle') +
      (s.template !== 'Mixtape' ? text('caption', 'Personal message or date') : '') +
      field('Typeface', select('font', fonts[s.font], fonts)) +
      range('scale', 'Text size', 60, 140, 1, '%') +
      range('spacing', 'Letter spacing', 0, 34) +
      range('offset', 'Vertical position', -65, 65, 1, '%') +
      toggle('upper', 'Uppercase') +
      toggle('showTitle', 'Show title') +
      toggle('showSub', 'Show subtitle') +
      (s.template !== 'Mixtape' ? toggle('showCoords', 'Coordinates') + toggle('ornament', 'Ornament') : '') +
      toggle('top', 'Place text at top')
  }
  if (tool === 'Layers') {
    body =
      toggle('major', 'Main roads') +
      toggle('roads', 'Local streets') +
      toggle('parks', 'Parks and forests') +
      toggle('water', 'Water') +
      toggle('rail', 'Railways') +
      toggle('buildings', 'Buildings') +
      '<small>Zoom in to street level to see building footprints where available.</small><hr>' +
      range('width', 'Line weight', 20, 260, 5, '%') +
      range('intensity', 'Street opacity', 5, 100, 1, '%') +
      '<hr>' +
      colorList()
  }
  if (tool === 'Markers') {
    let m = s.markers[active]
    body =
      div(types.map((t) => ib('icon:' + t, t, t, t === s.icon ? 'on' : 'btn')).join(''), 'pinset') +
      color('pin', 'Marker color', s.pin) +
      range('pinSize', 'Size', 20, 130) +
      btn(
        'placePin',
        placing ? 'Cancel placement' : 'Place on map',
        placing ? 'X' : 'MapPinPlus',
        'btn gold full',
      ) +
      '<small>' +
      (placing ? 'Tap a point on the poster.' : 'Drag any placed marker to move it.') +
      '</small>'
    body += row(
      btn('photo', m ? 'Add or replace photo' : 'Add photo marker', 'Image', 'btn full') +
        '<input id="photo" type="file" accept="image/png,image/jpeg,image/webp" hidden>',
      m?.photo ? ib('removePhoto', 'X', 'Remove photo') : '',
    )
    if (m)
      body += div(
        row(
          '<strong>Edit ' + m.icon.toLowerCase() + '</strong>',
          ib('remove:' + active, 'Trash2', 'Remove marker'),
          'tight',
        ) +
          field('Label', inp('markerLabel', m.label || '')) +
          btn('deselect', 'Finish editing', 'Check', 'btn full'),
        'box',
      )
    if (s.markers.length)
      body +=
        sect('Markers') +
        s.markers
          .map((m, i) =>
            row(
              btn(
                'marker:' + i,
                '<span class="ellipsis">' + esc(m.label || m.icon + ' ' + (i + 1)) + '</span>',
                m.icon,
                i === active ? 'on' : '',
              ),
              ib('remove:' + i, 'Trash2', 'Remove marker'),
            ),
          )
          .join('')
    if (s.markers.length >= 2) {
      let km = 0,
        rad = Math.PI / 180
      for (let i = 1; i < s.markers.length; i++) {
        let a = s.markers[i - 1],
          b = s.markers[i]
        km +=
          12742 *
          Math.asin(
            Math.min(
              1,
              Math.sqrt(
                Math.sin(((a.lat - b.lat) * rad) / 2) ** 2 +
                  Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((a.lon - b.lon) * rad) / 2) ** 2,
              ),
            ),
          )
      }
      body +=
        '<hr>' +
        toggle('route', 'Connect markers') +
        picker('routeStyle', 'Route style', ['Dotted', 'Solid']) +
        '<p>Straight-line distance · ' +
        (km < 1 ? Math.round(km * 1000) + ' m' : km.toFixed(2) + ' km') +
        '</p>'
    }
  }
  if (tool === 'Motion') {
    body =
      picker('motion', 'Camera movement', [
        'Slow zoom',
        'Pull back',
        'Pan east',
        'Pan north',
        'Orbit',
        'Breathing loop',
      ]) +
      range('duration', 'Duration', 3, 15, 1, ' s') +
      btn('play', u.playing ? 'Pause preview' : 'Play preview', u.playing ? 'Pause' : 'Play', 'btn full') +
      '<hr>' +
      btn('video', 'Export video', 'Film', 'gold btn full') +
      sect('Soundtrack') +
      '<p>Optionally add a song from your device. The video uses the beginning of your audio track.</p><input type="file" id="audio" accept="audio/*" style="max-width:100%;font-size:13px">' +
      (u.audio
        ? row('<span class="ellipsis">' + esc(u.audio.name) + '</span>', ib('silence', 'X', 'Remove sound'))
        : '') +
      '<hr><p>Choose Phone wallpaper or Instagram Story in Layout for a vertical video.</p>'
  }
  el.innerHTML = title + pre + div(body, 'scroll')
}

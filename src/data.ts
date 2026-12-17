import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { gunzipSync } from 'fflate'
import local from './tiles.json'
export const places = [
  ['New York', 'United States', 40.741, -73.985],
  ['Kolkata', 'India', 22.5726, 88.3639],
  ['Paris', 'France', 48.8566, 2.3522],
  ['London', 'United Kingdom', 51.5074, -0.1278],
  ['Tokyo', 'Japan', 35.6762, 139.6503],
  ['Mumbai', 'India', 19.076, 72.8777],
  ['New Delhi', 'India', 28.6139, 77.209],
  ['Bengaluru', 'India', 12.9716, 77.5946],
  ['Chennai', 'India', 13.0827, 80.2707],
  ['Hyderabad', 'India', 17.385, 78.4867],
  ['Dubai', 'United Arab Emirates', 25.2048, 55.2708],
  ['Rome', 'Italy', 41.9028, 12.4964],
  ['Barcelona', 'Spain', 41.387, 2.17],
  ['Amsterdam', 'Netherlands', 52.3676, 4.9041],
  ['Sydney', 'Australia', -33.8688, 151.2093],
  ['San Francisco', 'United States', 37.7749, -122.4194],
  ['Los Angeles', 'United States', 34.0522, -118.2437],
  ['Chicago', 'United States', 41.8781, -87.6298],
  ['Singapore', 'Singapore', 1.3521, 103.8198],
  ['Berlin', 'Germany', 52.52, 13.405],
  ['Seoul', 'South Korea', 37.5665, 126.978],
  ['Rio de Janeiro', 'Brazil', -22.9068, -43.1729],
  ['Dhaka', 'Bangladesh', 23.81, 90.41],
  ['Bangkok', 'Thailand', 13.7563, 100.5018],
]
export const fonts = [
  'Montserrat',
  'Inter',
  'Playfair Display',
  'Bebas Neue',
  'Lora',
  'Space Mono',
  'Dancing Script',
  'Oswald',
  'Cormorant Garamond',
  'Raleway',
]
export const themes = [
  ['Midnight Gold', 'Dark', '19212b 090f17 303b39 465058 d5ac68 ffd688 ffe1a4'],
  ['Porcelain', 'Light', 'f7f4eb b6c8d3 d7e1d6 d8d6cd 626872 252d37 23303b'],
  ['Terracotta', 'Color', 'f1d9bd b64932 e9be96 d9ab8d b75734 943325 762b22'],
  ['Evergreen', 'Dark', '16352e 061e1e 345444 396453 9cbd97 e0deb0 e3ecc7'],
  ['Cobalt', 'Color', '2147ac 0c2364 3658b1 6883c9 9bc5ff fffdf2 fffdf0'],
  ['Blush', 'Light', 'f9e0df d7999d f2c5ba d9b3ab b96d7c 893355 792f46'],
  ['Carbon', 'Dark', '25262a 0b0c0f 383a3b 454649 939498 ffffff ffffff'],
  ['Lagoon', 'Color', 'bce3da 007685 83c6ad a5cfc0 26767b 123e46 0b3438'],
  ['Saffron', 'Color', 'ffca55 f79330 eeb74e ebaa45 91552c 4a2920 432317'],
  ['Nocturne', 'Dark', '281938 100d22 413056 524064 a77bdf f0c7ff e7ccff'],
  ['Matcha', 'Light', 'e7ecd6 91ac89 cadab2 d7d5ab 719066 365c44 234c37'],
  ['Abyss', 'Dark', '0f283b 071522 234657 284966 4889b8 99e6ff abf5ff'],
  ['Parchment', 'Light', 'f5e6c6 a4b0aa e3d6ac d5c39e a47e51 663f2d 533627'],
  ['Oxide', 'Dark', '372321 1f1214 512725 604841 cc7050 ffbb76 ffdbae'],
  ['Neon City', 'Color', '171935 090822 322669 44406d 04d6eb ff57b4 ffccef'],
  ['Bordeaux', 'Dark', '46162c 250c19 5c243e 633f4a d18c92 ffe1bc ffe2c2'],
  ['Mist', 'Light', 'e5eef2 9eb9c7 d4dee1 c7d6dc 73929c 415f6c 2f5269'],
  ['Lavender', 'Light', 'eee8ff bfb8e5 d6cee8 d7caeb 8f76b0 584380 542a69'],
  ['Graphite', 'Light', 'eeeeed bbbec1 d6d8da c7c8c9 848487 212123 222224'],
  ['Vermilion', 'Color', 'bf3828 731915 ac2317 d26149 f7a888 ffe8c1 fff4dc'],
  ['Petrol', 'Dark', '00393e 001f24 125351 2a6868 40aba3 e6e7b4 d9f5e7'],
  ['Olive', 'Dark', '3a422e 24281b 515737 62643e a3a869 e4e5a8 f3f2ce'],
  ['Skyline', 'Color', '80cef6 4385c3 9cd5e1 89bce7 edfafb ffffff 153358'],
  ['Espresso', 'Dark', '332a28 161415 4e4340 675545 ac9285 e6cdb2 ffe3cc'],
  ['Peach', 'Light', 'ffeadf ffae94 fbd0a6 edc5af e98564 c2543d 8a362c'],
  ['Lilac Night', 'Color', '43287e 24134a 573a87 775ca5 c298fa ffcefd fbeeff'],
  ['Marine', 'Light', 'e9ebdf 548db0 bdd3ba b3cbd2 497491 143869 133753'],
  ['Aurora', 'Dark', '162435 07121b 154940 2a514c 01baa5 9affc4 ccffe6'],
  ['Honey', 'Light', 'fff5da d6ba7e eaddba dbcba5 bd952d 765226 5a3d17'],
  ['Bubblegum', 'Color', 'ffabdc e84d97 f78dcb e881bb ba2377 811752 72114a'],
  ['Ink', 'Light', 'ffffff d4d4d4 e9e9e9 acacac 242424 000000 000000'],
  ['Copper', 'Dark', '1c2830 0e171c 283938 4b4d50 bc7961 f3ad82 f4d9bc'],
  ['Monsoon', 'Color', '346264 163f47 49765d 65978a 9cd9a3 fde3ac fffcce'],
  ['Slate', 'Dark', '283440 171e28 354858 53687b 708ea8 c3d9e8 f4f6ff'],
  ['Rosewood', 'Dark', '312128 120e13 422733 613a47 b7738a ffa5b8 ffd7dd'],
  ['Apricot', 'Color', 'eb9052 b94b34 d98147 e9af76 fbe6bb fffbed 47261d'],
]
export const palette = (i) => themes[i][2].split(' ').map((c) => '#' + c)
export const defaults = {
  project: 'New York Poster',
  city: 'New York',
  country: 'United States',
  lat: 40.741,
  lon: -73.985,
  zoom: 11.4,
  angle: 0,
  theme: 0,
  colors: palette(0),
  ratio: 0.75,
  format: 'Portrait',
  template: 'Classic',
  frame: 'Fine line',
  pad: 2.6,
  fade: 95,
  showTitle: true,
  showSub: true,
  showCoords: true,
  ornament: true,
  top: false,
  font: 0,
  scale: 100,
  spacing: 13,
  upper: true,
  offset: 0,
  caption: '',
  song: 'Our song',
  artist: 'Artist',
  roads: true,
  major: true,
  water: true,
  parks: true,
  rail: false,
  buildings: true,
  width: 100,
  intensity: 90,
  markers: [],
  pin: '#ff6258',
  icon: 'Heart',
  pinSize: 46,
  route: false,
  routeStyle: 'Dotted',
  motion: 'Slow zoom',
  duration: 6,
}
export const formats = {
  Portrait: 0.75,
  'Art print': 0.8,
  'Phone wallpaper': 9 / 16,
  'Instagram Story': 9 / 16,
  'Instagram post': 4 / 5,
  Square: 1,
  'A4 print': 210 / 297,
  Landscape: 4 / 3,
  Desktop: 16 / 9,
  Postcard: 1.5,
  'Tall print': 2 / 3,
}
export const clamp = (x, min, max) => Math.max(min, Math.min(x, max))
export const xy = (lat, lon) => [
  (lon + 180) / 360,
  (1 - Math.asinh(Math.tan((clamp(lat, -85, 85) * Math.PI) / 180)) / Math.PI) / 2,
]
export const ll = (x, y) => [
  (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI,
  ((((x * 360) % 360) + 360) % 360) - 180,
]
export const coords = (lat, lon) =>
  Math.abs(lat).toFixed(4) +
  '° ' +
  (lat < 0 ? 'S' : 'N') +
  '   ' +
  Math.abs(lon).toFixed(4) +
  '° ' +
  (lon < 0 ? 'W' : 'E')
const cache = new Map(),
  pending = new Map()
let ready
const request = async (url) => {
  let r = await fetch(url, { signal: AbortSignal.timeout(16000) })
  if (!r.ok) throw Error('Map service unavailable')
  return r
}
const getServer = () =>
  (ready ??= request('https://tiles.openfreemap.org/planet')
    .then((r) => r.json())
    .then((r) => r.tiles[0])
    .catch((e) => {
      ready = null
      throw e
    }))
function decode(buf) {
  const vt = new VectorTile(new Pbf(buf)),
    data = {}
  for (let id of ['landcover', 'landuse', 'park', 'water', 'waterway', 'building', 'transportation']) {
    let layer = vt.layers[id]
    if (!layer) continue
    for (let i = 0; i < layer.length; i++) {
      let f = layer.feature(i),
        c = f.properties.class,
        key = id
      if (id === 'landcover' || id === 'landuse') {
        if (
          ![
            'grass',
            'wood',
            'garden',
            'forest',
            'park',
            'cemetery',
            'recreation_ground',
            'village_green',
            'meadow',
            'pitch',
          ].includes(c)
        )
          continue
        key = 'park'
      }
      if (id === 'transportation') {
        if (f.type !== 2 || f.properties.brunnel === 'tunnel') continue
        if (['motorway', 'trunk', 'primary'].includes(c)) key = 'highway'
        else if (['secondary', 'tertiary'].includes(c)) key = 'main'
        else if (['rail', 'transit'].includes(c)) key = 'rail'
        else if (['minor', 'service', 'track', 'unclassified', 'street', 'busway', 'residential'].includes(c))
          key = 'street'
        else continue
      }
      let str = '',
        k = 4096 / layer.extent
      for (let seg of f.loadGeometry()) {
        let a = 0,
          b = 0,
          first = true
        for (let p of seg) {
          let x = Math.round(p.x * k),
            y = Math.round(p.y * k)
          str += !first ? 'l' + (x - a) + ' ' + (y - b) : 'M' + x + ' ' + y
          a = x
          b = y
          first = false
        }
        if (f.type === 3) str += 'Z'
      }
      data[key] = (data[key] || '') + str
    }
  }
  return Object.fromEntries(Object.entries(data).map(([k, d]) => [k, { d, path: new Path2D(d) }]))
}
export function loadTile(key) {
  if (cache.has(key)) return Promise.resolve(cache.get(key))
  if (pending.has(key)) return pending.get(key)
  let task = (async () => {
    let buf
    if (local.includes(key))
      buf = gunzipSync(new Uint8Array(await (await request('./maps/' + key + '.bin')).arrayBuffer()))
    else {
      let [z, x, y] = key.split('-'),
        url = (await getServer()).replace('{x}', x).replace('{y}', y).replace('{z}', z)
      buf = new Uint8Array(await (await request(url)).arrayBuffer())
    }
    const tile = decode(buf)
    if (cache.size > 120) cache.delete(cache.keys().next().value)
    cache.set(key, tile)
    return tile
  })().finally(() => pending.delete(key))
  pending.set(key, task)
  return task
}
export const span = (s) => 2 ** -s.zoom
export function tilesFor(s) {
  let z = clamp(Math.ceil(s.zoom), 2, 14),
    n = 2 ** z,
    [x, y] = xy(s.lat, s.lon),
    w = span(s) * n * 0.5,
    h = w / s.ratio,
    ang = (s.angle * Math.PI) / 180,
    cs = Math.abs(Math.cos(ang)),
    sn = Math.abs(Math.sin(ang)),
    a = w * cs + h * sn,
    b = w * sn + h * cs
  let list = []
  for (let i = Math.floor(x * n - a); i <= Math.floor(x * n + a); i++)
    for (let j = Math.max(0, Math.floor(y * n - b)); j <= Math.min(n - 1, Math.floor(y * n + b)); j++) {
      let key = z + '-' + (((i % n) + n) % n) + '-' + j
      list.push({ key, x: i / n, y: j / n, n, data: cache.get(key) })
    }
  return list
}

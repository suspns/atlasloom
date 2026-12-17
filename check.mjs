import { build } from 'esbuild'
import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
const {
  outputFiles: [bundle],
} = await build({
  stdin: { contents: "export * from './src/data';export * from './src/render'", resolveDir: process.cwd() },
  write: false,
  bundle: true,
  format: 'esm',
})
const { xy, ll, point, position, themes, defaults, places, tilesFor, formats, palette, fonts } = await import(
  'data:text/javascript;base64,' + Buffer.from(bundle.contents).toString('base64')
)
const keys = JSON.parse(readFileSync('src/tiles.json'))
for (const key of keys) {
  const bytes = gunzipSync(readFileSync('dist/maps/' + key + '.bin'))
  const data = new VectorTile(new Pbf(bytes))
  assert(Object.keys(data.layers).length > 0)
}
for (const [i, [city, country, lat, lon]] of places.slice(0, 7).entries()) {
  for (const [label, ratio] of Object.entries(formats)) {
    const v = { ...defaults, lat, lon, ratio }
    for (const tile of tilesFor(v)) assert(keys.includes(tile.key), city + ' ' + label + ' ' + tile.key)
    for (let angle of [-180, -45, 0, 20, 90]) {
      v.angle = angle
      const [lat, lon] = point(v, 327, 200)
      const [x, y] = position(v, { lat, lon })
      assert(Math.abs(x - 327) < 1e-5 && Math.abs(y - 200) < 1e-5)
    }
  }
}
themes.forEach((t, i) =>
  assert(palette(i).length === 7 && palette(i).every((c) => /^#[0-9a-f]{6}$/i.test(c))),
)
console.log(
  keys.length +
    ' valid vector tiles, ' +
    themes.length +
    ' palettes, ' +
    fonts.length +
    ' fonts. Featured city coverage and pan/rotation verified.',
)

import { build } from 'esbuild'
import fs from 'node:fs'
fs.mkdirSync('dist/fonts', { recursive: true })
const types = [
  'inter',
  'montserrat',
  'bebas-neue',
  'playfair-display',
  'space-mono',
  'cormorant-garamond',
  'dancing-script',
  'oswald',
  'lora',
  'raleway',
]
let fontcss = ''
for (let [i, s] of types.entries()) {
  let w = i < 2 ? 'wght' : '400',
    base = 'node_modules/@fontsource' + (i < 2 ? '-variable' : '') + '/' + s
  fs.copyFileSync(base + '/files/' + s + '-latin-' + w + '-normal.woff2', 'dist/fonts/' + s + '.woff2')
  fs.copyFileSync(base + '/LICENSE', 'dist/fonts/' + s + '.txt')
  fontcss +=
    '@font-face{font-family:' +
    s +
    ';src:url(./fonts/' +
    s +
    '.woff2) format("woff2");font-weight:' +
    (i < 2 ? '100 900' : '400') +
    ';font-display:swap}\n'
}
fs.writeFileSync('dist/fonts.css', fontcss)
await build({
  entryPoints: ['src/main.ts'],
  bundle: true,
  format: 'esm',
  outdir: 'dist',
  splitting: true,
  minify: true,
  target: 'es2022',
  legalComments: 'linked',
})

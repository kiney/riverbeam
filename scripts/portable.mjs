import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { build } from 'vite'

// Use a classic script with no imports for local file:// use. Library mode
// inlines font assets, while the normal build remains independently cacheable.
const [output] = await build({
  configFile: false,
  publicDir: false,
  logLevel: 'error',
  build: {
    lib: { entry: 'src/main.ts', formats: ['iife'], name: 'Riverbeam' },
    write: false,
    minify: 'esbuild',
  },
})
const js = output.output.find((o) => o.type === 'chunk').code
const css = output.output.find((o) => o.type === 'asset' && o.fileName.endsWith('.css')).source
const icon = (await readFile('public/mark.svg')).toString('base64')
const notices = await readFile('public/THIRD_PARTY_NOTICES.txt', 'utf8')
const source = await readFile('index.html', 'utf8')
const page = source
  .replace('/mark.svg', 'data:image/svg+xml;base64,' + icon)
  .replace('</head>', () => '<style>' + css + '</style></head>')
  .replace(
    /<script type="module".*?<\/script>/,
    () => '<script>' + js.replace(/<\/script/gi, '<\\/script') + '</script>',
  )
  .replace(
    '</body>',
    () =>
      '<template id="third-party-notices"><pre>' +
      notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
      '</pre></template></body>',
  )
await mkdir('dist', { recursive: true })
await writeFile('dist/Riverbeam.html', page)
console.log(
  'Portable build written to dist/Riverbeam.html (' + Math.round(Buffer.byteLength(page) / 1024) + ' KiB)',
)

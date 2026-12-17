import { build } from 'esbuild'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { basename } from 'node:path'

const read = file => readFile(file, 'utf8')
const assets = JSON.parse(await read('assets/insects.json'))
const extra = Object.values(JSON.parse(await read('assets/extended.json')).packs)
const wildlife = Object.values(JSON.parse(await read('assets/animals.json')).packs)
const license = await read('assets/credits/InsectWorld.txt')
const ownLicense = await read('LICENSE')
const three = await read('assets/credits/Three.txt')
if (three !== await read('node_modules/three/LICENSE')) throw Error('Three.js licence changed')
const hex = data => createHash('sha256').update(data).digest('hex')
const urls = new Map()
for (const item of [assets, assets.distant, ...[...extra, ...wildlife].flatMap(p => [p.near, p.far])]) {
  const data = await readFile('assets/' + item.file)
  if (hex(data) !== item.sha256 || data.length !== item.bytes) throw Error('Asset checksum mismatch: ' + item.file)
  urls.set(item.file, 'data:model/gltf-binary;base64,' + data.toString('base64'))
}
const inliner = {
  name: 'local-animal-assets',
  setup(context) {
    context.onLoad({ filter: /[\\/]example[\\/](scene|minimal)\.js$/ }, async ({ path }) => {
      let contents = await read(path)
      if (basename(path) === 'scene.js') {
        contents = contents.replace('const embeddedPacks = null', 'const embeddedPacks = __ANIMA_PACKS__')
          .replace("new URL('../assets/' + name, import.meta.url)", 'null')
          .replace("new URL('../extras/sculpts/', import.meta.url)", 'null')
      } else for (const [file, url] of urls) {
        contents = contents.replaceAll("new URL('../assets/" + file + "', import.meta.url)", () => JSON.stringify(url))
      }
      if (contents.includes('../assets/') || contents.includes('../extras/')) throw new Error('Unresolved asset in ' + basename(path))
      return { contents, loader: 'js' }
    })
  },
}
await mkdir('dist', { recursive: true })
for (const [name, entry, template] of [
  ['index', 'main', 'index.html'], ['example', 'minimal', 'example/minimal.html'],
]) {
  const result = await build({
    entryPoints: ['example/' + entry + '.js'], write: false, format: 'esm', bundle: true,
    minify: true, legalComments: 'inline', target: 'es2022', plugins: [inliner],
  })
  // The GLBs are already binary. Keep the encoded bytes out of the
  // JavaScript parser/minifier and insert them once after bundling.
  const data = name === 'index' ? 'const __ANIMA_PACKS__=' + JSON.stringify(Object.fromEntries(urls)) + ';\n' : ''
  const js = data + result.outputFiles[0].text.replaceAll('</script', '<\\/script')
  let html = await read(template)
  html = html.replace(/<script type="importmap">[\s\S]*?<\/script>/, '')
    .replace(/<script type="module" src="[^"]+"><\/script>/, () => '<script type="module">' + js + '</script>')
  if (name === 'index') {
    const atlas = await readFile('example/atlas.webp')
    const css = (await read('example/study.css')).replace('./atlas.webp', () => 'data:image/webp;base64,' + atlas.toString('base64'))
    html = html.replace('<link rel="stylesheet" href="./example/study.css">', () => '<style>' + css + '</style>')
      .replace('href="./assets/credits/InsectWorld.txt" target="_blank" rel="noopener"',
        'href="#credits" onclick="event.preventDefault();document.getElementById(\'credits\').showModal()"')
      .replace('</body>', () => '<dialog id="credits"><form method="dialog"><button>Close</button></form><pre>' +
        ownLicense + '\n' + license + '\n' + three + '</pre></dialog></body>')
  }
  html += '\n<!-- animaJS\n' + ownLicense + '\nInsect World geometry\n' + license + '\nThree.js\n' + three + '\n-->\n'
  if (html.includes('src="./example/') || !html.includes('data:model/gltf-binary')) throw Error('Incomplete HTML build')
  await writeFile('dist/' + name + '.html', html)
  console.log(name, 'bytes', Buffer.byteLength(html), 'gzip', gzipSync(html).length, 'sha256', hex(html))
}

// Static site for a project subdirectory. The offline build lives in build.mjs.
import { build } from 'esbuild'
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { strict as assert } from 'node:assert'
import { basename } from 'node:path'
import { animalPacks, animalPackFiles } from '../src/animals.js'

import { sculptKeys } from '../src/loader.js'

const dir = 'dist/pages'
const read = file => readFile(file, 'utf8')
const license = await read('LICENSE')
const original = await read('assets/credits/InsectWorld.txt')
const three = await read('assets/credits/Three.txt')
assert.equal(three, await read('node_modules/three/LICENSE'))
const notices = 'animaJS\n' + license + '\nInsect World geometry\n' + original + '\nThree.js\n' + three
const sculptCredit = '\nOptional models\nGeometry and base colour generated in Tripo Studio HD 3.1.\nAdapted and rigged for animaJS. MIT to the extent of rights held.\nhttps://github.com/maxliebscher/animaJS/tree/main/extras/sculpts\n'
const core = JSON.parse(await read('assets/insects.json'))
const records = [core, core.distant]
for (const name of ['extended','animals']) {
  const { packs } = JSON.parse(await read('assets/' + name + '.json'))
  for (const { near, far } of Object.values(packs)) records.push(near, far)
}
const files = Object.keys(animalPacks).flatMap(k => Object.values(animalPackFiles(k)))
assert.deepEqual(records.map(a => a.file).sort(), files.sort())
await mkdir(dir + '/assets', { recursive: true })
await mkdir(dir + '/example', { recursive: true })
for (const { file, bytes, sha256 } of records) {
  const data = await readFile('assets/' + file)
  assert.equal(data.length, bytes)
  assert.equal(createHash('sha256').update(data).digest('hex'), sha256)
  await writeFile(dir + '/assets/' + file, data)
}
await mkdir(dir + '/extras/sculpts', { recursive: true })
for (const name of [...sculptKeys.map(key => key + '.glb'), 'atlas.webp']) {
  const file = 'extras/sculpts/' + name
  await copyFile(file, dir + '/' + file)
}
for (const file of ['example/study.css','example/atlas.webp']) await copyFile(file, dir + '/' + file)

// Each module lives exactly one level below the site so import.meta.url
// resolves the same relative assets as in the source checkout.
const { metafile } = await build({
  entryPoints: ['example/main.js', 'example/minimal.js'],
  outdir: dir + '/scripts', entryNames: '[name]-[hash]', chunkNames: 'part-[hash]',
  format: 'esm', target: 'es2022', bundle: true, minify: true,
  splitting: true, legalComments: 'inline', metafile: true,
})
for (const [file, page, entry] of [
  ['index.html','index.html','example/main.js'],
  ['example/minimal.html','example.html','example/minimal.js'],
]) {
  const script = Object.keys(metafile.outputs).find(k => metafile.outputs[k].entryPoint === entry)
  assert.ok(script, entry)
  let html = (await read(file))
    .replace(/<script type="importmap">[\s\S]*?<\/script>/, '')
    .replace(/<script type="module" src="[^"]+">/, '<script type="module" src="./scripts/' + basename(script) + '">')
  if (page === 'index.html') {
    html = html.replace('href="./assets/credits/InsectWorld.txt" target="_blank" rel="noopener"',
      'href="#credits" onclick="event.preventDefault();document.getElementById(\'credits\').showModal()"')
      .replace('</body>', () => '<dialog id="credits" aria-label="Licenses"><form method="dialog"><button>Close</button></form><pre>' +
        notices + sculptCredit + '</pre></dialog></body>')
  } else html += '\n<!-- ' + notices + ' -->\n'
  assert.ok(html.includes('./scripts/') && !/node_modules\/|data:model\/gltf-binary/.test(html))
  await writeFile(dir + '/' + page, html)
}
await writeFile(dir + '/.nojekyll', '')
console.log('Pages build ready with', records.length, 'base GLBs,', sculptKeys.length, 'optional sculpts and', Object.keys(metafile.outputs).length, 'scripts.')

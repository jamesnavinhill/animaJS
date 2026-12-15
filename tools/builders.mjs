import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { join, resolve } from 'node:path'
import { strict as assert } from 'node:assert'
import { transform } from 'esbuild'
import pin from './builders.json' with { type: 'json' }

// Authoring only. The optional source directory contains the pinned geometry
// modules, never the field guide, UI, photographs or life-cycle animations.
const root = fileURLToPath(new URL('../', import.meta.url))
const input = process.env.ANIMAJS_BUILDERS && resolve(process.env.ANIMAJS_BUILDERS)
const output = join(root, '.cache/verified-' + pin.revision.slice(0, 9))
const helpers = new Set(['kit', 'venation', 'surface', 'eyes'])
export const builderKeys = Object.keys(pin.files).filter(k => !helpers.has(k))
const sha = data => createHash('sha256').update(data).digest('hex')

async function compile() {
  if (!input) throw Error('Set ANIMAJS_BUILDERS to the pinned Insect World src/three/builders directory.')
  const license = await readFile(join(root, 'assets/credits/InsectWorld.txt'))
  assert.equal(sha(license), pin.notice)
  await mkdir(output, { recursive: true })
  await writeFile(join(output, 'InsectWorld.txt'), license)
  const code = new Map()
  for (const [key, hash] of Object.entries(pin.files)) {
    const source = (await readFile(join(input, key + '.ts'), 'utf8')).replaceAll('\r\n', '\n')
    assert.equal(sha(source), hash, 'Unexpected source ' + key)
    code.set(key, source)
  }
  await Promise.all([...code].map(async ([key, source]) => {
    const { code: js } = await transform(source, { loader: 'ts', target: 'node24', format: 'esm', legalComments: 'none' })
    const imports = js.replace(/from (['"])([^'"]+)\1/g, (phrase, quote, id) => {
      if (id === 'three' || id === 'three/examples/jsm/utils/BufferGeometryUtils.js') return phrase
      assert.ok(id.startsWith('./') && helpers.has(id.slice(2)), 'Unexpected dependency ' + id)
      return 'from ' + JSON.stringify(id + '.mjs')
    })
    await writeFile(join(output, key + '.mjs'), imports)
  }))
}

let pending
export async function loadBuilder(key) {
  assert.ok(builderKeys.includes(key), key)
  await (pending ??= compile())
  const mod = await import(pathToFileURL(join(output, key + '.mjs')).href)
  const builders = Object.keys(mod).filter(k => k.startsWith('build'))
  assert.equal(builders.length, 1, key)
  const model = mod[builders[0]]()
  model.group.updateMatrixWorld(true)
  return model
}

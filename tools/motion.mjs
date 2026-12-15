import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { withBrowser, openStudy, pose, output } from './browser.mjs'
import { centralEuropeanKeys, insectSpecies } from '../src/species.js'

// Offline temporal test. Sample the centre of the unscaled 1080p canvas.
// Each rendered frame is paired with an identical insect-free exposure.
export function sample({ start, frames }) {
  const { study: lab, settings } = window.study
  const canvas = lab.renderer.domElement
  const crop = document.createElement('canvas'), size = 100
  crop.width = crop.height = size
  const ctx = crop.getContext('2d', { willReadFrequently: true })
  const read = () => {
    ctx.drawImage(canvas, (canvas.width - size) / 2, (canvas.height - size) / 2, size, size, 0, 0, size, size)
    return ctx.getImageData(0, 0, size, size).data
  }
  const sequence = []
  for (let i = 0; i <= frames; i++) {
    const time = start + i / 120
    settings.visible = true
    const result = lab.render(time), on = read()
    const camera = lab.camera.matrixWorld.clone()
    settings.visible = false
    const base = lab.render(time, true), off = read()
    if (!camera.equals(lab.camera.matrixWorld) || result.distance !== 2 || base.visible !== 0 ||
      !result.perSpecies[settings.species]) throw new Error('Unmatched motion sample at ' + time)
    let distinct = 0, mass = 0, strong = 0
    for (let j = 0; j < on.length; j += 4) {
      const diff = Math.max(Math.abs(on[j] - off[j]), Math.abs(on[j + 1] - off[j + 1]), Math.abs(on[j + 2] - off[j + 2]))
      if (diff > 8) { distinct++; mass += diff }
      if (diff > 32) strong++
    }
    sequence.push([distinct, strong, mass, result.visible, result.calls, result.triangles,
      result.totalCalls, result.totalTriangles, base.totalCalls, base.totalTriangles])
  }
  settings.visible = true
  return sequence
}

export function describe(samples, hz) {
  const rows = samples.filter((_, i) => i % (120 / hz) === 0)
  const sorted = rows.map(r => r[0]).sort((a, b) => a - b)
  const steps = rows.slice(1).map((r, i) => Math.abs(r[2] - rows[i][2]) / Math.max(1, r[2], rows[i][2])).sort((a, b) => a - b)
  return { hz, n: rows.length, min: sorted[0], median: sorted[Math.floor(rows.length / 2)], max: sorted.at(-1),
    p95ContrastStep: +steps[Math.floor(steps.length * 0.95)].toFixed(3),
    blackouts: rows.filter(r => r[0] === 0).length }
}

if (process.argv[1]?.endsWith('motion.mjs')) await withBrowser(async (browser, url) => {
  const report = { browser: browser.version(), size: [1920, 1080], distance: 2, fov: 37, crop: 100,
    columns: ['pixels >8', 'pixels >32', 'sum', 'visible', 'insect draws', 'insect triangles',
      'scene draws', 'scene triangles', 'off draws', 'off triangles'], backends: {} }
  const frames = Number(process.argv.slice(2).find(arg=>/^\d+$/.test(arg)) || 120)
  const regional = process.argv.includes('--regional')
  const file = (regional?'regional-motion':'motion')+(frames===120?'':'-quick')+'.json'
  const specimens = regional ? centralEuropeanKeys.filter(k=>insectSpecies[k].pack!=='core')
    .map(k=>[k,k==='great-green'?0.68:0.31]) :
    [['dragonfly', 0.7], ['bumblebee', 1.67], ['ground-beetle', 2.67], ['damselfly', 1.04],
      ['hoverfly', 2.14], ['hawk-moth', 1.81], ['whirligig-beetle', 0.5], ['caddisfly', 1.15]]
  for (const mode of ['gl', 'gpu']) {
    const { page, errors, warnings } = await openStudy(browser, url, mode, 'clean&camera=two', 1920, 1080)
    const data = report.backends[mode] = { tests: {}, isolation: {}, warnings, errors }
    for (const [species, start] of specimens) {
      await pose(page, { species }, start)
      const sequence = await page.evaluate(sample, { start, frames })
      const summary = [30, 60, 120].map(hz => describe(sequence, hz))
      data.tests[species] = { start, summary, sequence }
      if (species === 'caddisfly' || species === 'hoverfly') {
        const isolation = data.isolation[species] = {}
        for (const [label, studio, wings] of [['studio', true, true], ['bodyOnly', false, false], ['studioBody', true, false]]) {
          await page.evaluate(({ species, studio, wings }) => {
            const app = window.study
            app.settings.studio = studio
            for (const p of app.study.groups[species].parts) {
              if (p.side) p.mesh.layers.set(wings ? 0 : 19)
            }
          }, { species, studio, wings })
          const isolated = await page.evaluate(sample, { start, frames })
          isolation[label] = [30, 60, 120].map(hz => describe(isolated, hz))
        }
        await page.evaluate(species => {
          window.study.settings.studio = false
          for (const p of window.study.study.groups[species].parts) p.mesh.layers.set(0)
        }, species)
        console.log(mode, species, '30 Hz contrast isolation', Object.values(isolation).map(x => x[0].p95ContrastStep))
      }
      const { min, median, max, blackouts } = summary.at(-1)
      console.log(mode, species, min, median, max, 'empty frames', blackouts, 'p95', summary.map(s => s.p95ContrastStep))
      await writeFile(join(output, file), JSON.stringify(report))
    }
    assert.deepEqual(errors, [])
    await page.close()
  }
  for (const { tests } of Object.values(report.backends)) {
    for (const [key, { summary }] of Object.entries(tests)) assert.equal(summary.at(-1).blackouts, 0, key)
  }
})

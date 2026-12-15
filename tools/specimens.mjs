import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { withBrowser, openStudy, output, pose, shot } from './browser.mjs'

const poses = [
  ['dragonfly', 0.21, 1.65], ['bumblebee', 3.2, 1.59], ['ground-beetle', 2.73, 3.12],
  ['damselfly', 5.3, 1.86], ['hoverfly', 3.36, 0.8], ['hawk-moth', 3.1, 0.84],
  ['whirligig-beetle', 0.75, 1.96], ['caddisfly', 5.2, 1.36],
]

export async function inspectSpecimens(browser, url, backend) {
  const { page, errors, warnings } = await openStudy(browser, url, backend, 'clean', 960, 600)
  const metrics = [], images = []
  for (const [species, rest, flight] of poses) {
    for (const [id, world, seconds, elevation, yaw, contacts, studio] of [
      ['macro', 'plane', rest, 0, 0, false, false],
      ['motion', 'globe', flight, 0.14, 0.21, false, false],
      ['top', 'plane', rest, 1.24, -0.48, false, true],
      ['points', 'globe', rest, 0.35, -0.27, true, true],
    ]) {
      const info = await pose(page, { species, world, contacts, studio, camera: 'macro', yaw, elevation }, seconds)
      assert.equal(info.visible, 1, species + ' ' + world)
      const name = [backend, species, id].join('-')
      metrics.push({ name, info, camera: await page.evaluate(() => window.study.study.camera.matrixWorld.toArray()) })
      images.push(await shot(page, name))
    }
  }
  for (let i = 0; i < 2; i++) {
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-c:v', 'png', '-i', 'pipe:0', '-vf',
      'scale=384:-2,tile=4x4:padding=3:margin=3', '-frames:v', '1', '-q:v', '2',
      join(output, backend + '-specimens-' + i + '.jpg')], { input: Buffer.concat(images.slice(i * 16, i * 16 + 16)) })
  }
  const report = { backend, metrics, errors, warnings }
  await writeFile(join(output, backend + '-specimens.json'), JSON.stringify(report, null, 2))
  assert.deepEqual(errors, [])
  await page.close()
  console.log(backend, 'specimen views:', metrics.length)
}

if (process.argv[1]?.endsWith('specimens.mjs')) {
  await withBrowser(async (browser, url) => {
    for (const mode of process.argv.slice(2).length ? process.argv.slice(2) : ['gl', 'gpu']) {
      await inspectSpecimens(browser, url, mode)
    }
  })
}

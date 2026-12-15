import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { openStudy, withBrowser, output, pose } from './browser.mjs'

// Runs in the page. Return true GPU timestamps when the adapter exposes them.
// Never infer GPU time from frame cadence or JavaScript submission time.
export async function measureInPage({ time, samples = 45, warmup = 12 }) {
  const { study: lab, settings } = window.study
  const { renderer } = lab
  const gpu = !!renderer.isWebGPURenderer
  const gl = gpu ? null : renderer.getContext()
  const ext = gl?.getExtension('EXT_disjoint_timer_query_webgl2')
  const adapter = gpu ? renderer.backend.device.adapterInfo : null
  const debug = gl?.getExtension('WEBGL_debug_renderer_info')
  const device = gpu ? [adapter?.vendor, adapter?.architecture].join(' ')
    : gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)
  const timestamps = gpu ? !!renderer.backend.trackTimestamp : !!ext
  const wait = () => new Promise(resolve => requestAnimationFrame(resolve))
  const runs = [[], []]
  const matrix = [], comparisons = []
  function summarize(entries) {
    const report = {}
    for (const key of ['visible', 'near', 'far', 'calls', 'triangles', 'wakeCalls', 'wakeTriangles', 'totalCalls', 'totalTriangles',
      'cpuMs', 'insectMs', 'simulationMs', 'renderMs', 'gpuMs']) {
      const sorted = entries.map(e => e[key]).filter(Number.isFinite).sort((a, b) => a - b)
      const q = t => sorted[Math.min(sorted.length - 1, Math.floor(t * sorted.length))]
      report[key] = sorted.length ? {
        n: sorted.length, min: sorted[0], p50: q(0.5), p95: q(0.95), max: sorted.at(-1),
      } : null
    }
    return report
  }
  async function submit(seconds, off, warm) {
    settings.visible = !off
    await wait()
    let query
    if (ext && !warm) {
      query = gl.createQuery()
      gl.beginQuery(ext.TIME_ELAPSED_EXT, query)
    }
    const result = lab.render(seconds, off)
    if (query) gl.endQuery(ext.TIME_ELAPSED_EXT)
    if (gpu && timestamps) {
      const ms = await renderer.resolveTimestampsAsync('render')
      if (ms > 0) result.gpuMs = ms
    } else if (query) {
      let n = 0
      while (!gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE) && ++n < 40) await wait()
      if (n < 40 && !gl.getParameter(ext.GPU_DISJOINT_EXT)) result.gpuMs = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6
      gl.deleteQuery(query)
    }
    if (!warm) runs[Number(off)].push(result)
    return result
  }
  for (let i = -warmup; i < samples; i++) {
    const t = time + Math.max(0, i) / 60
    const on = await submit(t, false, i < 0)
    const settingsOn = [...lab.camera.matrixWorld.elements, ...lab.camera.projectionMatrix.elements,
      ...lab.frame.wind.toArray(), lab.frame.hour, lab.frame.weather, lab.frame.season, lab.frame.seconds]
    if (i === 0) matrix.push(...settingsOn)
    const off = await submit(t, true, i < 0)
    const settingsOff = [...lab.camera.matrixWorld.elements, ...lab.camera.projectionMatrix.elements,
      ...lab.frame.wind.toArray(), lab.frame.hour, lab.frame.weather, lab.frame.season, lab.frame.seconds]
    if (JSON.stringify(settingsOn) !== JSON.stringify(settingsOff)) throw Error('Unmatched camera or environment')
    if (i >= 0) {
      const pair = { calls: on.totalCalls - off.totalCalls, triangles: on.totalTriangles - off.totalTriangles }
      if (pair.calls < on.calls || pair.triangles < on.triangles ||
        (!on.visible && (pair.calls || pair.triangles))) throw Error('Unexpected render delta ' + JSON.stringify({ on, off }))
      comparisons.push({ totalCalls: pair.calls, totalTriangles: pair.triangles })
    }
  }
  settings.visible = true
  const m = renderer.info.memory
  return {
    device, timestamps: timestamps ? (gpu ? 'timestamp-query' : 'EXT_disjoint_timer_query_webgl2') : null,
    viewport: [renderer.domElement.width, renderer.domElement.height], dpr: renderer.getPixelRatio(),
    warmup, samples, firstFrame: matrix, seed: settings.seed,
    memory: { geometries: m.geometries, textures: m.textures, bytes: m.total ?? null, renderTargets: m.renderTargets ?? null },
    on: summarize(runs[0]), off: summarize(runs[1]), measuredDelta: summarize(comparisons),
  }
}

const configs = [
  ['dragonfly', 'macro', 'dragonfly', 'plane', 0.3],
  ['bumblebee', 'macro', 'bumblebee', 'plane', 3.2],
  ['ground-beetle', 'macro', 'ground-beetle', 'plane', 2.63],
  ['damselfly', 'macro', 'damselfly', 'plane', 5.3],
  ['hoverfly', 'macro', 'hoverfly', 'plane', 3.36],
  ['hawk-moth', 'macro', 'hawk-moth', 'plane', 3.1],
  ['whirligig-beetle', 'macro', 'whirligig-beetle', 'plane', 0.75],
  ['caddisfly', 'macro', 'caddisfly', 'plane', 5.2],
  ['two-metres', 'two', 'bumblebee', 'plane', 3.2],
  ['plane', 'wide', 'bumblebee', 'plane', 3.2],
  ['sphere', 'wide', 'bumblebee', 'globe', 3.2],
  ['far-side', 'back', 'bumblebee', 'globe', 3.2],
]

export async function benchmark(browser, url, backend, samples = 45) {
  const { page, warnings, errors } = await openStudy(browser, url, backend, 'bench&clean', 1280, 720)
  const result = { browser: browser.version(), backend, cases: {} }
  for (const [label, camera, species, world, time] of configs) {
    await pose(page, { camera, species, world }, time)
    const data = await page.evaluate(measureInPage, { time, samples })
    result.cases[label] = data
    assert.equal(data.off.visible.max, 0)
    if (label === 'far-side') assert.equal(data.on.visible.max, 0)
    else assert.ok(data.on.visible.min > 0, label)
    console.log(backend, label, 'visible', data.on.visible.p50, 'draws', data.measuredDelta.totalCalls.p50,
      'tris', data.measuredDelta.totalTriangles.p50, 'ms CPU/GPU', data.on.cpuMs.p50, data.on.gpuMs?.p50 ?? 'unavailable')
    await writeFile(join(output, 'measure-' + backend + '.json'), JSON.stringify({ ...result, warnings, errors }, null, 2))
  }
  assert.deepEqual(errors, [])
  await page.close()
}

if (process.argv[1]?.endsWith('measure.mjs')) {
  await withBrowser(async (browser, url) => {
    for (const backend of ['gl', 'gpu']) await benchmark(browser, url, backend, Number(process.argv[2] || 45))
  })
}

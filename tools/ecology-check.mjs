import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { withBrowser, idle, output } from './browser.mjs'

const backends = process.argv.slice(2).length ? process.argv.slice(2) : ['gl', 'gpu']
const failures = []

function pageFor(browser, url, backend, errors, warnings, external) {
  return (async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 })
    page.on('pageerror', error => errors.push(String(error)))
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text())
      if (message.type() === 'warning') warnings.push(message.text())
    })
    await page.route('**/*', route => {
      const requestUrl = new URL(route.request().url())
      if (requestUrl.hostname === '127.0.0.1' || ['data:', 'blob:', 'about:'].includes(requestUrl.protocol)) {
        return route.continue()
      }
      external.push(requestUrl.href)
      return route.abort()
    })
    await page.goto(url + '?pause&backend=' + backend + '&species=bumblebee')
    await page.waitForFunction(() => {
      const canvas = document.querySelector('#canvas')
      const loading = document.querySelector('#loading')
      return !!canvas?.dataset.backend || (!loading?.hidden && /WebGPU|WebGL2|unavailable|required/i.test(loading?.textContent ?? ''))
    }, null, { timeout: 30000 })
    return page
  })()
}

const compact = info => ({
  subject: info.subject, state: info.state, reason: info.reason, layer: info.layer,
  visible: info.visible, population: info.population, calls: info.calls, triangles: info.triangles,
  totalCalls: info.totalCalls, caught: info.caught, missDistance: info.missDistance,
  perSpecies: info.perSpecies,
})

async function frame(page, patch, seconds = 3.2) {
  await page.evaluate(async ({ patch, seconds }) => {
    await window.study.change(patch)
    window.study.frame(seconds)
  }, { patch, seconds })
  await idle(page)
  return page.evaluate(() => window.study.study.info)
}

function expectVisible(info, subject) {
  assert.equal(info.subject, subject, JSON.stringify(compact(info)))
  assert.equal(info.reason, null, JSON.stringify(compact(info)))
  assert.ok(info.visible > 0 && info.calls > 0 && info.triangles > 0, JSON.stringify(compact(info)))
}

function expectInactive(info, subject) {
  assert.equal(info.subject, subject, JSON.stringify(compact(info)))
  assert.ok(info.reason, JSON.stringify(compact(info)))
  assert.equal(info.visible, 0, JSON.stringify(compact(info)))
  assert.equal(info.calls, 0, JSON.stringify(compact(info)))
  assert.equal(info.triangles, 0, JSON.stringify(compact(info)))
}

async function openLocal(browser, url, backend, report) {
  const { errors, warnings, external } = report
  const page = await pageFor(browser, url, backend, errors, warnings, external)
  const actual = await page.locator('#canvas').getAttribute('data-backend')
  if (!actual) {
    const message = (await page.locator('#loading').innerText()).trim()
    report.backend = { requested: backend, status: 'unavailable', message }
    await page.close()
    return null
  }
  assert.equal(actual, backend)
  await page.locator('#loading').waitFor({ state: 'hidden', timeout: 30000 })
  await idle(page)
  const renderer = await page.evaluate(() => {
    const r = window.study.study.renderer
    return r.backend?.isWebGPUBackend ? 'WebGPU' : r.capabilities?.isWebGL2 ? 'WebGL2' : 'unknown'
  })
  assert.equal(renderer, backend === 'gpu' ? 'WebGPU' : 'WebGL2')
  report.backend = { requested: backend, status: 'available', renderer }
  return page
}

async function runBackend(browser, url, backend) {
  const report = { backend, checks: [], errors: [], warnings: [], external: [], screenshots: [] }
  let page
  try {
    page = await openLocal(browser, url, backend, report)
    if (!page) { report.status = 'skipped'; return report }

    // Load the litter catalogue through the real catalogue UI. Capture its
    // transient loading state and verify that the finished scene is warm.
    await page.locator('#more').click()
    await page.locator('#search').fill('glow-worm')
    await page.evaluate(() => {
      const app = window.study.study
      const ensure = app.ensure.bind(app)
      app.ensure = async (...args) => {
        await new Promise(resolve => setTimeout(resolve, 150))
        return ensure(...args)
      }
    })
    await page.locator('[data-species="glow-worm"]').click()
    await page.locator('#loading').waitFor({ state: 'visible', timeout: 5000 })
    const loadingText = await page.locator('#loading').innerText()
    assert.match(loadingText, /Loading common glow-worm/i)
    await page.locator('#loading').waitFor({ state: 'hidden', timeout: 30000 })
    await idle(page)
    const loaded = await frame(page, {
      species: 'glow-worm', world: 'plane', camera: 'macro', biome: 'meadow',
      season: 'summer', hour: 23, weather: 'sun', artificialLight: false, visible: true, studio: false,
    }, 3.2)
    expectVisible(loaded, 'glow-worm')
    report.checks.push({ name: 'catalogue warm load', loadingText, result: compact(loaded) })

    const activeSites = [
      ['pond frog', { species: 'marsh-frog', biome: 'pond', hour: 14, weather: 'sun', moisture: 'auto', cover: 'auto' }],
      ['wet meadow frog', { species: 'common-frog', biome: 'meadow', hour: 14, weather: 'rain', moisture: '0.8', cover: '0.25' }],
      ['rain-soaked garden worm', { species: 'earthworm', biome: 'garden', hour: 14, weather: 'rain', moisture: '0.8', cover: 'auto' }],
      ['wet woodland salamander', { species: 'fire-salamander', biome: 'woodland', hour: 14, weather: 'rain', moisture: '0.8', cover: '0.88' }],
      ['night meadow glow-worm', { species: 'glow-worm', biome: 'meadow', hour: 23, weather: 'sun', artificialLight: false }],
    ]
    for (const [name, patch] of activeSites) {
      const info = await frame(page, { world: 'plane', camera: 'macro', season: 'summer', visible: true,
        flower: true, studio: false, ...patch }, 3.2)
      expectVisible(info, patch.species)
      report.checks.push({ name, result: compact(info) })
      if (name === 'wet meadow frog') {
        const path = join(output, `field-ui-${backend}-frog.png`)
        await page.screenshot({ path })
        report.screenshots.push(basename(path))
      }
    }

    // Wet and dry soil, time of day and artificial illumination all change
    // both the activity message and actual animal draw count.
    let info = await frame(page, {
      species: 'common-frog', world: 'plane', camera: 'macro', biome: 'meadow',
      season: 'summer', hour: 14, weather: 'sun', moisture: '0.2', cover: '0.25', visible: true,
    }, 3.2)
    expectInactive(info, 'common-frog')
    assert.equal(info.reason, 'Needs damp ground')
    assert.equal(await page.locator('#activate').isVisible(), true)
    await page.locator('#activate').click()
    await idle(page)
    info = await page.evaluate(() => window.study.study.info)
    expectVisible(info, 'common-frog')
    report.checks.push({ name: 'restore frog habitat', result: compact(info) })

    info = await frame(page, {
      species: 'earthworm', world: 'plane', camera: 'macro', biome: 'meadow',
      season: 'summer', hour: 14, weather: 'sun', moisture: '0.2', cover: '0.25', visible: true,
    }, 3.2)
    expectInactive(info, 'earthworm')
    assert.equal(info.reason, 'Waiting for damp soil')
    info = await frame(page, { weather: 'rain', moisture: '0.8' }, 3.2)
    expectVisible(info, 'earthworm')
    report.checks.push({ name: 'dry-to-wet earthworm', result: compact(info) })

    info = await frame(page, {
      species: 'glow-worm', world: 'plane', camera: 'macro', biome: 'meadow',
      season: 'summer', hour: 14, weather: 'sun', artificialLight: false, visible: true,
    }, 3.2)
    expectInactive(info, 'glow-worm')
    assert.equal(info.reason, 'Waiting for sunset')
    info = await frame(page, { hour: 23, artificialLight: true }, 3.2)
    expectInactive(info, 'glow-worm')
    assert.equal(info.reason, 'Too much artificial light')
    info = await frame(page, { artificialLight: false }, 3.2)
    expectVisible(info, 'glow-worm')
    report.checks.push({ name: 'night and artificial light', result: compact(info) })

    // Use the visible control panel to build a meadow site, then confirm the
    // nearby catalogue really filters the loaded regional collection.
    if (await page.locator('#panel').isHidden()) await page.locator('#settings').click()
    await page.locator('#biome').selectOption('meadow')
    await page.locator('#weather').selectOption('rain')
    await page.locator('#moisture').selectOption('0.8')
    await page.locator('#cover').selectOption('0.25')
    await idle(page)
    info=await frame(page,{species:'tree-frog',nearWater:'0'},3.2)
    expectInactive(info,'tree-frog')
    assert.equal(info.reason,'Needs nearby water')
    await page.locator('#nearWater').selectOption('1')
    await idle(page)
    info=await page.evaluate(()=>window.study.study.info)
    expectVisible(info,'tree-frog')
    report.checks.push({ name:'nearby water on wet meadow',result:compact(info) })
    const nearbyLabel = await page.locator('#nearby').innerText()
    assert.ok(!await page.locator('#nearby').isDisabled(), nearbyLabel)
    await page.locator('#nearby').click()
    assert.equal(await page.locator('#packs').inputValue(), 'nearby')
    const activeRows = await page.locator('#catalogList button:not([hidden])').count()
    assert.ok(activeRows > 0)
    assert.equal(await page.locator('[data-species="common-frog"]').isVisible(), true)
    assert.equal(await page.locator('[data-species="earthworm"]').isVisible(), true)
    await page.locator('#search').fill('Rana temporaria')
    assert.equal(await page.locator('#catalogList button:not([hidden])').count(), 1)
    const catalogPath = join(output, `field-ui-${backend}-nearby.png`)
    await page.screenshot({ path: catalogPath })
    report.screenshots.push(basename(catalogPath))
    await page.locator('#catalogList [data-species="common-frog"]').click()
    await page.locator('#catalog').waitFor({ state: 'hidden' })
    await idle(page)
    assert.equal(await page.evaluate(() => window.study.settings.species), 'common-frog')
    await page.locator('#more').click()
    const frozenFrame = await page.evaluate(() => window.study.study.info.frame)
    await page.locator('#dismiss').click()
    await page.locator('#catalog').waitFor({ state: 'hidden' })
    await idle(page)
    assert.equal(await page.evaluate(() => window.study.study.info.frame), frozenFrame)
    report.checks.push({ name: 'nearby filter, search, selection and close', rows: activeRows,
      frozenFrame, selected: 'common-frog' })

    // Exercise every interactive field-study button.
    const demos = ['kestrel', 'lesser-glow-worm', 'common-frog', 'earthworm']
    for (const species of demos) {
      if (!await page.locator('#panel').isVisible()) await page.locator('#settings').click()
      await page.locator(`#studies [data-demo="${species}"]`).click()
      await idle(page)
      const state = await page.evaluate(() => ({ settings: { ...window.study.settings }, info: window.study.study.info }))
      assert.equal(state.settings.species, species)
      assert.equal(state.settings.visible, true)
      if (species === 'kestrel') {
        assert.equal(state.settings.activity, 'hunt')
        assert.ok(state.info.calls > 0)
      } else expectVisible(state.info, species)
      report.checks.push({ name: 'field study ' + species, result: compact(state.info) })
    }

    // Picking and restoring a flower is an interactive state change, not a
    // stale provider/socket left from the previous animal.
    info = await frame(page, { species: 'bumblebee', biome: '', hour: 14, weather: 'sun', flower: true,
      activity: '', visible: true, camera: 'macro' }, 3.2)
    if (await page.locator('#panel').isHidden()) await page.locator('#settings').click()
    assert.equal(await page.locator('#harvest').isVisible(), true)
    await page.locator('#harvest').click()
    await idle(page)
    assert.equal(await page.evaluate(() => window.study.settings.flower), false)
    assert.equal(await page.locator('#harvest').innerText(), 'Restore flower')
    await page.locator('#harvest').click()
    await idle(page)
    assert.equal(await page.evaluate(() => window.study.settings.flower), true)
    assert.equal(await page.locator('#harvest').innerText(), 'Pick flower')
    report.checks.push({ name: 'flower restore', flower: true })

    // Dense cover lets the vole turn away at the last moment. The open
    // patch allows an interception on the next pass.
    await frame(page, { species: 'kestrel', world: 'plane', camera: 'macro', biome: 'meadow',
      season: 'summer', hour: 14, weather: 'sun', activity: 'flight', cover: '0.25', visible: true }, 0)
    if (await page.locator('#panel').isVisible()) {
      await page.locator('#close').click()
      await idle(page)
    }
    await page.locator('#activities [data-activity="hunt"]').click()
    await idle(page)
    assert.equal(await page.evaluate(() => window.study.settings.activity), 'hunt')
    info = await frame(page, { cover: '0.88' }, 6.03)
    assert.equal(info.caught, false, JSON.stringify(compact(info)))
    assert.equal(info.state, 'miss')
    assert.ok(info.visible > 0 && info.calls > 0 && info.totalCalls > 0)
    report.checks.push({ name: 'dense cover miss', result: compact(info) })
    info = await frame(page, { cover: '0.25' }, 6.03)
    assert.equal(info.caught, true, JSON.stringify(compact(info)))
    assert.equal(info.state, 'carry')
    assert.ok(info.perSpecies.kestrel > 0 && info.perSpecies['common-vole'] > 0)
    report.checks.push({ name: 'open cover carry', result: compact(info) })

    // Switching animals after the hunt must clear both predator and prey draws.
    info = await frame(page, { species: 'red-kite', activity: 'flight', biome: 'farmland',
      world: 'plane', camera: 'macro', hour: 14, season: 'summer', weather: 'sun' }, 3.2)
    assert.equal(info.subject, 'red-kite')
    assert.equal(info.perSpecies.kestrel, 0)
    assert.equal(info.perSpecies['common-vole'], 0)
    assert.ok(info.visible > 0 && info.calls > 0)
    report.checks.push({ name: 'switch away from hunt', result: compact(info) })

    // A very large bird must be fully occluded on the far side of the sphere.
    info = await frame(page, { species: 'white-stork', activity: 'flight', biome: 'farmland',
      world: 'globe', camera: 'back', hour: 14, season: 'summer', weather: 'sun', visible: true }, 3.2)
    assert.equal(info.state, 'back')
    assert.equal(info.visible, 0)
    assert.equal(info.calls, 0)
    assert.equal(info.triangles, 0)
    assert.equal(info.perSpecies['white-stork'], 0)
    report.checks.push({ name: 'planet back, large bird', result: compact(info) })

    // Small-screen controls and catalogue remain inside the viewport.
    await page.setViewportSize({ width: 390, height: 844 })
    if (await page.locator('#panel').isHidden()) await page.locator('#settings').click()
    const panelBounds = await page.locator('#panel').boundingBox()
    assert.ok(panelBounds && panelBounds.x >= 0 && panelBounds.x + panelBounds.width <= 390)
    await page.locator('#more').click()
    const catalogBounds = await page.locator('#catalog').boundingBox()
    assert.ok(catalogBounds && catalogBounds.x >= 0 && catalogBounds.x + catalogBounds.width <= 390)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    const mobilePath = join(output, `field-ui-${backend}-mobile.png`)
    await page.screenshot({ path: mobilePath })
    report.screenshots.push(basename(mobilePath))
    await page.locator('#dismiss').click()
    await page.locator('#catalog').waitFor({ state: 'hidden' })
    report.checks.push({ name: 'mobile panel and collection bounds', panelBounds, catalogBounds })

    assert.deepEqual(report.external, [])
    assert.deepEqual(report.errors, [])
    report.status = 'passed'
  } catch (error) {
    report.status = 'failed'
    report.failure = String(error?.stack ?? error)
    failures.push(`${backend}: ${error?.message ?? error}`)
  } finally {
    await page?.close()
    await writeFile(join(output, `field-ui-${backend}.json`), JSON.stringify(report, null, 2) + '\n')
  }
  return report
}

const reports = []
await withBrowser(async (browser, url) => {
  for (const backend of backends) reports.push(await runBackend(browser, url, backend))
})
console.log(JSON.stringify(reports.map(({ backend, status, failure, checks, errors, warnings, external }) => ({
  backend, status, failure, checks: checks?.length ?? 0, errors, warnings, external,
})), null, 2))
if (failures.length) throw new Error(failures.join('\n'))

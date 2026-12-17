import { writeFile, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { withBrowser, openStudy, idle, pose, output, shot } from './browser.mjs'
import { checkWing, inspectDistance, inspectContacts } from './optics.mjs'
import { inspectSpecimens } from './specimens.mjs'
import { animalSpecies, regionalAnimalKeys } from '../src/animals.js'

const file = name => pathToFileURL(resolve('dist', name + '.html')).href
const keys = ['dragonfly', 'bumblebee', 'ground-beetle', 'damselfly', 'hoverfly', 'hawk-moth', 'whirligig-beetle', 'caddisfly']
const info = page => page.evaluate(() => window.study.study.info)
const click = async (page, selector) => { await page.locator(selector).click({ timeout: 5000 }); await idle(page) }

async function controls(browser, url, backend, fps) {
  const { page, errors, warnings } = await openStudy(browser, url, backend, 'fps=' + fps, 1440, 900)
  assert.equal(await page.locator('html').getAttribute('lang'), 'en')
  assert.equal(await page.title(), 'animaJS · Three.js Wildlife Lab')
  assert.equal(await page.evaluate(() => {
    const r = window.study.study.renderer
    return r.backend?.isWebGPUBackend ? 'gpu' : r.capabilities?.isWebGL2 ? 'gl' : 'unknown'
  }), backend)
  const first = await info(page)
  assert.equal(first.state, 'landed')
  await shot(page, backend + '-home')
  await idle(page)
  assert.equal((await info(page)).frame, first.frame, 'Unexpected idle work')
  await click(page, '#more')
  await shot(page, backend + '-catalog')
  assert.equal(await page.locator('#catalogList button').count(), Object.keys(animalSpecies).length)
  for (const key of keys) {
    if (!await page.locator('#catalog').isVisible()) await click(page, '#more')
    await click(page, '#catalogList [data-species="' + key + '"]')
    assert.equal((await info(page)).subject, key)
    assert.equal((await info(page)).visible, 1, key)
  }
  await page.locator('canvas').focus()
  await page.keyboard.press('2')
  await idle(page)
  assert.equal((await info(page)).subject, 'bumblebee')
  await click(page, '#settings')
  await click(page, '#harvest')
  assert.equal((await info(page)).state, 'escape')
  assert.equal((await pose(page, {}, 3.9)).state, 'escape')
  await click(page, '#harvest')
  assert.equal((await pose(page, {}, 5.4)).state, 'landed')
  await page.locator('#season').selectOption('winter')
  await idle(page)
  assert.equal((await info(page)).state, 'inactive')
  await click(page, '#close')
  await click(page, '#activate')
  assert.equal((await info(page)).visible, 1)
  await click(page, '#visible')
  assert.equal((await info(page)).visible, 0)
  await click(page, '#visible')
  await click(page, '[data-world="globe"]')
  await click(page, '[data-camera="wide"]')
  assert.equal((await info(page)).visible, 3)
  await shot(page, backend + '-globe')
  await click(page, '#settings')
  await click(page, '#opposite')
  assert.equal((await info(page)).calls, 0)
  await click(page, '#opposite')
  await click(page, '#contacts')
  const tilts = await page.evaluate(() => {
    const app = window.study, old = app.study.plot.root
    return [-180, -90, -15, 54, 90, 127, 180].map(tilt => {
      app.change({ tilt, wind: 3.7 })
      const { visible } = app.frame(3.2)
      const { plot, poses } = app.study, root = plot.flower.root
      const p = root.localToWorld(plot.flower.head.position.clone())
      return { tilt, sameGeometry: old === plot.root, visible, gap: p.distanceTo(poses.bumblebee.position),
        upY: plot.air.sample(0, 0, 0).up.y }
    })
  })
  for (const { sameGeometry, visible, gap } of tilts) {
    assert.ok(sameGeometry && visible === 3 && gap < 1e-8, 'Rotating flower contact')
  }
  assert.ok(tilts[1].upY < -0.8 && tilts[4].upY > 0.8)
  await click(page, '#close')
  await click(page, '[data-camera="two"]')
  assert.equal((await info(page)).distance, 2)
  await click(page, '[data-camera="ride"]')
  assert.equal((await info(page)).subject, 'dragonfly')
  await pose(page, {}, 11.6)
  assert.equal((await info(page)).subject, 'ground-beetle')
  await click(page, '[data-camera="macro"]')
  assert.equal((await info(page)).subject, 'ground-beetle')
  await click(page, '[data-camera="ride"]')
  await click(page, '#replay')
  assert.equal((await info(page)).seconds, 0)
  await click(page, '[data-camera="macro"]')
  await click(page, '#speed')
  assert.equal(await page.locator('#speed').innerText(), '0.5×')
  await page.mouse.move(800, 360)
  await page.mouse.down()
  await page.mouse.move(906, 420, { steps: 4 })
  await page.mouse.up()
  await idle(page)
  assert.ok(await page.evaluate(() => Math.abs(window.study.settings.yaw) > 0.5))
  await page.mouse.dblclick(850, 350)
  await idle(page)
  assert.equal(await page.evaluate(() => window.study.settings.yaw), 0)
  const rate = await page.evaluate(async () => {
    const app = window.study
    const tick = () => new Promise(resolve => requestAnimationFrame(resolve))
    app.pause(false)
    const start = await tick(), frame = app.study.info.frame
    let t
    do { t = await tick() } while (t - start < 1050)
    app.pause(true)
    return (app.study.info.frame - frame) * 1000 / (t - start)
  })
  assert.ok(rate > 0 && rate < fps + 1.1, 'Frame cap ' + rate)
  await idle(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await pose(page, { camera: 'macro', world: 'plane', contacts: false, wind: 1 }, 3.2)
  await shot(page, backend + '-mobile')
  await click(page, '#settings')
  await shot(page, backend + '-panel')
  await click(page, '#close')
  const layout = []
  for (const [width, height] of [
    [320,568],[390,844],[568,320],[616,940],[667,375],[735,858],[768,1024],
    [781,620],[844,390],[1024,690],[1171,714],[1280,800],[1440,900],[1471,880],
  ]) {
    await page.setViewportSize({ width, height })
    await idle(page)
    const size = await page.evaluate(() => {
      const selectors = ['header', 'footer', '#cameras', '#species', '.caption', '#speed', '#time']
      return selectors.map(s => {
        const el = document.querySelector(s), b = el.getBoundingClientRect()
        return { selector: s, left: b.left, right: b.right, bottom: b.bottom, width: b.width, overflow: el.scrollWidth - el.clientWidth }
      })
    })
    const issues = size.filter(b => b.left < -1 || b.right > width + 1 || b.bottom > height + 1 || b.overflow > 2 || b.width < 5)
    const overlaps = await page.evaluate(labels => {
      const caption = document.querySelector('.caption'), lens = document.querySelector('.lens')
      const title = document.querySelector('#title'), latin = document.querySelector('#latin')
      const saved = [title.textContent, latin.textContent]
      const set = ([name, species]) => {
        title.textContent = name
        latin.textContent = species
        title.classList.toggle('long-name', name.length > 17)
      }
      const collisions = []
      for (const pair of labels) {
        set(pair)
        const a = caption.getBoundingClientRect(), b = lens.getBoundingClientRect()
        if (a.bottom > b.top && a.right + 8 > b.left || a.right > innerWidth - 5 || a.top < 40) collisions.push(pair[0])
      }
      set(saved)
      return collisions
    }, Object.values(animalSpecies).map(s => [s.name, s.latin]))
    issues.push(...overlaps)
    layout.push({ width, height, issues })
    assert.deepEqual(issues,[],width+' by '+height+' layout')
    if (backend === 'gl') await shot(page, 'layout-' + width)
  }
  assert.deepEqual(errors, [])
  await page.close()
  console.log(backend, 'controls, live globe, FPS cap', fps, 'observed', rate.toFixed(2))
  return { rate, fps, layout, tilts, errors, warnings }
}

async function offline(browser) {
  const external = [], errors = []
  const context = await browser.newContext({ offline: true, viewport: { width: 1240, height: 760 }, reducedMotion: 'reduce' })
  context.on('request', r => { if (/^https?:/.test(r.url())) external.push(r.url()) })
  const page = await context.newPage()
  page.on('pageerror', e => { errors.push(String(e)); console.error(e) })
  page.on('console', m => { if (m.type() === 'error') { errors.push(m.text()); console.error(m.text()) } })
  for (const name of ['index', 'example']) {
    const html = await readFile(resolve('dist', name + '.html'), 'utf8')
    for (const file of ['LICENSE','assets/credits/Three.txt','assets/credits/InsectWorld.txt']) {
      assert.ok(html.includes(await readFile(file, 'utf8')))
    }
    assert.ok(!html.includes('node_modules/') && !html.includes('127.0.0.1'))
  }
  await page.goto(file('index'))
  await idle(page)
  assert.equal(await page.evaluate(() => window.study.playing), false)
  await click(page, '#more')
  assert.equal(await page.locator('#packs option[value=sculpts]').count(),0)
  assert.equal(await page.locator('#compare').isVisible(),false)
  await page.locator('#packs').selectOption('regional')
  assert.equal(await page.locator('#catalogList button:visible').count(), regionalAnimalKeys.length)
  await click(page, '#catalogList [data-species="peacock"]')
  assert.equal((await info(page)).subject, 'peacock')
  assert.equal(await page.evaluate(() => window.study.study.models.size), 20)
  await click(page, '#more')
  await page.locator('#packs').selectOption('tropics')
  await page.locator('#search').fill('Goliathus')
  await page.locator('#search').press('Enter')
  await idle(page)
  assert.equal((await info(page)).subject, 'goliath-beetle')
  assert.equal(await page.evaluate(() => window.study.study.models.size), 24)
  await click(page, '#species [data-filter="invertebrates"]')
  await click(page, '#catalogList [data-species="bumblebee"]')
  await click(page, '#settings')
  await click(page, 'a[href="#credits"]')
  assert.ok(await page.locator('#credits').isVisible())
  await shot(page, 'offline-credits')
  await click(page, '#credits button')
  await page.locator('#weather').selectOption('cloud')
  await click(page, '#contacts')
  await page.locator('#backend').click()
  await page.locator('canvas[data-backend="gpu"]').waitFor({ timeout: 20000 })
  await idle(page)
  assert.deepEqual(await page.evaluate(() => {
    const { weather, contacts } = window.study.settings
    return [weather, contacts, !!window.study.study.renderer.backend.isWebGPUBackend]
  }), ['cloud', true, true])
  await shot(page, 'offline-gpu')
  await page.goto(file('example'))
  await page.waitForFunction(() => document.querySelector('output')?.value.includes('visible'))
  assert.equal(await page.locator('#pause').innerText(), 'Play')
  const views = []
  for (const name of ['Overview', 'Dragonfly', 'Bumblebee', 'Ground beetle']) {
    assert.equal(await page.locator('#view').innerText(), name)
    const stats = await page.locator('output').innerText()
    if (name === 'Overview') assert.match(stats, /^3 visible/)
    views.push([name, stats])
    await shot(page, 'minimal-' + views.length)
    await page.locator('#view').click()
  }
  await context.close()
  assert.deepEqual(errors, [])
  assert.deepEqual(external, [])
  console.log('Offline HTML, credits, renderer switch, neutral host', views)
  return { views, external, errors }
}

const tasks = process.argv.slice(2)
const wanted = task => !tasks.length || tasks.includes(task)
await withBrowser(async (browser, url) => {
  const report = { browser: browser.version(), gl: {}, gpu: {} }
  if (wanted('offline')) report.offline = await offline(browser)
  if (wanted('contacts')) report.contacts = await inspectContacts(browser, url)
  for (const mode of ['gl', 'gpu']) {
    if (wanted('ui')) report[mode].controls = await controls(browser, url, mode, mode === 'gl' ? 60 : 30)
    if (wanted('optics')) {
      report[mode].wing = await checkWing(browser, url, mode)
      report[mode].distance = await inspectDistance(browser, url, mode)
    }
    if (wanted('specimens')) await inspectSpecimens(browser, url, mode)
  }
  if (wanted('optics')) {
    assert.ok(Math.abs(report.gl.wing.meanContrast - report.gpu.wing.meanContrast) < 0.02)
    assert.ok(Math.abs(report.gl.wing.partial / report.gpu.wing.partial - 1) < 0.02)
  }
  await writeFile(join(output, tasks.length ? 'checks-partial.json' : 'checks.json'), JSON.stringify(report, null, 2))
  if (wanted('ui')) for (const mode of ['gl', 'gpu']) {
    for (const { issues } of report[mode].controls.layout) assert.deepEqual(issues, [])
  }
})

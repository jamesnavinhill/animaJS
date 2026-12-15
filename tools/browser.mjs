import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { serve } from './server.mjs'

export const output = fileURLToPath(new URL('../test-results/', import.meta.url))
export async function withBrowser(run) {
  const server = await serve()
  await mkdir(output, { recursive: true })
  let browser
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-background-timer-throttling'] })
    await run(browser, server.url)
  } finally {
    await browser?.close()
    server.close()
  }
}

export async function openStudy(browser, url, backend, params = '', width = 1280, height = 800) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
  const errors = [], warnings = []
  page.on('pageerror', e => { errors.push(String(e)); console.error(e) })
  page.on('console', m => {
    if (m.type() === 'error') { errors.push(m.text()); console.error(m.text()) }
    if (m.type() === 'warning') warnings.push(m.text())
  })
  await page.goto(url + '?pause&backend=' + backend + '&' + params)
  await page.locator('canvas[data-backend]').waitFor({ timeout: 20000 })
  await idle(page)
  return { page, errors, warnings }
}

export async function idle(page) {
  await page.waitForFunction(() => window.study && !window.study.scheduled)
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
}

export async function pose(page, patch, t = 3.2) {
  await page.evaluate(async ([changes, seconds]) => {
    const app = window.study
    await app.change(changes)
    app.frame(seconds)
  }, [patch, t])
  await idle(page)
  return page.evaluate(() => window.study.study.info)
}
export async function shot(page, name) {
  return page.screenshot({ path: resolve(output, name + '.png') })
}

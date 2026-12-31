import { chromium, firefox, webkit } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';

const baseUrl = 'http://127.0.0.1:4174/Prynce/';
const engines = [
  ['Chromium', chromium],
  ['Firefox', firefox],
  ['WebKit', webkit]
];
const viewports = [
  { name: 'small phone', width: 360, height: 800 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1280, height: 900 }
];
const server = spawn('npm', ['run', 'preview', '--', '--host', '127.0.0.1', '--port', '4174', '--strictPort'], {
  stdio: 'inherit',
  env: process.env
});

let failed = false;
let ready = false;
let browserInstances = [];

try {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const response = await fetch(baseUrl);
      if (response.ok) {
        ready = true;
        break;
      }
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 750));
  }
  if (!ready) throw new Error('Production preview did not become ready at ' + baseUrl);

  for (const [engineName, engine] of engines) {
    const browser = await engine.launch({ headless: true });
    browserInstances.push(browser);

    for (const viewport of viewports) {
      const page = await browser.newPage({ viewport: { width: viewport.width, height: viewport.height } });
      const pageErrors = [];
      page.on('pageerror', error => pageErrors.push(error.message));
      const response = await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.getByRole('heading', { level: 1 }).waitFor({ timeout: 15000 });

      const layout = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        page: document.documentElement.scrollWidth,
        heading: document.querySelector('h1')?.textContent?.trim() || ''
      }));
      const checks = [
        ['HTTP 200', response?.status() === 200],
        ['main heading rendered', layout.heading.length > 0],
        ['no horizontal overflow', layout.page <= layout.viewport + 1],
        ['no uncaught page errors', pageErrors.length === 0]
      ];

      if (viewport.width === 360) {
        await page.getByLabel('Search apps').fill('PRYNCE ORIGINAL TV');
        const tvCard = page.getByRole('button', { name: /PRYNCE ORIGINAL TV/ }).first();
        await tvCard.waitFor({ state: 'visible', timeout: 10000 });
        await tvCard.click();
        await page.locator('.app-modal').getByRole('heading', { name: 'PRYNCE ORIGINAL TV' }).waitFor();
        await page.getByRole('button', { name: 'Save app' }).click();
        checks.push(['app detail opens and saved state updates', await page.getByRole('button', { name: 'Saved ✓' }).isVisible()]);
        await page.locator('.modal-close').last().click();
        await page.getByLabel('Search apps').fill('');
        await page.locator('.category-tabs').getByRole('button', { name: 'News' }).click();
        checks.push(['category filter returns PRYNCE NEWS 24', await page.getByRole('button', { name: /PRYNCE NEWS 24/ }).first().isVisible()]);
      }

      console.log('\n' + engineName + ' — ' + viewport.name + ' (' + viewport.width + 'px)');
      for (const [name, ok] of checks) {
        console.log((ok ? 'PASS ' : 'FAIL ') + name);
        if (!ok) failed = true;
      }
      console.log('Layout:', JSON.stringify(layout));
      if (checks.some(([, ok]) => !ok)) {
        await mkdir('artifacts/cross-browser', { recursive: true });
        await page.screenshot({ path: 'artifacts/cross-browser/' + engineName.toLowerCase() + '-' + viewport.width + '.png', fullPage: true });
      }
      await page.close();
    }
    await browser.close();
  }
} finally {
  for (const browser of browserInstances) {
    try { await browser.close(); } catch {}
  }
  server.kill('SIGTERM');
}

if (failed) process.exit(1);
console.log('\nACTIVE cross-browser interaction checks passed.');

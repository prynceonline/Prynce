import { chromium } from 'playwright';
import axe from 'axe-core';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';

const baseUrl = 'http://127.0.0.1:4173/Prynce/';
const server = spawn('npm', ['run', 'preview', '--', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], {
  stdio: 'inherit',
  env: process.env
});

let browser;
let failed = false;

try {
  let ready = false;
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
  if (!ready) throw new Error('Vite preview server did not become ready at ' + baseUrl);

  browser = await chromium.launch({ headless: true });
  const cases = [
    { name: 'small Android phone', width: 360, height: 800 },
    { name: 'standard Android phone', width: 390, height: 844 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'desktop', width: 1280, height: 900 }
  ];

  for (const device of cases) {
    const page = await browser.newPage({ viewport: { width: device.width, height: device.height } });
    page.on('pageerror', error => {
      failed = true;
      console.error('FAIL browser JavaScript error:', error.message);
    });

    const response = await page.goto(baseUrl, { waitUntil: 'networkidle', timeout: 30000 });
    const title = await page.title();
    await page.addScriptTag({ content: axe.source });
    const accessibility = await page.evaluate(async () => {
      const results = await window.axe.run(document, {
        runOnly: {
          type: 'tag',
          values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
        }
      });
      return results.violations.map(violation => ({
        id: violation.id,
        impact: violation.impact,
        description: violation.description,
        help: violation.help,
        nodes: violation.nodes.length,
        details: violation.nodes.map(node => ({ target: node.target, html: node.html, failureSummary: node.failureSummary }))
      }));
    });
    const blockingAccessibility = accessibility.filter(issue =>
      issue.impact === 'critical' || issue.impact === 'serious'
    );
    const metrics = await page.evaluate(() => ({
      viewportWidth: document.documentElement.clientWidth,
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
      headingCount: document.querySelectorAll('h1').length,
      rootPresent: Boolean(document.querySelector('#root'))
    }));

    const checks = [
      ['homepage returns HTTP 200', response?.status() === 200],
      ['page title identifies ACTIVE', title.toLowerCase().includes('active')],
      ['React root is present', metrics.rootPresent],
      ['main heading is present', metrics.headingCount > 0],
      ['no horizontal page overflow', metrics.documentWidth <= metrics.viewportWidth + 1 && metrics.bodyWidth <= metrics.viewportWidth + 1],
      ['no serious or critical WCAG accessibility violations', blockingAccessibility.length === 0]
    ];

    console.log('\n' + device.name + ' (' + device.width + 'px)');
    for (const [label, ok] of checks) {
      console.log((ok ? 'PASS ' : 'FAIL ') + label);
      if (!ok) failed = true;
    }
    console.log('Layout metrics:', JSON.stringify(metrics));
    console.log('WCAG accessibility violations:', JSON.stringify(accessibility));

    if (checks.some(([, ok]) => !ok)) {
      await mkdir('artifacts/playwright', { recursive: true });
      await page.screenshot({ path: 'artifacts/playwright/' + device.width + 'px.png', fullPage: true });
    }
    await page.close();
  }

  const manifest = await fetch('http://127.0.0.1:4173/Prynce/manifest.webmanifest');
  console.log('\n' + (manifest.ok ? 'PASS ' : 'FAIL ') + 'PWA manifest is served');
  if (!manifest.ok) failed = true;
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
}

if (failed) process.exit(1);
console.log('\nACTIVE browser smoke tests passed.');

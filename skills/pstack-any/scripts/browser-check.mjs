#!/usr/bin/env node
// Real-browser check for a page that must prove it runs, not just that it parses.
//
//   node scripts/browser-check.mjs --url http://localhost:8899/ --expr "window.__game"
//   ... --key Space --grow frames        # a key press must move a counter
//   ... --key ArrowRight --change playerX
//   ... --shot /tmp/page.png             # optional visual artifact
//
// Exits 1 on console error, page error, or a failed assertion.
// Playwright is resolved from the project first, then from a global install.

import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join } from 'node:path';

const require = createRequire(import.meta.url);

function loadPlaywright() {
  const candidates = [
    'playwright',
    '/opt/homebrew/lib/node_modules/playwright',
    join(homedir(), '.npm-global/lib/node_modules/playwright'),
    join(homedir(), '.local/lib/node_modules/playwright'),
  ];
  for (const c of candidates) {
    try { return require(c); } catch { /* try next */ }
  }
  return null;
}

const argv = process.argv.slice(2);
const flag = (n, d = null) => {
  const i = argv.indexOf(`--${n}`);
  return i >= 0 ? argv[i + 1] : d;
};
const many = (n) => {
  const out = [];
  argv.forEach((a, i) => { if (a === `--${n}` && argv[i + 1]) out.push(argv[i + 1]); });
  return out;
};

const url = flag('url');
const expr = flag('expr', 'window.__game');
const key = flag('key', null);
const grow = flag('grow', null);
const change = flag('change', null);
const shot = flag('shot', null);
const waitMs = Number(flag('wait', 1500));

if (!url) {
  console.error('usage: node scripts/browser-check.mjs --url <url> [--expr "<js>"] [--key Space --grow frames] [--shot out.png]');
  process.exit(1);
}

const pw = loadPlaywright();
if (!pw) {
  console.error('playwright not found. Install it, or run this check by hand and report the gap.');
  process.exit(2);
}

const sample = (page) => page.evaluate((e) => {
  try { return JSON.parse(JSON.stringify(eval(e))); } catch { return { __error: 'expression failed' }; }
}, expr);

const run = async () => {
  const launch = async () => {
    try { return await pw.chromium.launch({ channel: 'chrome', headless: true }); }
    catch { return await pw.chromium.launch({ headless: true }); }
  };
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: 960, height: 700 } });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e.message).slice(0, 200)));

  const result = { url, consoleErrors: errors };
  try {
    await page.goto(url, { waitUntil: 'load', timeout: 20000 });
    await page.waitForTimeout(waitMs);

    const before = await sample(page);
    result.before = before;

    if (key) {
      for (const k of [key]) {
        await page.keyboard.down(k);
        await page.waitForTimeout(120);
        await page.keyboard.up(k);
      }
      await page.waitForTimeout(350);
      result.afterKey = await sample(page);
    }

    if (!key) {
      await page.waitForTimeout(1200);
      result.after = await sample(page);
    }

    if (grow) {
      const a = result.before?.[grow];
      const b = (result.afterKey ?? result.after)?.[grow];
      result.assertions = result.assertions || {};
      result.assertions[`${grow} grew`] = typeof a === 'number' && typeof b === 'number' && b > a;
    }
    if (change) {
      const a = result.before?.[change];
      const b = (result.afterKey ?? result.after)?.[change];
      result.assertions = result.assertions || {};
      result.assertions[`${change} changed`] = a !== undefined && b !== undefined && a !== b;
    }

    if (shot) await page.screenshot({ path: shot, fullPage: false });

    const failed = Object.entries(result.assertions || {}).filter(([, v]) => !v).map(([k]) => k);
    result.ok = errors.length === 0 && failed.length === 0;
    result.failedAssertions = failed;
  } finally {
    await browser.close();
  }

  console.log(JSON.stringify(result, null, 1));
  process.exit(result.ok ? 0 : 1);
};

run().catch((e) => {
  console.error(`browser-check failed: ${e.message}`);
  process.exit(1);
});

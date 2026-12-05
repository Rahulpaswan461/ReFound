// Landing page check: hero screenshots at 1440px and 390px, overflow and CTA
// checks, and a keyboard-only run of the demo (with and without reduced motion).
// Usage: node scripts/landing-check.mjs [url] [outDir]
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const url = process.argv[2] ?? 'http://localhost:5180/';
const out = process.argv[3] ?? 'test-results/landing';
const STORE = 'https://chromewebstore.google.com/detail/hleeibidjedcneeafgjpgdbeifcfeool';
await mkdir(out, { recursive: true });

const fails = [];
const check = (ok, msg) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`);
  if (!ok) fails.push(msg);
};

async function open(browser, width, height, reducedMotion = 'no-preference') {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2, reducedMotion });
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  return page;
}

// Tab from the top of the page until the demo button has focus.
async function tabToDemoButton(page) {
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press('Tab');
    const label = await page.evaluate(() => document.activeElement?.textContent?.trim());
    if (label === 'Open a new tab') return i + 1;
  }
  return -1;
}

const pickState = (page) =>
  page.evaluate(() => {
    const vis = (sel) => {
      const cs = getComputedStyle(document.querySelector(sel));
      return cs.visibility !== 'hidden' && Number(cs.opacity) > 0.5;
    };
    return {
      button: document.querySelector('.demo-button').textContent.trim(),
      focused: document.activeElement?.classList.contains('demo-button'),
      newTab: vis('.view-newtab'),
      pickTitle: vis('.pick-title'),
      pickText: document.querySelector('.pick-title').textContent,
      flyer: vis('.flyer'),
      folderChip: vis('.tone-orange .row-chip'),
      live: document.querySelector('.demo-head [aria-live]').textContent,
    };
  });

const browser = await chromium.launch();

for (const [name, width, height] of [['desktop-1440', 1440, 900], ['mobile-390', 390, 844]]) {
  console.log(`\n== ${name}`);
  const page = await open(browser, width, height);

  const layout = await page.evaluate((store) => {
    const vw = document.documentElement.clientWidth;
    const offenders = [];
    for (const el of document.querySelectorAll('body *')) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || el.closest('.sr-only') || getComputedStyle(el.parentElement).overflow === 'hidden') continue;
      if (r.right > vw + 0.5 || r.left < -0.5) offenders.push(`${el.tagName.toLowerCase()}.${el.className} [${Math.round(r.left)}, ${Math.round(r.right)}]`);
    }
    const still = document.querySelector('.still').getBoundingClientRect();
    const copy = document.querySelector('.hero-copy').getBoundingClientRect();
    return {
      overflowX: document.documentElement.scrollWidth - vw,
      offenders,
      ctas: [...document.querySelectorAll('a[data-cta]')].map((a) => a.href === store),
      artBelowCta: still.top >= copy.bottom - 1,
      anchors: [...document.querySelectorAll('a[href^="#"]')].map((a) => [a.getAttribute('href'), !!document.querySelector(a.getAttribute('href'))]),
      privacy: [...document.querySelectorAll('a')].filter((a) => a.href.includes('/ReFound/privacy/')).length,
      sections: [...document.querySelectorAll('main > section')].map((sec) => sec.id || sec.className),
    };
  }, STORE);
  check(layout.overflowX === 0, `no horizontal page overflow (${layout.overflowX}px)`);
  check(layout.offenders.length === 0, `no elements past the viewport ${JSON.stringify(layout.offenders)}`);
  check(layout.ctas.length === 3 && layout.ctas.every(Boolean), 'all three Add to Chrome links point at the store listing');
  check(layout.anchors.every(([, ok]) => ok), `in-page links have targets ${JSON.stringify(layout.anchors)}`);
  check(layout.privacy >= 2, 'privacy policy linked from the privacy section and footer');
  console.log('      sections:', layout.sections.join(' / '));
  if (width < 960) check(layout.artBelowCta, 'artwork sits below the CTA on mobile');

  await page.screenshot({ path: `${out}/${name}-hero.png` });
  await page.screenshot({ path: `${out}/${name}-full.png`, fullPage: true });

  // Keyboard only: Tab to the demo button, Enter to play.
  const tabs = await tabToDemoButton(page);
  check(tabs > 0, `demo button reachable by Tab (${tabs} presses)`);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(900);
  const mid = await pickState(page);
  check(mid.flyer && !mid.folderChip, 'bookmark is in flight mid-animation');
  await page.locator('.demo').screenshot({ path: `${out}/${name}-demo-mid.png` });
  await page.waitForFunction(() => document.querySelector('.demo-button').textContent.trim() === 'Replay', null, { timeout: 5000 });
  const end = await pickState(page);
  check(end.newTab && end.pickTitle && !end.flyer && !end.folderChip, 'bookmark lands in the daily pick and leaves the folder');
  check(end.pickText === 'Simple Made Easy', 'pick keeps the same title');
  check(end.focused, 'focus stays on the demo button');
  check(end.live.includes('Simple Made Easy'), `result announced: "${end.live}"`);
  await page.locator('.demo').screenshot({ path: `${out}/${name}-demo-done.png` });

  // Replay with Space.
  await page.keyboard.press('Space');
  await page.waitForTimeout(150);
  check(!(await pickState(page)).pickTitle, 'Replay resets the pick before running again');
  await page.waitForFunction(() => document.querySelector('.demo-button').textContent.trim() === 'Replay', null, { timeout: 5000 });
  check((await pickState(page)).pickTitle, 'Replay finishes in the same end state');

  // FAQ answers open by keyboard.
  await page.focus('.faq summary');
  await page.keyboard.press('Enter');
  check(await page.evaluate(() => document.querySelector('.faq details').open), 'FAQ answer opens with Enter');
  await page.keyboard.press('Enter');

  // The store link still works from the hero.
  const [req] = await Promise.all([
    page.waitForRequest((r) => r.url().startsWith(STORE), { timeout: 5000 }).catch(() => null),
    page.click('a[data-cta="hero"]', { noWaitAfter: true }),
  ]);
  check(!!req, 'hero Add to Chrome navigates to the store');
  await page.close();
}

// Reduced motion: no flight, straight to the end state.
console.log('\n== reduced motion');
const rm = await open(browser, 1440, 900, 'reduce');
await tabToDemoButton(rm);
await rm.keyboard.press('Enter');
await rm.waitForTimeout(80);
check(!(await pickState(rm)).flyer, 'no flying bookmark with reduced motion');
await rm.waitForTimeout(400);
const rmEnd = await pickState(rm);
check(rmEnd.pickTitle && rmEnd.button === 'Replay', 'reduced motion reaches the end state within 0.5s');
await rm.close();

await browser.close();
console.log(fails.length ? `\n${fails.length} failed` : '\nall passed');
process.exit(fails.length ? 1 : 0);

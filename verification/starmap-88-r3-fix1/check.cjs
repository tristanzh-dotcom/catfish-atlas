const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE ||
  '/Users/tristanzh/agent/agent12-fishtank-3Dtwin/node_modules/playwright');
const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH ||
  '/Users/tristanzh/.cache/puppeteer/chrome-headless-shell/mac_arm-148.0.7778.167/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const root = process.argv[2] || 'http://127.0.0.1:8765/catfish-atlas/';

async function open(browser, width, height, fragment = '') {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
  });
  await page.goto(root + fragment, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.locator('.star-tick').last().waitFor({ state: 'attached' });
  await page.evaluate(() => document.fonts.ready);
  if (fragment) await page.waitForFunction(() =>
    new DOMMatrix(getComputedStyle(document.querySelector('#viewIndex')).transform).a === 1);
  return { page, errors };
}

async function main() {
  const browser = await chromium.launch({ executablePath, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const results = [];
  const failures = [];
  async function check(name, fn) {
    try {
      const result = await fn();
      results.push({ name, ...result });
    } catch (error) {
      failures.push({ name, message: error.message });
    }
  }

  try {
    const { page: desktop, errors: desktopErrors } = await open(browser, 1440, 900, '#index');
    await check('Direct INDEX defers distant thumbnails and the MAP drift', async () => {
      assert.equal(await desktop.locator('.map-specimen-node').count(), 0);
      const initial = await desktop.evaluate(() => {
        const limit = document.querySelector('#archipelagoScroll').getBoundingClientRect().bottom + 550;
        const distant = [...document.querySelectorAll('[data-arch-tier="1"] .arch-fish')]
          .filter(card => card.getBoundingClientRect().top > limit);
        return {
          thumbs: document.querySelectorAll('.arch-fish img').length,
          distant: distant.length,
          distantLoaded: distant.filter(card => card.querySelector('img')).length,
        };
      });
      assert.ok(initial.thumbs > 0 && initial.distant > 0, JSON.stringify(initial));
      assert.equal(initial.distantLoaded, 0);
      return initial;
    });
    await check('Tier I returns to the opening', async () => {
      const tierI = desktop.getByRole('button', { name: 'I 殿堂', exact: true });
      const tierIII = desktop.getByRole('button', { name: 'III 秘境', exact: true });
      const scroll = () => desktop.locator('#archipelagoScroll').evaluate(scroll => scroll.scrollTop);
      await tierIII.click();
      const deep = await scroll();
      assert.ok(deep > 1000);
      await tierI.click();
      assert.equal(await scroll(), 0);
      await tierI.click();
      assert.equal(await scroll(), 0);
      return { deep };
    });
    await check('Keyboard focus leaves no residual resonance', async () => {
      await desktop.mouse.move(1, 1);
      const fish = desktop.locator('[data-arch-id="l014"]');
      await desktop.keyboard.press('Tab');
      await fish.focus();
      assert.equal(await desktop.locator('.arch-watermark.is-resonant').count(), 1);
      await desktop.locator('#openIndexBtn').focus();
      assert.equal(await desktop.locator('.arch-fish.is-dimmed').count(), 0);
    });
    await check('Scrubber toggle and pointer envelope still work', async () => {
      const tick = desktop.locator('.star-tick[data-star-group="Scobinancistrus"]');
      await tick.click();
      assert.equal(await tick.getAttribute('aria-pressed'), 'true');
      await tick.click();
      assert.equal(await tick.getAttribute('aria-pressed'), 'false');
      const fish = desktop.locator('[data-arch-id="l014"]');
      await fish.hover();
      const rect = await fish.boundingBox();
      const point = await desktop.evaluate(r => {
        for (const y of [r.y + r.height + 4, r.y - 4, r.y + r.height / 2]) {
          for (const x of [r.x + r.width / 2, r.x - 4, r.x + r.width + 4]) {
            if (!document.elementFromPoint(x, y)?.closest('.arch-fish') &&
                document.elementFromPoint(x, y)?.closest('#archipelagoScroll')) return { x, y };
          }
        }
      }, rect);
      assert.ok(point);
      await desktop.mouse.move(point.x, point.y);
      assert.equal(await desktop.locator('[data-wm-genus="Scobinancistrus"]').evaluate(el => el.classList.contains('is-resonant')), true);
      await desktop.mouse.move(1, 1);
      assert.equal(await desktop.locator('.arch-fish.is-dimmed').count(), 0);
    });
    await check('INDEX highlights the three name fields and omits basin labels', async () => {
      const fish = desktop.locator('[data-arch-id="l253"]');
      await fish.hover();
      await desktop.waitForFunction(() => {
        const card = document.querySelector('[data-arch-id="l253"].is-target');
        if (!card) return false;
        const colors = ['.arch-fish-code', '.arch-fish-label', '.arch-fish-latin']
          .map(selector => getComputedStyle(card.querySelector(selector)).color);
        const accent = getComputedStyle(card).getPropertyValue('--accent-amber-bright').trim();
        const expected = document.createElement('span');
        expected.style.color = accent;
        card.append(expected);
        const yellow = getComputedStyle(expected).color;
        expected.remove();
        return colors.every(color => color === yellow);
      });
      assert.equal(await desktop.locator('.arch-fish-basin').count(), 0);
      const latin = await desktop.locator('.arch-fish-latin').allTextContents();
      assert.equal(latin.length, 88);
      assert.ok(latin.every(name => name.trim() && !/\bL(?:DA)?\d{2,}[a-z]?\b/i.test(name)));
      assert.equal(await fish.locator('.arch-fish-latin').innerText(), 'Scobinancistrus sp.');
      for (const [id, name] of [
        ['l173', 'Hypancistrus zebra'], ['l106', 'Guyanancistrus sp.'],
        ['l017', 'Hopliancistrus sp.'], ['l082', 'Scobinancistrus raonii'], ['l187b', 'Chaetostoma formosae'],
      ]) {
        assert.equal(await desktop.locator(`[data-arch-id="${id}"] .arch-fish-latin`).innerText(), name);
      }
    });
    await check('Details open and close across tiers', async () => {
      for (const id of ['l014', 'l001', 'lda25', 'hypostomus-luteus']) {
        await desktop.locator('[data-arch-id="' + id + '"]').click();
        const modal = desktop.locator('#specimenModalBackdrop');
        try {
          await desktop.waitForFunction(() => document.querySelector('#modalFishImg [data-art-ready="true"]'),
            null, { timeout: 20000 });
          assert.equal(await modal.getAttribute('aria-hidden'), 'false');
          assert.ok(await modal.locator('#modalTitle').innerText());
        } finally {
          await desktop.keyboard.press('Escape');
          assert.equal(await modal.getAttribute('aria-hidden'), 'true');
        }
      }
    });
    await check('Drift batch follows viewport in both directions', async () => {
      await desktop.locator('#openIndexBtn').click();
      const cards = desktop.locator('.map-specimen-node');
      assert.equal(await cards.count(), 16);
      try {
        await desktop.setViewportSize({ width: 700, height: 844 });
        await desktop.waitForFunction(() => document.querySelectorAll('.map-specimen-node').length === 8, null, { timeout: 1800 });
        await desktop.setViewportSize({ width: 701, height: 844 });
        await desktop.waitForFunction(() => document.querySelectorAll('.map-specimen-node').length === 16, null, { timeout: 1800 });
      } finally {
        await desktop.setViewportSize({ width: 1440, height: 900 });
      }
    });
    await check('MAP escape returns to a visible control', async () => {
      const tick = desktop.locator('.star-tick[data-star-group="Scobinancistrus"]');
      await tick.focus();
      await desktop.keyboard.press('Enter');
      const tray = desktop.locator('#genusTray');
      await tray.locator('.tray-mini-card').first().focus();
      await desktop.keyboard.press('Escape');
      assert.equal(await tray.getAttribute('aria-hidden'), 'true');
      assert.equal(await tick.evaluate(node => document.activeElement === node), true);
    });
    await check('A visible MAP card opens its detail', async () => {
      const card = desktop.locator('.map-specimen-node:not([hidden])').first();
      assert.equal(await card.evaluate(el => getComputedStyle(el).position), 'absolute');
      await card.click();
      const modal = desktop.locator('#specimenModalBackdrop');
      assert.equal(await modal.getAttribute('aria-hidden'), 'false');
      await desktop.keyboard.press('Escape');
      assert.equal(await modal.getAttribute('aria-hidden'), 'true');
    });
    await check('Current assets and runtime health', async () => {
      assert.deepEqual(desktopErrors, []);
      const oldRelief = await desktop.evaluate(() => performance.getEntriesByType('resource')
        .some(entry => entry.name.includes('/gallery-relief-')));
      assert.equal(oldRelief, false);
      assert.equal(await desktop.locator('html').getAttribute('data-ver'),
        process.env.CATFISH_VERSION || '8769-starmap-88-r3-perf1');
      assert.equal(await desktop.locator('#groupPillBand').count(), 0);
    });
    await desktop.close();

    for (const [width, height] of [[1440, 900], [854, 858], [390, 844]]) {
      await check(width + '×' + height + ' geometry and artwork', async () => {
        const { page, errors } = await open(browser, width, height, '#index');
        try {
          const metrics = await page.evaluate(async () => {
            const stage = document.querySelector('#archipelagoStage');
            const scroll = document.querySelector('#archipelagoScroll');
            const cards = [...stage.querySelectorAll('.arch-fish')];
            const marks = [...stage.querySelectorAll('.arch-watermark')];
            const fish = cards.map(card => card.getBoundingClientRect());
            const titles = marks.map(mark => mark.getBoundingClientRect());
            const gap = (a, b) => Math.hypot(Math.max(a.left-b.right, b.left-a.right, 0),
              Math.max(a.top-b.bottom, b.top-a.bottom, 0));
            const minGap = Math.min(...fish.flatMap((a,i) => fish.slice(i+1).map(b => gap(a,b))));
            const minTitleGap = Math.min(...fish.flatMap(a => titles.map(b => gap(a,b))));
            const overflow = stage.scrollWidth - stage.clientWidth;
            const lastFishBottom = Math.max(...fish.map(r => r.bottom));
            const bottomRoom = stage.getBoundingClientRect().bottom - lastFishBottom;
            for (let top = 0; top < scroll.scrollHeight; top += 450) {
              scroll.scrollTo({top, behavior: 'instant'});
              await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            }
            await Promise.allSettled([...stage.querySelectorAll('img')].map(image => image.decode()));
            return { cardCount: cards.length, markCount: marks.length, overflow, minGap, minTitleGap, bottomRoom,
              loaded: cards.filter(card => card.querySelector('img')?.naturalWidth).length };
          });
          assert.equal(metrics.cardCount, 88);
          assert.equal(metrics.markCount, 16);
          assert.equal(metrics.loaded, 88);
          assert.equal(metrics.overflow, 0);
          assert.ok(metrics.minGap >= 12 && metrics.minTitleGap >= 12, JSON.stringify(metrics));
          assert.ok(metrics.bottomRoom >= 139, JSON.stringify(metrics));
          assert.deepEqual(errors, []);
          return metrics;
        } finally { await page.close(); }
      });
    }

    await check('320 px MAP keeps a usable group entry', async () => {
      const { page, errors } = await open(browser, 320, 568);
      try {
        const menu = page.locator('#starMobileIndex');
        const readout = page.locator('#starReadoutBtn');
        const rect = await readout.boundingBox();
        assert.ok(rect && rect.width >= 68, JSON.stringify(rect));
        await readout.click();
        assert.equal(await menu.locator('button').count(), 10);
        await menu.locator('[data-star-group="Scobinancistrus"]').click();
        await page.locator('#genusTray .tray-mini-card').first().waitFor();
        assert.equal(await menu.isHidden(), true);
        await page.locator('#genusTray .tray-mini-card').first().focus();
        await page.keyboard.press('Escape');
        assert.equal(await readout.evaluate(node => document.activeElement === node), true);
        assert.deepEqual(errors, []);
        return { groupEntryWidth: rect.width };
      } finally { await page.close(); }
    });
    await check('Resize bursts produce one star map layout', async () => {
      const { page } = await open(browser, 1440, 900, '#index');
      try {
        const field = page.locator('.arch-field');
        await field.evaluate(el => {
          window.auditLayoutWrites = 0;
          const monitor = new MutationObserver(records => { window.auditLayoutWrites += records.length; });
          monitor.observe(el, { attributeFilter: ['style'] });
        });
        await page.setViewportSize({ width: 1300, height: 900 });
        await page.evaluate(() => {
          for (let i = 0; i < 10; i++) window.dispatchEvent(new Event('resize'));
        });
        await page.waitForFunction(() =>
          document.querySelector('.arch-field').clientWidth === 1300 && window.auditLayoutWrites > 0,
        null, { timeout: 2400 });
        await page.evaluate(() => window.dispatchEvent(new Event('resize')));
        await page.waitForTimeout(200);
        const writes = await page.evaluate(() => window.auditLayoutWrites);
        assert.equal(writes, 1);
        return { writes };
      } finally { await page.close(); }
    });
  } finally {
    await browser.close();
  }
  console.log(JSON.stringify({results, failures}, null, 2));
  if (failures.length) process.exitCode = 1;
}
main().catch(error => { console.error(error); process.exitCode = 1; });

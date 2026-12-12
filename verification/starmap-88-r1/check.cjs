const assert = require('node:assert/strict');
const { chromium } = require('/Users/tristanzh/agent/agent12-fishtank-3Dtwin/node_modules/playwright');
const root = process.argv[2] || 'http://127.0.0.1:8765/catfish-atlas/';
const evidence = __dirname;
(async () => {
  const browser = await chromium.launch({ executablePath: '/Users/tristanzh/.cache/puppeteer/chrome-headless-shell/mac_arm-148.0.7778.167/chrome-headless-shell-mac-arm64/chrome-headless-shell',
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const results = [];
    for (const [width, height] of [[1440, 900], [854, 858], [390, 844]]) {
      const page = await browser.newPage({ viewport: { width, height } });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
      page.on('response', response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()); });
      page.on('requestfailed', request => { if (request.failure().errorText !== 'net::ERR_ABORTED') errors.push(request.failure().errorText + ' ' + request.url()); });
      await page.goto(root + '#index');
      await page.locator('.tier-pill').first().waitFor();
      assert.equal(await page.locator('body').getAttribute('data-view'), 'index', '#index opens INDEX directly');
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => new DOMMatrix(getComputedStyle(document.getElementById('viewIndex')).transform).a === 1);
      const geometry = await page.evaluate(() => {
        const stage = document.getElementById('archipelagoStage');
        const scroll = document.getElementById('archipelagoScroll');
        const fish = [...stage.querySelectorAll('.arch-fish')].map(el => el.getBoundingClientRect());
        const marks = [...stage.querySelectorAll('.arch-watermark')].map(el => el.getBoundingClientRect());
        const gap = (a,b) => Math.hypot(Math.max(a.left-b.right,b.left-a.right,0), Math.max(a.top-b.bottom,b.top-a.bottom,0));
        const coverage = id => {
          const boxes = [...stage.querySelectorAll('[data-arch-group="' + id + '"] .arch-fish')].map(el => el.getBoundingClientRect());
          return (Math.max(...boxes.map(b => b.right)) - Math.min(...boxes.map(b => b.left))) / (stage.clientWidth - 2 * Math.max(18, Math.min(innerWidth * .032, 52)));
        };
        return { fish: fish.length, marks: marks.length, subheadings: stage.querySelectorAll('h4').length,
          minGap: Math.min(...fish.flatMap((a,i) => fish.slice(i+1).map(b => gap(a,b)))),
          minWatermarkGap: Math.min(...fish.flatMap(a => marks.map(b => gap(a,b)))),
          overflow: stage.scrollWidth - stage.clientWidth,
          minEdge: Math.min(...fish.map(r => Math.min(r.left-stage.getBoundingClientRect().left,stage.getBoundingClientRect().right-r.right))),
          diagnostics: [scroll.getBoundingClientRect().bottom, Math.max(...fish.map(b => b.bottom)), scroll.scrollHeight, scroll.clientHeight, scroll.scrollTop, stage.getBoundingClientRect().bottom],
          bottomRoom: stage.getBoundingClientRect().bottom - Math.max(...fish.map(b => b.bottom)),
          giants: coverage('river-giants'), rapids: coverage('rapids-reef'),
          loadingInitially: stage.querySelectorAll('[data-index-tier="2"] img, [data-index-tier="3"] img').length };
      });
      console.log(width, geometry);
      assert.equal(geometry.fish, 88);
      assert.equal(geometry.marks, 16);
      assert.equal(geometry.subheadings, 0);
      assert.ok(geometry.minGap >= 11.98, JSON.stringify(geometry));
      assert.ok(geometry.minWatermarkGap > 0);
      assert.ok(geometry.overflow <= 0);
      assert.ok(geometry.minEdge >= Math.max(18, Math.min(width * .032, 52)) - .6);
      assert.ok(geometry.bottomRoom >= 139);
      assert.equal(geometry.loadingInitially, 0);
      if (width > 700) {
        assert.ok(geometry.giants >= .82 && geometry.giants <= .92, JSON.stringify(geometry));
        assert.ok(geometry.rapids >= .56 && geometry.rapids <= .64, JSON.stringify(geometry));
      }
      await page.evaluate(() => {
        window.longTasks = [];
        new PerformanceObserver(list => window.longTasks.push(...list.getEntries().map(task => task.duration))).observe({type:'longtask'});
      });
      const scroll = page.locator('#archipelagoScroll');
      for (let top = 0, end = await scroll.evaluate(el => el.scrollHeight); top < end; top += 450) {
        await scroll.evaluate((el, y) => { el.scrollTo({top:y, behavior:"instant"}); }, top);
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      }
      try {
        await page.waitForFunction(() => [...document.querySelectorAll('.arch-fish')].every(el => el.querySelector('img')?.naturalWidth > 0), null, {timeout: 4500});
      } catch (e) {
        console.log(await page.locator('.arch-fish').evaluateAll(nodes => nodes.filter(el => !el.querySelector('img')?.naturalWidth).map(el => [el.dataset.archId, el.querySelector('img')?.src, el.querySelector('.art-fallback')?.textContent])));
        console.log(errors);
        throw e;
      }
      const longTasks = await page.evaluate(() => window.longTasks);
      for (const [tier, group] of [[1, 'Scobinancistrus'], [2, 'river-giants'], [2, 'spiny-flatheads'], [3, 'armored-relics'], [3, 'whiptails-dwarves']]) {
        await page.locator('[data-tier="' + tier + '"].tier-pill').click();
        await page.locator('.genus-pill[data-genus="' + group + '"]').click();
        const mark = page.locator('[data-wm-genus="' + group + '"]');
        assert.ok(await mark.evaluate(el => el.classList.contains('is-resonant')));
        await page.waitForFunction(id => {
          const r = document.querySelector('[data-wm-genus="' + id + '"]').getBoundingClientRect();
          const view = document.getElementById('archipelagoScroll').getBoundingClientRect();
          return r.top >= view.top - 1 && r.bottom <= view.bottom + 1;
        }, group, {timeout: 3500}).catch(error => { throw new Error('scroll group ' + group, {cause:error}); });
        if (group === 'river-giants' || group === 'armored-relics') {
          await page.evaluate(async () => {
            for (let i = 0; i < 38; i++) await new Promise(requestAnimationFrame);
          });
          await page.screenshot({ path: evidence + '/' + width + '-' + group + '.png' });
        }
        await page.locator('.genus-pill[data-genus="ALL"]').click();
        assert.equal(await page.locator('.arch-watermark.is-resonant, .arch-watermark.is-dimmed').count(), 0);
      }
      const sample = page.locator('[data-arch-id="l090"]');
      await sample.hover();
      await page.waitForFunction(() => getComputedStyle(document.querySelector('.arch-fish.is-target .arch-fish-basin')).opacity === '1');
      assert.equal(await sample.locator('.arch-fish-basin').evaluate(el => getComputedStyle(el).opacity), '1');
      assert.equal(await page.locator('.arch-fish.is-dimmed').first().evaluate(el => Number(getComputedStyle(el).opacity).toFixed(2)), '0.20');
      await page.mouse.move(0,0);
      await page.keyboard.press('Tab');
      await sample.focus();
      await page.waitForTimeout(345);
      assert.ok(await sample.evaluate(el => el.classList.contains('is-target')));
      if (width === 1440) {
        const catalog = await page.evaluate(async () => (await fetch('data/catfish.json')).json());
        for (const code of ['L090','L001','L187b','Hypostomus luteus','L095','LDA25']) {
          const record = catalog.species.find(fish => fish.code.toLowerCase() === code.toLowerCase() || fish.scientificName === code);
          await page.locator('[data-arch-id="' + record.id + '"]').click();
          await page.waitForFunction(({ title, full }) =>
            document.querySelector('#modalTitle')?.textContent === title &&
            document.querySelector('#modalFishImg canvas[data-art-ready="true"]') &&
            performance.getEntriesByType('resource').some(entry => new URL(entry.name).pathname.endsWith(full)),
            {title: record.nameZh, full: record.full}, {timeout:6500}).catch(error => {
              throw new Error('modal art ' + code, {cause:error});
            });
          const modal = page.locator('#specimenModalBackdrop');
          const body = await modal.innerText();
          for (const value of [record.scientificName, record.origin.basinZh, record.origin.location, record.diet, record.careNotes[0], '温度', 'pH 值', '水流强度', '成体']) {
            assert.ok(!value || body.includes(value), code + ' missing ' + value);
          }
          assert.ok(await modal.locator('canvas').count(), code + ' WebGL canvas');
          await page.keyboard.press('Escape');
          assert.equal(await modal.getAttribute('aria-hidden'), 'true');
        }
      }
      await page.locator('#openIndexBtn').click();
      assert.equal(await page.locator('body').getAttribute('data-view'), 'map');
      assert.equal(await page.locator('.specimen-card').count(), 8);
      await page.locator('#openIndexBtn').click();
      assert.equal(await page.locator('body').getAttribute('data-view'), 'index');
      assert.deepEqual(errors, []);
      results.push({ width, height, ...geometry, loaded: 88, longTasksDuringScrollMs: longTasks });
      await page.close();
    }
    console.log(JSON.stringify(results, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

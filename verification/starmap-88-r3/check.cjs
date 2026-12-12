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
        const groups = [...stage.querySelectorAll('.arch-group')].map(group => {
          const cards = [...group.querySelectorAll('.arch-fish')].map(node => node.getBoundingClientRect());
          const mark = group.querySelector('.arch-watermark').getBoundingClientRect();
          const boxes = [...cards, mark];
          const xs = cards.map(r => (r.left + r.right) / 2).sort((a, b) => a - b);
          return {
            id: group.dataset.archGroup, tier: Number(group.closest('.index-zone').dataset.indexTier),
            left: Math.min(...boxes.map(r => r.left)), right: Math.max(...boxes.map(r => r.right)),
            top: Math.min(...boxes.map(r => r.top)), bottom: Math.max(...boxes.map(r => r.bottom)),
            aligned: xs.some((x, i) => xs[i + 2] - x <= 50),
          };
        });
        const title = document.querySelector('.hud-title').getBoundingClientRect();
        const books = document.getElementById('openBooksBtn').getBoundingClientRect();
        const opening = [...fish, ...marks].filter(r => r.top < 135);
        const button = document.getElementById('openIndexBtn');
        const textRange = document.createRange();
        textRange.selectNodeContents(button);
        const label = textRange.getBoundingClientRect();
        const buttonBox = button.getBoundingClientRect();
        const hud = button.closest('.hud-genus-bar').getBoundingClientRect();
        return { fish: fish.length, marks: marks.length, subheadings: stage.querySelectorAll('h4').length,
          minGap: Math.min(...fish.flatMap((a,i) => fish.slice(i+1).map(b => gap(a,b)))),
          minWatermarkGap: Math.min(...fish.flatMap(a => marks.map(b => gap(a,b)))),
          overflow: stage.scrollWidth - stage.clientWidth,
          minEdge: Math.min(...fish.map(r => Math.min(r.left-stage.getBoundingClientRect().left,stage.getBoundingClientRect().right-r.right))),
          bottomRoom: stage.getBoundingClientRect().bottom - Math.max(...fish.map(b => b.bottom)),
          groups, canvasTop: scroll.getBoundingClientRect().top,
          centralTop: Math.min(...opening.filter(r => r.left >= innerWidth * .27 && r.right <= innerWidth * .80).map(r => r.top)),
          rightTop: Math.min(...opening.filter(r => r.left >= innerWidth * .73 && r.top >= books.bottom + 24).map(r => r.top)),
          cornerGap: Math.min(...opening.flatMap(r => [gap(r, title), gap(r, books)])),
          buttonPadding: Math.min(label.left - buttonBox.left, buttonBox.right - label.right),
          buttonFits: label.height < buttonBox.height && hud.left >= 0 && hud.right <= innerWidth,
          hud: { width: hud.width, height: hud.height, center: (hud.left + hud.right) / 2 },
          loadingInitially: stage.querySelectorAll('[data-index-tier="2"] img, [data-index-tier="3"] img').length };
      });

      assert.equal(geometry.fish, 88);
      assert.equal(geometry.marks, 16);
      assert.equal(geometry.subheadings, 0);
      assert.ok(geometry.minGap >= 11.98, JSON.stringify(geometry));
      assert.ok(geometry.minWatermarkGap > 0);
      assert.ok(geometry.overflow <= 0);
      assert.ok(geometry.minEdge >= Math.max(18, Math.min(width * .032, 52)) - .6);
      assert.ok(geometry.bottomRoom >= 139);
      if (width === 1440) {
        assert.equal(geometry.canvasTop, 0, 'desktop canvas starts at viewport top');
        assert.ok(geometry.centralTop < 100 && geometry.rightTop < 130 && geometry.cornerGap >= 24, JSON.stringify(geometry));
        const groups = Object.fromEntries(geometry.groups.map(g => [g.id, g]));
        for (const group of geometry.groups.filter(g => g.tier > 1)) assert.equal(group.aligned, false, group.id);
        const giants = groups['river-giants'], rapids = groups['rapids-reef'];
        assert.ok(giants.left < rapids.left && giants.top < rapids.bottom && giants.bottom > rapids.top);
        const discs = groups['hillstream-discs'], spiny = groups['spiny-flatheads'];
        assert.ok(Math.max(giants.left, spiny.left, width - rapids.right, width - discs.right) <= width * .28);
        const armored = groups['armored-relics'], whiptails = groups['whiptails-dwarves'];
        assert.ok(armored.left > width * .13 && whiptails.right < width * .87 && whiptails.top > armored.top);
      }
      assert.equal(geometry.loadingInitially, 0);
      assert.ok(Math.abs(geometry.hud.center - width / 2) <= 1 && geometry.hud.height === 48);
      if (width === 390) {
        assert.ok(geometry.buttonPadding >= 10 && geometry.buttonFits && geometry.hud.width === 366);
      } else {
        assert.ok(geometry.hud.width >= 600 && geometry.hud.width <= 780);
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
      if (width === 1440) {
        const step = await scroll.evaluate(el => el.clientHeight - 70);
        const limit = await scroll.evaluate(el => el.scrollHeight - el.clientHeight);
        const segments = Math.max(1, Math.ceil(limit / (step + 16)));
        const offsets = Array.from({length: segments + 1}, (_, index) => Math.round(index * limit / segments));
        for (const [index, offset] of offsets.entries()) {
          await scroll.evaluate(async (el, top) => {
            el.scrollTo({top, behavior: 'instant'});
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          }, offset);
          await page.screenshot({path: evidence + '/desktop-' + String(index + 1).padStart(2, '0') + '.png'});
        }
        console.log('1440×900 panorama scroll offsets:', offsets.join(', '));
      }
      const readout = page.locator('#starReadoutText');
      const menu = page.locator('#starMobileIndex');
      const openMenu = page.locator('#starReadoutBtn');
      const jumpTier = tier => page.locator('.tier-pill[data-tier="' + tier + '"]').click();
      const boxWidth = () => page.locator('#genusBar').evaluate(el => el.getBoundingClientRect().width);
      async function waitForMark(id) {
        await page.waitForFunction(id => {
          const r = document.querySelector('[data-wm-genus="' + id + '"]').getBoundingClientRect();
          const view = document.getElementById('archipelagoScroll').getBoundingClientRect();
          return r.top >= view.top && r.bottom <= view.bottom;
        }, id, {timeout: 4500});
      }
      if (width === 390) {
        await jumpTier(1);
        await page.waitForFunction(() => document.getElementById('archipelagoScroll').scrollTop === 0);
        await page.screenshot({path: evidence + '/mobile-collapsed.png'});
        for (const [tier, count, id, name] of [[1,10,'Hypancistrus','下钩鲶属'], [2,4,'river-giants','大河行者群'], [3,2,'armored-relics','重甲遗珍']]) {
          await jumpTier(tier);
          await openMenu.click();
          assert.equal(await menu.locator('button').count(), count);
          if (tier === 1) await page.screenshot({path: evidence + '/mobile-expanded.png'});
          await menu.locator('[data-star-group="' + id + '"]').click();
          assert.equal(await readout.innerText(), name + ' · ' + [6,16,4][tier-1]);
          assert.equal(await menu.isVisible(), false);
          await waitForMark(id);
        }
        await openMenu.click();
        await page.keyboard.press('Escape');
        assert.equal(await menu.isVisible(), false);
        assert.equal(await openMenu.evaluate(el => el === document.activeElement), true);
        await openMenu.click();
        await page.mouse.click(5, 420);
        assert.equal(await menu.isVisible(), false);
        await page.locator('#starUnlock').click();
        assert.equal(await page.locator('.arch-watermark.is-resonant').count(), 0);
      } else {
        const ticks = page.locator('#starTicks');
        assert.deepEqual(await ticks.locator('.star-tick-tier').evaluateAll(nodes => nodes.map(n => n.children.length)), [10,4,2]);
        const snapped = ticks.locator('[data-star-group="river-giants"]');
        await jumpTier(2);
        await waitForMark('river-giants');
        await snapped.hover();
        assert.equal(await snapped.locator('.star-tooltip').isVisible(), true);
        if (width === 1440) await page.screenshot({path: evidence + '/desktop-star-tooltip.png'});
        await snapped.click();
        assert.equal(await snapped.getAttribute('aria-pressed'), 'true');
        assert.match(await readout.innerText(), /大河行者群 · 16/);
        await waitForMark('river-giants');
        const otherFish = page.locator('[data-arch-id="l016"]');
        await otherFish.hover();
        assert.equal(await page.locator('[data-wm-genus="river-giants"]').evaluate(el => el.classList.contains('is-resonant')), true);
        assert.equal(await otherFish.evaluate(el => el.classList.contains('is-dimmed')), true);
        await snapped.click();
        assert.equal(await snapped.getAttribute('aria-pressed'), 'false');
        assert.equal(await page.locator('.arch-watermark.is-resonant').count(), 0);
        await snapped.focus();
        await page.keyboard.press('Enter');
        assert.equal(await snapped.getAttribute('aria-pressed'), 'true');
        await page.locator('#starUnlock').click();
        assert.equal(await snapped.getAttribute('aria-pressed'), 'false');
        for (const [tier, offset] of [[1, 160], [2, 240], [3, 0]]) {
          await jumpTier(tier);
          assert.equal(await boxWidth(), geometry.hud.width);
          if (tier < 3) await scroll.evaluate((el, {tier, offset}) => {
            const target = el.querySelector('[data-index-tier="' + tier + '"]');
            el.scrollTo({top: el.scrollTop + target.getBoundingClientRect().top - el.getBoundingClientRect().top + offset, behavior: 'instant'});
          }, {tier, offset});
          await page.waitForFunction(tier => document.querySelector('.star-tick[aria-current="true"]')?.parentElement.dataset.starTier === String(tier), tier);
          assert.equal(await readout.innerText(), await ticks.locator('[aria-current="true"]').getAttribute('data-readout'));
        }
      }
      const sample = page.locator('[data-arch-id="l090"]');
      await sample.hover();
      await page.waitForFunction(() => {
        const basin = document.querySelector('.arch-fish.is-target .arch-fish-basin');
        return basin && getComputedStyle(basin).opacity === '1';
      });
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

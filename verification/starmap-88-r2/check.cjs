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
        const group = id => {
          const cards = [...stage.querySelectorAll('[data-arch-group="' + id + '"] .arch-fish')].map(el => el.getBoundingClientRect());
          const mark = stage.querySelector('[data-wm-genus="' + id + '"]').getBoundingClientRect();
          const boxes = [...cards, mark];
          return {
            left: Math.min(...boxes.map(b => b.left)), right: Math.max(...boxes.map(b => b.right)),
            top: Math.min(...boxes.map(b => b.top)), bottom: Math.max(...boxes.map(b => b.bottom)),
            markY: mark.top, aboveMark: cards.filter(b => b.bottom < mark.top).length,
            maxInBand: Math.max(...cards.map(a => cards.filter(b => Math.abs(a.top - b.top) < 45).length)),
          };
        };
        const giants = group('river-giants'), rapids = group('rapids-reef');
        const discs = group('hillstream-discs'), spiny = group('spiny-flatheads');
        const armored = group('armored-relics'), whiptails = group('whiptails-dwarves');
        const rightOpening = group('Hemiancistrus');
        const fishPosition = (id, groupId) => {
          const newFish = stage.querySelector('[data-arch-id="' + id + '"]');
          const own = [...stage.querySelectorAll('[data-arch-group="' + groupId + '"] .arch-fish')].filter(el => el !== newFish).map(el => el.getBoundingClientRect());
          const bounds = newFish.getBoundingClientRect();
          const x = bounds.left + bounds.width / 2;
          const y = bounds.top + bounds.height / 2;
          return {
            withinGroup: x >= Math.min(...own.map(b => b.left)) && x <= Math.max(...own.map(b => b.right)) &&
                y >= Math.min(...own.map(b => b.top)) && y <= Math.max(...own.map(b => b.bottom)) + bounds.height / 2,
            nearestPeer: Math.min(...own.map(b => gap(bounds, b))),
          };
        };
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
          giants, rapids, discs, spiny, armored, whiptails,
          width: stage.clientWidth, stageLeft: stage.getBoundingClientRect().left,
          usable: stage.clientWidth - 2 * Math.max(18, Math.min(innerWidth * .032, 52)),
          rightTitleGap: rightOpening.markY - document.getElementById('openBooksBtn').getBoundingClientRect().bottom,
          rightOpeningFish: [...stage.querySelectorAll('[data-arch-group="Hemiancistrus"] .arch-fish')].map(el => el.getBoundingClientRect().top),
          added: [fishPosition('l090', 'Panaque'), fishPosition('l240', 'Leporacanthicus'), fishPosition('l255', 'Ancistrus')],
          buttonPadding: Math.min(label.left - buttonBox.left, buttonBox.right - label.right),
          buttonFits: label.height < buttonBox.height && hud.left >= 0 && hud.right <= innerWidth,
          headingClearance: stage.querySelector('.index-zone-heading').getBoundingClientRect().top - document.getElementById('atlasCounts').getBoundingClientRect().bottom,
          transitionGap: parseFloat(getComputedStyle(stage.querySelector('[data-index-tier="3"]')).marginTop),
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
      assert.equal(geometry.loadingInitially, 0);
      if (width === 1440) {
        const { giants, rapids, spiny, discs, armored, whiptails, usable } = geometry;
        assert.ok(geometry.rightTitleGap >= 64 && geometry.rightTitleGap <= 84, 'Tier I right title clearance ' + geometry.rightTitleGap);
        assert.ok(geometry.headingClearance >= 4, "Heading clearance " + geometry.headingClearance);
        assert.ok(Math.max(...geometry.rightOpeningFish) < 480, 'Tier I opening fish are visible high in the right track');
        assert.ok(geometry.added.every(f => f.withinGroup && f.nearestPeer <= 110), JSON.stringify(geometry.added));
        assert.ok((giants.right - giants.left) / usable >= .55 && (giants.right - giants.left) / usable <= .58);
        assert.ok((rapids.right - rapids.left) / usable >= .32 && (rapids.right - rapids.left) / usable <= .35);
        assert.ok(rapids.top - giants.top >= 50 && rapids.top - giants.top <= 90);
        assert.ok(giants.aboveMark >= 2 && giants.aboveMark <= 3 && giants.maxInBand <= 3);
        assert.ok(giants.left < rapids.left && giants.right < rapids.right && giants.bottom > rapids.top);
        assert.ok(Math.abs(discs.top - Math.min(giants.bottom, rapids.bottom)) < 108);
        assert.ok(spiny.top < discs.bottom && spiny.left < discs.left);
        assert.ok(Math.abs(spiny.bottom - discs.bottom) <= 100);
        assert.ok(Math.max(giants.left, spiny.left, geometry.width - rapids.right, geometry.width - discs.right) <= geometry.width * .28);
        const band = (whiptails.right - armored.left) / geometry.width;
        assert.ok(band >= .64 && band <= .68, 'Tier III band ' + band);
        assert.ok(Math.abs((armored.left + whiptails.right) / 2 - geometry.stageLeft - geometry.width / 2) < 15);
        assert.ok(whiptails.top - armored.top >= 48 && whiptails.top - armored.top <= 80);
        assert.ok(whiptails.left - armored.right >= 70 && whiptails.left - armored.right <= 110);
        assert.ok(geometry.transitionGap >= 56 && geometry.transitionGap <= 84);
      }
      if (width === 390) {
        assert.ok(geometry.buttonPadding >= 6 && geometry.buttonFits, 'Mobile button text inset ' + geometry.buttonPadding);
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
          await scroll.evaluate((el, top) => el.scrollTo({top, behavior: 'instant'}), offset);
          await page.screenshot({path: evidence + '/desktop-' + String(index + 1).padStart(2, '0') + '.png'});
        }
        console.log('1440×900 panorama scroll offsets:', offsets.join(', '));
      }
      if (width === 390) {
        await scroll.evaluate(el => el.scrollTo({top: 0, behavior: 'instant'}));
        await page.screenshot({path: evidence + '/mobile-navigation.png'});
      }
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

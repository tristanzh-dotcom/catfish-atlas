import {
  MAP_FRAME, CORE_RIVERS, RIVER_LABELS, FEATURED_REACHES, project, riverCurve,
  createBasinCamera, resolveSpecimenCare, displayScientificName, preloadDetailArt,
  createFishImage, startHoverSwim, leaveHoverSwim, stopHoverSwim, liveSourceRect,
  cancelFishFlight, flyFishToDetail, mountDetailSwim, stopDetailSwim, layoutIndex, createBookReader, reducedMotion,
} from './atlas-runtime.js?v=8769-20261209-r2';
import { selectDrift, spaceMapPins, layoutMapExhibits } from './drift.js?v=8769-phone-landscape-1';

(() => {
  const compactViewport = matchMedia('(max-width: 700px)');
  const phoneLandscapeViewport = matchMedia('(orientation: landscape) and (max-height: 500px) and (max-width: 1023px)');
  const usesGroupPicker = () => compactViewport.matches || phoneLandscapeViewport.matches;
  let SVG_NS = "http://www.w3.org/2000/svg",
    [MAP_WIDTH, MAP_HEIGHT] = MAP_FRAME,
    state = {
      data: null,
      speciesById: new Map(),
      speciesByGroup: new Map(),
      groupsById: new Map(),
      activeView: "map",
      selectedTier: 1,
      selectedGroup: "ALL",
      drift: [],
      driftMobile: null,
      driftChanging: false,
      hoveredPin: null,
      pinScale: 0,
      activeSpecimenId: null,
      mapHoveredId: null,
      trayHoveredId: null,
      trayPage: 0,
      trayPageSize: 0,
      archHoveredId: null,
      activeIndexGroup: null,
      indexFocusSource: null,
      indexVisibleGroup: null,
      indexJumpTier: null,
      originFocus: null,
      modalBackground: []
    },
    basinCamera,
    indexSamples = [],
    indexScrollFrame = 0,
    indexLayoutWidth = 0,
    indexResizeTimer,
    trayHoverTimer,
    traySwapTimer,
    modalSwapTimer,
    trayRevision = 0,
    graphics = {
      cards: new Map(),
      leaders: new Map(),
      pins: new Map(),
      rivers: new Map(),
      riverLabels: new Map()
    },
    elements = {
      body: document.body,
      stage: document.getElementById("basinStage"),
      reliefImg: document.querySelector(".relief-map-img"),
      riversLayer: document.getElementById("svgRiversLayer"),
      riverLabelsLayer: document.getElementById("svgRiverLabelsLayer"),
      leaderLayer: document.getElementById("svgLeaderLayer"),
      pinsLayer: document.getElementById("svgPinsLayer"),
      cardsLayer: document.getElementById("specimenCardsLayer"),
      genusBar: document.getElementById("genusBar"),
      tierPillList: document.getElementById("tierPillList"),
      refreshDriftBtn: document.getElementById("refreshDriftBtn"),
      pinTooltip: document.getElementById("pinTooltip"),
      mapHud: document.getElementById("hudMapBottomRight"),
      genusTray: document.getElementById("genusTray"),
      genusTrayContent: document.getElementById("genusTrayContent"),
      viewMap: document.getElementById("viewMap"),
      viewIndex: document.getElementById("viewIndex"),
      archScroll: document.getElementById("archipelagoScroll"),
      archStage: document.getElementById("archipelagoStage"),
      openIndexBtn: document.getElementById("openIndexBtn"),
      starTicks: document.getElementById("starTicks"),
      starReadoutBtn: document.getElementById("starReadoutBtn"),
      starReadoutText: document.getElementById("starReadoutText"),
      starMobileIndex: document.getElementById("starMobileIndex"),
      modalBackdrop: document.getElementById("specimenModalBackdrop"),
      modalCard: document.getElementById("specimenModal"),
      modalGrid: document.getElementById("modalGrid"),
      modalCloseBtn: document.getElementById("modalCloseBtn"),
      modalFishImg: document.getElementById("modalFishImg"),
      modalOriginStrip: document.getElementById("modalOriginStrip"),
      modalTaxoHead: document.getElementById("modalTaxoHead"),
      modalNotesBlock: document.getElementById("modalNotesBlock"),
      modalPeersBlock: document.getElementById("modalPeersBlock"),
      modalScroll: document.getElementById("modalDetailScroll"),
      modalCareBlock: document.getElementById("modalCareBlock"),
      modalSources: document.getElementById("modalSources")
    };
  function escapeHtml(e = "") {
    return String(e).replace(/[&<>"']/g, s => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[s]);
  }
  function originLabel(e) {
    return escapeHtml([e.origin.country, e.origin.basinZh].filter(Boolean).join(" · "));
  }
  function bindActivationKey(e, s) {
    e.addEventListener("keydown", u => {
      u.key !== "Enter" && u.key !== " " || (u.preventDefault(), s());
    });
  }
  function svg(e, s = {}) {
    let u = document.createElementNS(SVG_NS, e);
    for (let [c, p] of Object.entries(s)) u.setAttribute(c, String(p));
    return u;
  }
  function loadRelief() {
    let e = elements.reliefImg;
    if (!e) return;
    let s = () => e.classList.add("is-loaded");
    e.complete && e.naturalWidth ? s() : e.addEventListener("load", s, {
      once: !0
    });
  }
  async function initialize() {
    loadRelief();
    const version = `?v=${document.documentElement.dataset.ver}`;
    const [catalog, geography] = await Promise.all(['catfish.json', 'basin-rivers.json'].map(async file => {
      const response = await fetch(`data/${file}${version}`);
      if (!response.ok) throw new Error(`${file} HTTP ${response.status}`);
      return response.json();
    }));
    state.data = catalog;
    const genera = new Map(catalog.genera.map(genus => [genus.id, genus]));
    for (const group of catalog.groups) {
      state.groupsById.set(group.id, group);
      state.speciesByGroup.set(group.id, []);
    }
    for (const fish of catalog.species) {
      const genus = genera.get(fish.genus);
      const group = state.groupsById.get(fish.groupId);
      const careProfile = genus?.careProfile || (group?.kind === 'genus' ? group.careProfile : undefined);
      fish.origin.riverIds ??= [];
      fish.map ??= {};
      fish.genusZh ??= genus?.nameZh || fish.genus;
      fish.sources ??= [];
      fish.care = resolveSpecimenCare(fish, careProfile);
      fish.scientificName = displayScientificName(fish);
      fish.nameZh = fish.nameZh.replaceAll('异形', '');
      fish.displayCode = /^L(?:DA)?\d+[a-z]?$/i.test(fish.code) ? fish.code : '';
      state.speciesById.set(fish.id, fish);
      state.speciesByGroup.get(fish.groupId)?.push(fish);
    }
    document.getElementById('atlasCounts').textContent =
      `${catalog.species.length} 个标本 · ${catalog.groups.filter(group => state.speciesByGroup.get(group.id).length).length} 个展组`;

    const paths = renderRivers(geography);
    projectFishOrigins(paths, geography.bbox);
    basinCamera = createBasinCamera({
      stage: elements.stage,
      camera: document.getElementById('basinCamera'),
      tray: elements.genusTray,
      genusBar: elements.genusBar,
      title: document.querySelector('.hud-title'),
      books: document.getElementById('openBooksBtn'),
      locator: document.getElementById('locatorFrame'),
      paths,
      specimens: catalog.species,
      geography: geography.bbox,
    });
    renderTierPills();
    renderStarTicks();
    renderPins();
    const startOnIndex = location.hash === '#index';
    if (!startOnIndex) mountDrift();
    bindEvents();
    elements.viewIndex.inert = true;
    createBookReader({
      openSpecimen,
      specimens: catalog.species,
      restoreFocusAfterEscape: restoreFocus,
      booksUrl: `data/books.json${version}`,
    });
    requestAnimationFrame(() => elements.body.classList.add('is-ready'));
    if (startOnIndex) switchView('index');
    window.addEventListener('hashchange', () => switchView(location.hash === '#index' ? 'index' : 'map'));
    document.fonts?.ready.then(positionMapExhibits);
  }

  function renderTierPills() {
    for (const tier of state.data.tiers) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'tier-pill';
      button.dataset.tier = tier.id;
      button.setAttribute('aria-pressed', String(tier.id === state.selectedTier));
      button.innerHTML = `<span lang="la">${escapeHtml(tier.code)}</span><span class="tier-pill-label"> ${escapeHtml(tier.labelZh)}</span>`;
      button.setAttribute('aria-label', `${tier.code} ${tier.labelZh}`);
      button.addEventListener('click', () => {
        if (state.activeView === 'index') {
          navigateIndex(null, tier.id);
          return;
        }
        if (state.selectedTier !== tier.id) setTier(tier.id);
        selectGroup('ALL');
      });
      elements.tierPillList.append(button);
    }
  }

  function setTier(tier) {
    state.selectedTier = tier;
    state.selectedGroup = 'ALL';
    elements.body.dataset.tier = tier;
    paintTierPills(tier);
  }

  function selectGroup(groupId, preferredFish) {
    const group = state.groupsById.get(groupId);
    if (group && state.selectedTier !== group.tier) setTier(group.tier);
    state.selectedGroup = groupId;
    state.trayHoveredId = null;
    elements.body.dataset.genus = groupId;
    clearMapHover();
    if (groupId === 'ALL') {
      closeTray();
      positionMapExhibits();
    } else openTray(groupId, preferredFish);
    basinCamera.focus(groupId);
    updateMapHighlights();
    updateDriftControls();
    updateStarNavigation();
  }

  function paintTierPills(tier) {
    for (const button of elements.tierPillList.children) {
      button.setAttribute('aria-pressed', String(Number(button.dataset.tier) === tier));
    }
  }

  function starReadout(group) {
    return `${group.nameZh.split('（', 1)[0]} · ${state.speciesByGroup.get(group.id).length}`;
  }

  function renderStarTicks() {
    for (const tier of state.data.tiers) {
      const cluster = document.createElement('div');
      cluster.className = 'star-tick-tier';
      cluster.dataset.starTier = tier.id;
      for (const group of state.data.groups.filter(group => group.tier === tier.id)) {
        const tick = document.createElement('button');
        const tooltip = document.createElement('span');
        const count = state.speciesByGroup.get(group.id).length;
        tick.type = 'button';
        tick.className = 'star-tick';
        tick.dataset.starGroup = group.id;
        tick.dataset.readout = starReadout(group);
        tick.setAttribute('aria-label', `${group.nameEn} · ${tick.dataset.readout}`);
        tick.setAttribute('aria-pressed', 'false');
        tick.style.setProperty('--tick-height', `${count < 5 ? 7 : count < 9 ? 10 : 14}px`);
        tooltip.className = 'star-tooltip';
        tooltip.setAttribute('aria-hidden', 'true');
        tooltip.textContent = tick.getAttribute('aria-label');
        tick.append(tooltip);
        tick.addEventListener('click', () => {
          if (state.activeView === 'index') navigateIndex(group.id);
          else selectGroup(state.selectedGroup === group.id ? 'ALL' : group.id);
        });
        cluster.append(tick);
      }
      elements.starTicks.append(cluster);
    }
  }

  function currentIndexGroup() {
    return state.groupsById.get(state.activeIndexGroup)
      || state.data.groups.find(group => group.tier === state.indexJumpTier)
      || state.groupsById.get(state.indexVisibleGroup)
      || state.data.groups[0];
  }

  function updateStarNavigation() {
    if (state.activeView === 'map') {
      const group = state.selectedGroup !== 'ALL' ? state.groupsById.get(state.selectedGroup) : null;
      elements.starReadoutText.textContent = group ? starReadout(group) : '全流域巡礼 · 16 组';
      paintTierPills(group ? group.tier : state.selectedTier);
      for (const tick of elements.starTicks.querySelectorAll('.star-tick')) {
        const active = !!group && tick.dataset.starGroup === group.id;
        tick.setAttribute('aria-current', String(active));
        tick.setAttribute('aria-pressed', String(active));
      }
      return;
    }
    const current = currentIndexGroup();
    elements.starReadoutText.textContent = starReadout(current);
    paintTierPills(current.tier);
    for (const tick of elements.starTicks.querySelectorAll('.star-tick')) {
      const id = tick.dataset.starGroup;
      tick.setAttribute('aria-current', String(id === current.id));
      tick.setAttribute('aria-pressed', String(id === state.activeIndexGroup));
    }
  }

  function trackIndexScroll() {
    if (state.activeView !== 'index' || !indexSamples.length) return;
    const centerY = elements.archScroll.scrollTop + elements.archScroll.clientHeight / 2;
    const centerX = elements.archStage.clientWidth / 2;
    let closest;
    let distance = Infinity;
    for (const sample of indexSamples) {
      const dy = Math.max(sample.top - centerY, centerY - sample.bottom, 0);
      const dx = Math.max(sample.left - centerX, centerX - sample.right, 0);
      const score = Math.hypot(dy, dx * .45);
      if (score < distance) {
        distance = score;
        closest = sample.id;
      }
    }
    if (closest === state.indexVisibleGroup) return;
    state.indexVisibleGroup = closest;
    if (!state.activeIndexGroup && !state.indexJumpTier) updateStarNavigation();
  }

  function closeStarMenu(restore = false) {
    if (elements.starMobileIndex.hidden) return;
    elements.starMobileIndex.hidden = true;
    elements.starReadoutBtn.setAttribute('aria-expanded', 'false');
    if (restore) elements.starReadoutBtn.focus({ preventScroll: true });
  }

  function toggleStarMenu() {
    if (!elements.starMobileIndex.hidden) {
      closeStarMenu(true);
      return;
    }
    const onMap = state.activeView === 'map';
    const active = onMap
      ? (state.groupsById.get(state.selectedGroup) || state.data.groups.find(g => g.tier === state.selectedTier) || state.data.groups[0])
      : currentIndexGroup();
    const buttons = state.data.groups.filter(group => group.tier === active.tier).map(group => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.starGroup = group.id;
      button.textContent = starReadout(group);
      const isCurrent = onMap ? group.id === state.selectedGroup : group.id === active.id;
      button.setAttribute('aria-current', String(isCurrent));
      button.addEventListener('click', () => {
        if (onMap) {
          closeStarMenu(true);
          selectGroup(state.selectedGroup === group.id ? 'ALL' : group.id);
        } else navigateIndex(group.id);
      });
      return button;
    });
    elements.starMobileIndex.replaceChildren(...buttons);
    elements.starMobileIndex.hidden = false;
    elements.starReadoutBtn.setAttribute('aria-expanded', 'true');
    const current = buttons.find(button => button.dataset.starGroup === active.id);
    current?.focus({ preventScroll: true });
  }

  function navigateIndex(groupId, tier = null) {
    const nextGroup = groupId && groupId !== state.activeIndexGroup ? groupId : null;
    state.activeIndexGroup = nextGroup;
    state.indexFocusSource = nextGroup ? 'scrubber' : null;
    state.indexJumpTier = tier;
    state.archHoveredId = null;
    closeStarMenu(true);
    updateIndexResonance();
    updateStarNavigation();
    if (!nextGroup && !tier) return;
    const scroll = elements.archScroll;
    let destination = 0;
    if (nextGroup) {
      const title = elements.archStage.querySelector(`[data-wm-genus="${CSS.escape(nextGroup)}"]`);
      const bounds = title.getBoundingClientRect();
      destination = scroll.scrollTop + bounds.top - scroll.getBoundingClientRect().top
        - (scroll.clientHeight - bounds.height) / 2;
    } else if (tier > 1) {
      const samples = indexSamples.filter(sample => state.groupsById.get(sample.id).tier === tier);
      if (samples.length) destination = Math.min(...samples.map(sample => sample.top)) - 122;
    }
    const top = Math.max(0, Math.min(scroll.scrollHeight - scroll.clientHeight, destination));
    if (Math.abs(top - scroll.scrollTop) < 1) {
      state.indexJumpTier = null;
      updateStarNavigation();
    } else {
      scroll.scrollTo({ top, behavior: reducedMotion() ? 'instant' : 'smooth' });
    }
  }

  function renderRivers({
    bbox: e,
    features: s
  }) {
    let u = new Map(),
      c = document.createDocumentFragment(),
      p = document.createDocumentFragment();
    for (let m of s) {
      let l = m.id,
        v = CORE_RIVERS.has(l) || l === "madeira",
        d = svg("g", {
          class: v ? "river-system is-major" : "river-system",
          "data-river-id": l
        }),
        L = [];
      if (m.geometry.coordinates.forEach((A, C) => {
        let {
            points: Z,
            commands: D,
            format: te
          } = riverCurve(A.map(j => project(j, e))),
          F = svg("path", {
            d: `M ${te(Z[0])} ${D.join(" ")}`,
            visibility: "hidden"
          });
        d.append(F), L.push(F);
        let W = Math.min(10, D.length),
          V = l === "amazon" ? 3.4 : v ? 2 : 1.25;
        for (let j = 0; j < W; j++) {
          let de = Math.floor(D.length * j / W),
            Oe = Math.floor(D.length * (j + 1) / W),
            ie = l === "amazon" && C > 0 ? 2.5 + .9 * j / W : V * (.32 + .68 * (j + 1) / W);
          d.append(svg("path", {
            d: `M ${te(Z[de])} ${D.slice(de, Oe).join(" ")}`,
            class: "river-path",
            "stroke-width": ie.toFixed(2)
          }));
        }
      }), c.append(d), graphics.rivers.set(l, d), u.set(l, L), !RIVER_LABELS[l]) continue;
      let [k, q] = project(RIVER_LABELS[l], e),
        B = svg("text", {
          x: k,
          y: q,
          class: `river-label${CORE_RIVERS.has(l) ? " is-core" : ""}`,
          "data-river-label": l
        });
      B.textContent = state.data.rivers[l].nameEn, p.append(B), graphics.riverLabels.set(l, B);
    }
    return elements.riversLayer.append(c), elements.riverLabelsLayer.append(p), u;
  }
  function projectFishOrigins(paths, bounds) {
    const lengths = new Map(Array.from(paths, ([id, segments]) => [
      id, segments.map(path => ({ path, length: path.getTotalLength() })),
    ]));
    const reachCounts = new Map();
    const fishAtNamedReaches = [...state.data.species].sort((a, b) =>
      Number(Boolean(FEATURED_REACHES[b.id])) - Number(Boolean(FEATURED_REACHES[a.id])));

    for (const fish of fishAtNamedReaches) {
      const explicitPin = fish.map.pin;
      fish.map.points = fish.origin.riverIds.flatMap((riverId, index) => {
        const segments = lengths.get(riverId);
        if (index === 0 && explicitPin) return [{ riverId, x: explicitPin[0], y: explicitPin[1] }];
        if (!segments?.length) return [];
        const key = `${fish.genus}/${riverId}`;
        const seen = reachCounts.get(key) || 0;
        reachCounts.set(key, seen + 1);
        const reach = index === 0 && FEATURED_REACHES[fish.id];
        const fraction = Math.min(.96, (index === 0 ? fish.map.riverReach ?? .55 : .6) + seen * .035);
        const point = reach
          ? closestRiverPoint(segments, project(reach, bounds))
          : pointAlongRiver(segments, fraction);
        return [{ riverId, x: point.x, y: point.y }];
      });
      if (explicitPin && !fish.map.points.length) {
        fish.map.points.push({ riverId: null, x: explicitPin[0], y: explicitPin[1] });
      }
      const first = fish.map.points[0];
      fish.map.pin = first ? [first.x, first.y] : null;
    }
  }

  function pointAlongRiver(segments, fraction) {
    let distance = segments.reduce((sum, segment) => sum + segment.length, 0) * fraction;
    for (const segment of segments) {
      if (distance <= segment.length) return segment.path.getPointAtLength(distance);
      distance -= segment.length;
    }
    const last = segments.at(-1);
    return last.path.getPointAtLength(last.length);
  }

  function closestRiverPoint(segments, [x, y]) {
    let closest;
    let bestDistance = Infinity;
    for (const { path, length } of segments) {
      let closestOffset = 0;
      let segmentDistance = Infinity;
      function sample(offset) {
        const point = path.getPointAtLength(offset);
        const distance = (point.x - x) ** 2 + (point.y - y) ** 2;
        if (distance < segmentDistance) {
          closestOffset = offset;
          segmentDistance = distance;
        }
        if (distance < bestDistance) {
          closest = point;
          bestDistance = distance;
        }
      }
      for (let offset = 0; offset < length; offset += 12) sample(offset);
      sample(length);
      const center = closestOffset;
      for (let offset = Math.max(0, center - 12); offset < Math.min(length, center + 12); offset += 2) sample(offset);
    }
    return closest;
  }

  function renderPins() {
    const fragment = document.createDocumentFragment();
    for (const fish of state.data.species) {
      if (!fish.map.points.length) continue;
      const pin = svg('g', {
        class: 'origin-pin-group', 'data-pin-id': fish.id,
        role: 'button', tabindex: '0',
        'aria-label': [fish.displayCode, fish.nameZh, fish.origin.basinTag].filter(Boolean).join(' · '),
      });
      const markers = fish.map.points.map(point => {
        const marker = svg('g', { class: 'origin-pin-marker' });
        const hit = svg('circle', { class: 'origin-pin-hit', r: 7 });
        const dot = svg('circle', { class: 'origin-pin-core', r: '.6' });
        dot.style.animationDelay = `${-(graphics.pins.size % 9) * .5}s`;
        marker.append(hit, dot);
        marker.addEventListener('pointerenter', () => showPin(fish, point, dot));
        marker.addEventListener('pointerleave', () => {
          if (pin.matches(':focus-visible')) showPin(fish, fish.map.points[0], markers[0].dot);
          else hidePin(fish.id);
        });
        pin.append(marker);
        return { point, marker, hit, dot };
      });
      pin.addEventListener('focus', () => {
        if (!restoringFocus && pin.matches(':focus-visible')) showPin(fish, markers[0].point, markers[0].dot);
      });
      pin.addEventListener('blur', () => hidePin(fish.id));
      pin.addEventListener('click', () => openSpecimen(fish.id));
      bindActivationKey(pin, () => openSpecimen(fish.id));
      fragment.append(pin);
      graphics.pins.set(fish.id, { pin, markers });
    }
    elements.pinsLayer.append(fragment);
  }

  function showPin(fish, point, dot) {
    if (state.activeSpecimenId || state.driftChanging) return;
    state.hoveredPin = { fish, point, dot };
    state.mapHoveredId = fish.id;
    const river = state.data.rivers[point.riverId];
    elements.pinTooltip.textContent = [fish.displayCode, fish.nameZh, river?.nameEn || fish.origin.basinTag].filter(Boolean).join(' · ');
    elements.pinTooltip.hidden = false;
    positionPinTooltip();
    updateMapHighlights();
  }

  function positionPinTooltip() {
    if (!state.hoveredPin) return;
    const { dot } = state.hoveredPin;
    const tooltip = elements.pinTooltip;
    const { left, top, width } = dot.getBoundingClientRect();
    const x = Math.max(8, Math.min(innerWidth - tooltip.offsetWidth - 8, left + width / 2 - tooltip.offsetWidth / 2));
    const yAbove = top - tooltip.offsetHeight - 10;
    const y = yAbove < 8 ? top + 12 : yAbove;
    tooltip.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }

  function hidePin(fishId) {
    if (state.hoveredPin?.fish.id !== fishId) return;
    clearMapHover();
    updateMapHighlights();
  }

  function clearMapHover() {
    state.hoveredPin = null;
    state.mapHoveredId = null;
    elements.pinTooltip.hidden = true;
  }

  function createDriftCard(fish, index) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'map-specimen-node';
    card.dataset.speciesId = fish.id;
    card.style.setProperty('--enter-delay', `${index * 20}ms`);
    card.setAttribute('aria-label', `${fish.displayCode} ${fish.nameZh} · ${fish.scientificName} · ${fish.origin.basinZh || ''}`);
    card.innerHTML = `
      <span class="map-specimen-media"></span>
      <span class="map-specimen-label">
        <span class="map-specimen-title"><span class="map-specimen-code">${escapeHtml(fish.displayCode)}</span> ${escapeHtml(fish.nameZh)}</span>
        <span class="map-specimen-latin" lang="la">${escapeHtml(fish.scientificName)}</span>
      </span>`;
    const image = () => card.querySelector('.map-specimen-img');
    function enter() {
      if (state.driftChanging) return;
      clearMapHover();
      preloadDetailArt(fish);
      startHoverSwim(image(), fish);
      state.mapHoveredId = fish.id;
      updateMapHighlights();
    }
    function leave() {
      leaveHoverSwim(image());
      if (state.mapHoveredId !== fish.id || state.hoveredPin) return;
      clearMapHover();
      updateMapHighlights();
    }
    card.addEventListener('pointerenter', enter);
    card.addEventListener('pointerleave', () => { if (!card.matches(':focus-visible')) leave(); });
    card.addEventListener('focus', () => { if (!restoringFocus && card.matches(':focus-visible')) enter(); });
    card.addEventListener('blur', () => { if (!card.matches(':hover')) leave(); });
    card.addEventListener('click', () => openSpecimen(fish.id, image()));
    return card;
  }

  function mountDrift() {
    const mobile = compactViewport.matches;
    const fishList = selectDrift(state.data.species, state.drift, { mobile });
    state.drift = fishList;
    state.driftMobile = mobile;
    graphics.cards.clear();
    const fragment = document.createDocumentFragment();
    fishList.forEach((fish, index) => {
      const card = createDriftCard(fish, index);
      fragment.append(card);
      graphics.cards.set(fish.id, card);
    });
    elements.cardsLayer.replaceChildren(fragment);
    positionMapExhibits();
    updateMapHighlights();
    updateDriftControls();
    updateStarNavigation();
  }

  function syncDriftViewport() {
    if (!state.driftChanging && state.driftMobile !== compactViewport.matches) {
      clearMapHover();
      stopHoverSwim();
      mountDrift();
    }
  }

  async function refreshDrift() {
    if (state.driftChanging) return;
    const firstBatch = state.drift.length === 0;
    if (state.activeView !== 'map') {
      switchView('map', false);
      selectGroup('ALL');
    } else if (state.selectedGroup !== 'ALL') {
      selectGroup('ALL');
    }
    if (firstBatch) return;
    state.driftChanging = true;
    clearMapHover();
    stopHoverSwim();
    updateMapHighlights();
    updateDriftControls();
    const animated = !reducedMotion();
    if (animated) {
      const fade = elements.cardsLayer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220 });
      elements.leaderLayer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220 });
      await fade.finished;
      elements.cardsLayer.classList.add('is-entering');
    }
    mountDrift();
    if (animated) {
      await new Promise(resolve => setTimeout(resolve, 320 + (state.drift.length - 1) * 20));
      elements.cardsLayer.classList.remove('is-entering');
    }
    state.driftChanging = false;
    if (state.activeView === 'map') syncDriftViewport();
    updateDriftControls();
  }

  function updateDriftControls() {
    const onMap = state.activeView === 'map';
    const browsingGroup = state.selectedGroup !== 'ALL';
    if (elements.mapHud) elements.mapHud.inert = browsingGroup || !onMap;
    elements.refreshDriftBtn.hidden = false;
    elements.refreshDriftBtn.disabled = state.driftChanging;
    elements.cardsLayer.inert = !onMap || browsingGroup || state.driftChanging;
  }

  function positionMapExhibits() {
    if (state.activeView !== 'map') return;
    elements.starReadoutBtn.disabled = !usesGroupPicker();
    if (elements.starReadoutBtn.disabled) closeStarMenu();
    const width = elements.stage.clientWidth;
    if (!width) return;
    const scale = width / MAP_WIDTH;
    const allMarkers = [...graphics.pins.values()].flatMap(({ markers }) => markers);
    if (state.pinScale !== scale) {
      state.pinScale = scale;
      const positions = spaceMapPins(allMarkers.map(({ point }) => point), scale);
      allMarkers.forEach((marker, index) => {
        const { x, y } = positions[index];
        marker.position = positions[index];
        marker.marker.setAttribute('transform', `translate(${x} ${y})`);
        marker.hit.setAttribute('r', 5.5 / scale);
      });
    }
    if (state.selectedGroup === 'ALL') {
      const viewW = elements.viewMap.clientWidth || innerWidth;
      const viewH = elements.viewMap.clientHeight || innerHeight;
      const mapLeft = (viewW - elements.stage.clientWidth) / 2;
      const mapTop = (viewH - elements.stage.clientHeight) / 2;
      const nodeWidth = compactViewport.matches ? 96 : viewW < 1024 ? 104 : 126;
      const nodeHeight = viewW < 1024 ? 94 : 110;
      let contentInsets;
      if (phoneLandscapeViewport.matches) {
        const cardLayerStyle = getComputedStyle(elements.cardsLayer);
        contentInsets = {
          left: parseFloat(cardLayerStyle.paddingLeft),
          right: parseFloat(cardLayerStyle.paddingRight),
          top: parseFloat(cardLayerStyle.paddingTop),
          bottom: parseFloat(cardLayerStyle.paddingBottom),
        };
      }
      const safeZones = [
        document.querySelector('.hud-title'),
        document.getElementById('openBooksBtn'),
        elements.genusBar,
        elements.mapHud,
        ...elements.riverLabelsLayer.querySelectorAll('.river-label.is-core'),
      ].filter(Boolean).map(el => el.getBoundingClientRect());
      const items = state.drift.map(fish => {
        const pt = graphics.pins.get(fish.id)?.markers[0]?.position
          || (fish.map?.pin ? { x: fish.map.pin[0], y: fish.map.pin[1] } : { x: MAP_WIDTH / 2, y: MAP_HEIGHT / 2 });
        return { id: fish.id, anchorX: mapLeft + pt.x * scale, anchorY: mapTop + pt.y * scale };
      });
      const placed = layoutMapExhibits(items, { viewportWidth: viewW, viewportHeight: viewH, safeZones, nodeWidth, nodeHeight, contentInsets });
      const placedMap = new Map(placed.map(p => [p.id, p]));
      for (const fish of state.drift) {
        const node = graphics.cards.get(fish.id);
        const pos = placedMap.get(fish.id);
        if (node && pos) {
          node.hidden = !pos.visible;
          node.style.left = `${pos.x.toFixed(1)}px`;
          node.style.top = `${pos.y.toFixed(1)}px`;
          node.style.width = `${nodeWidth}px`;
          if (pos.visible) {
            const media = node.querySelector('.map-specimen-media');
            if (!media.firstElementChild) media.append(createFishImage(fish, 'map-specimen-img', { priority: 'high' }));
          }
        }
      }
      renderLeaderLines(scale, placedMap, nodeWidth, nodeHeight);
    }
    positionPinTooltip();
  }

  function renderLeaderLines(scale, placedMap, nodeWidth = 126, nodeHeight = 84) {
    const stage = elements.stage;
    const mapLeft = (elements.viewMap.clientWidth - stage.clientWidth) / 2;
    const mapTop = (elements.viewMap.clientHeight - stage.clientHeight) / 2;
    const fragment = document.createDocumentFragment();
    graphics.leaders.clear();
    for (const fish of state.drift) {
      const point = graphics.pins.get(fish.id)?.markers[0]?.position;
      const pos = placedMap?.get(fish.id);
      if (!point || !pos || !pos.visible) continue;
      const left = (pos.x - mapLeft) / scale;
      const right = left + nodeWidth / scale;
      const top = (pos.y - mapTop) / scale;
      const bottom = top + (nodeHeight * 0.65) / scale;
      const x = Math.max(left, Math.min(right, point.x));
      const y = Math.max(top, Math.min(bottom, point.y));
      const line = svg('g', { class: 'leader-line', 'data-leader-id': fish.id });
      line.append(svg('path', { d: `M ${point.x} ${point.y} L ${x} ${y}` }));
      line.classList.toggle('is-active', state.mapHoveredId === fish.id);
      fragment.append(line);
      graphics.leaders.set(fish.id, line);
    }
    elements.leaderLayer.replaceChildren(fragment);
  }

  function updateMapHighlights() {
    const selectedGroup = state.activeView === 'map' && state.selectedGroup !== 'ALL' ? state.selectedGroup : null;
    const groupFish = state.speciesByGroup.get(selectedGroup) || [];
    const groupRivers = new Set(groupFish.flatMap(fish => fish.origin.riverIds));
    const trayFish = state.speciesById.get(state.trayHoveredId);
    const activeFish = state.speciesById.get(state.activeSpecimenId)
      || state.hoveredPin?.fish || trayFish || state.speciesById.get(state.mapHoveredId);
    const focusRiver = state.hoveredPin?.point.riverId;
    const litRivers = focusRiver ? new Set([focusRiver]) : activeFish ? new Set(activeFish.origin.riverIds) : groupRivers;
    for (const card of elements.genusTrayContent.querySelectorAll('.tray-mini-card')) {
      card.classList.toggle('is-highlighted', card.dataset.trayId === trayFish?.id);
    }
    for (const [id, card] of graphics.cards) {
      card.classList.toggle('is-active', id === activeFish?.id);
      card.classList.toggle('is-dimmed', !!activeFish && id !== activeFish.id);
    }
    for (const [id, line] of graphics.leaders) line.classList.toggle('is-active', id === activeFish?.id);
    for (const [id, { pin }] of graphics.pins) {
      const fish = state.speciesById.get(id);
      const withinGroup = fish.groupId === selectedGroup;
      pin.style.display = !selectedGroup || withinGroup ? '' : 'none';
      pin.classList.toggle('is-drift-pin', graphics.cards.has(id) && !graphics.cards.get(id).hidden);
      pin.classList.toggle('is-active', activeFish ? id === activeFish.id : withinGroup);
      pin.classList.toggle('is-dimmed', !!activeFish && id !== activeFish.id);
    }
    for (const [id, river] of graphics.rivers) {
      river.classList.toggle('is-active', litRivers.has(id));
      river.classList.toggle('is-muted', !!trayFish && groupRivers.has(id) && !litRivers.has(id));
    }
    for (const [id, label] of graphics.riverLabels) {
      const lit = litRivers.has(id) && (!!activeFish || label.classList.contains('is-core'));
      label.classList.toggle('is-active', lit);
      label.classList.toggle('is-dimmed', !!activeFish && !litRivers.has(id));
    }
  }

  function trayPageSize() {
    return innerWidth >= 1040 ? 6 : innerWidth >= 600 ? 3 : 2;
  }
  function renderTray(e, s, u, c) {
    let p = s.findIndex(m => m.id === c);
    state.trayPageSize = u, state.trayPage = p < 0 ? 0 : Math.floor(p / u), elements.genusTray.style.setProperty("--display-count", Math.min(u, s.length)), elements.genusTrayContent.innerHTML = `
      <div class="tray-info">
        <h2 class="tray-genus-en" id="trayGenusTitle">${escapeHtml(e.nameEn)}</h2>
        <p class="tray-genus-zh">${escapeHtml(e.nameZh)}</p>
        <p class="tray-desc">${escapeHtml(e.description || "")}</p>
        <ul class="tray-tags">${(e.tags || []).map(m => `<li class="tray-tag">${escapeHtml(m)}</li>`).join("")}</ul>
      </div>
      <div class="tray-exhibits">
        <div class="tray-cards-strip"></div>
        <nav class="tray-pager" aria-label="标本分页" ${s.length <= u ? "hidden" : ""}>
          <button type="button" data-tray-page="-1" aria-label="上一页标本">‹</button>
          <span aria-live="polite"></span>
          <button type="button" data-tray-page="1" aria-label="下一页标本">›</button>
        </nav>
      </div>`, elements.genusTrayContent.querySelectorAll("[data-tray-page]").forEach(m => {
      m.addEventListener("click", () => {
        let l = Number(m.dataset.trayPage);
        state.trayPage += l, renderTrayPage(s, l), updateMapHighlights();
      });
    }), renderTrayPage(s, 0);
  }
  function openTray(groupId, preferredFish) {
    const group = state.groupsById.get(groupId);
    if (!group) return;
    const fish = state.speciesByGroup.get(groupId) || [];
    clearTimeout(traySwapTimer);
    clearTimeout(trayHoverTimer);
    const revision = ++trayRevision;
    const pageSize = trayPageSize();
    function render() {
      if (fish.length) renderTray(group, fish, pageSize, preferredFish);
      else {
        state.trayPageSize = pageSize;
        elements.genusTray.style.setProperty('--display-count', '2');
        elements.genusTrayContent.innerHTML = `
          <div class="tray-info">
            <h2 class="tray-genus-en" id="trayGenusTitle">${escapeHtml(group.nameEn)}</h2>
            <p class="tray-genus-zh">${escapeHtml(group.nameZh)}</p>
            <p class="tray-desc" lang="la">${group.memberGenera.map(escapeHtml).join(' · ')}</p>
          </div>
          <p class="tray-empty">标本待收录</p>`;
      }
      updateMapHighlights();
      if (preferredFish) elements.genusTrayContent.querySelector(`[data-tray-id="${CSS.escape(preferredFish)}"]`)?.focus({ preventScroll: true });
    }
    if (elements.body.classList.contains('has-tray') && !reducedMotion()) {
      elements.genusTrayContent.classList.add('is-swapping');
      traySwapTimer = setTimeout(() => {
        if (revision !== trayRevision) return;
        render();
        requestAnimationFrame(() => {
          if (revision === trayRevision) elements.genusTrayContent.classList.remove('is-swapping');
        });
      }, 115);
    } else {
      render();
      elements.genusTrayContent.classList.remove('is-swapping');
      elements.body.classList.add('has-tray');
      elements.genusTray.inert = false;
      elements.genusTray.setAttribute('aria-hidden', 'false');
      if (preferredFish) elements.genusTrayContent.querySelector(`[data-tray-id="${CSS.escape(preferredFish)}"]`)?.focus({ preventScroll: true });
    }
  }

  function renderTrayPage(e, s = 0) {
    clearTimeout(trayHoverTimer), state.trayHoveredId = null;
    let {
        trayPage: u,
        trayPageSize: c
      } = state,
      p = u * c,
      m = elements.genusTrayContent.querySelector(".tray-cards-strip"),
      l = e.slice(p, p + c);
    m.replaceChildren(...l.map((B, A) => createTrayCard(B, A, s)));
    let v = elements.genusTrayContent.querySelector(".tray-pager"),
      d = Math.ceil(e.length / c),
      L = v.querySelector('[data-tray-page="-1"]'),
      k = v.querySelector('[data-tray-page="1"]'),
      q = document.activeElement;
    L.disabled = u === 0, k.disabled = u === d - 1, q === k && k.disabled && L.focus(), q === L && L.disabled && k.focus(), v.querySelector("span").textContent = `${u + 1} / ${d}`;
  }
  function createTrayCard(e, s = 0, u = 0) {
    let c = document.createElement("button");
    c.type = "button", c.className = "tray-mini-card is-entering", c.dataset.trayId = e.id, c.style.setProperty("--card-delay", `${s * 28}ms`), u && c.style.setProperty("--slide-x", `${u * 14}px`), c.innerHTML = `
      <span class="tray-mini-media"></span>
      <span class="tray-caption">
        <span class="tray-mini-head"><span class="tray-mini-code">${escapeHtml(e.displayCode)}</span><span class="tray-mini-zh">${escapeHtml(e.nameZh)}</span></span>
        <span class="tray-mini-latin">${escapeHtml(e.scientificName)}</span>
        <span class="tray-origin">${originLabel(e) || "产地未记录"}</span>
      </span>`;
    let p = createFishImage(e, "tray-image");
    c.querySelector(".tray-mini-media").append(p);
    function m(l, v = 90) {
      clearTimeout(trayHoverTimer);
      let d = () => {
        !c.isConnected || elements.genusTray.inert || state.trayHoveredId !== l && (state.trayHoveredId = l, updateMapHighlights());
      };
      v ? trayHoverTimer = setTimeout(d, v) : d();
    }
    return c.addEventListener("pointerenter", () => {
      preloadDetailArt(e), startHoverSwim(p, e), m(e.id);
    }), c.addEventListener("pointerleave", () => {
      leaveHoverSwim(p), m(c.matches(":focus-visible") ? e.id : null);
    }), c.addEventListener("focus", () => {
      restoringFocus || !c.matches(":focus-visible") || (preloadDetailArt(e), startHoverSwim(p, e), m(e.id, 0));
    }), c.addEventListener("blur", () => {
      leaveHoverSwim(p), m(c.matches(":hover") ? e.id : null);
    }), c.addEventListener("click", () => openSpecimen(e.id, p)), c;
  }
  function closeTray() {
    clearTimeout(trayHoverTimer), clearTimeout(traySwapTimer), stopHoverSwim(), trayRevision += 1, elements.genusTrayContent.classList.remove("is-swapping"), state.trayHoveredId = null, elements.body.classList.remove("has-tray"), elements.genusTray.inert = !0, elements.genusTray.setAttribute("aria-hidden", "true");
  }
  function renderIndex() {
    const artwork = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        artwork.unobserve(target);
        target.append(createFishImage(state.speciesById.get(target.closest('.arch-fish').dataset.archId)));
      }
    }, { root: elements.archScroll, rootMargin: '480px 0px' });

    const field = document.createElement('div');
    field.className = 'arch-field';
    for (const group of state.data.groups) {
      field.append(createIndexGroup(group, artwork));
    }
    elements.archStage.append(field);
  }

  function createIndexGroup(group, artwork) {
    const exhibit = document.createElement('section');
    exhibit.className = 'arch-group';
    exhibit.dataset.archGroup = group.id;
    exhibit.dataset.archTier = group.tier;
    exhibit.setAttribute('aria-labelledby', `arch-name-${group.id}`);
    const title = document.createElement('h3');
    title.id = `arch-name-${group.id}`;
    title.className = 'arch-watermark';
    title.dataset.wmGenus = group.id;
    title.dataset.wmTier = group.tier;
    title.innerHTML = `<span class="arch-watermark-latin">${escapeHtml(group.nameEn)}</span>
      <span class="arch-watermark-zh">${escapeHtml(group.nameZh)}</span>`;
    const specimens = document.createElement('div');
    specimens.className = 'arch-specimens';
    const fishList = state.speciesByGroup.get(group.id) || [];
    specimens.append(...fishList.map(fish => createIndexFish(fish, artwork)));
    exhibit.append(title, specimens);
    return exhibit;
  }

  function createIndexFish(fish, artwork) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'arch-fish';
    card.dataset.archId = fish.id;
    card.dataset.archGroupId = fish.groupId;
    const maxSize = Math.max(...(fish.sizeCm?.match(/\d+(?:\.\d+)?/g) || []).map(Number));
    card.style.setProperty('--fish-scale', maxSize >= 30 ? 1.08 : maxSize > 0 && maxSize <= 10 ? .86 : 1);
    card.setAttribute('aria-label', `${fish.displayCode} ${fish.nameZh} · ${fish.scientificName}`);
    card.innerHTML = `
      <span class="arch-fish-media"><span class="arch-fish-halo" aria-hidden="true"></span></span>
      <span class="arch-fish-meta">
        <span class="arch-fish-label"><span class="arch-fish-code">${escapeHtml(fish.displayCode)}</span>${escapeHtml(fish.nameZh)}</span>
        <span class="arch-fish-latin" lang="la">${escapeHtml(fish.scientificName)}</span>
      </span>`;
    const media = card.querySelector('.arch-fish-media');
    artwork.observe(media);

    const image = () => media.querySelector('.arch-fish-img');
    function enter(source) {
      preloadDetailArt(fish);
      startHoverSwim(image(), fish);
      state.archHoveredId = fish.id;
      state.activeIndexGroup = fish.groupId;
      state.indexFocusSource = source;
      updateIndexResonance();
      updateStarNavigation();
    }
    function leave() {
      if (state.archHoveredId !== fish.id) return;
      leaveHoverSwim(image());
      if (state.indexFocusSource === 'keyboard') clearIndexFocus();
      else {
        state.archHoveredId = null;
        updateIndexResonance();
      }
    }
    card.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch') enter('pointer');
    });
    card.addEventListener('pointerleave', () => {
      if (state.indexFocusSource === 'pointer') leave();
    });
    card.addEventListener('focus', () => {
      if (!restoringFocus && card.matches(':focus-visible')) enter('keyboard');
    });
    card.addEventListener('blur', () => {
      if (state.indexFocusSource === 'keyboard' || !card.matches(':hover')) leave();
    });
    card.addEventListener('click', () => openSpecimen(fish.id, image()));
    return card;
  }

  function clearIndexFocus() {
    state.archHoveredId = null;
    state.activeIndexGroup = null;
    state.indexFocusSource = null;
    updateIndexResonance();
    updateStarNavigation();
  }

  function updateIndexResonance() {
    const hovered = state.speciesById.get(state.archHoveredId);
    const resonantGroup = hovered?.groupId || state.activeIndexGroup;
    for (const watermark of elements.archStage.querySelectorAll('.arch-watermark')) {
      const sameGroup = watermark.dataset.wmGenus === resonantGroup;
      watermark.classList.toggle('is-resonant', sameGroup);
      watermark.classList.toggle('is-dimmed', !!resonantGroup && !sameGroup);
    }
    for (const card of elements.archStage.querySelectorAll('.arch-fish')) {
      const sameGroup = card.dataset.archGroupId === resonantGroup;
      card.classList.toggle('is-target', sameGroup && card.dataset.archId === hovered?.id);
      card.classList.toggle('is-peer', sameGroup);
      card.classList.toggle('is-dimmed', !!resonantGroup && !sameGroup);
    }
  }

  function layoutStarMap() {
    if (state.activeView !== 'index') return;
    const field = elements.archStage.querySelector('.arch-field');
    const width = field.clientWidth;
    if (!width || width === indexLayoutWidth) return;
    indexLayoutWidth = width;
    layoutIndex(field);
    indexSamples = [...elements.archStage.querySelectorAll('.arch-fish, .arch-watermark')].map(node => {
      const field = node.offsetParent;
      const left = node.offsetLeft;
      const top = (field ? field.offsetTop : 0) + node.offsetTop;
      return { id: node.dataset.archGroupId || node.dataset.wmGenus,
        left, top, right: left + node.offsetWidth, bottom: top + node.offsetHeight };
    });
    elements.starReadoutBtn.disabled = !usesGroupPicker();
    if (elements.starReadoutBtn.disabled) closeStarMenu();
    trackIndexScroll();
    updateStarNavigation();
  }

  function switchView(view, restoreSelection = true) {
    if (state.activeView === view) return;
    stopHoverSwim();
    clearMapHover();
    state.archHoveredId = null;
    state.activeView = view;
    elements.body.dataset.view = view;
    if (view === 'index' && !location.hash) history.replaceState(null, '', '#index');
    else if (view === 'map' && location.hash === '#index') history.replaceState(null, '', location.pathname + location.search);
    const showingIndex = view === 'index';
    elements.openIndexBtn.innerHTML = showingIndex
      ? 'MAP<span class="star-view-label"> / 流域</span>'
      : 'INDEX<span class="star-view-label"> / 星图</span>';
    elements.starReadoutBtn.disabled = !usesGroupPicker();
    elements.openIndexBtn.setAttribute('aria-controls', showingIndex ? 'viewMap' : 'viewIndex');
    elements.viewMap.inert = showingIndex;
    elements.viewMap.setAttribute('aria-hidden', String(showingIndex));
    elements.viewIndex.inert = !showingIndex;
    elements.viewIndex.setAttribute('aria-hidden', String(!showingIndex));
    if (showingIndex) {
      closeTray();
      basinCamera.focus('ALL');
      if (!elements.archStage.childElementCount) {
        renderIndex();
        layoutStarMap();
        if (document.fonts?.status === 'loading') {
          document.fonts.ready.then(() => {
            indexLayoutWidth = 0;
            layoutStarMap();
          });
        }
      } else {
        layoutStarMap();
        trackIndexScroll();
        updateStarNavigation();
      }
      updateIndexResonance();
    } else {
      state.indexJumpTier = null;
      if (state.indexFocusSource !== 'scrubber') {
        state.activeIndexGroup = null;
        state.indexFocusSource = null;
      }
      closeStarMenu();
      paintTierPills(state.selectedTier);
      syncDriftViewport();
      if (restoreSelection) {
        selectGroup(state.selectedGroup);
        positionMapExhibits();
      }
    }
    updateDriftControls();
  }

  function measureDetailFish() {
    elements.modalCard.classList.add("is-measuring"), elements.modalCard.offsetWidth;
    let e = elements.modalFishImg.getBoundingClientRect();
    return elements.modalCard.classList.remove("is-measuring"), elements.modalCard.offsetWidth, e;
  }
  function openSpecimen(id, source = null) {
    const fish = state.speciesById.get(id);
    if (!fish || state.activeSpecimenId === id) return;
    const switching = !!state.activeSpecimenId;
    const sourceRect = switching ? null : liveSourceRect(source);
    const flight = sourceRect && sourceRect.width > 12 && !reducedMotion();
    clearTimeout(modalSwapTimer);
    cancelFishFlight();
    stopHoverSwim();
    clearMapHover();
    state.trayHoveredId = null;
    state.archHoveredId = null;
    state.activeSpecimenId = id;
    if (state.activeView === 'index') {
      if (state.indexFocusSource === 'keyboard') clearIndexFocus();
      else updateIndexResonance();
    }

    function renderDetail() {
      elements.modalFishImg.classList.remove('is-flight-hidden');
      const swim = renderSpecimen(fish);
      elements.modalScroll.scrollTop = 0;
      return swim;
    }

    if (switching) {
      const focusWithinPeers = elements.modalPeersBlock.contains(document.activeElement);
      if (reducedMotion()) {
        renderDetail();
        updateModalOverflow();
      } else {
        elements.modalGrid.classList.add('is-switching');
        modalSwapTimer = setTimeout(() => {
          renderDetail();
          updateModalOverflow();
          elements.modalGrid.classList.remove('is-switching');
        }, 200);
      }
      if (focusWithinPeers) {
        elements.modalCloseBtn.focus({ preventScroll: true });
      }
    } else {
      state.originFocus = document.activeElement;
      state.modalBackground = [...elements.modalBackdrop.parentElement.children].filter(node =>
        !node.inert && node !== elements.modalBackdrop && node.id !== 'bookReader');
      for (const node of state.modalBackground) node.inert = true;
      elements.modalGrid.classList.remove('is-switching');
      const swim = renderDetail();
      elements.body.classList.add('has-modal');
      elements.modalBackdrop.inert = false;
      elements.modalBackdrop.classList.add('is-open');
      elements.modalBackdrop.setAttribute('aria-hidden', 'false');
      if (flight) {
        elements.modalFishImg.classList.add('is-flight-hidden');
        flyFishToDetail({
          sourceRect,
          targetBoxRect: measureDetailFish(),
          specimen: fish,
          onArrived: () => {
            if (state.activeSpecimenId !== id) return;
            swim?.resetWavePhase();
            elements.modalFishImg.classList.remove('is-flight-hidden');
          },
        });
      }
      elements.modalCloseBtn.focus({ preventScroll: true });
      updateModalOverflow();
    }
    updateMapHighlights();
    if (state.activeView === 'index') updateIndexResonance();
  }

  let restoringFocus = false;
  function restoreFocus(target) {
    if (!target?.isConnected) return;
    if (target === document.activeElement && target.matches(':focus-visible')) target.blur();
    target.focus({ preventScroll: true, focusVisible: false });
    if (target === document.activeElement && (target.matches(':focus-visible') ||
      (target instanceof SVGElement && getComputedStyle(target).outlineStyle !== 'none'))) target.blur();
  }

  function closeSpecimen() {
    if (!state.activeSpecimenId) return;
    clearTimeout(modalSwapTimer);
    cancelFishFlight();
    stopHoverSwim();
    stopDetailSwim();
    elements.modalFishImg.classList.remove('is-flight-hidden');
    elements.modalGrid.classList.remove('is-switching');
    state.activeSpecimenId = null;
    elements.body.classList.remove('has-modal');
    elements.modalBackdrop.classList.remove('is-open');
    elements.modalBackdrop.inert = true;
    elements.modalBackdrop.setAttribute('aria-hidden', 'true');
    for (const node of state.modalBackground) node.inert = false;
    state.modalBackground = [];
    restoringFocus = true;
    restoreFocus(state.originFocus);
    restoringFocus = false;
    if (state.activeView === 'map') updateMapHighlights();
  }

  function renderCare(e, s) {
    let u = ([l, v], d = 0) => l === v ? l.toFixed(d) : `${l.toFixed(d)}–${v.toFixed(d)}`,
      c = (l, v, d = "", L = 0, k = "") => `<div class="m-gauge"><span class="m-gauge-label">${l}</span>
        <strong class="m-gauge-val">${v ? `${escapeHtml(k)}${u(v, L)}${d ? ` <small>${d}</small>` : ""}` : "—"}</strong></div>`,
      {
        carnivore: p,
        herbivore: m
      } = e.dietRatio || {};
    elements.modalCareBlock.innerHTML = `
      <div class="modal-care-heading">
        <h3 class="modal-block-title">饲养参数</h3>
        ${e.inherited.length ? '<span class="modal-care-reference">属级参考范围 · 细分数据完善中</span>' : ""}
      </div>
      <div class="modal-care-facts">
        ${c(s ? "成体全长" : "成体体长", e.adultSize, "cm", 0, s)}
        ${c("建议缸长", e.minTankLength, e.minTankPlus ? "cm+" : "cm")}
        ${c("温度", e.tempRange, "\xB0C")}
        ${c("pH 值", e.phRange, "", 1)}
      </div>
      <div class="modal-care-scales">
        <div class="m-gauge"><span class="m-gauge-label">水流强度</span>
          <span class="m-gauge-detail">${e.flowLevel ? `${e.flowLevel}/4 · ${escapeHtml(e.flowDescription)}` : "—"}</span>
          <span class="m-flow-segments" aria-hidden="true">
            ${Array.from({
      length: 4
    }, (l, v) => `<i class="${v < e.flowLevel ? "is-on" : ""}" style="--seg-delay:${v * 45}ms"></i>`).join("")}
          </span>
        </div>
        <div class="m-gauge"><span class="m-gauge-label">食性构成${e.inherited.includes("dietRatio") ? " · 配饵示意" : ""}</span>
          <span class="m-gauge-detail">${p == null ? "—" : `蛋白 ${p}% / 素食 ${m}%`}</span>
          <span class="m-track" aria-hidden="true"><i style="--bar-pct:${p ?? 0}%"></i></span>
        </div>
      </div>`;
  }
  function renderOriginInset(e) {
    let s = Array.from(elements.riversLayer.querySelectorAll('.river-system > path[visibility="hidden"]')),
      u = F => e.origin.riverIds.includes(F.parentNode.dataset.riverId),
      c = s.filter(u);
    if (!c.length) return "";
    let p = c.map(F => F.getBBox()),
      m = Math.min(...p.map(F => F.x)),
      l = Math.min(...p.map(F => F.y)),
      v = Math.max(...p.map(F => F.x + F.width)),
      d = Math.max(...p.map(F => F.y + F.height)),
      L = Math.max((v - m) / 142, (d - l) / 86, .32),
      k = 180 * L,
      q = 110 * L,
      B = (m + v - k) / 2,
      A = (l + d - q) / 2,
      C = MAP_WIDTH / 50,
      Z = [];
    for (let F = Math.ceil(B / C) * C; F < B + k; F += C) for (let W = Math.ceil(A / C) * C; W < A + q; W += C) {
      let V = L * 1.6;
      Z.push(`M${F - V} ${W}h${V * 2}M${F} ${W - V}v${V * 2}`);
    }
    let D = F => `<path d="${F.getAttribute("d")}" vector-effect="non-scaling-stroke"/>`;
    return `${e.map.pin ? '<button type="button" class="origin-vector-box" data-show-origin aria-label="在流域地图显示此标本">' : '<div class="origin-vector-box">'}
      <svg viewBox="${B} ${A} ${k} ${q}" role="img" aria-label="标本分布河段与周边水系">
        <path class="origin-grid" d="${Z.join("")}" vector-effect="non-scaling-stroke"/>
        <g class="origin-nearby">${s.filter(F => !u(F)).map(D).join("")}</g>
        <g class="origin-selected">${c.map(D).join("")}</g>
        <g class="origin-points">${e.map.points.map(({
      x: F,
      y: W
    }) => `<circle cx="${F}" cy="${W}" r="${3.6 * L}" vector-effect="non-scaling-stroke"/>`).join("")}</g>
      </svg>${e.map.pin ? "</button>" : "</div>"}`;
  }
  function renderSpecimen(e) {
    let s = mountDetailSwim(elements.modalFishImg, e);
    renderCare(e.care, e.adultSizeQualifier), elements.modalTaxoHead.innerHTML = `
      <h2 class="modal-title-zh" id="modalTitle">${e.displayCode ? `<span class="modal-lcode">${escapeHtml(e.displayCode)}</span> ` : ""}${escapeHtml(e.nameZh)}</h2>
      <div class="modal-subtitle"><span class="modal-latin-line" lang="la">${escapeHtml(e.scientificName)}</span></div>
      ${e.alternateCodes?.length ? `<p class="specimen-identification-note">并用编号 ${escapeHtml(e.alternateCodes.join("／"))}</p>` : ""}
      ${e.taxonomyNote ? `<p class="specimen-identification-note">${escapeHtml(e.taxonomyNote)}</p>` : ""}
    `, elements.modalOriginStrip.innerHTML = `
      ${renderOriginInset(e)}
      <div>
        <div class="origin-text-title">${originLabel(e) || "产地待核实"}</div>
        <div class="origin-text-sub">${escapeHtml(e.origin.location)}</div>
      </div>
    `, elements.modalOriginStrip.querySelector("[data-show-origin]")?.addEventListener("click", () => {
      closeSpecimen();
      switchView("map", false);
      selectGroup(e.groupId, e.id);
    });
    let {
      careNotes: u,
      substrateAndDecor: c
    } = e.care;
    elements.modalNotesBlock.innerHTML = `
      <h3 class="modal-block-title">策展人饲养笔记</h3>
      ${state.activeView === 'index' && e.diet ? `<p class="modal-diet">${escapeHtml(e.diet)}</p>` : ''}
      <ul class="modal-notes-list">${u.map(l => `<li>${escapeHtml(l)}</li>`).join("")}</ul>
      <dl class="modal-habitat">
        <div><dt>底沙</dt><dd>${escapeHtml(c.substrate)}</dd></div>
        <div><dt>造景</dt><dd>${escapeHtml(c.hardscape)}</dd></div>
      </dl>`;
    const group = state.groupsById.get(e.groupId);
    const singleGenus = group?.kind === 'genus' && group.memberGenera.length === 1;
    const peerTitle = singleGenus ? '同属物种' : group?.kind === 'genus' ? '同组标本' : '同群标本';
    const peerGroup = group?.nameZh || '';
    let p = (state.speciesByGroup.get(e.groupId) || []).filter(l => l.id !== e.id);
    elements.modalPeersBlock.hidden = !p.length, elements.modalPeersBlock.innerHTML = `
      <h3 class="modal-block-title">${peerTitle} <span>${escapeHtml(peerGroup)}</span></h3>
      <div class="peers-grid" data-peer-count="${p.length}">${p.map(l => `
        <button type="button" class="peer-thumb" data-peer-id="${l.id}">
          <span class="peer-media"></span>
          <span class="peer-thumb-label"><b>${escapeHtml(l.displayCode)}</b> ${escapeHtml(l.nameZh)}<span class="peer-thumb-latin" lang="la">${escapeHtml(l.scientificName)}</span></span>
        </button>`).join("")}</div>`;
    for (let [l, v] of Array.from(elements.modalPeersBlock.querySelectorAll("[data-peer-id]")).entries()) {
      let d = p[l],
        L = createFishImage(d, "peer-image");
      v.querySelector(".peer-media").append(L), v.addEventListener("pointerenter", () => {
        preloadDetailArt(d), startHoverSwim(L, d);
      }), v.addEventListener("pointerleave", () => leaveHoverSwim(L)), v.addEventListener("click", () => openSpecimen(v.dataset.peerId, L));
    }
    let m = e.sources.map(l => `<span>${escapeHtml(l.name)}</span>`);
    return e.bookPage && m.unshift(`<span>《异形全记录 3》P.${String(e.bookPage).padStart(2, "0")}</span>`), elements.modalSources.hidden = !m.length && !e.care.inherited.length, elements.modalSources.innerHTML = `<h3 class="modal-block-title">参考与溯源</h3>
      <div class="detail-sources">${m.join("")}</div>
      ${e.care.inherited.length ? "<p>部分饲养参数及配饵比例为属级入门参考。</p>" : ""}`, s;
  }
  function updateModalOverflow() {
    let e = elements.modalScroll;
    e.parentElement.classList.toggle("has-more", e.scrollHeight - e.clientHeight - e.scrollTop > 3);
  }
  function isInsideGroupEnvelope(groupId, clientX, clientY, margin = 82) {
    if (!groupId || !indexSamples.length) return false;
    const stageRect = elements.archStage.getBoundingClientRect();
    const sx = clientX - stageRect.left;
    const sy = clientY - stageRect.top;
    const maxDistSq = margin * margin;
    for (const s of indexSamples) {
      if (s.id !== groupId) continue;
      const dx = Math.max(s.left - sx, sx - s.right, 0);
      const dy = Math.max(s.top - sy, sy - s.bottom, 0);
      if (dx * dx + dy * dy <= maxDistSq) return true;
    }
    return false;
  }

  function bindEvents() {
    elements.starReadoutBtn.addEventListener('click', toggleStarMenu);
    elements.archStage.addEventListener('pointermove', event => {
      if (state.activeView !== 'index' || state.activeSpecimenId || event.pointerType === 'touch') return;
      const card = event.target.closest('.arch-fish');
      if (card) {
        if (state.activeIndexGroup !== card.dataset.archGroupId || state.indexFocusSource !== 'pointer') {
          state.activeIndexGroup = card.dataset.archGroupId;
          state.indexFocusSource = 'pointer';
          updateIndexResonance();
          updateStarNavigation();
        }
        return;
      }
      if (!state.activeIndexGroup || state.indexFocusSource !== 'pointer') return;
      if (isInsideGroupEnvelope(state.activeIndexGroup, event.clientX, event.clientY)) {
        if (state.archHoveredId) {
          state.archHoveredId = null;
          updateIndexResonance();
        }
        return;
      }
      clearIndexFocus();
    });
    elements.archScroll.addEventListener('pointerleave', event => {
      if (state.activeView !== 'index' || event.pointerType === 'touch') return;
      if (state.indexFocusSource !== 'pointer') return;
      clearIndexFocus();
    });
    document.addEventListener('pointerdown', event => {
      if (!elements.starMobileIndex.contains(event.target) && !elements.starReadoutBtn.contains(event.target)) closeStarMenu();
    });
    elements.archScroll.addEventListener('scroll', () => {
      if (indexScrollFrame) return;
      indexScrollFrame = requestAnimationFrame(() => {
        indexScrollFrame = 0;
        trackIndexScroll();
      });
    }, { passive: true });
    elements.archScroll.addEventListener('scrollend', () => {
      if (state.activeView !== 'index' || !state.indexJumpTier) return;
      state.indexJumpTier = null;
      trackIndexScroll();
      updateStarNavigation();
    });
    elements.modalScroll.addEventListener('scroll', updateModalOverflow, { passive: true });
    const mapResize = new ResizeObserver(positionMapExhibits);
    mapResize.observe(elements.stage);
    mapResize.observe(elements.cardsLayer);
    mapResize.observe(document.querySelector(".hud-title"));
    const syncAfterResize = () => {
      if (state.activeSpecimenId) updateModalOverflow();
      if (state.activeView === 'index') {
        clearTimeout(indexResizeTimer);
        indexResizeTimer = setTimeout(layoutStarMap, 100);
      } else {
        syncDriftViewport();
        positionMapExhibits();
        if (!elements.genusTray.inert && state.trayPageSize !== trayPageSize()) {
          const firstId = elements.genusTrayContent.querySelector('[data-tray-id]')?.dataset.trayId;
          openTray(state.selectedGroup, firstId);
        }
      }
      elements.starReadoutBtn.disabled = !usesGroupPicker();
      if (elements.starReadoutBtn.disabled) closeStarMenu();
    };
    window.addEventListener('resize', syncAfterResize);
    window.addEventListener('orientationchange', () => setTimeout(syncAfterResize, 180));
    elements.refreshDriftBtn.addEventListener('click', refreshDrift);
    elements.openIndexBtn.addEventListener('click', () => switchView(state.activeView === 'map' ? 'index' : 'map'));
    elements.modalCloseBtn.addEventListener('click', () => closeSpecimen());
    elements.modalBackdrop.addEventListener('click', event => {
      if (event.target === elements.modalBackdrop) closeSpecimen();
    });
    window.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || document.getElementById('bookReader').open) return;
      if (state.activeSpecimenId) closeSpecimen();
      else if (!elements.starMobileIndex.hidden) closeStarMenu(true);
      else if (state.activeView === 'map' && state.selectedGroup !== 'ALL') {
        const fromTray = elements.genusTray.contains(document.activeElement);
        const activeTick = elements.starTicks.querySelector('[aria-pressed="true"]');
        selectGroup('ALL');
        if (fromTray) (usesGroupPicker() ? elements.starReadoutBtn : activeTick)?.focus({ preventScroll: true });
      }
    });
  }

  async function initPufferfishPortal() {
    const imgEl = document.getElementById('portalFishImg');
    if (!imgEl) return;

    const FALLBACK_IMAGES = [
      '../pufferfish-atlas/assets/fish/puf-0001.png',
      '../pufferfish-atlas/assets/fish/puf-0002.png',
      '../pufferfish-atlas/assets/fish/puf-0003.png',
      '../pufferfish-atlas/assets/fish/puf-0013.png',
      '../pufferfish-atlas/assets/fish/puf-0015.png',
      '../pufferfish-atlas/assets/fish/puf-0017.png',
    ];

    let pool = [];
    try {
      const res = await fetch('../pufferfish-atlas/data/pufferfish.json');
      if (res.ok) {
        const data = await res.json();
        const speciesList = Array.isArray(data) ? data : (data.species || []);
        pool = speciesList
          .map(sp => sp && sp.image)
          .filter(Boolean)
          .map(src => (src.startsWith('../') || src.startsWith('/') ? src : `../pufferfish-atlas/${src}`));
      }
    } catch (_) {
      // Fall back to curated list if offline/unavailable
    }
    if (pool.length === 0) pool = FALLBACK_IMAGES;

    const HOLD_MS = 5500;
    const FADE_MS = 1800;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const pickNext = exclude => {
      if (pool.length <= 1) return pool[0];
      const candidates = pool.filter(u => u !== exclude);
      return candidates[Math.floor(Math.random() * candidates.length)];
    };

    const preload = url => new Promise(resolve => {
      const probe = new Image();
      probe.onload = () => resolve(true);
      probe.onerror = () => resolve(false);
      probe.src = url;
    });

    let currentUrl = pickNext(null);
    await preload(currentUrl);
    imgEl.src = currentUrl;
    imgEl.classList.add('is-visible');

    if (reducedMotion || pool.length <= 1) return;

    const scheduleNext = () => {
      window.setTimeout(async () => {
        const nextUrl = pickNext(currentUrl);
        const ready = await preload(nextUrl);
        if (!ready) {
          scheduleNext();
          return;
        }
        imgEl.classList.remove('is-visible');
        window.setTimeout(() => {
          currentUrl = nextUrl;
          imgEl.src = currentUrl;
          requestAnimationFrame(() => {
            imgEl.classList.add('is-visible');
            scheduleNext();
          });
        }, FADE_MS);
      }, HOLD_MS);
    };

    scheduleNext();
  }

  initPufferfishPortal().catch(err => console.warn('Pufferfish portal init skipped:', err));

  initialize().catch(e => {
    console.error(e);
    let s = document.createElement("p");
    s.className = "load-error", s.setAttribute("role", "alert"), s.textContent = "图鉴数据加载失败。刷新页面可重新加载。", document.body.appendChild(s);
  });
})();

import {
  MAP_FRAME, CORE_RIVERS, RIVER_LABELS, FEATURED_REACHES, project, riverCurve,
  createBasinCamera, resolveSpecimenCare, displayScientificName, scheduleDetailArtPreload, cancelDetailArtPreload,
  createFishImage, startHoverSwim, leaveHoverSwim, stopHoverSwim, liveSourceRect,
  cancelFishFlight, flyFishToDetail, mountDetailSwim, stopDetailSwim, layoutIndex, createBookReader, reducedMotion,
} from './atlas-runtime.js?v=20261212-p3';
import { selectDrift, spaceMapPins, layoutMapExhibits } from './drift.js?v=20261212-p3';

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
      selectedTier: null,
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
      trayMaxPageSize: 0,
      archHoveredId: null,
      activeIndexGroup: null, // Explicit selection from the group picker.
      indexPreviewGroup: null,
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
      modalArchive: document.querySelector(".modal-archive"),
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
      const label = displayScientificName(fish);
      fish.fullScientificName = fish.scientificName && fish.scientificName !== fish.genus ? fish.scientificName : label;
      fish.scientificName = label;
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
    const initialSpeciesId = location.hash.startsWith('#species=') ? decodeURIComponent(location.hash.slice(9)) : null;
    if (!startOnIndex) mountDrift();
    bindEvents();
    elements.viewIndex.inert = true;
    createBookReader({
      openSpecimen,
      specimens: catalog.species,
      restoreFocusAfterEscape: restoreFocus,
      booksUrl: `data/books.json${version}`,
    });
    initReaderSearch();
    requestAnimationFrame(() => elements.body.classList.add('is-ready'));
    if (startOnIndex) switchView('index');
    if (initialSpeciesId && state.speciesById.has(initialSpeciesId)) {
      requestAnimationFrame(() => openSpecimen(initialSpeciesId, { focusWithinPeers: true }));
    }
    window.addEventListener('hashchange', () => {
      if (location.hash.startsWith('#species=')) {
        const sid = decodeURIComponent(location.hash.slice(9));
        if (state.speciesById.has(sid) && state.activeSpecimenId !== sid) openSpecimen(sid, { focusWithinPeers: true });
        return;
      }
      if (state.activeSpecimenId) closeSpecimen();
      switchView(location.hash === '#index' ? 'index' : 'map');
    });
    document.fonts?.ready.then(scheduleMapLayout);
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
        const nextTier = state.selectedTier === tier.id ? null : tier.id;
        setTier(nextTier);
        if (state.activeView === 'index') {
          navigateIndex(null, nextTier);
          return;
        }
        selectGroup('ALL');
        if (nextTier != null) {
          const cluster = elements.starTicks?.querySelector(`.star-tick-tier[data-star-tier="${nextTier}"]`);
          if (cluster) {
            cluster.classList.remove('is-guided');
            void cluster.offsetWidth;
            cluster.classList.add('is-guided');
            clearTimeout(cluster._guideTimer);
            cluster._guideTimer = setTimeout(() => cluster.classList.remove('is-guided'), 1100);
          }
        }
      });
      elements.tierPillList.append(button);
    }
  }

  function setTier(tier) {
    state.selectedTier = tier;
    state.selectedGroup = 'ALL';
    if (tier == null) delete elements.body.dataset.tier;
    else elements.body.dataset.tier = tier;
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
        const previewReadout = () => {
          if (elements.starReadoutText) elements.starReadoutText.textContent = tick.dataset.readout;
        };
        const restoreReadout = () => updateStarNavigation();
        tick.addEventListener('pointerenter', previewReadout);
        tick.addEventListener('focus', previewReadout);
        tick.addEventListener('pointerleave', restoreReadout);
        tick.addEventListener('blur', restoreReadout);
        cluster.append(tick);
      }
      elements.starTicks.append(cluster);
    }
  }

  function currentIndexGroup() {
    return state.groupsById.get(state.indexPreviewGroup || state.activeIndexGroup)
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
    paintTierPills(state.selectedTier || (state.activeIndexGroup ? current.tier : null));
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
    state.indexPreviewGroup = null;
    state.indexFocusSource = null;
    stopHoverSwim();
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
    if (location.hash !== `#species=${encodeURIComponent(id)}`) {
      history.replaceState(null, '', `#species=${encodeURIComponent(id)}`);
    }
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
    if (location.hash !== `#species=${encodeURIComponent(id)}`) {
      history.replaceState(null, '', `#species=${encodeURIComponent(id)}`);
    }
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
      scheduleDetailArtPreload(fish);
      startHoverSwim(image(), fish);
      state.mapHoveredId = fish.id;
      updateMapHighlights();
    }
    function leave() {
      cancelDetailArtPreload();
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
    const mobile = usesGroupPicker();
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
    if (!state.driftChanging && state.driftMobile !== usesGroupPicker()) {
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
    cancelDetailArtPreload();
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
      await new Promise(resolve => setTimeout(resolve, 380 + (state.drift.length - 1) * 20));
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

  let mapLayoutFrame = 0;
  function scheduleMapLayout() {
    if (mapLayoutFrame || state.activeView !== 'map') return;
    mapLayoutFrame = requestAnimationFrame(() => {
      mapLayoutFrame = 0;
      positionMapExhibits();
    });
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
      const short = phoneLandscapeViewport.matches;
      const small = compactViewport.matches && viewH <= 750;
      const nodeWidth = short ? 120 : compactViewport.matches
        ? Math.min(152, Math.floor(viewW * (small ? .32 : .41)))
        : viewW < 1024 ? 138 : 164;
      // Measure wrapped names before reserving space. Media has a fixed height.
      for (const node of graphics.cards.values()) {
        node.hidden = false;
        node.style.width = nodeWidth + 'px';
      }
      const nodeHeight = Math.max(short || small ? 78 : 112, ...[...graphics.cards.values()].map(node => node.offsetHeight));
      let contentInsets;
      if (phoneLandscapeViewport.matches) {
        const cardLayerStyle = getComputedStyle(elements.cardsLayer);
        contentInsets = {
          left: parseFloat(cardLayerStyle.paddingLeft) || 0,
          right: parseFloat(cardLayerStyle.paddingRight) || 0,
          top: parseFloat(cardLayerStyle.paddingTop) || 0,
          bottom: parseFloat(cardLayerStyle.paddingBottom) || 0,
        };
      }
      const safeZones = [
        document.querySelector('.hud-title'),
        document.getElementById('openBooksBtn'),
        elements.genusBar,
        document.querySelector('.portal-switch-group'),
      ].filter(Boolean).map(el => el.getBoundingClientRect());
      // Use resting coordinates even while the camera is returning from a group.
      for (const label of elements.riverLabelsLayer.closest('svg')?.querySelectorAll('.river-label.is-core, .ocean-label') ?? elements.riverLabelsLayer.querySelectorAll('.river-label.is-core')) {
        const r = label.getBBox();
        safeZones.push({ left: mapLeft + r.x * scale, top: mapTop + r.y * scale,
          right: mapLeft + (r.x + r.width) * scale, bottom: mapTop + (r.y + r.height) * scale });
      }
      const items = state.drift.map(fish => {
        const pt = graphics.pins.get(fish.id)?.markers[0]?.position
          || (fish.map?.pin ? { x: fish.map.pin[0], y: fish.map.pin[1] } : { x: MAP_WIDTH / 2, y: MAP_HEIGHT / 2 });
        return { id: fish.id, anchorX: mapLeft + pt.x * scale, anchorY: mapTop + pt.y * scale };
      });
      const placed = layoutMapExhibits(items, { viewportWidth: viewW, viewportHeight: viewH, safeZones, nodeWidth, nodeHeight, contentInsets });
      const placedMap = new Map(placed.map(p => [p.id, p]));
      const featured = state.drift.filter(fish => placedMap.get(fish.id)?.visible)
        .sort((a, b) => (b.care.adultSize?.[1] || 0) - (a.care.adultSize?.[1] || 0))
        .slice(0, usesGroupPicker() ? 1 : 2);
      for (const fish of state.drift) {
        const node = graphics.cards.get(fish.id);
        const pos = placedMap.get(fish.id);
        if (node && pos) {
          node.hidden = !pos.visible;
          node.style.left = `${pos.x.toFixed(1)}px`;
          node.style.top = `${pos.y.toFixed(1)}px`;
          node.classList.toggle("is-featured", featured.includes(fish));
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
    const tierFilter = state.activeView === 'map' && !selectedGroup ? state.selectedTier : null;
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
      const fish = state.speciesById.get(id);
      const inTier = tierFilter == null || state.groupsById.get(fish.groupId)?.tier === tierFilter;
      card.classList.toggle('is-active', id === activeFish?.id);
      card.classList.toggle('is-dimmed', (!!activeFish && id !== activeFish.id) || (!activeFish && !inTier));
    }
    for (const [id, line] of graphics.leaders) line.classList.toggle('is-active', id === activeFish?.id);
    for (const [id, { pin }] of graphics.pins) {
      const fish = state.speciesById.get(id);
      const withinGroup = fish.groupId === selectedGroup;
      const inTier = tierFilter == null || state.groupsById.get(fish.groupId)?.tier === tierFilter;
      pin.style.display = !selectedGroup || withinGroup ? '' : 'none';
      pin.classList.toggle('is-drift-pin', graphics.cards.has(id) && !graphics.cards.get(id).hidden);
      pin.classList.toggle('is-active', activeFish ? id === activeFish.id : withinGroup);
      pin.classList.toggle('is-dimmed', (!!activeFish && id !== activeFish.id) || (!activeFish && !selectedGroup && !inTier));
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
    if (phoneLandscapeViewport.matches) return 2;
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
  function balancedPageSize(total, maxPerPage) {
    if (!total || total <= maxPerPage) return maxPerPage;
    return Math.ceil(total / Math.ceil(total / maxPerPage));
  }

  function openTray(groupId, preferredFish) {
    const group = state.groupsById.get(groupId);
    if (!group) return;
    const fish = state.speciesByGroup.get(groupId) || [];
    clearTimeout(traySwapTimer);
    clearTimeout(trayHoverTimer);
    const revision = ++trayRevision;
    const maxPerPage = trayPageSize();
    state.trayMaxPageSize = maxPerPage;
    const pageSize = balancedPageSize(fish.length, maxPerPage);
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
      <span class="tray-origin">${originLabel(e) || "产地未记录"}</span>
      <span class="tray-mini-media"></span>
      <span class="tray-caption">
        <span class="tray-mini-head"><span class="tray-mini-code">${escapeHtml(e.displayCode)}</span><span class="tray-mini-zh">${escapeHtml(e.nameZh)}</span></span>
        <span class="tray-mini-latin" lang="la">${escapeHtml(e.scientificName)}</span>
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
      scheduleDetailArtPreload(e), startHoverSwim(p, e), m(e.id);
    }), c.addEventListener("pointerleave", () => {
      cancelDetailArtPreload(), leaveHoverSwim(p), m(c.matches(":focus-visible") ? e.id : null);
    }), c.addEventListener("focus", () => {
      restoringFocus || !c.matches(":focus-visible") || (scheduleDetailArtPreload(e), startHoverSwim(p, e), m(e.id, 0));
    }), c.addEventListener("blur", () => {
      cancelDetailArtPreload(), leaveHoverSwim(p), m(c.matches(":hover") ? e.id : null);
    }), c.addEventListener("click", () => openSpecimen(e.id, p)), c;
  }
  function closeTray() {
    cancelDetailArtPreload(), clearTimeout(trayHoverTimer), clearTimeout(traySwapTimer), stopHoverSwim(), trayRevision += 1, elements.genusTrayContent.classList.remove("is-swapping"), state.trayHoveredId = null, elements.body.classList.remove("has-tray"), elements.genusTray.inert = !0, elements.genusTray.setAttribute("aria-hidden", "true");
  }
  function renderIndex() {
    const artwork = new IntersectionObserver(entries => {
      for (const { target, isIntersecting, boundingClientRect, rootBounds } of entries) {
        if (!isIntersecting) continue;
        artwork.unobserve(target);
        const visible = !rootBounds || (boundingClientRect.bottom >= rootBounds.top && boundingClientRect.top <= rootBounds.bottom);
        target.append(createFishImage(state.speciesById.get(target.closest('.arch-fish').dataset.archId), 'arch-fish-img', { priority: visible ? 'high' : 'low' }));
      }
    }, { root: elements.archScroll, rootMargin: '120px 0px 240px 0px' });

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
      scheduleDetailArtPreload(fish);
      startHoverSwim(image(), fish);
      state.archHoveredId = fish.id;
      state.indexPreviewGroup = fish.groupId;
      state.indexFocusSource = source;
      updateIndexResonance();
      updateStarNavigation();
    }
    function leave() {
      cancelDetailArtPreload();
      if (state.archHoveredId !== fish.id) return;
      leaveHoverSwim(image());
      if (state.indexFocusSource === 'keyboard') clearIndexFocus();
      else {
        state.archHoveredId = null;
        updateIndexResonance();
      }
    }
    // Scrolling under a stationary mouse can dispatch pointerenter on a new fish.
    card.addEventListener('pointermove', event => {
      if (event.pointerType !== 'touch' && state.archHoveredId !== fish.id) enter('pointer');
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
    cancelDetailArtPreload();
    state.archHoveredId = null;
    state.indexPreviewGroup = null;
    state.indexFocusSource = null;
    updateIndexResonance();
    updateStarNavigation();
  }

  function updateIndexResonance() {
    const hovered = state.speciesById.get(state.archHoveredId);
    const resonantGroup = state.indexPreviewGroup || state.activeIndexGroup;
    const tierFilter = !resonantGroup ? state.selectedTier : null;
    for (const watermark of elements.archStage.querySelectorAll('.arch-watermark')) {
      const sameGroup = watermark.dataset.wmGenus === resonantGroup;
      const inTier = tierFilter == null || state.groupsById.get(watermark.dataset.wmGenus)?.tier === tierFilter;
      watermark.classList.toggle('is-resonant', sameGroup);
      watermark.classList.toggle('is-dimmed', (!!resonantGroup && !sameGroup) || (!resonantGroup && !inTier));
    }
    for (const card of elements.archStage.querySelectorAll('.arch-fish')) {
      const sameGroup = card.dataset.archGroupId === resonantGroup;
      const inTier = tierFilter == null || state.groupsById.get(card.dataset.archGroupId)?.tier === tierFilter;
      card.classList.toggle('is-target', sameGroup && card.dataset.archId === hovered?.id);
      card.classList.toggle('is-peer', sameGroup);
      card.classList.toggle('is-dimmed', (!!resonantGroup && !sameGroup) || (!resonantGroup && !inTier));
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
    cancelDetailArtPreload();
    stopHoverSwim();
    clearMapHover();
    state.archHoveredId = null;
    state.activeView = view;
    elements.body.dataset.view = view;
    if (view === 'index' && !location.hash) history.replaceState(null, '', '#index');
    else if (view === 'map' && location.hash === '#index') history.replaceState(null, '', location.pathname + location.search);
    const showingIndex = view === 'index';
    elements.openIndexBtn.textContent = showingIndex ? '流域' : '星图';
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
      state.indexPreviewGroup = null;
      state.indexFocusSource = null;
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
    cancelDetailArtPreload();
    cancelFishFlight();
    stopHoverSwim();
    clearMapHover();
    state.trayHoveredId = null;
    state.activeSpecimenId = id;
    if (state.activeView === 'index') clearIndexFocus();

    function renderDetail() {
      elements.modalFishImg.classList.remove('is-flight-hidden');
      const swim = renderSpecimen(fish);
      elements.modalScroll.scrollTop = 0;
      return swim;
    }

    if (switching) {
      const focusWithinPeers = elements.modalPeersBlock.contains(document.activeElement);
      renderDetail();
      updateModalOverflow();
      // Keep the selected thumbnail visible until its WebGL texture has loaded.
      if (source?.naturalWidth && elements.modalFishImg.querySelector('canvas')) {
        const preview = source.cloneNode();
        preview.className = 'detail-preview';
        preview.alt = '';
        elements.modalFishImg.append(preview);
      }
      if (!reducedMotion()) {
        elements.modalArchive.animate([{ opacity: .65 }, { opacity: 1 }], { duration: 380, easing: 'ease-out' });
      }
      if (focusWithinPeers) {
        elements.modalCloseBtn.focus({ preventScroll: true, focusVisible: false });
      if (elements.modalCloseBtn.matches(':focus-visible')) elements.modalCloseBtn.blur();
      }
    } else {
      state.originFocus = document.activeElement;
      state.modalBackground = [...elements.modalBackdrop.parentElement.children].filter(node =>
        !node.inert && node !== elements.modalBackdrop && node.id !== 'bookReader');
      for (const node of state.modalBackground) node.inert = true;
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
      elements.modalCloseBtn.focus({ preventScroll: true, focusVisible: false });
      if (elements.modalCloseBtn.matches(':focus-visible')) elements.modalCloseBtn.blur();
      updateModalOverflow();
    }
    if (location.hash !== `#species=${encodeURIComponent(id)}`) {
      history.replaceState(null, '', `#species=${encodeURIComponent(id)}`);
    }
    updateMapHighlights();
  }

  let restoringFocus = false;
  function restoreFocus(target) {
    if (!target?.isConnected) return;
    if (target === document.activeElement && target.matches(':focus-visible')) target.blur();
    target.focus({ preventScroll: true, focusVisible: false });
    if (target === document.activeElement && (target.matches(':focus-visible') ||
      (target instanceof SVGElement && getComputedStyle(target).outlineStyle !== 'none'))) target.blur();
  }

  let macroZoomOpen = false;
  function openMacroLightbox() {
    const fish = state.speciesById.get(state.activeSpecimenId);
    const lb = document.getElementById('macroLightbox');
    const img = document.getElementById('macroLightboxImg');
    const cap = document.getElementById('macroLightboxCaption');
    const closeBtn = document.getElementById('macroCloseBtn');
    if (!fish || !lb || !img || !cap) return;
    macroZoomOpen = true;
    const rawSrc = fish.full || fish.image || fish.thumb || '';
    img.src = rawSrc.startsWith('assets/') ? `oss-v2/${rawSrc}` : rawSrc;
    cap.textContent = `${fish.displayCode} · ${fish.nameZh} (${fish.scientificName})`;
    lb.inert = false;
    lb.classList.add('is-open');
    lb.setAttribute('aria-hidden', 'false');
    closeBtn?.focus({ preventScroll: true });
  }

  function closeMacroLightbox(restoreFocusFlag = true) {
    if (!macroZoomOpen) return;
    const lb = document.getElementById('macroLightbox');
    macroZoomOpen = false;
    if (lb) {
      lb.inert = true;
      lb.classList.remove('is-open');
      lb.setAttribute('aria-hidden', 'true');
    }
    if (restoreFocusFlag) {
      const btn = document.getElementById('modalZoomBtn');
      if (btn) {
        btn.focus({ preventScroll: true, focusVisible: false });
        if (btn.matches(':focus-visible')) btn.blur();
      }
    }
  }

  function closeSpecimen() {
    if (!state.activeSpecimenId) return;
    closeMacroLightbox(false);
    cancelDetailArtPreload();
    cancelFishFlight();
    stopHoverSwim();
    stopDetailSwim();
    elements.modalFishImg.classList.remove('is-flight-hidden');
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
    const targetHash = state.activeView === 'index' ? '#index' : location.pathname + location.search;
    if (location.hash.startsWith('#species=')) history.replaceState(null, '', targetHash);
    if (state.activeView === 'map') updateMapHighlights();
  }

  function initReaderSearch() {
    const input = document.getElementById('readerSearchInput');
    const results = document.getElementById('readerSearchResults');
    const dialog = document.getElementById('bookReader');
    const closeBtn = document.getElementById('closeBooksBtn');
    if (!input || !results || !dialog) return;

    const filterReader = () => {
      const q = input.value.trim().toLowerCase();
      document.querySelectorAll('#readerBody .reader-table tbody tr').forEach(row => {
        row.hidden = Boolean(q) && !row.textContent.toLowerCase().includes(q);
      });
      if (!q) {
        results.hidden = true;
        results.replaceChildren();
        return;
      }
      const matches = state.data.species.filter(sp =>
        [sp.displayCode, sp.code, ...(sp.alternateCodes || []), sp.nameZh, sp.scientificName, sp.nameEn]
          .filter(Boolean)
          .some(v => v.toLowerCase().includes(q))
      ).slice(0, 10);
      results.replaceChildren(...matches.map(sp => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'reader-search-chip';
        chip.textContent = `${sp.displayCode} · ${sp.nameZh}`;
        chip.addEventListener('click', () => {
          closeBtn?.click();
          openSpecimen(sp.id, { focusWithinPeers: true });
        });
        return chip;
      }));
      results.hidden = matches.length === 0;
    };

    input.addEventListener('input', filterReader);
    dialog.addEventListener('close', () => {
      input.value = '';
      filterReader();
    });
  }

  function renderCare(care, qualifier, diet) {
    const range = (values, unit, digits = 0) => {
      if (!values) return '未记录';
      const [low, high] = values.map(value => value.toFixed(digits));
      return (low === high ? low : low + '–' + high) + unit;
    };
    const size = range(care.adultSize, ' cm');
    const tank = range(care.minTankLength, care.minTankPlus ? ' cm+' : ' cm');
    const flow = [care.flowDescription, care.flowLevel && `水流强度 ${care.flowLevel}/4`].filter(Boolean);
    const { carnivore, herbivore } = care.dietRatio || {};
    const feeding = [diet?.split('·')[0].trim()];
    if (carnivore != null && herbivore != null) {
      feeding.push(`蛋白 ${carnivore}% / 素食 ${herbivore}%`);
    }
    elements.modalCareBlock.innerHTML = `
      <h3 class="modal-block-title">栖息与饲养</h3>
      <p>${qualifier ? '成体全长' : '成体体长'} <span>${escapeHtml(qualifier || '')}${size}</span>，建议缸长 <span>${tank}</span>。</p>
      <p>水温 <span>${range(care.tempRange, ' °C')}</span>，<span>pH ${range(care.phRange, '', 1)}</span>。${flow.length ? escapeHtml(flow.join('，')) + '。' : ''}</p>
      <p>食性　${escapeHtml(feeding.filter(Boolean).join(' · ') || '未记录')}</p>
      ${care.inherited.length ? '<small>部分参数采用属级参考范围。</small>' : ''}`;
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
    renderCare(e.care, e.adultSizeQualifier, e.diet), elements.modalTaxoHead.innerHTML = `
      <h2 class="modal-title-zh" id="modalTitle">${e.displayCode ? `<span class="modal-lcode">${escapeHtml(e.displayCode)}</span> ` : ""}${escapeHtml(e.nameZh)}</h2>
      <div class="modal-subtitle"><span class="modal-latin-line" lang="la">${escapeHtml(e.fullScientificName)}</span></div>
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
      <h3 class="modal-block-title">饲养笔记</h3>
      <ul class="modal-notes-list">${u.map(l => `<li>${escapeHtml(l)}</li>`).join("")}</ul>
      <dl class="modal-habitat">
        <div><dt>底沙</dt><dd>${escapeHtml(c.substrate)}</dd></div>
        <div><dt>造景</dt><dd>${escapeHtml(c.hardscape)}</dd></div>
      </dl>`;
    const group = state.groupsById.get(e.groupId);
    const singleGenus = group?.kind === 'genus' && group.memberGenera.length === 1;
    const peerTitle = singleGenus ? '同属物种' : group?.kind === 'genus' ? '同组标本' : '同群标本';
    const peerGroup = group?.nameZh || '';
    const existingPeers = new Map([...elements.modalPeersBlock.querySelectorAll('[data-peer-id]')]
      .map(button => [button.dataset.peerId, button]));
    let p = (state.speciesByGroup.get(e.groupId) || []).filter(l => l.id !== e.id);
    elements.modalPeersBlock.hidden = !p.length, elements.modalPeersBlock.innerHTML = `
      <h3 class="modal-block-title">${peerTitle} <span>${escapeHtml(peerGroup)}</span></h3>
      <div class="peers-grid" data-peer-count="${p.length}">${p.map(l => `
        <button type="button" class="peer-thumb" data-peer-id="${l.id}">
          <span class="peer-media"></span>
          <span class="peer-thumb-label"><b>${escapeHtml(l.displayCode)}</b> ${escapeHtml(l.nameZh)}<span class="peer-thumb-latin" lang="la">${escapeHtml(l.scientificName)}</span></span>
        </button>`).join("")}</div>`;
    for (let [l, v] of Array.from(elements.modalPeersBlock.querySelectorAll("[data-peer-id]")).entries()) {
      const d = p[l];
      const existing = existingPeers.get(d.id);
      if (existing) {
        v.replaceWith(existing);
        continue;
      }
      const L = createFishImage(d, "peer-image");
      v.querySelector(".peer-media").append(L), v.addEventListener("pointerenter", () => {
        scheduleDetailArtPreload(d), startHoverSwim(L, d);
      }), v.addEventListener("pointerleave", () => {
        cancelDetailArtPreload(), leaveHoverSwim(L);
      }), v.addEventListener("click", () => openSpecimen(v.dataset.peerId, L));
    }
    let m = e.sources.map(l => `<span>${escapeHtml(l.name)}</span>`);
    return e.bookPage && m.unshift(`<span>《异形全记录 3》P.${String(e.bookPage).padStart(2, "0")}</span>`), elements.modalSources.hidden = !m.length, elements.modalSources.innerHTML = `<h3 class="modal-block-title">参考与溯源</h3>
      <div class="detail-sources">${m.join("")}</div>`, s;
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
      if (state.indexFocusSource !== 'pointer' || event.target.closest('.arch-fish')) return;
      if (!isInsideGroupEnvelope(state.indexPreviewGroup, event.clientX, event.clientY)) clearIndexFocus();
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
        if (state.indexFocusSource === 'pointer') {
          stopHoverSwim();
          clearIndexFocus();
        }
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
    const mapResize = new ResizeObserver(scheduleMapLayout);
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
        scheduleMapLayout();
        if (!elements.genusTray.inert && state.trayMaxPageSize !== trayPageSize()) {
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
    document.getElementById('modalShowcase')?.addEventListener('click', openMacroLightbox);
    document.getElementById('macroCloseBtn')?.addEventListener('click', () => closeMacroLightbox(true));
    document.getElementById('macroLightbox')?.addEventListener('click', (e) => {
      if (e.target.id === 'macroLightbox' || e.target.classList.contains('macro-lightbox-inner')) closeMacroLightbox(true);
    });
    window.addEventListener('keydown', event => {
      if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey &&
          !document.getElementById('bookReader')?.open && !state.activeSpecimenId && !macroZoomOpen &&
          !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName) &&
          !document.activeElement?.isContentEditable) {
        event.preventDefault();
        document.getElementById('openBooksBtn')?.click();
        setTimeout(() => document.getElementById('readerSearchInput')?.focus(), 30);
        return;
      }
      if (event.key !== 'Escape' || document.getElementById('bookReader').open) return;
      if (macroZoomOpen) closeMacroLightbox(true);
      else if (state.activeSpecimenId) closeSpecimen();
      else if (!elements.starMobileIndex.hidden) closeStarMenu(true);
      else if (state.activeView === 'map' && state.selectedGroup !== 'ALL') {
        const fromTray = elements.genusTray.contains(document.activeElement);
        const activeTick = elements.starTicks.querySelector('[aria-pressed="true"]');
        selectGroup('ALL');
        if (fromTray) (usesGroupPicker() ? elements.starReadoutBtn : activeTick)?.focus({ preventScroll: true });
      }
    });
  }

  function initPufferfishPortal() {
    const bindPortal = (elId, pool) => {
      const imgEl = document.getElementById(elId);
      if (!imgEl) return;
      imgEl.addEventListener('load', () => imgEl.classList.add('is-visible'), { once: true });
      imgEl.src = pool[Math.floor(Math.random() * pool.length)];
    };

    bindPortal('portalFishImg', [
      'assets/portal/puf-0001.webp',
      'assets/portal/puf-0002.webp',
      'assets/portal/puf-0003.webp',
      'assets/portal/puf-0013.webp',
      'assets/portal/puf-0015.webp',
      'assets/portal/puf-0017.webp',
    ]);
    bindPortal('portalChannidaeImg', [
      'assets/portal/cha-0002.webp',
      'assets/portal/cha-0003.webp',
      'assets/portal/cha-0004.webp',
      'assets/portal/cha-0005.webp',
      'assets/portal/cha-0035.webp',
    ]);
  }

  initPufferfishPortal();

  initialize().catch(e => {
    console.error(e);
    let s = document.createElement("p");
    s.className = "load-error", s.setAttribute("role", "alert"), s.textContent = "图鉴数据加载失败。刷新页面可重新加载。", document.body.appendChild(s);
  });
})();

// Catfish Naturalist Atlas — Batch 1: Genus Scobinancistrus
// Lightweight vanilla ES module inspired by bird.mykkai.com

const state = {
  data: null,
  species: [],
  view: window.innerWidth <= 740 ? 'cards' : 'plate',
  basin: 'all',
  trait: 'all',
  query: '',
  motion: true,
  activeSpecies: null,
};

const el = {
  plateRoman: document.getElementById('plateRoman'),
  plateCount: document.getElementById('plateCount'),
  mobileCountPill: document.getElementById('mobileCountPill'),
  viewButtons: document.querySelectorAll('.switch-btn'),
  basinTabs: document.querySelectorAll('.basin-tab'),
  traitPills: document.querySelectorAll('.trait-pill'),
  searchInput: document.getElementById('searchInput'),
  motionToggle: document.getElementById('motionToggle'),
  plateStage: document.getElementById('plateStage'),
  plateSpecimens: document.getElementById('plateSpecimens'),
  plateHint: document.getElementById('plateHint'),
  cardsStage: document.getElementById('cardsStage'),
  cardsGrid: document.getElementById('cardsGrid'),
  starmapStage: document.getElementById('starmapStage'),
  starmapPoints: document.getElementById('starmapPoints'),
  starmapBandOverlay: document.getElementById('starmapBandOverlay'),
  emptyState: document.getElementById('emptyState'),
  resetFiltersBtn: document.getElementById('resetFiltersBtn'),
  speciesIndex: document.getElementById('speciesIndex'),
  // Dialog
  dialog: document.getElementById('detailDialog'),
  dialogClose: document.getElementById('dialogClose'),
  dTopCode: document.getElementById('dTopCode'),
  dTopName: document.getElementById('dTopName'),
  dCompassSvg: document.getElementById('dCompassSvg'),
  dCompassTemp: document.getElementById('dCompassTemp'),
  dCompassPh: document.getElementById('dCompassPh'),
  dFishWrap: document.getElementById('dFishWrap'),
  dFishImg: document.getElementById('dFishImg'),
  dLiveToggle: document.getElementById('dLiveToggle'),
  dCopyLink: document.getElementById('dCopyLink'),
  dSummary: document.getElementById('dSummary'),
  dialogTitle: document.getElementById('dialogTitle'),
  dAlias: document.getElementById('dAlias'),
  dScientific: document.getElementById('dScientific'),
  dNameEn: document.getElementById('dNameEn'),
  dBadges: document.getElementById('dBadges'),
  dSpecs: document.getElementById('dSpecs'),
  dBasinMap: document.getElementById('dBasinMap'),
  dOriginMain: document.getElementById('dOriginMain'),
  dOriginChips: document.getElementById('dOriginChips'),
  dOriginBiotope: document.getElementById('dOriginBiotope'),
  dEnvBox: document.getElementById('dEnvBox'),
  dEnvDl: document.getElementById('dEnvDl'),
  dCareList: document.getElementById('dCareList'),
  dSources: document.getElementById('dSources'),
};

function toRoman(num) {
  if (num <= 0) return '0';
  const map = [[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
  let n = num, out = '';
  for (const [v, sym] of map) {
    while (n >= v) { out += sym; n -= v; }
  }
  return out;
}

function getFilteredSpecies() {
  return state.species.filter((sp) => {
    // Basin filter
    if (state.basin !== 'all' && !sp.origin.riverIds.includes(state.basin)) {
      return false;
    }
    // Trait filter
    if (state.trait === 'warm' && sp.water.tempMin < 27 && sp.water.tempMax < 30) {
      return false;
    }
    if (state.trait === 'warm' && sp.water.tempMax < 30) {
      return false;
    }
    if (state.trait === 'soft-acid' && sp.water.phMax > 7.0) {
      return false;
    }
    if (state.trait === 'described' && !sp.taxonomyStatus.includes('正式命名') && !sp.taxonomyStatus.includes('模式种')) {
      return false;
    }
    if (state.trait === 'compact' && !sp.minTankCm.includes('120')) {
      return false;
    }
    // Search query
    if (state.query) {
      const q = state.query.toLowerCase();
      const hay = [
        sp.code,
        ...(sp.altCodes || []),
        sp.nameZh,
        ...(sp.aliasZh || []),
        sp.nameEn,
        sp.scientificName,
        sp.origin.country,
        sp.origin.basin,
        sp.origin.biotope,
        sp.summary,
      ].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function updateCounts(filtered) {
  const total = state.species.length;
  const count = filtered.length;
  el.plateRoman.textContent = `PLATE ${toRoman(count)}`;
  el.plateCount.textContent = `${count} / ${total} 种`;
  el.mobileCountPill.textContent = `${count} 种`;

  // Update basin counts once from full list
  document.querySelectorAll('.tab-n[data-count]').forEach((node) => {
    const b = node.dataset.count;
    if (b === 'all') {
      node.textContent = String(total);
    } else {
      node.textContent = String(state.species.filter((s) => s.origin.riverIds.includes(b)).length);
    }
  });
}

function renderPlate(filtered) {
  el.plateSpecimens.innerHTML = '';
  const n = filtered.length;

  // Dynamic balanced positions when filtered down, or curated museum composition when full
  const fullPositions = {
    l048: { x: 20, y: 27, sc: 0.96 },
    l014: { x: 50, y: 31, sc: 1.08 },
    l082: { x: 78, y: 28, sc: 0.92 },
    l133: { x: 22, y: 63, sc: 0.98 },
    l368: { x: 50, y: 67, sc: 0.90 },
    l253: { x: 78, y: 62, sc: 0.96 },
  };

  filtered.forEach((sp, idx) => {
    let x, y, sc;
    if (n === state.species.length && fullPositions[sp.id]) {
      ({ x, y, sc } = fullPositions[sp.id]);
    } else {
      const cols = Math.min(n, 3);
      const rows = Math.ceil(n / cols);
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const rowCount = r === rows - 1 ? n - r * cols : cols;
      x = ((c + 1) / (rowCount + 1)) * 100;
      y = rows === 1 ? 45 : (r === 0 ? 30 : 64);
      sc = n <= 2 ? 1.1 : 0.98;
    }

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'plate-fish';
    btn.style.left = `${x}%`;
    btn.style.top = `${y}%`;
    btn.style.setProperty('--dur', `${(4.8 + (idx % 4) * 0.7).toFixed(1)}s`);
    btn.style.setProperty('--delay', `${(-idx * 0.9).toFixed(1)}s`);
    btn.setAttribute('aria-label', `${sp.code} ${sp.nameZh} (${sp.scientificName})`);

    btn.innerHTML = `
      <div class="plate-fish-img-wrap">
        <img src="${sp.image}" alt="${sp.code} ${sp.nameZh}" style="width: calc(clamp(185px, 20vw, 275px) * ${sc});" loading="eager">
      </div>
      <div class="plate-fish-tag">
        <span class="plate-fish-code">${sp.code}</span>
        <span class="plate-fish-name">${sp.nameZh}</span>
        <span class="plate-fish-params">${sp.water.tempMin}–${sp.water.tempMax}°C · pH ${sp.water.phMin.toFixed(1)}–${sp.water.phMax.toFixed(1)}</span>
      </div>
      <div class="plate-fish-origin">${sp.origin.country} · ${sp.origin.basinTag}</div>
    `;
    btn.addEventListener('click', () => openDetail(sp));
    el.plateSpecimens.appendChild(btn);
  });
}

function renderCards(filtered) {
  el.cardsGrid.innerHTML = '';
  filtered.forEach((sp) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'fish-card';
    card.innerHTML = `
      <div class="card-top">
        <span class="card-code">${sp.code}</span>
        <span class="card-basin">${sp.origin.country} · ${sp.origin.basinTag}</span>
      </div>
      <div class="card-art">
        <img src="${sp.image}" alt="${sp.code} ${sp.nameZh}" loading="lazy">
      </div>
      <div class="card-body">
        <div class="card-title-line">
          <h3 class="card-name">${sp.nameZh}</h3>
          <span class="card-size">${sp.sizeCm}</span>
        </div>
        <p class="card-latin">${sp.scientificName}</p>
        <div class="card-glance">
          <span class="glance-chip temp">${sp.water.tempMin}–${sp.water.tempMax}°C</span>
          <span class="glance-chip ph">pH ${sp.water.phMin.toFixed(1)}–${sp.water.phMax.toFixed(1)}</span>
          <span class="glance-chip">${sp.origin.country}</span>
        </div>
      </div>
    `;
    card.addEventListener('click', () => openDetail(sp));
    el.cardsGrid.appendChild(card);
  });
}

function renderStarMap(filtered) {
  el.starmapPoints.innerHTML = '';
  el.starmapBandOverlay.innerHTML = '';

  // Adaptive bounds based on active species' midpoints so similar-biotope species spread clearly across the plane
  const midsPh = filtered.map((s) => (s.water.phMin + s.water.phMax) / 2);
  const midsTemp = filtered.map((s) => (s.water.tempMin + s.water.tempMax) / 2);
  const minPhDomain = Math.min(5.85, Math.min(...midsPh) - 0.35);
  const maxPhDomain = Math.max(6.95, Math.max(...midsPh) + 0.35);
  const minTempDomain = Math.min(26.2, Math.min(...midsTemp) - 1.2);
  const maxTempDomain = Math.max(29.2, Math.max(...midsTemp) + 1.2);

  const phToX = (ph) => 12 + ((ph - minPhDomain) / (maxPhDomain - minPhDomain)) * 76;
  const tempToY = (t) => 84 - ((t - minTempDomain) / (maxTempDomain - minTempDomain)) * 68;

  // Compute initial positions from true Temp × pH midpoints + deterministic box-repulsion to guarantee zero overlaps!
  const placed = filtered.map((sp, i) => {
    const midPh = (sp.water.phMin + sp.water.phMax) / 2;
    const midTemp = (sp.water.tempMin + sp.water.tempMax) / 2;
    // Tiny deterministic tie-breaker so identical-parameter pairs separate cleanly along natural diagonal
    const tieX = ((i % 3) - 1) * 1.4;
    const tieY = ((i % 2) === 0 ? -1.1 : 1.1);
    return {
      sp,
      x: phToX(midPh) + tieX,
      y: tempToY(midTemp) + tieY,
    };
  });

  // Gentle 40-step repulsion solver enforcing min separation (dx >= 23%, dy >= 22%) within safe canvas margins
  const minDx = 23.5;
  const minDy = 22.5;
  for (let iter = 0; iter < 45; iter++) {
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        const a = placed[i];
        const b = placed[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const ox = minDx - Math.abs(dx);
        const oy = minDy - Math.abs(dy);
        if (ox > 0 && oy > 0) {
          if (ox < oy) {
            const push = (ox * 0.52) * (dx >= 0 ? 1 : -1);
            a.x -= push;
            b.x += push;
          } else {
            const push = (oy * 0.52) * (dy >= 0 ? 1 : -1);
            a.y -= push;
            b.y += push;
          }
        }
      }
    }
    for (const p of placed) {
      p.x = Math.min(84, Math.max(16, p.x));
      p.y = Math.min(82, Math.max(18, p.y));
    }
  }

  placed.forEach(({ sp, x, y }) => {
    const node = document.createElement('button');
    node.type = 'button';
    node.className = 'star-node';
    node.dataset.id = sp.id;
    node.style.left = `${x.toFixed(2)}%`;
    node.style.top = `${y.toFixed(2)}%`;
    node.innerHTML = `
      <img src="${sp.image}" alt="${sp.code} ${sp.nameZh}">
      <span class="star-node-label">${sp.code} ${sp.nameZh} · ${sp.water.tempMin}–${sp.water.tempMax}°C</span>
    `;

    node.addEventListener('mouseenter', () => {
      const x1 = Math.max(4, Math.min(92, phToX(sp.water.phMin)));
      const x2 = Math.max(8, Math.min(96, phToX(sp.water.phMax)));
      const yTop = Math.max(6, Math.min(90, tempToY(sp.water.tempMax)));
      const yBot = Math.max(10, Math.min(94, tempToY(sp.water.tempMin)));
      el.starmapBandOverlay.innerHTML = `
        <div class="comfort-band" style="left:${x1}%; top:${yTop}%; width:${Math.max(10, x2 - x1)}%; height:${Math.max(10, yBot - yTop)}%;">
          <span class="comfort-band-tag">${sp.code} 舒适区：${sp.water.tempMin}–${sp.water.tempMax}°C · pH ${sp.water.phMin.toFixed(1)}–${sp.water.phMax.toFixed(1)}</span>
        </div>
      `;
      el.starmapPoints.querySelectorAll('.star-node').forEach((other) => {
        const osp = filtered.find((s) => s.id === other.dataset.id);
        const tempOverlap = Math.min(sp.water.tempMax, osp.water.tempMax) >= Math.max(sp.water.tempMin, osp.water.tempMin);
        const phOverlap = Math.min(sp.water.phMax, osp.water.phMax) >= Math.max(sp.water.phMin, osp.water.phMin);
        other.classList.toggle('dimmed', !(tempOverlap && phOverlap));
      });
    });

    node.addEventListener('mouseleave', () => {
      el.starmapBandOverlay.innerHTML = '';
      el.starmapPoints.querySelectorAll('.star-node').forEach((n) => n.classList.remove('dimmed'));
    });

    node.addEventListener('click', () => openDetail(sp));
    el.starmapPoints.appendChild(node);
  });
}

function renderIndex() {
  el.speciesIndex.innerHTML = '';
  state.species.forEach((sp) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'index-item';
    item.innerHTML = `
      <span class="index-code">${sp.code}</span>
      <span class="index-name">${sp.nameZh}</span>
      <span class="index-dots" aria-hidden="true"></span>
      <span class="index-meta">${sp.origin.basinTag} · ${sp.water.tempMin}–${sp.water.tempMax}°C</span>
    `;
    item.addEventListener('click', () => openDetail(sp));
    el.speciesIndex.appendChild(item);
  });
}

// Build 360° Archival Water Comfort Compass SVG for Detail Modal
function renderCompassSvg(sp) {
  const cx = 190, cy = 190;
  const polar = (r, deg) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
  };
  const arcPath = (r, startDeg, endDeg) => {
    const [x1, y1] = polar(r, startDeg);
    const [x2, y2] = polar(r, endDeg);
    const large = endDeg - startDeg > 180 ? 1 : 0;
    return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  };

  // Top semicircle (-75° to +75°): Temperature scale 20°C..32°C
  const tempToDeg = (t) => -75 + ((t - 20) / (32 - 20)) * 150;
  const tStart = tempToDeg(sp.water.tempMin);
  const tEnd = tempToDeg(sp.water.tempMax);

  // Bottom semicircle (105° to 255°): pH scale 4.5..8.0 (left=acidic, right=alkaline)
  const phToDeg = (ph) => 255 - ((ph - 4.5) / (8.0 - 4.5)) * 150;
  const pEnd = phToDeg(sp.water.phMin);
  const pStart = phToDeg(sp.water.phMax);

  // Fine radial compass ticks
  let ticks = '';
  for (let a = 0; a < 360; a += 6) {
    const major = a % 30 === 0;
    const [x1, y1] = polar(major ? 168 : 172, a);
    const [x2, y2] = polar(176, a);
    ticks += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="rgba(72,52,32,${major ? 0.34 : 0.16})" stroke-width="${major ? 1.2 : 0.7}"/>`;
  }

  el.dCompassSvg.innerHTML = `
    <circle cx="${cx}" cy="${cy}" r="176" fill="rgba(255,252,244,0.45)" stroke="rgba(72,52,32,0.20)" stroke-width="1"/>
    <circle cx="${cx}" cy="${cy}" r="158" fill="none" stroke="rgba(72,52,32,0.14)" stroke-width="1" stroke-dasharray="3 4"/>
    <circle cx="${cx}" cy="${cy}" r="142" fill="none" stroke="rgba(72,52,32,0.10)" stroke-width="1"/>
    ${ticks}
    <!-- Temperature Track & Active Arc -->
    <path d="${arcPath(158, -75, 75)}" fill="none" stroke="rgba(140,59,42,0.14)" stroke-width="7" stroke-linecap="round"/>
    <path d="${arcPath(158, tStart, tEnd)}" fill="none" stroke="#8c3b2a" stroke-width="7" stroke-linecap="round"/>
    <!-- pH Track & Active Arc -->
    <path d="${arcPath(158, 105, 255)}" fill="none" stroke="rgba(44,84,96,0.14)" stroke-width="7" stroke-linecap="round"/>
    <path d="${arcPath(158, pStart, pEnd)}" fill="none" stroke="#2c5460" stroke-width="7" stroke-linecap="round"/>
  `;
}

// Stylized Geometric SVG Map of Brazil Amazon Shield Rivers (Xingu, Iriri, Tapajos, Tocantins)
function renderBasinMapSvg(riverIds) {
  const active = (id) => riverIds.includes(id);
  const rStroke = (id) => (active(id) ? '#8c3b2a' : 'rgba(60, 48, 36, 0.28)');
  const rWidth = (id) => (active(id) ? '4.2' : '1.8');
  const rLabel = (id) => (active(id) ? '#8c3b2a' : 'rgba(84, 71, 57, 0.58)');
  const rWeight = (id) => (active(id) ? '700' : '400');

  return `
    <svg viewBox="0 0 180 150" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="巴西亚马逊流域分布图">
      <!-- Stylized Northern Brazil / Amazon Shield land polygon -->
      <path d="M 18 32 L 72 16 L 142 26 L 168 58 L 154 114 L 116 140 L 58 134 L 22 104 L 12 64 Z"
            fill="#e8dcc1" stroke="rgba(72,52,32,0.28)" stroke-width="1.2"/>
      <!-- Main Amazon River Channel -->
      <path d="M 14 54 C 52 50, 92 44, 146 38" fill="none" stroke="rgba(44,84,96,0.36)" stroke-width="3.2" stroke-linecap="round"/>
      <text x="20" y="46" font-size="7.5" fill="rgba(44,84,96,0.7)" font-family="ui-monospace, monospace">AMAZONAS</text>

      <!-- Rio Tapajos -->
      <path d="M 68 48 C 64 74, 54 102, 46 126" fill="none" stroke="${rStroke('tapajos')}" stroke-width="${rWidth('tapajos')}" stroke-linecap="round"/>
      <text x="20" y="102" font-size="8.2" fill="${rLabel('tapajos')}" font-weight="${rWeight('tapajos')}">塔帕若斯</text>

      <!-- Rio Xingu -->
      <path d="M 104 44 C 102 68, 96 96, 94 128" fill="none" stroke="${rStroke('xingu')}" stroke-width="${rWidth('xingu')}" stroke-linecap="round"/>
      <text x="103" y="88" font-size="8.5" fill="${rLabel('xingu')}" font-weight="${rWeight('xingu')}">申古河</text>

      <!-- Rio Iriri (Xingu tributary) -->
      <path d="M 99 78 C 86 90, 76 104, 70 120" fill="none" stroke="${rStroke('iriri')}" stroke-width="${rWidth('iriri')}" stroke-linecap="round"/>
      <text x="64" y="132" font-size="7.5" fill="${rLabel('iriri')}" font-weight="${rWeight('iriri')}">伊里里</text>

      <!-- Rio Tocantins -->
      <path d="M 136 41 C 138 72, 134 100, 128 130" fill="none" stroke="${rStroke('tocantins')}" stroke-width="${rWidth('tocantins')}" stroke-linecap="round"/>
      <text x="137" y="114" font-size="8.2" fill="${rLabel('tocantins')}" font-weight="${rWeight('tocantins')}">托坎廷斯</text>

      <!-- Active river pulse pin -->
      ${active('xingu') ? '<circle cx="100" cy="70" r="4.2" fill="#8c3b2a" stroke="#f6f0e1" stroke-width="1.5"/>' : ''}
      ${active('tapajos') ? '<circle cx="60" cy="84" r="4.2" fill="#8c3b2a" stroke="#f6f0e1" stroke-width="1.5"/>' : ''}
      ${active('tocantins') ? '<circle cx="136" cy="82" r="4.2" fill="#8c3b2a" stroke="#f6f0e1" stroke-width="1.5"/>' : ''}
    </svg>
  `;
}

function openDetail(sp) {
  state.activeSpecies = sp;
  el.dTopCode.textContent = sp.code;
  el.dTopName.textContent = sp.nameZh;
  el.dFishImg.src = sp.image;
  el.dFishImg.alt = `${sp.code} ${sp.nameZh}`;
  el.dCompassTemp.textContent = `${sp.water.tempMin}–${sp.water.tempMax}°C`;
  el.dCompassPh.textContent = `pH ${sp.water.phMin.toFixed(1)}–${sp.water.phMax.toFixed(1)}`;
  el.dSummary.textContent = sp.summary;

  el.dFishWrap.classList.toggle('living', state.motion);
  el.dLiveToggle.classList.toggle('active', state.motion);
  el.dLiveToggle.textContent = state.motion ? '暂停动态' : '恢复动态';
  el.dLiveToggle.setAttribute('aria-pressed', String(state.motion));

  renderCompassSvg(sp);

  el.dialogTitle.textContent = sp.nameZh;
  el.dAlias.textContent = sp.aliasZh?.length ? `（又名：${sp.aliasZh.join(' / ')}）` : '';
  el.dScientific.textContent = `${sp.scientificName} (${sp.authorYear})`;
  el.dNameEn.textContent = sp.nameEn;

  el.dBadges.innerHTML = [
    `<span class="meta-badge code-badge">${sp.code}</span>`,
    `<span class="meta-badge">${sp.taxonomyStatus}</span>`,
    `<span class="meta-badge">${sp.beginnerLevel}</span>`,
  ].join('');

  el.dSpecs.innerHTML = `
    <div class="spec-row required"><dt>适宜水温</dt><dd>${sp.water.tempMin}–${sp.water.tempMax} °C</dd></div>
    <div class="spec-row required-ph"><dt>适宜 pH</dt><dd>${sp.water.phMin.toFixed(1)}–${sp.water.phMax.toFixed(1)}</dd></div>
    <div class="spec-row"><dt>成年体长</dt><dd>${sp.sizeCm}</dd></div>
    <div class="spec-row"><dt>水流溶氧</dt><dd>${sp.water.flow}</dd></div>
    <div class="spec-row"><dt>推荐缸体</dt><dd>${sp.minTankCm}</dd></div>
    <div class="spec-row"><dt>参考硬度</dt><dd>${sp.water.gh}</dd></div>
    <div class="spec-row" style="grid-column: 1 / -1;"><dt>食性倾向</dt><dd>${sp.diet}</dd></div>
  `;

  el.dBasinMap.innerHTML = renderBasinMapSvg(sp.origin.riverIds);
  el.dOriginMain.textContent = `${sp.origin.country} · ${sp.origin.region} — ${sp.origin.basin}`;
  const riverNames = { xingu: '申古河 Rio Xingu', iriri: '伊里里河 Rio Iriri', tapajos: '塔帕若斯河 Rio Tapajós', tocantins: '托坎廷斯河 Rio Tocantins' };
  el.dOriginChips.innerHTML = sp.origin.riverIds.map((r) => `<span class="river-chip">${riverNames[r] || r}</span>`).join('');
  el.dOriginBiotope.textContent = `原生生境：${sp.origin.biotope}`;

  // STRICT OPTIONAL DISPLAY RULE: Only show substrate / hardscape rows if accurate non-null data exists!
  const envRows = [];
  if (sp.environment?.substrate) {
    envRows.push(`<div class="env-row"><dt>推荐底沙</dt><dd>${sp.environment.substrate}</dd></div>`);
  }
  if (sp.environment?.hardscape) {
    envRows.push(`<div class="env-row"><dt>推荐造景</dt><dd>${sp.environment.hardscape}</dd></div>`);
  }
  if (envRows.length > 0) {
    el.dEnvDl.innerHTML = envRows.join('');
    el.dEnvBox.classList.remove('hidden');
  } else {
    el.dEnvBox.classList.add('hidden');
  }

  el.dCareList.innerHTML = sp.careNotes.map((n) => `<li>${n}</li>`).join('');
  el.dSources.innerHTML = sp.sources
    .map((s) => `<a href="${s.url}" target="_blank" rel="noopener">${s.name} ↗</a>`)
    .join('');

  // Update URL hash for shareability without scrolling
  history.replaceState(null, '', `#${sp.id}`);
  if (!el.dialog.open) {
    el.dialog.showModal();
  }
}

function renderAll() {
  const filtered = getFilteredSpecies();
  updateCounts(filtered);

  const isEmpty = filtered.length === 0;
  el.emptyState.classList.toggle('hidden', !isEmpty);
  el.plateStage.classList.toggle('hidden', isEmpty || state.view !== 'plate');
  el.cardsStage.classList.toggle('hidden', isEmpty || state.view !== 'cards');
  el.starmapStage.classList.toggle('hidden', isEmpty || state.view !== 'starmap');
  el.plateHint.classList.toggle('hidden', isEmpty || state.view === 'starmap');

  el.viewButtons.forEach((b) => {
    const active = b.dataset.view === state.view;
    b.classList.toggle('active', active);
    b.setAttribute('aria-selected', String(active));
  });

  if (!isEmpty) {
    if (state.view === 'plate') renderPlate(filtered);
    if (state.view === 'cards') renderCards(filtered);
    if (state.view === 'starmap') renderStarMap(filtered);
  }
}

function bindEvents() {
  el.viewButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.view = btn.dataset.view;
      renderAll();
    });
  });

  el.basinTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      state.basin = tab.dataset.basin;
      el.basinTabs.forEach((t) => t.classList.toggle('active', t === tab));
      renderAll();
    });
  });

  el.traitPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      state.trait = pill.dataset.trait;
      el.traitPills.forEach((p) => p.classList.toggle('active', p === pill));
      renderAll();
    });
  });

  el.searchInput.addEventListener('input', (e) => {
    state.query = e.target.value.trim();
    renderAll();
  });

  el.motionToggle.addEventListener('click', () => {
    state.motion = !state.motion;
    document.body.classList.toggle('motion-on', state.motion);
    el.motionToggle.classList.toggle('active', state.motion);
    el.motionToggle.setAttribute('aria-pressed', String(state.motion));
  });

  el.resetFiltersBtn.addEventListener('click', () => {
    state.basin = 'all';
    state.trait = 'all';
    state.query = '';
    el.searchInput.value = '';
    el.basinTabs.forEach((t) => t.classList.toggle('active', t.dataset.basin === 'all'));
    el.traitPills.forEach((p) => p.classList.toggle('active', p.dataset.trait === 'all'));
    renderAll();
  });

  el.dialogClose.addEventListener('click', () => el.dialog.close());
  el.dialog.addEventListener('click', (e) => {
    if (e.target === el.dialog) el.dialog.close();
  });
  el.dialog.addEventListener('close', () => {
    history.replaceState(null, '', window.location.pathname + window.location.search);
  });

  el.dLiveToggle.addEventListener('click', () => {
    const isLiving = el.dFishWrap.classList.toggle('living');
    el.dLiveToggle.classList.toggle('active', isLiving);
    el.dLiveToggle.textContent = isLiving ? '暂停动态' : '恢复动态';
    el.dLiveToggle.setAttribute('aria-pressed', String(isLiving));
  });

  el.dCopyLink.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      el.dCopyLink.textContent = '已复制链接 ✓';
      setTimeout(() => { el.dCopyLink.textContent = '复制图鉴链接'; }, 1800);
    } catch {
      el.dCopyLink.textContent = '已更新地址栏';
      setTimeout(() => { el.dCopyLink.textContent = '复制图鉴链接'; }, 1800);
    }
  });
}

async function init() {
  document.body.classList.toggle('motion-on', state.motion);
  bindEvents();
  const res = await fetch('data/catfish.json');
  state.data = await res.json();
  state.species = state.data.species;
  renderIndex();
  renderAll();

  // Support deep link hash e.g. #l014
  const hashId = window.location.hash.replace('#', '').toLowerCase();
  if (hashId) {
    const target = state.species.find((s) => s.id === hashId);
    if (target) openDetail(target);
  }
}

init();

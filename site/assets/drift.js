const MOBILE_TIERS = [[1, 5], [2, 2], [3, 1]];

function shuffle(items, random) {
  for (let index = items.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [items[index], items[other]] = [items[other], items[index]];
  }
  return items;
}

function basinKey(fish) {
  return fish.origin?.riverIds?.[0] || fish.origin?.basinTag || fish.id;
}

export function selectDrift(species, previous = [], options = {}, random = Math.random) {
  const mobile = Boolean(options.mobile);
  const targetCount = mobile ? 8 : 16;
  const eligible = species.filter(fish => fish.driftEligible && fish.map?.pin);
  const previousIds = new Set(previous.map(fish => fish.id));
  const byGroup = new Map();
  for (const fish of eligible) {
    if (!byGroup.has(fish.groupId)) byGroup.set(fish.groupId, []);
    byGroup.get(fish.groupId).push(fish);
  }

  const basins = new Set();
  const selected = [];
  const groups = shuffle([...byGroup.keys()], random);

  if (!mobile) {
    for (const gid of groups) {
      const pool = shuffle([...byGroup.get(gid)], random);
      pool.sort((a, b) => {
        const sa = 2 * !previousIds.has(a.id) + 4 * !basins.has(basinKey(a));
        const sb = 2 * !previousIds.has(b.id) + 4 * !basins.has(basinKey(b));
        return sb - sa;
      });
      const chosen = pool[0];
      if (chosen) {
        selected.push(chosen);
        basins.add(basinKey(chosen));
      }
    }
    return selected;
  }

  // Mobile: 8 picks across tiers and groups.
  const selectedGroups = new Set();
  const candidates = shuffle([...eligible], random);
  for (const [tier, quota] of MOBILE_TIERS) {
    let pickedForTier = 0;
    while (pickedForTier < quota && selected.length < targetCount) {
      let best = null;
      let bestScore = -1;
      for (const fish of candidates) {
        if (fish.tier !== tier || selectedGroups.has(fish.groupId)) continue;
        const score = 4 * !basins.has(basinKey(fish)) + 2 * !previousIds.has(fish.id);
        if (score > bestScore) {
          best = fish;
          bestScore = score;
        }
      }
      if (!best) break;
      selected.push(best);
      selectedGroups.add(best.groupId);
      basins.add(basinKey(best));
      pickedForTier++;
    }
  }
  return selected;
}

// Deterministic basin-gravity + blue-noise repulsion layout for frameless map nodes.
export function layoutMapExhibits(items, { viewportWidth, viewportHeight, safeZones = [], nodeWidth = 128, nodeHeight = 84, contentInsets = {} }) {
  const minX = contentInsets.left ?? 14;
  const minY = contentInsets.top ?? 14;
  const maxX = Math.max(minX, viewportWidth - (contentInsets.right ?? 14) - nodeWidth);
  const maxY = Math.max(minY, viewportHeight - (contentInsets.bottom ?? 14) - nodeHeight);
  const cx = viewportWidth / 2;
  const cy = viewportHeight / 2;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  const placed = items.map((item, idx) => {
    const dx = item.anchorX - cx;
    const dy = item.anchorY - cy;
    const len = Math.hypot(dx, dy) || 1;
    const angle = Math.atan2(dy, dx) + ((idx % 3) - 1) * 0.48;
    const spread = Math.min(130, Math.max(54, len * 0.22));
    return {
      id: item.id,
      anchorX: item.anchorX,
      anchorY: item.anchorY,
      x: clamp(item.anchorX + Math.cos(angle) * spread - nodeWidth / 2, minX, maxX),
      y: clamp(item.anchorY + Math.sin(angle) * spread - nodeHeight / 2, minY, maxY),
    };
  });

  const gapX = nodeWidth + 18;
  const gapY = nodeHeight + 20;

  for (let iter = 0; iter < 70; iter++) {
    // 1. Node-to-node box repulsion
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        const a = placed[i];
        const b = placed[j];
        const dx = (a.x + nodeWidth / 2) - (b.x + nodeWidth / 2);
        const dy = (a.y + nodeHeight / 2) - (b.y + nodeHeight / 2);
        const ox = gapX - Math.abs(dx);
        const oy = gapY - Math.abs(dy);
        if (ox > 0 && oy > 0) {
          if (ox < oy) {
            const push = ox * 0.52 * (dx >= 0 ? 1 : -1);
            a.x += push;
            b.x -= push;
          } else {
            const push = oy * 0.52 * (dy >= 0 ? 1 : -1);
            a.y += push;
            b.y -= push;
          }
        }
      }
    }

    // 2. Safe-zone repulsion (HUD title, L-number button, bottom nav, SA locator)
    for (const p of placed) {
      for (const z of safeZones) {
        const ax = p.x + nodeWidth / 2;
        const ay = p.y + nodeHeight / 2;
        const zx = (z.left + z.right) / 2;
        const zy = (z.top + z.bottom) / 2;
        const halfW = nodeWidth / 2 + (z.right - z.left) / 2 + 10;
        const halfH = nodeHeight / 2 + (z.bottom - z.top) / 2 + 10;
        const dx = ax - zx;
        const dy = ay - zy;
        const ox = halfW - Math.abs(dx);
        const oy = halfH - Math.abs(dy);
        if (ox > 0 && oy > 0) {
          if (ox < oy) p.x += (dx >= 0 ? ox : -ox) * 0.85;
          else p.y += (dy >= 0 ? oy : -oy) * 0.85;
        }
      }

      // 3. Gentle basin-anchor gravity during early passes only; final passes settle pure repulsion
      if (iter < 55) {
        const targetX = p.anchorX - nodeWidth / 2;
        const targetY = p.anchorY - nodeHeight / 2;
        p.x += (targetX - p.x) * 0.02;
        p.y += (targetY - p.y) * 0.02;
      }

      // 4. Clamp to viewport
      p.x = clamp(p.x, minX, maxX);
      p.y = clamp(p.y, minY, maxY);
    }
  }

  // Strict post-layout invariant: never allow overlap; cull excess nodes on smaller viewports.
  const maxVisible = Math.min(placed.length, Math.max(4, Math.floor((viewportWidth * viewportHeight) / 56000)));
  const minClearX = nodeWidth + 14;
  const minClearY = nodeHeight + 14;
  const accepted = [];

  for (const p of placed) {
    if (accepted.length >= maxVisible) {
      p.visible = false;
      continue;
    }
    const hitsSafe = safeZones.some(z =>
      p.x < z.right + 8 && p.x + nodeWidth > z.left - 8 &&
      p.y < z.bottom + 8 && p.y + nodeHeight > z.top - 8
    );
    const hitsNode = accepted.some(o =>
      Math.abs((p.x + nodeWidth / 2) - (o.x + nodeWidth / 2)) < minClearX &&
      Math.abs((p.y + nodeHeight / 2) - (o.y + nodeHeight / 2)) < minClearY
    );
    p.visible = !hitsSafe && !hitsNode;
    if (p.visible) accepted.push(p);
  }

  return placed;
}

// Separate coincident markers in screen space while retaining their source
// coordinates for the provenance inset and camera framing.
export function spaceMapPins(points, scale) {
  const placed = [];
  const directions = [[1, 0], [-1, 0], [0, -1], [0, 1], [1, -1], [-1, 1], [1, 1], [-1, -1]];
  const gap = 11 / scale;
  for (const point of points) {
    const isFree = ({ x, y }) => placed.every(other => Math.hypot(x - other.x, y - other.y) >= gap * .98);
    let marker = point;
    for (let step = 1; step <= 3 && !isFree(marker); step++) {
      marker = directions.map(([dx, dy]) => ({
        x: point.x + dx * gap * step,
        y: point.y + dy * gap * step,
      })).find(isFree) ?? point;
    }
    placed.push(marker);
  }
  return placed;
}

const MOBILE_TIERS = [[1, 2], [2, 1], [3, 1]];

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
  const targetCount = mobile ? 4 : 12;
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
    return selected.slice(0, targetCount);
  }

  // Mobile: 4 picks across tiers and groups.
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

// Keep a continuous opening over the Amazon. The guides describe a loose arc;
// the actual specimen positions follow the basin anchors and avoid the HUD.
export function layoutMapExhibits(items, {
  viewportWidth: width, viewportHeight: height, safeZones = [],
  nodeWidth, nodeHeight, contentInsets = {},
}) {
  const portrait = width <= 700 && height > width;
  const short = height <= 500;
  const guides = portrait
    ? [[.25,.25], [.74,.30], [.69,.76], [.28,.69]]
    : short
      ? [[.18,.42], [.80,.31], [.29,.74], [.72,.68]]
      : [[.21,.30], [.81,.25], [.13,.59], [.90,.52], [.37,.14],
         [.63,.12], [.34,.74], [.72,.72], [.53,.81], [.88,.78],
         [.12,.80], [.49,.08]];
  const limit = portrait || short ? 4 : Math.min(12, Math.max(6, Math.round(width * height / 92000)));
  const left = contentInsets.left ?? 14;
  const top = contentInsets.top ?? 14;
  const right = width - (contentInsets.right ?? 14) - nodeWidth;
  const bottom = height - (contentInsets.bottom ?? 14) - nodeHeight;
  const blocked = [...safeZones, {
    left: width * .37, right: width * .62, top: height * .37, bottom: height * .55,
  }];
  const placed = [];
  const available = items.slice();
  for (const [gx, gy] of guides.slice(0, limit)) {
    if (!available.length) break;
    const cx = width * gx, cy = height * gy;
    available.sort((a,b) => Math.hypot(a.anchorX - cx, a.anchorY - cy)
      - Math.hypot(b.anchorX - cx, b.anchorY - cy));
    const fish = available[0];
    const targetX = cx + (fish.anchorX - cx) * .08 - nodeWidth / 2;
    const targetY = cy + (fish.anchorY - cy) * .08 - nodeHeight / 2;
    let best = null;
    for (let y = top; y <= bottom; y += 12) {
      for (let x = left; x <= right; x += 12) {
        const distance = (x - targetX) ** 2 + (y - targetY) ** 2;
        if (best && distance >= best.distance) continue;
        if (blocked.some(r => x < r.right + 9 && x + nodeWidth > r.left - 9
          && y < r.bottom + 9 && y + nodeHeight > r.top - 9)) continue;
        best = { x, y, distance };
      }
    }
    if (!best) break;
    const { x, y } = best;
    available.shift();
    placed.push({ id: fish.id, x, y, visible: true });
    blocked.push({ left: x - 6, top: y - 6, right: x + nodeWidth + 6, bottom: y + nodeHeight + 6 });
  }
  return placed.concat(available.map(({ id }) => ({ id, visible: false, x: 0, y: 0 })));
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

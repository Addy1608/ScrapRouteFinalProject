/** Geographic helpers + grid A* (free visual routing — not turn-by-turn road data). */

export function haversineKm(a, b) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(Math.min(1, x)));
}

/** Greedy nearest-neighbour ordering (classic fast TSP heuristic). */
export function nearestNeighborOrder(points) {
  const n = points.length;
  if (n <= 1) return points.map((_, i) => i);
  const unvisited = new Set(Array.from({ length: n }, (_, i) => i));
  unvisited.delete(0);
  const order = [0];
  let cur = 0;
  while (unvisited.size) {
    let bestJ = null;
    let bestD = Infinity;
    for (const j of unvisited) {
      const d = haversineKm(points[cur], points[j]);
      if (d < bestD) {
        bestD = d;
        bestJ = j;
      }
    }
    unvisited.delete(bestJ);
    order.push(bestJ);
    cur = bestJ;
  }
  return order;
}

/**
 * A* on an 8-connected lat/lng grid between two points (approximate path for map highlight).
 */
export function astarGridPath(start, end, gridCols = 22, gridRows = 22) {
  const pad = 0.003;
  const minLat = Math.min(start.lat, end.lat) - pad;
  const maxLat = Math.max(start.lat, end.lat) + pad;
  const minLng = Math.min(start.lng, end.lng) - pad;
  const maxLng = Math.max(start.lng, end.lng) + pad;

  const cellW = (maxLng - minLng) / gridCols;
  const cellH = (maxLat - minLat) / gridRows;

  const center = (i, j) => ({
    lat: minLat + (j + 0.5) * cellH,
    lng: minLng + (i + 0.5) * cellW,
  });

  const nearestIdx = (pt) => {
    let bi = 0;
    let bj = 0;
    let bd = Infinity;
    for (let j = 0; j < gridRows; j++) {
      for (let i = 0; i < gridCols; i++) {
        const c = center(i, j);
        const d = haversineKm(pt, c);
        if (d < bd) {
          bd = d;
          bi = i;
          bj = j;
        }
      }
    }
    return { i: bi, j: bj };
  };

  const startN = nearestIdx(start);
  const endN = nearestIdx(end);
  const key = (i, j) => `${i},${j}`;

  const hCost = (i, j) => {
    const c = center(i, j);
    return haversineKm(c, end);
  };

  const neighbors = (i, j) => {
    const out = [];
    for (let di = -1; di <= 1; di++) {
      for (let dj = -1; dj <= 1; dj++) {
        if (di === 0 && dj === 0) continue;
        const ni = i + di;
        const nj = j + dj;
        if (ni >= 0 && ni < gridCols && nj >= 0 && nj < gridRows) out.push([ni, nj]);
      }
    }
    return out;
  };

  const open = new Map();
  const gScore = new Map();
  const startKey = key(startN.i, startN.j);
  gScore.set(startKey, 0);
  open.set(startKey, { i: startN.i, j: startN.j, f: hCost(startN.i, startN.j) });

  const came = new Map();
  let iterations = 0;
  const maxIter = gridCols * gridRows * 10;

  while (open.size && iterations < maxIter) {
    iterations++;
    let minF = Infinity;
    let minK = null;
    for (const [k, v] of open) {
      if (v.f < minF) {
        minF = v.f;
        minK = k;
      }
    }
    const cur = open.get(minK);
    open.delete(minK);
    const { i, j } = cur;

    if (i === endN.i && j === endN.j) {
      const pathCells = [];
      let ck = minK;
      while (ck) {
        const parts = ck.split(",");
        const ci = Number(parts[0]);
        const cj = Number(parts[1]);
        pathCells.push(center(ci, cj));
        ck = came.get(ck) || null;
      }
      pathCells.reverse();
      return [{ lat: start.lat, lng: start.lng }, ...pathCells, { lat: end.lat, lng: end.lng }];
    }

    for (const [ni, nj] of neighbors(i, j)) {
      const nk = key(ni, nj);
      const ca = center(i, j);
      const nb = center(ni, nj);
      const step = haversineKm(
        { lat: ca.lat, lng: ca.lng },
        { lat: nb.lat, lng: nb.lng }
      );
      const tentative = (gScore.get(minK) ?? Infinity) + step;
      if (tentative < (gScore.get(nk) ?? Infinity)) {
        came.set(nk, minK);
        gScore.set(nk, tentative);
        const f = tentative + hCost(ni, nj);
        open.set(nk, { i: ni, j: nj, f });
      }
    }
  }

  return [
    { lat: start.lat, lng: start.lng },
    { lat: end.lat, lng: end.lng },
  ];
}

/** Chain A* segments along an ordered list of lat/lng points. */
export function buildOptimizedPolyline(orderedPoints) {
  if (orderedPoints.length < 2) return orderedPoints.slice();
  const out = [];
  for (let k = 0; k < orderedPoints.length - 1; k++) {
    const a = orderedPoints[k];
    const b = orderedPoints[k + 1];
    const seg = astarGridPath(a, b);
    if (k > 0 && seg.length) seg.shift();
    out.push(...seg);
  }
  return out;
}

/** Straight-line polyline in listing order (shown faint vs optimized). */
export function buildStraightPolyline(points) {
  return points.map((p) => ({ lat: p.lat, lng: p.lng }));
}

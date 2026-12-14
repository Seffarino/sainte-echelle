// Empaquetage d'atlas : MaxRects, heuristique « meilleur petit côté » (BSSF), sans rotation.
// Essaie les tailles en puissances de deux de la plus petite à la plus grande.

function maxRects(rects, W, H) {
  let libres = [{ x: 0, y: 0, w: W, h: H }];
  const places = new Map();
  const tri = [...rects].sort((a, b) => Math.max(b.w, b.h) - Math.max(a.w, a.h) || b.w * b.h - a.w * a.h || (a.id < b.id ? -1 : 1));
  for (const r of tri) {
    let meilleur = null, bc = Infinity, bl = Infinity;
    for (const f of libres) {
      if (r.w > f.w || r.h > f.h) continue;
      const dc = Math.min(f.w - r.w, f.h - r.h), dl = Math.max(f.w - r.w, f.h - r.h);
      if (dc < bc || (dc === bc && dl < bl)) { meilleur = f; bc = dc; bl = dl; }
    }
    if (!meilleur) return null;
    const n = { x: meilleur.x, y: meilleur.y, w: r.w, h: r.h };
    places.set(r.id, n);
    const suivants = [];
    for (const f of libres) {
      if (n.x >= f.x + f.w || n.x + n.w <= f.x || n.y >= f.y + f.h || n.y + n.h <= f.y) { suivants.push(f); continue; }
      if (n.x > f.x) suivants.push({ x: f.x, y: f.y, w: n.x - f.x, h: f.h });
      if (n.x + n.w < f.x + f.w) suivants.push({ x: n.x + n.w, y: f.y, w: f.x + f.w - n.x - n.w, h: f.h });
      if (n.y > f.y) suivants.push({ x: f.x, y: f.y, w: f.w, h: n.y - f.y });
      if (n.y + n.h < f.y + f.h) suivants.push({ x: f.x, y: n.y + n.h, w: f.w, h: f.y + f.h - n.y - n.h });
    }
    libres = suivants.filter((a, i) => !suivants.some((b, j) => {
      if (i === j) return false;
      const contient = b.x <= a.x && b.y <= a.y && b.x + b.w >= a.x + a.w && b.y + b.h >= a.y + a.h;
      if (!contient) return false;
      const egal = b.x === a.x && b.y === a.y && b.w === a.w && b.h === a.h;
      return !egal || j < i;
    }));
  }
  return places;
}

// rects : [{ id, w, h }] → { W, H, places: Map(id → { x, y, w, h }), remplissage }
export function empaqueter(rects, tailleMax = 4096) {
  const aire = rects.reduce((s, r) => s + r.w * r.h, 0);
  const tailles = [];
  for (let w = 128; w <= tailleMax; w *= 2) for (let h = w / 2; h <= w * 2 && h <= tailleMax; h *= 2) tailles.push([w, h]);
  tailles.sort((a, b) => a[0] * a[1] - b[0] * b[1] || b[0] - a[0]);
  for (const [W, H] of tailles) {
    if (W * H < aire) continue;
    if (rects.some(r => r.w > W || r.h > H)) continue;
    const places = maxRects(rects, W, H);
    if (places) return { W, H, places, remplissage: aire / (W * H) };
  }
  throw new Error(`atlas : impossible d'empaqueter ${rects.length} images dans ${tailleMax}×${tailleMax}`);
}

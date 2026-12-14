// Motifs gothiques paramétriques : arcs brisés, lobes, crochets, fleurons, pinacles,
// gâbles, vitraux, rosaces, statues, blasons.
// Palette de pierre attendue : { b: base, c: clair, s: sombre, enc: encre (contour) }.
import { f, clair, sombre, varie } from './core.mjs';

// Flèche (hauteur) d'un arc brisé de portée w ; k = rayon / portée (1 = arc équilatéral,
// 0.5 = plein cintre, > 1 = lancette).
export function hauteurArc(w, k = 1) {
  const r = k * w;
  return Math.sqrt(Math.max(0, r * r - (r - w / 2) ** 2));
}

// Points de l'arc brisé de (x, ys) à (x + w, ys), en passant par la clé.
export function arcBrise(x, ys, w, k = 1, n = 14) {
  const r = k * w, h = hauteurArc(w, k);
  const cg = x + r, cd = x + w - r;
  const aG = Math.atan2(h, w / 2 - r), aD = Math.atan2(h, r - w / 2);
  const pts = [];
  for (let i = 0; i <= n; i++) { const t = Math.PI + (aG - Math.PI) * i / n; pts.push([cg + r * Math.cos(t), ys - r * Math.sin(t)]); }
  for (let i = 1; i <= n; i++) { const t = aD * (1 - i / n); pts.push([cd + r * Math.cos(t), ys - r * Math.sin(t)]); }
  return pts;
}

// Ouverture en arc brisé : y = clé (sommet), h = hauteur totale jusqu'au seuil.
export function fenetreBrisee(x, y, w, h, k = 1, n = 14) {
  const fl = hauteurArc(w, k);
  return [[x, y + h], ...arcBrise(x, y + fl, w, k, n), [x + w, y + h]];
}

// Arc concentrique intérieur (même centres, rayon réduit de t).
export function arcInterieur(x, ys, w, k, t, n = 14) {
  const wi = w - 2 * t;
  return arcBrise(x + t, ys, wi, (k * w - t) / wi, n);
}

// Bandeau d'archivolte entre l'arc extérieur et l'arc intérieur, piédroits jusqu'à yb.
export function bandeArc(x, ys, w, k, t, yb = ys, n = 14) {
  const ext = arcBrise(x, ys, w, k, n), int = arcInterieur(x, ys, w, k, t, n).reverse();
  return [[x, yb], ...ext, [x + w, yb], [x + w - t, yb], ...int, [x + t, yb]];
}

// Polylobe (trilobe, quadrilobe...) : contour extérieur des lobes.
export function lobes(cx, cy, R, n = 4, rotA = -Math.PI / 2, lobe, seg = 10) {
  const demi = Math.PI / n;
  lobe = lobe ?? Math.sin(demi) / (1 + Math.sin(demi)) + 0.04;
  const rl = lobe * R, d = R - rl;
  const s = d * Math.sin(demi);
  const rho = d * Math.cos(demi) + Math.sqrt(Math.max(0, rl * rl - s * s));
  const pts = [];
  for (let i = 0; i < n; i++) {
    const th = rotA + i * 2 * demi;
    const lx = cx + d * Math.cos(th), ly = cy + d * Math.sin(th);
    let a0 = Math.atan2(cy + rho * Math.sin(th - demi) - ly, cx + rho * Math.cos(th - demi) - lx);
    let a1 = Math.atan2(cy + rho * Math.sin(th + demi) - ly, cx + rho * Math.cos(th + demi) - lx);
    while (a1 < a0) a1 += 2 * Math.PI;
    let t = th;
    while (t < a0) t += 2 * Math.PI;
    if (t > a1) a1 -= 2 * Math.PI;
    for (let j = 0; j <= seg; j++) { const a = a0 + (a1 - a0) * j / seg; pts.push([lx + rl * Math.cos(a), ly + rl * Math.sin(a)]); }
  }
  return pts;
}

// Contour encré : la moitié extérieure du trait reste visible autour du remplissage posé ensuite.
export function contour(p, pts, encre, sw = 2) {
  p.poly(pts, { fill: encre, stroke: encre, sw, join: 'round' });
}

// Crochets (feuilles recourbées) le long d'un rampant, de (x1,y1) vers (x2,y2).
// cote = 1 : à gauche du sens de parcours ; -1 : à droite.
export function crochets(p, x1, y1, x2, y2, n, s, pal, cote = 1) {
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
  const nx = cote * uy, ny = -cote * ux;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const cx = x1 + dx * t + nx * s * 0.7, cy = y1 + dy * t + ny * s * 0.7;
    if (pal.enc) p.cercle(cx, cy, s + 0.8, { fill: pal.enc });
    p.cercle(cx, cy, s, { fill: pal.b });
    p.cercle(cx + ux * s * 0.55 + nx * s * 0.35, cy + uy * s * 0.55 + ny * s * 0.35, s * 0.62, { fill: pal.b });
    p.cercle(cx - ux * s * 0.15 - nx * s * 0.1, cy - uy * s * 0.15 - ny * s * 0.1, s * 0.42, { fill: pal.s });
    p.cercle(cx + ux * s * 0.5 + nx * s * 0.5, cy + uy * s * 0.5 + ny * s * 0.5, s * 0.3, { fill: pal.c });
  }
}

// Fleuron (épi sommital). Hauteur totale ≈ 2.1 s au-dessus de by.
export function fleuron(p, cx, by, s, pal, o = {}) {
  const yf = by - s * 0.95;
  const e = o.emi ? { emi: true } : {};
  if (pal.enc) p.path(`M${f(cx - s * 0.8)} ${f(yf + s * 0.15)}L${f(cx - s * 0.2)} ${f(by)}L${f(cx + s * 0.2)} ${f(by)}L${f(cx + s * 0.8)} ${f(yf + s * 0.15)}L${f(cx)} ${f(yf - s * 1.25)}Z`,
    { fill: pal.enc, stroke: pal.enc, sw: 1.6, join: 'round', ...e, ef: '#000' });
  p.rect(cx - s * 0.13, by - s * 0.9, s * 0.26, s * 0.9, { fill: pal.b, ...e });
  p.rect(cx - s * 0.13, by - s * 0.9, s * 0.1, s * 0.9, { fill: pal.c, ...e });
  p.path(`M${f(cx)} ${f(yf)}Q${f(cx - s * 0.45)} ${f(yf - s * 0.45)} ${f(cx - s * 0.78)} ${f(yf + s * 0.06)}Q${f(cx - s * 0.4)} ${f(yf + s * 0.04)} ${f(cx)} ${f(yf + s * 0.14)}Z`, { fill: pal.c, ...e });
  p.path(`M${f(cx)} ${f(yf)}Q${f(cx + s * 0.45)} ${f(yf - s * 0.45)} ${f(cx + s * 0.78)} ${f(yf + s * 0.06)}Q${f(cx + s * 0.4)} ${f(yf + s * 0.04)} ${f(cx)} ${f(yf + s * 0.14)}Z`, { fill: pal.s, ...e });
  p.ellipse(cx, yf + s * 0.06, s * 0.3, s * 0.12, { fill: pal.s, ...e });
  p.path(`M${f(cx - s * 0.26)} ${f(yf - s * 0.08)}Q${f(cx - s * 0.2)} ${f(yf - s * 0.7)} ${f(cx)} ${f(yf - s * 1.15)}Q${f(cx + s * 0.2)} ${f(yf - s * 0.7)} ${f(cx + s * 0.26)} ${f(yf - s * 0.08)}Z`, { fill: pal.b, ...e });
  p.path(`M${f(cx - s * 0.26)} ${f(yf - s * 0.08)}Q${f(cx - s * 0.2)} ${f(yf - s * 0.7)} ${f(cx)} ${f(yf - s * 1.15)}L${f(cx)} ${f(yf - s * 0.08)}Z`, { fill: pal.c, ...e });
}

// Pinacle : fût à lancette aveugle, gâblet, pyramide à crochets, fleuron.
export function pinacle(p, cx, by, w, h, pal, o = {}) {
  const hs = h * (o.fut ?? 0.38), x0 = cx - w / 2, yT = by - hs;
  const fs = o.fleuron ?? w * 0.3;
  const apex = by - h + fs * 2.1;
  const pw = w * 0.42;
  contour(p, [[x0, by], [x0, yT], [cx - pw, yT], [cx, apex], [cx + pw, yT], [x0 + w, yT], [x0 + w, by]], pal.enc, 2);
  p.rect(x0, yT, w / 2, hs, { fill: pal.c });
  p.rect(cx, yT, w / 2, hs, { fill: pal.b });
  const lw = w * 0.4;
  p.poly(fenetreBrisee(cx - lw / 2, yT + hs * 0.2, lw, hs * 0.62, 1), { fill: pal.s });
  p.poly(fenetreBrisee(cx - lw / 2 + 1, yT + hs * 0.2 + 1.5, lw - 2, hs * 0.62 - 1.5, 1), { fill: sombre(pal.s, 0.25) });
  // pyramide (face éclairée à gauche)
  p.poly([[cx - pw, yT], [cx, apex], [cx, yT]], { fill: pal.c });
  p.poly([[cx, yT], [cx, apex], [cx + pw, yT]], { fill: pal.s });
  // gâblet devant la base de la pyramide
  const gh = w * 0.8;
  p.poly([[x0 - 1, yT + 1], [cx, yT - gh], [x0 + w + 1, yT + 1]], { fill: pal.enc });
  p.poly([[x0, yT], [cx, yT - gh + 1.5], [x0 + w, yT]], { fill: pal.b });
  p.poly([[x0, yT], [cx, yT - gh + 1.5], [cx, yT]], { fill: pal.c });
  p.poly([[cx - w * 0.18, yT - 1], [cx, yT - gh * 0.55], [cx + w * 0.18, yT - 1]], { fill: pal.s });
  p.rect(x0 - 1.5, yT, w + 3, 2.2, { fill: pal.s });
  const nc = Math.max(2, Math.round((yT - gh - apex) / (w * 0.42)));
  const cs = Math.max(1.4, w * 0.085);
  crochets(p, cx - pw * 0.55, yT - gh * 0.45, cx - 0.5, apex + fs * 0.25, nc, cs, pal, 1);
  crochets(p, cx + pw * 0.55, yT - gh * 0.45, cx + 0.5, apex + fs * 0.25, nc, cs, { ...pal, b: pal.s, c: pal.b, s: sombre(pal.s, 0.25) }, -1);
  fleuron(p, cx, apex + 1, fs, o.or ?? pal, { emi: o.emiFleuron });
}

// Gâble : pignon triangulaire ajouré au-dessus d'une travée.
export function gable(p, x, by, w, h, pal, o = {}) {
  const cx = x + w / 2, ap = by - h, ep = o.ep ?? 7;
  const k = h / (w / 2);
  contour(p, [[x, by], [cx, ap], [x + w, by]], pal.enc, 2.2);
  p.poly([[x, by], [cx, ap], [x + w, by]], { fill: pal.b });
  p.poly([[x, by], [cx, ap], [cx, ap + ep * 1.2], [x + ep * 1.1, by]], { fill: pal.c });
  // tympan en retrait
  const ix = x + ep * 1.6, iw = w - ep * 3.2, ih = iw / 2 * k;
  p.poly([[ix, by], [cx, by - ih], [ix + iw, by]], { fill: pal.s });
  p.poly([[ix + 2, by], [cx, by - ih + 3], [ix + iw - 2, by]], { fill: o.tympan ?? sombre(pal.b, 0.08) });
  p.poly([[ix + 2, by], [cx, by - ih + 3], [ix + 5, by]], { fill: pal.s, op: 0.5 });
  if (o.motif) o.motif(cx, by - ih * 0.42, ih);
  // larmier de base
  p.rect(x - 2, by - 3, w + 4, 3, { fill: pal.s });
  p.rect(x - 2, by - 3, w + 4, 1, { fill: pal.c });
  const nc = Math.max(3, Math.round(h / 11));
  const cs = o.crochet ?? 2.6;
  crochets(p, x + 3, by - 4, cx - 1, ap + 6, nc, cs, pal, 1);
  crochets(p, x + w - 3, by - 4, cx + 1, ap + 6, nc, cs, { ...pal, b: pal.s, c: pal.b, s: sombre(pal.s, 0.25) }, -1);
  fleuron(p, cx, ap + 2, o.fleuron ?? 8, o.or ?? pal, { emi: o.emiFleuron });
}

// Vitrail mosaïque découpé à la forme pts ; bb = [x, y, w, h].
// pal : { plomb, fond: [...], bord: [c1, c2], med: [...] }.
export function vitrail(p, R, pts, [x, y, w, h], pal, o = {}) {
  const cell = o.cell ?? 6, lum = o.lum ?? 0.5;
  const clip = p.decoupe(() => p.poly(pts));
  const v = c => ({ fill: c, emi: true, ef: clair(c, lum) });
  p.g({ clip }, () => {
    p.rect(x, y, w, h, { fill: pal.plomb });
    for (let yy = y; yy < y + h; yy += cell) {
      for (let xx = x; xx < x + w; xx += cell) p.rect(xx + 0.6, yy + 0.6, cell - 1.2, cell - 1.2, v(varie(R.pick(pal.fond), R, 0.12)));
    }
    const bw = Math.max(3, Math.min(6, w * 0.13));
    let i = 0;
    for (let yy = y; yy < y + h; yy += cell, i++) {
      for (const bx of [x, x + w - bw]) p.rect(bx + 0.6, yy + 0.6, bw - 1.2, cell - 1.2, v(pal.bord[i % 2]));
    }
    const mr = Math.max(4, (w - 2 * bw) * 0.34);
    const pas = mr * 2.8;
    let k = 0;
    for (let my = y + h - mr * 1.5; my - mr > y + mr * 0.6; my -= pas, k++) {
      const mx = x + w / 2;
      const c1 = pal.med[k % pal.med.length], c2 = pal.med[(k + 1) % pal.med.length];
      p.cercle(mx, my, mr + 1.2, { fill: pal.plomb });
      if (k % 2 === 0) {
        p.cercle(mx, my, mr, v(c1));
        p.cercle(mx, my, mr * 0.66, { fill: pal.plomb });
        p.cercle(mx, my, mr * 0.58, v(c2));
      } else {
        p.poly(lobes(mx, my, mr, 4, -Math.PI / 4), v(c1));
        p.cercle(mx, my, mr * 0.42, { fill: pal.plomb });
        p.cercle(mx, my, mr * 0.34, v(c2));
      }
    }
    for (let yy = y + h - 2; yy > y; yy -= (o.barre ?? 24)) p.rect(x, yy - 1, w, 1.4, { fill: pal.plomb });
    p.ligne(x + w * 0.15, y + h * 0.5, x + w * 0.55, y + h * 0.3, { stroke: '#ffffff', sw: 1.2, op: 0.12 });
  });
}

// Rosace : pétales en lancettes rayonnantes, oculi, cœur polylobé.
// pal : pierre { b, c, s, enc } + plomb + verres [bleu, rouge, or, vert].
export function rosace(p, cx, cy, r, pal, o = {}) {
  const n = o.n ?? 12, trait = o.trait ?? 2.4, lum = o.lum ?? 0.45;
  const v = c => ({ fill: c, emi: true, ef: clair(c, lum) });
  p.cercle(cx, cy, r + 8, { fill: pal.enc });
  p.cercle(cx, cy, r + 6.5, { fill: pal.s });
  p.cercle(cx, cy, r + 4.5, { fill: pal.c });
  p.cercle(cx, cy, r + 2, { fill: pal.b });
  p.cercle(cx, cy, r, { fill: sombre(pal.b, 0.18) });
  const r0 = r * 0.32, r1 = r * 0.93;
  const ws = 2 * Math.PI * r1 * 0.8 / n * 0.62, fl = hauteurArc(ws, 1), rs = r1 - fl;
  const wb = 2 * Math.PI * r0 / n * 0.55;
  const local = [[r0, -wb / 2], ...arcBrise(0, 0, ws, 1, 10).map(([ax, ay]) => [rs - ay, ax - ws / 2]), [r0, wb / 2]];
  const verres = pal.verres;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + i * 2 * Math.PI / n;
    const ca = Math.cos(a), sa = Math.sin(a);
    const W = ([u, w]) => [cx + u * ca - w * sa, cy + u * sa + w * ca];
    const petale = local.map(W);
    p.poly(petale, v(verres[i % 2]));
    const interieur = local.map(([u, w]) => [r0 + (u - r0) * 0.5 + (r1 - r0) * 0.3, w * 0.42]).map(W);
    p.poly(interieur, v(verres[2]));
    const [lx0, ly0] = W([r0 + 2, 0]), [lx1, ly1] = W([r0 + (r1 - r0) * 0.3, 0]);
    p.ligne(lx0, ly0, lx1, ly1, { stroke: pal.plomb, sw: 0.9 });
    p.poly(petale, { fill: 'none', stroke: pal.b, sw: trait, join: 'round' });
    const ao = a + Math.PI / n, ro = r * 0.83, rr = r * 0.085;
    const ox = cx + ro * Math.cos(ao), oy = cy + ro * Math.sin(ao);
    p.cercle(ox, oy, rr, v(verres[3]));
    p.cercle(ox, oy, rr, { fill: 'none', stroke: pal.b, sw: trait * 0.8 });
  }
  p.cercle(cx, cy, r0 + 2, { fill: pal.b });
  p.poly(lobes(cx, cy, r0 * 0.88, 6, -Math.PI / 2), v(verres[1]));
  p.cercle(cx, cy, r0 * 0.36, v(verres[2]));
  p.cercle(cx, cy, r0 * 0.36, { fill: 'none', stroke: pal.b, sw: 1.6 });
  p.cercle(cx, cy, r - 1, { fill: 'none', stroke: pal.b, sw: trait * 1.2 });
  p.cercle(cx + 1.5, cy + 2, r - 3, { fill: 'none', stroke: '#000', sw: 3, op: 0.18 });
}

// Statue drapée (saint, gardien, noble). pal : { b, c, s, enc }.
export function statue(p, cx, by, h, pal, o = {}) {
  const hw = h * 0.17, yS = by - h * 0.78;
  const robe = [[cx - hw * 0.72, yS], [cx + hw * 0.72, yS], [cx + hw * 0.95, by - h * 0.25], [cx + hw * 1.12, by], [cx - hw * 1.12, by], [cx - hw * 0.95, by - h * 0.25]];
  const hr = h * 0.075;
  if (o.aureole) p.cercle(cx, yS - hr * 1.1, hr * 1.75, { fill: o.aureole, emi: !!o.emiAureole });
  if (pal.enc) {
    contour(p, robe, pal.enc, 1.6);
    p.cercle(cx, yS - hr * 0.9, hr + 0.8, { fill: pal.enc });
  }
  p.poly(robe, { fill: pal.b });
  p.poly([[cx, yS], [cx + hw * 0.72, yS], [cx + hw * 0.95, by - h * 0.25], [cx + hw * 1.12, by], [cx, by]], { fill: pal.s, op: 0.55 });
  for (const t of [-0.55, -0.15, 0.3, 0.7]) p.ligne(cx + hw * t * 0.55, yS + h * 0.22, cx + hw * t * 1.05, by - 1, { stroke: pal.s, sw: 0.8, op: 0.85 });
  p.ellipse(cx, yS + h * 0.2, hw * 0.6, h * 0.05, { fill: pal.c });
  if (o.livre) p.rect(cx - hw * 0.32, yS + h * 0.11, hw * 0.64, h * 0.09, { fill: o.livre });
  if (o.epee) p.rect(cx + hw * 0.5, yS - h * 0.05, 1.4, h * 0.7, { fill: o.epee });
  p.path(`M${f(cx - hr * 1.25)} ${f(yS + 1)}Q${f(cx - hr * 1.35)} ${f(yS - hr * 2.3)} ${f(cx)} ${f(yS - hr * 2.15)}Q${f(cx + hr * 1.35)} ${f(yS - hr * 2.3)} ${f(cx + hr * 1.25)} ${f(yS + 1)}Z`, { fill: pal.s });
  p.cercle(cx, yS - hr * 0.95, hr * 0.82, { fill: pal.c });
  p.cercle(cx + hr * 0.25, yS - hr * 0.85, hr * 0.55, { fill: pal.b, op: 0.6 });
}

// Blason à l'échelle d'or (emblème de Sainte-Échelle). pal : { champ, or, orS }.
export function blason(p, cx, cy, s, pal, o = {}) {
  const w = s, h = s * 1.15, x0 = cx - w / 2, y0 = cy - h / 2;
  const d = `M${f(x0)} ${f(y0)}L${f(x0 + w)} ${f(y0)}L${f(x0 + w)} ${f(y0 + h * 0.45)}Q${f(x0 + w)} ${f(y0 + h * 0.85)} ${f(cx)} ${f(y0 + h)}Q${f(x0)} ${f(y0 + h * 0.85)} ${f(x0)} ${f(y0 + h * 0.45)}Z`;
  if (o.enc) p.path(d, { fill: o.enc, stroke: o.enc, sw: 3, join: 'round' });
  p.path(d, { fill: pal.champ });
  p.path(`M${f(cx)} ${f(y0)}L${f(x0 + w)} ${f(y0)}L${f(x0 + w)} ${f(y0 + h * 0.45)}Q${f(x0 + w)} ${f(y0 + h * 0.85)} ${f(cx)} ${f(y0 + h)}Z`, { fill: '#000', op: 0.18 });
  const lw = w * 0.38, lx = cx - lw / 2, ly0 = y0 + h * 0.14, ly1 = y0 + h * 0.8, t = Math.max(1, s * 0.075);
  p.rect(lx, ly0, t, ly1 - ly0, { fill: pal.or });
  p.rect(lx + lw - t, ly0, t, ly1 - ly0, { fill: pal.orS ?? pal.or });
  for (let i = 0; i < 4; i++) p.rect(lx, ly0 + (i + 0.6) * (ly1 - ly0) / 4.4, lw, t * 0.85, { fill: pal.or });
  p.path(d, { fill: 'none', stroke: pal.or, sw: Math.max(1, s * 0.06) });
}

// Colonnette avec chapiteau à crochets et base.
export function colonnette(p, x, y1, y2, w, pal) {
  p.rect(x, y1, w, y2 - y1, { fill: pal.b });
  p.rect(x, y1, w * 0.35, y2 - y1, { fill: pal.c });
  p.rect(x + w * 0.72, y1, w * 0.28, y2 - y1, { fill: pal.s });
  p.rect(x - w * 0.6, y1 - 3, w * 2.2, 3, { fill: pal.b });
  p.rect(x - w * 0.6, y1 - 3, w * 2.2, 0.9, { fill: pal.c });
  p.poly([[x - w * 0.45, y1], [x + w * 1.45, y1], [x + w, y1 + 4.5], [x, y1 + 4.5]], { fill: pal.c });
  p.poly([[x + w * 0.5, y1], [x + w * 1.45, y1], [x + w, y1 + 4.5], [x + w * 0.5, y1 + 4.5]], { fill: pal.s, op: 0.6 });
  p.rect(x - w * 0.5, y2 - 3.5, w * 2, 3.5, { fill: pal.b });
  p.rect(x - w * 0.5, y2 - 3.5, w * 2, 1, { fill: pal.c });
}

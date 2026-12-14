// Matériaux procéduraux : pierre appareillée, planches, bardage, tôle, enduit, ardoises,
// poutres, salissures. Tous déterministes (R = générateur seedé par le nom de la pièce).
import { f, clair, sombre, varie } from './core.mjs';

// Pierre de taille en assises. Raccord sans couture entre pièces voisines :
//  - assises paires : joint vertical exactement sur le bord de l'emprise ;
//  - assises impaires : bloc « à cheval » de `liaison` px de chaque côté, couleur de base.
export function appareil(p, R, x, y, w, h, o) {
  const { base, cl, so, joint, assise = 16, min = 18, max = 38, liaison = 12, v = 0.05, relief = 1, decale = 0 } = o;
  p.rect(x, y, w, h, { fill: joint });
  const n = Math.ceil(h / assise - 0.001);
  for (let r = 0; r < n; r++) {
    const yy = y + r * assise, hh = Math.min(assise, y + h - yy);
    const impair = (r + decale) % 2 === 1;
    const blocs = [];
    if (impair && w < 2 * liaison + min * 0.8) blocs.push([x, x + w, true, true, base]);
    else {
      let xx = x;
      const fin = impair ? x + w - liaison : x + w;
      if (impair) { blocs.push([x, x + liaison, true, false, base]); xx = x + liaison; }
      while (xx < fin - 0.01) {
        let bw = R.r(min, max);
        if (fin - (xx + bw) < min * 0.7) bw = fin - xx;
        bw = Math.min(bw, fin - xx);
        blocs.push([xx, xx + bw, false, false, varie(base, R, v)]);
        xx += bw;
      }
      if (impair) blocs.push([x + w - liaison, x + w, false, true, base]);
    }
    for (const [x0, x1, bg, bd, c] of blocs) {
      const a = bg ? x0 : x0 + 0.5, b = bd ? x1 : x1 - 0.5;
      p.rect(a, yy + 0.5, b - a, hh - 1, { fill: c });
      if (relief) {
        p.rect(a, yy + 0.5, b - a, 1, { fill: cl, op: 0.5 * relief });
        p.rect(a, yy + hh - 1.5, b - a, 1, { fill: so, op: 0.4 * relief });
      }
    }
  }
}

// Planches verticales irrégulières (bidonville).
export function planches(p, R, x, y, w, h, o) {
  const { bois, joint = '#17110d', min = 9, max = 17, noeuds = 0.35, irreg = 0 } = o;
  p.rect(x, y, w, h, { fill: joint });
  let xx = x;
  while (xx < x + w - 0.01) {
    let pw = R.r(min, max);
    if (x + w - (xx + pw) < min * 0.6) pw = x + w - xx;
    pw = Math.min(pw, x + w - xx);
    const c = varie(R.pick(bois), R, 0.05);
    const t = y + R.r(0, irreg), b = y + h - R.r(0, irreg);
    p.rect(xx + 0.5, t, pw - 1, b - t, { fill: c });
    p.rect(xx + 0.5, t, 1, b - t, { fill: clair(c, 0.16), op: 0.6 });
    p.rect(xx + pw - 1.7, t, 1.2, b - t, { fill: sombre(c, 0.3), op: 0.5 });
    const nv = R.i(1, 3);
    for (let k = 0; k < nv; k++) {
      const gx = xx + R.r(2.5, Math.max(2.6, pw - 2.5)), y0 = t + R.r(0, h * 0.35), y1 = b - R.r(0, h * 0.35);
      p.path(`M${f(gx)} ${f(y0)}Q${f(gx + R.r(-1.5, 1.5))} ${f((y0 + y1) / 2)} ${f(gx + R.r(-1, 1))} ${f(y1)}`,
        { fill: 'none', stroke: sombre(c, 0.3), sw: 0.6, op: 0.7 });
    }
    if (R.chance(noeuds) && b - t > 20) {
      p.ellipse(xx + pw / 2 + R.r(-1.5, 1.5), R.r(t + 8, b - 8), R.r(1.2, 2), R.r(2.2, 3.4), { fill: sombre(c, 0.42) });
    }
    xx += pw;
  }
}

// Bardage de planches horizontales clouées.
export function bardage(p, R, x, y, w, h, o) {
  const { bois, joint = '#17110d', min = 8, max = 12 } = o;
  p.rect(x, y, w, h, { fill: joint });
  let yy = y;
  while (yy < y + h - 0.01) {
    let bh = R.r(min, max);
    if (y + h - (yy + bh) < min * 0.6) bh = y + h - yy;
    bh = Math.min(bh, y + h - yy);
    let xx = x;
    while (xx < x + w - 0.01) {
      let L = R.r(36, 100);
      if (x + w - (xx + L) < 18) L = x + w - xx;
      L = Math.min(L, x + w - xx);
      const c = varie(R.pick(bois), R, 0.06);
      p.rect(xx + 0.5, yy + 0.5, L - 1, bh - 1, { fill: c });
      p.rect(xx + 0.5, yy + 0.5, L - 1, 0.9, { fill: clair(c, 0.18), op: 0.6 });
      p.rect(xx + 0.5, yy + bh - 2.1, L - 1, 1.6, { fill: sombre(c, 0.38), op: 0.7 });
      const gy = yy + bh * R.r(0.35, 0.6);
      p.ligne(xx + 2, gy, xx + L - 2, gy + R.r(-0.8, 0.8), { stroke: sombre(c, 0.25), sw: 0.5, op: 0.6 });
      if (L > 8) {
        p.cercle(xx + 2.5, yy + bh / 2, 0.8, { fill: '#0e0b09' });
        p.cercle(xx + L - 2.5, yy + bh / 2, 0.8, { fill: '#0e0b09' });
      }
      xx += L;
    }
    yy += bh;
  }
}

// Tôle ondulée rouillée (rapiéçage).
export function tole(p, R, x, y, w, h, o) {
  const { base, rouille = ['#8a4524', '#a5582c', '#6d371d'], pas = 4, angle = 0, rivets = true, ombre = true } = o;
  const cx = x + w / 2, cy = y + h / 2;
  p.g({ tf: angle ? `rotate(${f(angle)} ${f(cx)} ${f(cy)})` : undefined }, () => {
    if (ombre) p.rect(x + 1.5, y + 2, w, h, { fill: '#000', op: 0.35 });
    const clip = p.decoupe(() => p.rect(x, y, w, h));
    p.g({ clip }, () => {
      p.rect(x, y, w, h, { fill: base });
      for (let xx = x + 0.5; xx < x + w; xx += pas) {
        p.rect(xx, y, 1, h, { fill: clair(base, 0.2), op: 0.6 });
        p.rect(xx + pas / 2, y, 1.2, h, { fill: sombre(base, 0.28), op: 0.55 });
      }
      const n = R.i(3, 6);
      for (let k = 0; k < n; k++) {
        p.ellipse(R.r(x, x + w), R.r(y + h * 0.2, y + h), R.r(w * 0.05, w * 0.2), R.r(h * 0.05, h * 0.16),
          { fill: R.pick(rouille), op: R.r(0.3, 0.5), filter: p.flou(1.2) });
      }
      for (let k = 0, m = R.i(0, 3); k < m; k++) {
        const sx = R.r(x + 2, x + w - 2), sy = R.r(y, y + h * 0.5);
        const g = p.lin(0, sy, 0, sy + h * 0.5, [[0, rouille[0], 0.7], [1, rouille[0], 0]]);
        p.rect(sx, sy, R.r(1, 2.5), h * 0.5, { fill: g });
      }
      p.rect(x, y, w, 1.2, { fill: clair(base, 0.3), op: 0.7 });
      p.rect(x, y + h - 1.4, w, 1.4, { fill: sombre(base, 0.45), op: 0.8 });
    });
    if (rivets) {
      for (const [rx, ry] of [[x + 2.5, y + 2.5], [x + w - 2.5, y + 2.5], [x + 2.5, y + h - 2.5], [x + w - 2.5, y + h - 2.5]]) {
        p.cercle(rx, ry, 1.1, { fill: sombre(base, 0.55) });
        p.cercle(rx - 0.3, ry - 0.3, 0.45, { fill: clair(base, 0.4) });
      }
    }
  });
}

// Enduit / torchis taché.
export function enduit(p, R, x, y, w, h, o) {
  const { base, taches = 5, fissures = 1 } = o;
  p.rect(x, y, w, h, { fill: base });
  const clip = p.decoupe(() => p.rect(x, y, w, h));
  p.g({ clip }, () => {
    for (let k = 0; k < taches; k++) {
      p.ellipse(R.r(x, x + w), R.r(y, y + h), R.r(6, 22), R.r(5, 16),
        { fill: R.chance(0.5) ? clair(base, 0.1) : sombre(base, 0.12), op: R.r(0.35, 0.7), filter: p.flou(4) });
    }
    for (let k = 0; k < fissures; k++) {
      let fx = R.r(x + 4, x + w - 4), fy = R.r(y + 4, y + h * 0.6);
      const pts = [[fx, fy]];
      for (let s = 0, m = R.i(3, 6); s < m; s++) { fx += R.r(-3, 3); fy += R.r(2, 6); pts.push([fx, fy]); }
      p.pline(pts, { stroke: sombre(base, 0.4), sw: 0.6, op: 0.7 });
    }
  });
}

// Ardoises en rangées décalées. Motif périodique calé sur l'origine de la pièce :
// deux pièces dont la largeur est multiple de 32 px se raccordent sans couture.
export function ardoises(p, x, y, w, h, o) {
  const { couleurs, joint, rangee = 7, larg = 8, x0 = 0 } = o;
  p.rect(x, y, w, h, { fill: joint });
  const n = couleurs.length;
  for (let r = 0, yy = y; yy < y + h; r++, yy += rangee) {
    const dec = (r % 2) * larg / 2;
    const debut = Math.floor((x - x0 - dec) / larg) - 1;
    for (let k = debut; x0 + dec + k * larg < x + w; k++) {
      const xx = x0 + dec + k * larg;
      const c = couleurs[(((k * 3 + r * 5) % n) + n) % n];
      p.rect(xx + 0.5, yy, larg - 1, rangee - 0.6, { fill: c });
      p.rect(xx + 0.5, yy + rangee - 1.9, larg - 1, 1.3, { fill: sombre(c, 0.4), op: 0.65 });
    }
  }
}

// Poutre droite (horizontale ou verticale selon ses proportions).
export function poutre(p, R, x, y, w, h, o) {
  const { bois, chevilles = false } = o;
  const c = varie(bois, R, 0.05);
  p.rect(x, y, w, h, { fill: c });
  if (w >= h) {
    p.rect(x, y, w, Math.min(1.6, h * 0.25), { fill: clair(c, 0.22), op: 0.8 });
    p.rect(x, y + h - 1.6, w, 1.6, { fill: sombre(c, 0.45), op: 0.85 });
    for (let k = 0, m = Math.max(1, Math.floor(h / 4)); k < m; k++) {
      const gy = y + R.r(2, h - 2);
      p.ligne(x + R.r(0, w * 0.3), gy, x + w - R.r(0, w * 0.3), gy + R.r(-0.8, 0.8), { stroke: sombre(c, 0.3), sw: 0.5, op: 0.6 });
    }
    if (chevilles) { p.cercle(x + 3, y + h / 2, 1, { fill: clair(c, 0.3) }); p.cercle(x + w - 3, y + h / 2, 1, { fill: clair(c, 0.3) }); }
  } else {
    p.rect(x, y, Math.min(1.6, w * 0.25), h, { fill: clair(c, 0.22), op: 0.8 });
    p.rect(x + w - 1.6, y, 1.6, h, { fill: sombre(c, 0.45), op: 0.85 });
    for (let k = 0, m = Math.max(1, Math.floor(w / 4)); k < m; k++) {
      const gx = x + R.r(2, w - 2);
      p.ligne(gx, y + R.r(0, h * 0.3), gx + R.r(-0.8, 0.8), y + h - R.r(0, h * 0.3), { stroke: sombre(c, 0.3), sw: 0.5, op: 0.6 });
    }
    if (chevilles) { p.cercle(x + w / 2, y + 3, 1, { fill: clair(c, 0.3) }); p.cercle(x + w / 2, y + h - 3, 1, { fill: clair(c, 0.3) }); }
  }
}

// Poutre oblique d'épaisseur t entre deux points.
export function poutreDiag(p, R, x1, y1, x2, y2, t, o) {
  const c = varie(o.bois, R, 0.05);
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
  const nx = -dy / L * t / 2, ny = dx / L * t / 2;
  p.poly([[x1 + nx, y1 + ny], [x2 + nx, y2 + ny], [x2 - nx, y2 - ny], [x1 - nx, y1 - ny]], { fill: c });
  const s = ny < 0 ? 1 : -1; // côté « haut » éclairé
  p.ligne(x1 + nx * s * 0.8, y1 + ny * s * 0.8, x2 + nx * s * 0.8, y2 + ny * s * 0.8, { stroke: clair(c, 0.22), sw: 1, op: 0.8 });
  p.ligne(x1 - nx * s * 0.8, y1 - ny * s * 0.8, x2 - nx * s * 0.8, y2 - ny * s * 0.8, { stroke: sombre(c, 0.45), sw: 1.2, op: 0.8 });
}

export function salissure(p, x, y, w, h, couleur, op = 0.4, sens = 'bas') {
  const g = sens === 'bas'
    ? p.lin(0, y, 0, y + h, [[0, couleur, 0], [1, couleur, op]])
    : p.lin(0, y, 0, y + h, [[0, couleur, op], [1, couleur, 0]]);
  p.rect(x, y, w, h, { fill: g });
}

export function coulure(p, x, y, w, len, couleur, op = 0.35) {
  const g = p.lin(0, y, 0, y + len, [[0, couleur, op], [1, couleur, 0]]);
  p.path(`M${f(x)} ${f(y)}L${f(x + w)} ${f(y)}L${f(x + w * 0.75)} ${f(y + len)}L${f(x + w * 0.25)} ${f(y + len)}Z`, { fill: g });
}

export function mousse(p, R, x, y, w, couleurs, dens = 0.6) {
  const n = Math.round(w * dens);
  for (let i = 0; i < n; i++) p.cercle(x + R.r(0, w), y + R.r(-1.5, 1.5), R.r(0.8, 2.4), { fill: R.pick(couleurs), op: R.r(0.65, 1) });
}

export function ombrePortee(p, pts, dx, dy, op = 0.3, couleur = '#000') {
  p.poly(pts.map(([x, y]) => [x + dx, y + dy]), { fill: couleur, op });
}

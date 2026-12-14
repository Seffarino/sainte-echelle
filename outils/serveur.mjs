// Serveur local de l'atelier (127.0.0.1 uniquement).
//  - GET  : sert les fichiers du projet (sans cache, pour itérer).
//  - POST /api/fichier?chemin=...                 : écrit le corps tel quel.
//  - POST /api/png?chemin=...&l=W&h=H&bleed=N     : corps = pixels RGBA bruts ; le serveur
//    étale la couleur sous les pixels transparents (alpha bleeding) puis encode le PNG.
// L'écriture est limitée aux dossiers assets/, apercus/ et depot/ du projet.
// Usage : node outils/serveur.mjs [port]
import http from 'node:http';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.argv[2]) || 5178;
const ECRITURE = new Set(['assets', 'apercus', 'depot']);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.md': 'text/markdown; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp', '.mp4': 'video/mp4', '.tmj': 'application/json; charset=utf-8', '.jpg': 'image/jpeg',
};

function resoudre(rel, ecriture = false) {
  if (!rel) throw new Error('chemin manquant');
  const propre = path.posix.normalize('/' + rel.replace(/\\/g, '/'));
  const abs = path.join(RACINE, propre);
  if (abs !== RACINE && !abs.startsWith(RACINE + path.sep)) throw new Error('chemin hors projet');
  if (ecriture) {
    const tete = path.relative(RACINE, abs).split(path.sep)[0];
    if (!ECRITURE.has(tete)) throw new Error('écriture limitée à assets/, apercus/ et depot/');
  }
  return abs;
}

function lireCorps(req) {
  return new Promise((ok, ko) => {
    const parts = [];
    let n = 0;
    req.on('data', c => {
      n += c.length;
      if (n > 600e6) { ko(new Error('corps trop volumineux')); req.destroy(); } else parts.push(c);
    });
    req.on('end', () => ok(Buffer.concat(parts)));
    req.on('error', ko);
  });
}

// Étale la couleur des pixels visibles sous les pixels totalement transparents,
// pour éviter les franges sombres au filtrage bilinéaire dans les moteurs.
function alphaBleed(w, h, px, iterations) {
  const n = w * h;
  const connu = new Uint8Array(n);
  for (let i = 0; i < n; i++) connu[i] = px[i * 4 + 3] > 0 ? 1 : 0;
  let front = [];
  const voisins = i => {
    const x = i % w, y = (i - x) / w, out = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && yy >= 0 && xx < w && yy < h) out.push(yy * w + xx);
    }
    return out;
  };
  for (let i = 0; i < n; i++) if (!connu[i] && voisins(i).some(j => connu[j])) front.push(i);
  for (let it = 0; it < iterations && front.length; it++) {
    const valeurs = [];
    for (const i of front) {
      let r = 0, g = 0, b = 0, c = 0;
      for (const j of voisins(i)) if (connu[j]) { r += px[j * 4]; g += px[j * 4 + 1]; b += px[j * 4 + 2]; c++; }
      valeurs.push(c ? [r / c, g / c, b / c] : null);
    }
    const suivant = new Set();
    front.forEach((i, k) => {
      const v = valeurs[k];
      if (!v) return;
      px[i * 4] = v[0]; px[i * 4 + 1] = v[1]; px[i * 4 + 2] = v[2];
      connu[i] = 2;
    });
    for (const i of front) if (connu[i] === 2) { connu[i] = 1; for (const j of voisins(i)) if (!connu[j]) suivant.add(j); }
    front = [...suivant];
  }
}

function morceau(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(td) >>> 0);
  return Buffer.concat([len, td, crc]);
}

function paeth(a, b, c) {
  const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

// Encodeur PNG RGBA 8 bits, filtre adaptatif par ligne.
function encoderPNG(w, h, px) {
  const pas = w * 4;
  const brut = Buffer.alloc((pas + 1) * h);
  const cands = Array.from({ length: 5 }, () => Buffer.alloc(pas));
  const zero = Buffer.alloc(pas);
  for (let y = 0; y < h; y++) {
    const cur = px.subarray(y * pas, (y + 1) * pas);
    const haut = y ? px.subarray((y - 1) * pas, y * pas) : zero;
    let meilleur = 0, score = Infinity;
    for (let t = 0; t < 5; t++) {
      const out = cands[t];
      let s = 0;
      for (let i = 0; i < pas; i++) {
        const a = i >= 4 ? cur[i - 4] : 0, b = haut[i], c = i >= 4 ? haut[i - 4] : 0, x = cur[i];
        let v;
        if (t === 0) v = x; else if (t === 1) v = x - a; else if (t === 2) v = x - b;
        else if (t === 3) v = x - ((a + b) >> 1); else v = x - paeth(a, b, c);
        v &= 255;
        out[i] = v;
        s += v < 128 ? v : 256 - v;
      }
      if (s < score) { score = s; meilleur = t; }
    }
    brut[y * (pas + 1)] = meilleur;
    cands[meilleur].copy(brut, y * (pas + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    morceau('IHDR', ihdr),
    morceau('IDAT', zlib.deflateSync(brut, { level: 9 })),
    morceau('IEND', Buffer.alloc(0)),
  ]);
}

const json = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(obj)); };

async function traiter(req, res) {
  try {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (req.method === 'POST' && url.pathname === '/api/fichier') {
      const abs = resoudre(url.searchParams.get('chemin'), true);
      const corps = await lireCorps(req);
      await fs.mkdir(path.dirname(abs), { recursive: true });
      await fs.writeFile(abs, corps);
      return json(res, 200, { ok: true, octets: corps.length });
    }
    if (req.method === 'POST' && url.pathname === '/api/png') {
      const abs = resoudre(url.searchParams.get('chemin'), true);
      const w = Number(url.searchParams.get('l')), h = Number(url.searchParams.get('h'));
      const bleed = Number(url.searchParams.get('bleed') || 0);
      const px = await lireCorps(req);
      if (!(w > 0 && h > 0) || px.length !== w * h * 4) throw new Error(`taille ${px.length} ≠ ${w}×${h}×4`);
      if (bleed > 0) alphaBleed(w, h, px, bleed);
      const png = encoderPNG(w, h, px);
      await fs.mkdir(path.dirname(abs), { recursive: true });
      await fs.writeFile(abs, png);
      return json(res, 200, { ok: true, octets: png.length });
    }
    if (req.method === 'GET') {
      let rel = decodeURIComponent(url.pathname);
      if (rel === '/') { res.writeHead(302, { location: '/outils/atelier.html' }); return res.end(); }
      const abs = resoudre(rel);
      const st = await fs.stat(abs).catch(() => null);
      if (!st || !st.isFile()) return json(res, 404, { ok: false, erreur: 'introuvable' });
      const type = TYPES[path.extname(abs).toLowerCase()] || 'application/octet-stream';
      const plage = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
      if (plage && (plage[1] || plage[2])) {          // lecture partielle (vidéo)
        const debut = plage[1] ? +plage[1] : Math.max(0, st.size - +plage[2]);
        const fin = plage[1] && plage[2] ? Math.min(+plage[2], st.size - 1) : st.size - 1;
        const fh = await fs.open(abs, 'r'), buf = Buffer.alloc(fin - debut + 1);
        await fh.read(buf, 0, buf.length, debut); await fh.close();
        res.writeHead(206, { 'content-type': type, 'cache-control': 'no-store', 'accept-ranges': 'bytes', 'content-range': `bytes ${debut}-${fin}/${st.size}`, 'content-length': buf.length });
        return res.end(buf);
      }
      res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store', 'accept-ranges': 'bytes', 'content-length': st.size });
      return res.end(await fs.readFile(abs));
    }
    json(res, 405, { ok: false, erreur: 'méthode non gérée' });
  } catch (e) {
    json(res, 500, { ok: false, erreur: e.message });
  }
}

http.createServer(traiter).listen(PORT, '127.0.0.1', () => console.log(`Atelier : http://localhost:${PORT}/`));
http.createServer(traiter).listen(PORT, '::1').on('error', () => {});

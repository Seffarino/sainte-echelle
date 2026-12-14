// Encodage vidéo image par image (WebCodecs, H.264) et écriture d'un MP4 sans bibliothèque.
// L'index (moov) est placé avant les données : la vidéo démarre tout de suite sur le web.
const u8 = a => new Uint8Array(a);
const u16 = v => u8([(v >> 8) & 255, v & 255]);
const u32 = v => u8([(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]);
const txt = s => u8([...s].map(c => c.charCodeAt(0)));
const zeros = n => new Uint8Array(n);
function concat(parts) {
  const n = parts.reduce((s, p) => s + p.length, 0), out = new Uint8Array(n);
  let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
const boite = (type, ...parts) => { const corps = concat(parts); return concat([u32(8 + corps.length), txt(type), corps]); };
const pleine = (type, version, flags, ...parts) => boite(type, u8([version, (flags >> 16) & 255, (flags >> 8) & 255, flags & 255]), ...parts);
const MATRICE = concat([0x00010000, 0, 0, 0, 0x00010000, 0, 0, 0, 0x40000000].map(u32));

function moov(echantillons, avcC, largeur, hauteur, ips, decalage) {
  const N = echantillons.length, ech = 30000, delta = ech / ips, dureeMs = Math.round(N * 1000 / ips);
  const cles = echantillons.map((e, i) => (e.cle ? i + 1 : 0)).filter(Boolean);
  const avc1 = boite('avc1', zeros(6), u16(1), u16(0), u16(0), zeros(12), u16(largeur), u16(hauteur),
    u32(0x00480000), u32(0x00480000), u32(0), u16(1), zeros(32), u16(0x18), u16(0xffff), boite('avcC', new Uint8Array(avcC)));
  const stbl = boite('stbl',
    pleine('stsd', 0, 0, u32(1), avc1),
    pleine('stts', 0, 0, u32(1), u32(N), u32(delta)),
    pleine('stss', 0, 0, u32(cles.length), ...cles.map(u32)),
    pleine('stsc', 0, 0, u32(1), u32(1), u32(N), u32(1)),
    pleine('stsz', 0, 0, u32(0), u32(N), ...echantillons.map(e => u32(e.data.length))),
    pleine('stco', 0, 0, u32(1), u32(decalage)));
  const minf = boite('minf', pleine('vmhd', 0, 1, u16(0), u16(0), u16(0), u16(0)),
    boite('dinf', pleine('dref', 0, 0, u32(1), pleine('url ', 0, 1))), stbl);
  const mdia = boite('mdia',
    pleine('mdhd', 0, 0, u32(0), u32(0), u32(ech), u32(N * delta), u16(0x55c4), u16(0)),
    pleine('hdlr', 0, 0, u32(0), txt('vide'), zeros(12), txt('VideoHandler'), zeros(1)), minf);
  const trak = boite('trak',
    pleine('tkhd', 0, 3, u32(0), u32(0), u32(1), u32(0), u32(dureeMs), zeros(8), u16(0), u16(0), u16(0), u16(0), MATRICE, u32(largeur << 16), u32(hauteur << 16)),
    mdia);
  return boite('moov',
    pleine('mvhd', 0, 0, u32(0), u32(0), u32(1000), u32(dureeMs), u32(0x00010000), u16(0x0100), u16(0), zeros(8), MATRICE, zeros(24), u32(2)),
    trak);
}

export function muxerMP4(echantillons, avcC, largeur, hauteur, ips) {
  const ftyp = boite('ftyp', txt('isom'), u32(512), txt('isom'), txt('iso2'), txt('avc1'), txt('mp41'));
  const donnees = concat(echantillons.map(e => e.data));
  const mdatTete = concat([u32(8 + donnees.length), txt('mdat')]);
  const taille = moov(echantillons, avcC, largeur, hauteur, ips, 0).length;   // ne dépend pas du décalage
  const m = moov(echantillons, avcC, largeur, hauteur, ips, ftyp.length + taille + mdatTete.length);
  return new Blob([ftyp, m, mdatTete, donnees], { type: 'video/mp4' });
}

// dessiner(i) prépare l'image i dans canvas ; renvoie le MP4 (Blob) et quelques mesures.
export async function encoderVideo(canvas, n, dessiner, { ips = 30, debit = 6e6, cleToutesLes = 2, progres = () => {} } = {}) {
  const echantillons = [];
  let avcC = null, erreur = null;
  const enc = new VideoEncoder({
    output: (morceau, meta) => {
      if (meta?.decoderConfig?.description) avcC = meta.decoderConfig.description;
      const data = new Uint8Array(morceau.byteLength); morceau.copyTo(data);
      echantillons.push({ data, cle: morceau.type === 'key', ts: morceau.timestamp });
    },
    error: e => { erreur = e; },
  });
  enc.configure({ codec: 'avc1.640028', width: canvas.width, height: canvas.height, bitrate: debit, framerate: ips, avc: { format: 'avc' }, latencyMode: 'quality' });
  for (let i = 0; i < n; i++) {
    await dessiner(i);
    const vf = new VideoFrame(canvas, { timestamp: Math.round(i * 1e6 / ips), duration: Math.round(1e6 / ips) });
    enc.encode(vf, { keyFrame: i % (cleToutesLes * ips) === 0 });
    vf.close();
    while (enc.encodeQueueSize > 6) await new Promise(r => setTimeout(r, 2));
    if (erreur) throw erreur;
    if (i % 60 === 0) progres(i, n);
  }
  await enc.flush(); enc.close();
  if (!avcC) throw new Error('pas de configuration AVC');
  const ordonne = echantillons.every((e, i) => i === 0 || e.ts > echantillons[i - 1].ts);
  return { blob: muxerMP4(echantillons, avcC, canvas.width, canvas.height, ips), images: echantillons.length, cles: echantillons.filter(e => e.cle).length, ordonne };
}

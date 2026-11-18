// Mesin adegan 3D YouShouldKnowRepublic (Three.js r170).
// Python memanggil window.siapkan(spec) sekali, lalu window.renderFrames([t, ...]) berulang.
// Semua animasi dihitung dari waktu t (deterministik), tidak memakai jam sistem.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TTFLoader } from 'three/addons/loaders/TTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const W = 1080, H = 1920, PX = 120;            // 1 satuan dunia = 120 px pada bidang z=0
const CAM_Z = 8 / Math.tan(THREE.MathUtils.degToRad(15));
const WARNA = {
  bg: '#0c1626', bg2: '#132741', kartu: '#16263f', kartu2: '#1e3352', garis: '#3a5b86', teks: '#f0f4fa',
  redup: '#a3b6cf', kuning: '#ffc93c', koral: '#ff6b5b', mint: '#3ddc97', biru: '#5bc0eb', merah: '#e5211e',
  abu: '#4a5363', gelap: '#0c1626',
};
const WARNA_LABEL = { FAKTA: 'mint', MITOS: 'koral', TIPS: 'kuning', PENTING: 'biru', AWAS: 'koral', FACT: 'mint',
  MYTH: 'koral', TIP: 'kuning', IMPORTANT: 'biru', WARNING: 'koral', 'WATCH OUT': 'koral', BONUS: 'kuning' };

let renderer, scene, camera, font3d, spec;
const ikonImg = {};         // karakter -> HTMLImageElement
const adegan = [];          // {grup, mulai, akhir, anim: [...]}
const latarAnim = [];       // animasi latar (partikel)

// ---------- utilitas ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOut = p => 1 - Math.pow(1 - p, 3);
const easeInOut = p => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const back = p => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
const prog = (t, t0, d) => clamp((t - t0) / d);
function acak(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const warnaDari = k => WARNA[k] || k || WARNA.kuning;

function token(teks) {
  const hasil = [];
  for (const bagian of String(teks).split(/(\*[^*]+\*)/)) {
    const sorot = bagian.length > 2 && bagian.startsWith('*') && bagian.endsWith('*');
    for (const w of bagian.replace(/^\*|\*$/g, '').split(/\s+/)) if (w) hasil.push({ w, sorot });
  }
  return hasil;
}

// ---------- teks di kanvas (tajam, untuk kartu & label) ----------
function kanvasTeks(teks, o = {}) {
  const skala = 2;
  let ukuran = o.ukuran || 56;
  const keluarga = o.keluarga || 'YSKBody', maks = o.maks || 800, maksBaris = o.maksBaris || 4;
  const tk = token(o.besar ? String(teks).toUpperCase() : teks);
  const ctx = document.createElement('canvas').getContext('2d');
  let baris;
  for (;;) {
    ctx.font = `${ukuran}px ${keluarga}`;
    baris = []; let cur = [];
    for (const x of tk) {
      const coba = [...cur, x];
      if (cur.length && ctx.measureText(coba.map(y => y.w).join(' ')).width > maks) { baris.push(cur); cur = [x]; } else cur = coba;
    }
    if (cur.length) baris.push(cur);
    if (baris.length <= maksBaris || ukuran <= 30) break;
    ukuran -= 4;
  }
  const lh = ukuran * (o.jarak || 1.12), spasi = ctx.measureText(' ').width;
  const lebarBaris = baris.map(b => b.reduce((s, x) => s + ctx.measureText(x.w).width, 0) + spasi * (b.length - 1));
  const w = Math.ceil(Math.max(...lebarBaris, 10) + 12), h = Math.ceil(lh * baris.length + ukuran * 0.3);
  const cv = document.createElement('canvas'); cv.width = w * skala; cv.height = h * skala;
  const c = cv.getContext('2d'); c.scale(skala, skala); c.font = `${ukuran}px ${keluarga}`; c.textBaseline = 'top';
  baris.forEach((b, i) => {
    let x = o.rata === 'kiri' ? 6 : (w - lebarBaris[i]) / 2;
    for (const t of b) {
      c.fillStyle = t.sorot ? (o.sorot || WARNA.kuning) : (o.warna || WARNA.teks);
      c.fillText(t.w, x, i * lh + ukuran * 0.08);
      x += c.measureText(t.w).width + spasi;
    }
  });
  return { cv, w, h };
}

function bidangDariKanvas(cv, wPx, hPx) {
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wPx / PX, hPx / PX),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false }));
  return m;
}
function bidangTeks(teks, o = {}) {
  const k = kanvasTeks(teks, o); const m = bidangDariKanvas(k.cv, k.w, k.h);
  m.userData.w = k.w / PX; m.userData.h = k.h / PX; return m;
}

// ---------- objek 3D ----------
function bahan(warna, o = {}) {
  return new THREE.MeshStandardMaterial({ color: warna, roughness: o.kasar ?? 0.42, metalness: o.logam ?? 0.12,
    emissive: o.pijar ? warna : '#000000', emissiveIntensity: o.pijar || 0 });
}

function kartu3D(w, h, o = {}) {
  const g = new THREE.Group(), tebal = o.tebal || 0.32, r = Math.min(0.26, h / 2 - 0.01);
  const badan = new THREE.Mesh(new RoundedBoxGeometry(w, h, tebal, 5, r), bahan(o.isi || WARNA.kartu, { kasar: 0.55 }));
  const tepi = new THREE.Mesh(new RoundedBoxGeometry(w + 0.1, h + 0.1, tebal * 0.6, 5, r + 0.05),
    bahan(warnaDari(o.tepi || 'garis'), { pijar: o.tepi ? 0.55 : 0.2, kasar: 0.35 }));
  tepi.position.z = -0.08;
  badan.castShadow = tepi.castShadow = true; badan.receiveShadow = true;
  g.add(tepi, badan); g.userData.depan = tebal / 2 + 0.01;
  return g;
}

function pil3D(teks, warna = 'kuning', ukuran = 40, warnaTeks = WARNA.gelap) {
  const k = kanvasTeks(teks, { ukuran, keluarga: 'YSKBold', besar: true, warna: warnaTeks, maksBaris: 1, maks: 900 });
  const w = k.w / PX + 0.5, h = k.h / PX + 0.22;
  const g = new THREE.Group();
  const badan = new THREE.Mesh(new RoundedBoxGeometry(w, h, 0.22, 6, h / 2 - 0.01), bahan(warnaDari(warna), { pijar: 0.25, kasar: 0.3 }));
  badan.castShadow = true;
  const muka = bidangDariKanvas(k.cv, k.w, k.h); muka.position.z = 0.12;
  g.add(badan, muka); g.userData.w = w; g.userData.h = h;
  return g;
}

function gambarIkon(ch) {
  ch = String(ch || '').replace(/️|‍/g, '').trim();
  return ch ? ikonImg[[...ch][0]] : null;
}

function token3D(ch, r = 0.6, o = {}) {
  const img = gambarIkon(ch);
  const g = new THREE.Group();
  const tebal = 0.26;
  const sisi = new THREE.Mesh(new THREE.CylinderGeometry(r, r, tebal, 64, 1, true), bahan(warnaDari(o.pinggir || 'kuning'), { logam: 0.55, kasar: 0.28 }));
  sisi.rotation.x = Math.PI / 2; sisi.castShadow = true;
  const cv = document.createElement('canvas'); cv.width = cv.height = 512;
  const c = cv.getContext('2d');
  const gr = c.createRadialGradient(256, 200, 40, 256, 256, 256); gr.addColorStop(0, o.dasar2 || '#284468'); gr.addColorStop(1, o.dasar || WARNA.kartu2);
  c.fillStyle = gr; c.fillRect(0, 0, 512, 512);
  if (img) { const s = 330 / Math.max(img.width, img.height); c.drawImage(img, 256 - img.width * s / 2, 256 - img.height * s / 2, img.width * s, img.height * s); }
  else if (o.teks) { c.fillStyle = o.warnaTeks || WARNA.gelap; c.font = `${o.ukuranTeks || 210}px YSKBold`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.teks, 256, 270); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const muka = new THREE.Mesh(new THREE.CircleGeometry(r, 64), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.05 }));
  muka.position.z = tebal / 2;
  const blk = new THREE.Mesh(new THREE.CircleGeometry(r, 64), bahan(warnaDari(o.pinggir || 'kuning'), { logam: 0.5 }));
  blk.position.z = -tebal / 2; blk.rotation.y = Math.PI;
  g.add(sisi, muka, blk);
  return g;
}

function teks3D(str, ukuran, warna, o = {}) {
  const geo = new TextGeometry(str, { font: font3d, size: ukuran, depth: o.tebal ?? ukuran * 0.22, curveSegments: 5,
    bevelEnabled: true, bevelThickness: ukuran * 0.03, bevelSize: ukuran * 0.02, bevelSegments: 2 });
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.max.x + bb.min.x) / 2, 0, 0);
  const m = new THREE.Mesh(geo, bahan(warna, { pijar: 0.18, kasar: 0.32, logam: 0.15 }));
  m.castShadow = true;
  m.userData.w = bb.max.x - bb.min.x;
  return m;
}

// Judul 3D multi-baris dengan kata sorotan berwarna
function judul3D(teks, ukuran, maksLebar, o = {}) {
  const tk = token(o.besar === false ? teks : String(teks).toUpperCase());
  const kata = tk.map(t => { const m = teks3D(t.w, ukuran, t.sorot ? WARNA.kuning : (o.warna || WARNA.teks)); return { m, w: m.userData.w }; });
  const spasi = ukuran * 0.26, baris = []; let cur = [], lebar = 0;
  for (const k of kata) {
    const tambah = (cur.length ? spasi : 0) + k.w;
    if (cur.length && lebar + tambah > maksLebar) { baris.push({ cur, lebar }); cur = [k]; lebar = k.w; } else { cur.push(k); lebar += tambah; }
  }
  if (cur.length) baris.push({ cur, lebar });
  const g = new THREE.Group(), lh = ukuran * 1.22;
  baris.forEach((b, i) => {
    const gb = new THREE.Group(); let x = -b.lebar / 2;
    for (const k of b.cur) { k.m.position.x = x + k.w / 2; x += k.w + spasi; gb.add(k.m); }
    gb.position.y = -i * lh; g.add(gb);
  });
  g.userData.tinggi = lh * baris.length; g.userData.baris = g.children;
  return g;
}

// ---------- animasi ----------
function anim(daftar, obj, t0, jenis = 'naik', dur = 0.55, o = {}) {
  daftar.push({ obj, t0, jenis, dur, o, pos: obj.position.clone(), rot: obj.rotation.clone(), skala: obj.scale.clone() });
}

function terapkan(a, t) {
  const { obj, t0, jenis, dur } = a;
  if (t < t0) { obj.visible = false; return; }
  obj.visible = true;
  const p = prog(t, t0, dur), e = easeOut(p), sejak = t - t0;
  obj.position.copy(a.pos); obj.rotation.copy(a.rot); obj.scale.copy(a.skala);
  if (jenis === 'naik') {
    obj.position.y -= 1.4 * (1 - e); obj.position.z -= 1.2 * (1 - e); obj.rotation.x -= 1.1 * (1 - e);
  } else if (jenis === 'pop') {
    const s = p < 1 ? Math.max(0.001, back(p)) : 1; obj.scale.multiplyScalar(s);
  } else if (jenis === 'putar') {
    const s = p < 1 ? Math.max(0.001, back(p)) : 1; obj.scale.multiplyScalar(s);
    obj.rotation.y += (1 - e) * Math.PI * 2;
  } else if (jenis === 'kiri') {
    obj.position.x -= 4.5 * (1 - e); obj.rotation.y -= 0.9 * (1 - e);
  } else if (jenis === 'kanan') {
    obj.position.x += 4.5 * (1 - e); obj.rotation.y += 0.9 * (1 - e);
  } else if (jenis === 'jatuh') {
    obj.position.y += 3 * (1 - e) * (1 - e); obj.rotation.z += 0.5 * (1 - e);
  } else if (jenis === 'tumbuhY') {
    obj.scale.y = a.skala.y * Math.max(0.002, e);
  } else if (jenis === 'tumbuhX') {
    obj.scale.x = a.skala.x * Math.max(0.002, e);
  }
  // gerak diam yang halus setelah muncul
  if (a.o.goyang) obj.rotation.y += Math.sin(sejak * 1.3 + a.t0) * a.o.goyang;
  if (a.o.ambang) obj.position.y += Math.sin(sejak * 1.6 + a.t0 * 2) * a.o.ambang;
}

// ---------- adegan ----------
const ATAS = 5.35, BAWAH = -3.05;  // area isi (y dunia)

function judulAdegan(grup, an, teks, y = 5.0) {
  const j = bidangTeks(teks, { ukuran: 84, keluarga: 'YSKBold', maks: 900, maksBaris: 2 });
  j.position.set(0, y - j.userData.h / 2, 0.2); grup.add(j); anim(an, j, 0.05, 'naik', 0.5);
  return y - j.userData.h - 0.35;
}

function adeganSampul(v, d, foto) {
  const g = new THREE.Group(), an = [];
  const lab = pil3D(v.label || 'You should know', 'kuning', 40); lab.position.set(0, ATAS - 0.2, 0.3); g.add(lab); anim(an, lab, 0.05, 'pop', 0.45);
  const jd = judul3D(v.judul, 0.82, 6.6); jd.position.set(0, ATAS - 1.45, 0.4); g.add(jd);
  jd.userData.baris.forEach((b, i) => anim(an, b, 0.15 + i * 0.12, 'naik', 0.6));
  const sisa = (ATAS - 1.45 - jd.userData.tinggi) - BAWAH;
  if (foto) {
    const s = Math.min(5.2, sisa - 0.4);
    const k = kartu3D(s + 0.2, s + 0.2, { tepi: 'kuning' }); k.position.set(0, BAWAH + sisa / 2 - 0.1, 0); g.add(k);
    const tex = new THREE.Texture(foto); tex.colorSpace = THREE.SRGBColorSpace; tex.needsUpdate = true;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
    f.position.z = k.userData.depan; k.add(f); anim(an, k, 0.45, 'naik', 0.7, { ambang: 0.05 });
  } else {
    const r = Math.max(1.0, Math.min(1.9, sisa / 2 - 0.2));
    const tk = token3D(v.ikon || '❓', r); tk.position.set(0, BAWAH + sisa / 2, 0.6); g.add(tk);
    anim(an, tk, 0.4, 'putar', 0.9, { goyang: 0.25, ambang: 0.08 });
  }
  return { g, an };
}

function adeganFoto(v, d, foto) {
  const g = new THREE.Group(), an = [];
  let y = judulAdegan(g, an, v.judul);
  const label = (v.label || []).slice(0, 3);
  const ruang = y - BAWAH - (label.length ? 1.0 : 0);
  if (foto) {
    const s = Math.min(6.2, ruang - 0.3);
    const k = kartu3D(s + 0.2, s + 0.2, { tepi: 'biru' }); k.position.set(0, y - ruang / 2, 0); g.add(k);
    const tex = new THREE.Texture(foto); tex.colorSpace = THREE.SRGBColorSpace; tex.needsUpdate = true;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
    f.position.z = k.userData.depan; k.add(f); anim(an, k, 0.3, 'naik', 0.7, { ambang: 0.05 });
  } else {
    const tk = token3D(v.ikon || '🔍', Math.min(2.0, ruang / 2 - 0.2)); tk.position.set(0, y - ruang / 2, 0.5); g.add(tk);
    anim(an, tk, 0.3, 'putar', 0.9, { goyang: 0.25 });
  }
  const warna = ['kuning', 'mint', 'biru'];
  const pils = label.map((t, i) => pil3D(t, warna[i % 3], 40));
  const total = pils.reduce((s, p) => s + p.userData.w, 0) + 0.25 * (pils.length - 1);
  let x = -total / 2;
  pils.forEach((p, i) => { p.position.set(x + p.userData.w / 2, BAWAH + 0.45, 0.8); x += p.userData.w + 0.25; g.add(p); anim(an, p, 0.8 + i * 0.25, 'pop', 0.45); });
  return { g, an };
}

function adeganAngka(v, d) {
  const g = new THREE.Group(), an = [];
  let y = ATAS - 0.2;
  if (v.ikon) { const tk = token3D(v.ikon, 0.85); tk.position.set(0, y - 0.85, 0.4); g.add(tk); anim(an, tk, 0.05, 'putar', 0.8, { goyang: 0.3 }); y -= 2.0; }
  const ang = String(v.angka);
  const uk = ang.length <= 3 ? 2.9 : ang.length <= 5 ? 2.2 : ang.length <= 8 ? 1.5 : 1.1;
  const n = teks3D(ang, uk, WARNA.kuning, { tebal: uk * 0.35 });
  n.position.set(0, y - uk * 0.95, 0.6); g.add(n); anim(an, n, 0.2, 'pop', 0.7, { goyang: 0.12 });
  y -= uk * 1.15;
  if (v.satuan) { const s = bidangTeks(v.satuan, { ukuran: 76, keluarga: 'YSKSemiCond', besar: true, maksBaris: 2, maks: 880 });
    s.position.set(0, y - s.userData.h / 2, 0.5); g.add(s); anim(an, s, 0.55, 'naik', 0.5); y -= s.userData.h + 0.15; }
  const bar = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.12, 0.12, 3, 0.05), bahan(WARNA.kuning, { pijar: 0.5 }));
  bar.position.set(0, y - 0.1, 0.5); g.add(bar); anim(an, bar, 0.7, 'tumbuhX', 0.5); y -= 0.45;
  const kt = kanvasTeks(v.keterangan, { ukuran: 60, maks: 820, maksBaris: 4 });
  const kh = kt.h / PX + 0.6, k = kartu3D(7.6, kh, {}); k.position.set(0, Math.max(BAWAH + kh / 2, y - kh / 2), 0); g.add(k);
  const kb = bidangDariKanvas(kt.cv, kt.w, kt.h); kb.position.z = k.userData.depan; k.add(kb);
  anim(an, k, 0.85, 'naik', 0.6);
  return { g, an };
}

function barisKartu(g, an, item, yAtas, d, o = {}) {
  const n = item.length, ruang = yAtas - BAWAH;
  let uk = 58, data;
  for (;;) {
    data = item.map(it => { it = typeof it === 'string' ? { teks: it } : it;
      const k = kanvasTeks(it.teks || '', { ukuran: uk, rata: 'kiri', maks: o.maksTeks || 640, maksBaris: 3 });
      return { it, k, h: Math.max(1.3, k.h / PX + 0.45) }; });
    const tinggi = data.reduce((s, x) => s + x.h, 0) + 0.32 * (n - 1);
    if (tinggi <= ruang || uk <= 40) break; uk -= 4;
  }
  let y = yAtas - Math.max(0, (ruang - (data.reduce((s, x) => s + x.h, 0) + 0.32 * (n - 1))) / 3);
  const jadwal = data.map((_, i) => 0.45 + i * Math.max(0.35, (d * 0.6) / n));
  data.forEach((x, i) => {
    const kw = o.lebar || 7.6, k = kartu3D(kw, x.h, {}); k.position.set(o.x || 0, y - x.h / 2, 0); g.add(k);
    const kb = bidangDariKanvas(x.k.cv, x.k.w, x.k.h); kb.position.set(-kw / 2 + 1.55 + x.k.w / PX / 2, 0, k.userData.depan); k.add(kb);
    let ik;
    if (x.it.ikon && gambarIkon(x.it.ikon)) ik = token3D(x.it.ikon, 0.48);
    else ik = token3D(null, 0.48, { teks: String(i + 1), pinggir: 'kuning', dasar: WARNA.kuning, dasar2: '#ffe08a', ukuranTeks: 300 });
    ik.position.set(-kw / 2 + 0.8, 0, k.userData.depan + 0.15); k.add(ik);
    anim(an, k, jadwal[i], o.dariKanan && i % 2 ? 'kanan' : 'kiri', 0.65, { ambang: 0.03 });
    y -= x.h + 0.32;
  });
}

function adeganDaftar(v, d) {
  const g = new THREE.Group(), an = [];
  const y = judulAdegan(g, an, v.judul);
  barisKartu(g, an, (v.item || []).slice(0, 4), y, d, { dariKanan: true });
  return { g, an };
}

function adeganBanding(v, d) {
  const g = new THREE.Group(), an = [];
  let y = ATAS - 0.2;
  if (v.judul) y = judulAdegan(g, an, v.judul);
  const sisi = [[v.kiri, v.warna_kiri || 'koral', -1], [v.kanan, v.warna_kanan || 'mint', 1]];
  const kw = 3.5, kh = Math.min(5.8, y - BAWAH - 0.1), t0s = [0.35, 0.35 + Math.max(0.6, d * 0.33)];
  sisi.forEach(([s, warna, arah], i) => {
    s = typeof s === 'string' ? { teks: s } : (s || {});
    const k = kartu3D(kw, kh, { tepi: warna }); k.position.set(arah * 1.95, y - kh / 2, 0); k.rotation.y = -arah * 0.2; g.add(k);
    const lab = pil3D(s.judul || '', warna, 38); lab.position.set(0, kh / 2 - 0.55, k.userData.depan + 0.1); k.add(lab);
    let yy = kh / 2 - 1.2;
    if (s.ikon) { const tk = token3D(s.ikon, 0.72, { pinggir: warna }); tk.position.set(0, yy - 0.75, k.userData.depan + 0.2); k.add(tk); yy -= 1.75; }
    const tx = bidangTeks(s.teks || '', { ukuran: 52, maks: 360, maksBaris: 6 });
    tx.position.set(0, yy - tx.userData.h / 2 - 0.1, k.userData.depan); k.add(tx);
    anim(an, k, t0s[i], arah < 0 ? 'kiri' : 'kanan', 0.7, { ambang: 0.04 });
  });
  const vs = token3D(null, 0.62, { teks: 'VS', pinggir: 'kuning', dasar: WARNA.kuning, dasar2: '#ffe08a', ukuranTeks: 230 });
  vs.position.set(0, y - kh / 2, 1.0); g.add(vs); anim(an, vs, t0s[1] - 0.15, 'putar', 0.6, { goyang: 0.2 });
  return { g, an };
}

function adeganLangkah(v, d) {
  const g = new THREE.Group(), an = [];
  const y = judulAdegan(g, an, v.judul);
  const item = (v.item || []).slice(0, 4).map(x => (typeof x === 'string' ? x : x.teks || ''));
  const n = item.length, ruang = y - BAWAH, slot = ruang / n;
  const xl = -3.1;
  const tiang = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, ruang - slot * 0.6, 16), bahan(WARNA.garis, { pijar: 0.4 }));
  tiang.geometry.translate(0, -(ruang - slot * 0.6) / 2, 0);
  tiang.position.set(xl, y - slot * 0.3, 0.1); g.add(tiang);
  const t0s = item.map((_, i) => 0.4 + i * Math.max(0.4, (d * 0.6) / n));
  anim(an, tiang, 0.3, 'tumbuhY', Math.max(0.6, t0s[n - 1]));
  item.forEach((teks, i) => {
    const yc = y - slot * (i + 0.5);
    const bola = new THREE.Mesh(new THREE.SphereGeometry(0.45, 40, 24), bahan(WARNA.kuning, { pijar: 0.3, logam: 0.3, kasar: 0.25 }));
    bola.castShadow = true; bola.position.set(xl, yc, 0.25); g.add(bola);
    const nm = bidangTeks(String(i + 1), { ukuran: 64, keluarga: 'YSKBold', warna: WARNA.gelap, maksBaris: 1 });
    nm.position.z = 0.47; bola.add(nm);
    anim(an, bola, t0s[i], 'pop', 0.45);
    const k = kanvasTeks(teks, { ukuran: 56, rata: 'kiri', maks: 600, maksBaris: 3 });
    const kh = Math.min(slot - 0.25, k.h / PX + 0.4), kartu = kartu3D(6.0, kh, {}); kartu.position.set(0.75, yc, 0); g.add(kartu);
    const kb = bidangDariKanvas(k.cv, k.w, k.h); kb.position.set(-3.0 + 0.35 + k.w / PX / 2, 0, kartu.userData.depan); kartu.add(kb);
    anim(an, kartu, t0s[i] + 0.1, 'kanan', 0.6, { ambang: 0.03 });
  });
  return { g, an };
}

function adeganFakta(v, d) {
  const g = new THREE.Group(), an = [];
  const label = String(v.label || 'FACT').toUpperCase(), warna = WARNA_LABEL[label] || 'kuning';
  const kt = kanvasTeks(v.teks, { ukuran: 92, keluarga: 'YSKBold', maks: 780, maksBaris: 5, sorot: warnaDari(warna) });
  const ikR = v.ikon && gambarIkon(v.ikon) ? 0.8 : 0;
  const kh = 1.0 + (ikR ? 2.0 : 0) + kt.h / PX + 0.4;
  const k = kartu3D(7.6, kh, { tepi: warna, tebal: 0.4 }); k.position.set(0, (ATAS + BAWAH) / 2 + 0.3, 0); g.add(k);
  anim(an, k, 0.05, 'naik', 0.7, { ambang: 0.04 });
  const lab = pil3D(label, warna, 48); lab.position.set(0, k.position.y + kh / 2, 0.45); g.add(lab); anim(an, lab, 0.3, 'pop', 0.45);
  let yy = kh / 2 - 0.85;
  if (ikR) { const tk = token3D(v.ikon, ikR, { pinggir: warna }); tk.position.set(0, yy - ikR, k.userData.depan + 0.2); k.add(tk); anim(an, tk, 0.4, 'putar', 0.8, { goyang: 0.25 }); yy -= 2.0; }
  const kb = bidangDariKanvas(kt.cv, kt.w, kt.h); kb.position.set(0, yy - kt.h / PX / 2, k.userData.depan); k.add(kb);
  if (label === 'MYTH' || label === 'MITOS') {
    const cor = new THREE.Mesh(new RoundedBoxGeometry(kt.w / PX + 0.3, 0.16, 0.12, 3, 0.05), bahan(WARNA.koral, { pijar: 0.6 }));
    cor.position.set(0, kb.position.y, k.userData.depan + 0.1); cor.rotation.z = -0.06; k.add(cor);
    anim(an, cor, Math.max(1.2, d * 0.55), 'tumbuhX', 0.4);
  }
  return { g, an };
}

function adeganBar(v, d) {
  const g = new THREE.Group(), an = [];
  const y = judulAdegan(g, an, v.judul);
  const item = (v.item || []).slice(0, 5), n = item.length;
  const maks = Math.max(...item.map(i => +i.nilai || 0), 1);
  const dasar = BAWAH + 0.75, tinggiMaks = y - dasar - 1.0, lebar = Math.min(1.25, 7.0 / n - 0.3);
  const warna = ['kuning', 'biru', 'mint', 'koral', 'teks'];
  const rak = new THREE.Group(); rak.rotation.y = -0.32; rak.position.z = -0.5; g.add(rak);
  const alas = new THREE.Mesh(new RoundedBoxGeometry(8.2, 0.16, 2.0, 3, 0.06), bahan(WARNA.kartu2)); alas.position.set(0, dasar - 0.08, 0); alas.receiveShadow = true; rak.add(alas);
  item.forEach((it, i) => {
    const x = -((n - 1) * (lebar + 0.35)) / 2 + i * (lebar + 0.35);
    const h = Math.max(0.15, tinggiMaks * (+it.nilai || 0) / maks);
    const kol = new THREE.Mesh(new RoundedBoxGeometry(lebar, h, lebar, 4, 0.08), bahan(warnaDari(warna[i % 5]), { pijar: 0.15, kasar: 0.3 }));
    kol.geometry.translate(0, h / 2, 0); kol.position.set(x, dasar, 0); kol.castShadow = true; rak.add(kol);
    const t0 = 0.45 + i * Math.max(0.3, (d * 0.55) / n);
    anim(an, kol, t0, 'tumbuhY', 0.8);
    const lab = bidangTeks(it.label || '', { ukuran: 46, keluarga: 'YSKSemiCond', maksBaris: 2, maks: (lebar + 0.3) * PX });
    lab.position.set(x, dasar - 0.45, lebar / 2 + 0.2); rak.add(lab); anim(an, lab, t0, 'naik', 0.4);
    const nil = bidangTeks(it.tampil || String(it.nilai), { ukuran: 52, keluarga: 'YSKBold', maksBaris: 1, maks: 400 });
    nil.position.set(x, dasar + h + 0.4, 0.2); rak.add(nil); anim(an, nil, t0 + 0.75, 'pop', 0.4);
  });
  return { g, an };
}

function adeganPenutup(o, d) {
  const g = new THREE.Group(), an = [];
  let y = ATAS - 0.3;
  const bulb = token3D('💡', 0.85); bulb.position.set(0, y - 0.85, 0.4); g.add(bulb); anim(an, bulb, 0.05, 'putar', 0.8, { goyang: 0.3 }); y -= 2.1;
  const logo = judul3D('YOU SHOULD KNOW', 0.92, 8.2, { besar: false }); logo.position.set(0, y - 0.9, 0.4); g.add(logo);
  logo.userData.baris.forEach((b, i) => anim(an, b, 0.15 + i * 0.1, 'naik', 0.55)); y -= logo.userData.tinggi + 0.3;
  const rep = pil3D('R E P U B L I C', 'kuning', 50); rep.position.set(0, y - 0.45, 0.5); g.add(rep); anim(an, rep, 0.3, 'pop', 0.45); y -= 1.2;
  const sl = bidangTeks(o.slogan || 'Tiny things. Real reasons.', { ukuran: 60, keluarga: 'YSKSemiCond', warna: WARNA.redup, maksBaris: 1 });
  sl.position.set(0, y - 0.3, 0.4); g.add(sl); anim(an, sl, 0.4, 'naik', 0.5); y -= 1.25;
  // tombol SUBSCRIBE 3D yang "ditekan"
  const tKlik = Math.max(1.4, d - 1.1);
  const tombol = new THREE.Group(); tombol.position.set(-0.45, y - 0.6, 0.5); g.add(tombol);
  const badan = new THREE.Mesh(new RoundedBoxGeometry(4.3, 1.15, 0.5, 6, 0.5), bahan(WARNA.merah, { pijar: 0.25, kasar: 0.3 }));
  badan.castShadow = true; tombol.add(badan);
  const tSub = bidangTeks('SUBSCRIBE', { ukuran: 76, keluarga: 'YSKBold', maksBaris: 1 }); tSub.position.z = 0.27; tombol.add(tSub);
  const tSud = bidangTeks('SUBSCRIBED', { ukuran: 76, keluarga: 'YSKBold', warna: '#dfe5ee', maksBaris: 1 }); tSud.position.z = 0.27; tombol.add(tSud);
  tombol.userData.klik = { tKlik, badan, tSub, tSud };
  anim(an, tombol, 0.6, 'pop', 0.55);
  const bel = token3D('🔔', 0.55); bel.position.set(2.45, y - 0.6, 0.6); g.add(bel); anim(an, bel, 0.9, 'putar', 0.6);
  bel.userData.lonceng = true;
  const tangan = token3D('👆', 0.42, { pinggir: 'biru' }); tangan.position.set(0.3, y - 1.55, 1.0); g.add(tangan);
  anim(an, tangan, tKlik - 0.45, 'naik', 0.35);
  y -= 1.9;
  const aj = bidangTeks(o.ajakan || 'for the next tiny thing', { ukuran: 56, keluarga: 'YSKSemiCond', maksBaris: 2 });
  aj.position.set(0, Math.max(BAWAH + 0.3, y - 0.2), 0.4); g.add(aj); anim(an, aj, 0.8, 'naik', 0.5);
  g.userData.khusus = (t) => {
    const k = tombol.userData.klik, sudah = t >= k.tKlik;
    k.tSub.visible = !sudah; k.tSud.visible = sudah;
    k.badan.material.color.set(sudah ? WARNA.abu : WARNA.merah); k.badan.material.emissive.set(sudah ? '#000000' : WARNA.merah);
    const tekan = prog(t, k.tKlik - 0.08, 0.22); badan.position.z = -0.22 * Math.sin(Math.PI * tekan);
    bel.rotation.z = t > 0.9 ? Math.sin((t - 0.9) * 9) * 0.35 * Math.exp(-(t - 0.9) * 0.8) + (sudah ? Math.sin((t - k.tKlik) * 14) * 0.3 * Math.exp(-(t - k.tKlik) * 2) : 0) : 0;
  };
  return { g, an };
}

const PEMBUAT = { sampul: adeganSampul, foto: adeganFoto, angka: adeganAngka, daftar: adeganDaftar, banding: adeganBanding,
  langkah: adeganLangkah, fakta: adeganFakta, bar: adeganBar };

// ---------- dunia: lantai, dinding, lampu, partikel ----------
function teksturGrid(warnaGaris, warnaDasar, n = 8) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d');
  c.fillStyle = warnaDasar; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i <= n; i++) {
    const p = i * 512 / n, mayor = i % 4 === 0;
    c.strokeStyle = warnaGaris; c.globalAlpha = mayor ? 0.55 : 0.22; c.lineWidth = mayor ? 3 : 1.5;
    c.beginPath(); c.moveTo(p, 0); c.lineTo(p, 512); c.stroke(); c.beginPath(); c.moveTo(0, p); c.lineTo(512, p); c.stroke();
  }
  const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

function bangunDunia() {
  scene.background = new THREE.Color(WARNA.bg);
  scene.fog = new THREE.Fog(WARNA.bg, 34, 78);
  const lt = teksturGrid('#5f8fc8', '#0f1d31'); lt.repeat.set(12, 12);
  const lantai = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ map: lt, roughness: 0.85 }));
  lantai.rotation.x = -Math.PI / 2; lantai.position.y = -4.9; lantai.receiveShadow = true; scene.add(lantai);
  const dt = teksturGrid('#5f8fc8', '#0e1b2e'); dt.repeat.set(10, 6);
  const dinding = new THREE.Mesh(new THREE.PlaneGeometry(90, 54), new THREE.MeshStandardMaterial({ map: dt, roughness: 0.9 }));
  dinding.position.set(0, 18, -16); dinding.receiveShadow = true; scene.add(dinding);
  scene.add(new THREE.HemisphereLight('#cfe2ff', '#0a1322', 1.1));
  const utama = new THREE.DirectionalLight('#ffffff', 2.4); utama.position.set(5, 11, 14); utama.castShadow = true;
  utama.shadow.mapSize.set(2048, 2048); Object.assign(utama.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 50 });
  utama.shadow.bias = -0.0008; utama.shadow.radius = 4; scene.add(utama);
  const tepi = new THREE.DirectionalLight(WARNA.biru, 1.1); tepi.position.set(-8, 4, -6); scene.add(tepi);
  const hangat = new THREE.PointLight(WARNA.kuning, 18, 30, 2); hangat.position.set(4, -2, 8); scene.add(hangat);
  // partikel melayang (kubus kecil) untuk kedalaman
  const rnd = acak(7);
  const geo = new RoundedBoxGeometry(0.22, 0.22, 0.22, 2, 0.05);
  for (let i = 0; i < 36; i++) {
    const m = new THREE.Mesh(geo, bahan(i % 5 === 0 ? WARNA.kuning : WARNA.garis, { pijar: i % 5 === 0 ? 0.6 : 0.3 }));
    const x = (rnd() - 0.5) * 22, y = (rnd() - 0.3) * 18, z = -4 - rnd() * 10, s = 0.4 + rnd() * 1.2, kec = 0.2 + rnd() * 0.5;
    m.scale.setScalar(s); scene.add(m);
    latarAnim.push(t => { m.position.set(x + Math.sin(t * kec + i) * 0.4, y + ((t * kec * 0.5) % 6) - 3, z); m.rotation.set(t * kec, t * kec * 0.7, 0); });
  }
}

// ---------- kamera & pembaruan bingkai ----------
function perbarui(t) {
  for (const f of latarAnim) f(t);
  for (const a of adegan) {
    const masuk = a.mulai - 0.02, keluar = a.akhir;
    const tampil = t >= masuk && (t < keluar + 0.45 || a.terakhir);
    a.grup.visible = tampil;
    if (!tampil) continue;
    const tl = t - a.mulai;
    for (const x of a.an) terapkan(x, tl);
    if (a.grup.userData.khusus) a.grup.userData.khusus(tl);
    // keluar: terbang menjauh & miring sementara adegan berikutnya masuk
    const pk = a.terakhir ? 0 : easeInOut(prog(t, keluar - 0.05, 0.45));
    a.grup.position.set(0, pk * 1.5, -pk * 9);
    a.grup.rotation.set(-pk * 0.5, 0, 0);
  }
  const i = adegan.findIndex(a => t >= a.mulai && t < a.akhir);
  const a = adegan[Math.max(0, i)];
  const p = a ? prog(t, a.mulai, Math.max(0.5, a.akhir - a.mulai)) : 0;
  camera.position.set(Math.sin(t * 0.45) * 0.55, 0.55 + Math.sin(t * 0.33) * 0.2, CAM_Z + 0.9 - 1.1 * easeInOut(p));
  camera.lookAt(Math.sin(t * 0.45) * 0.18, 0.35, 0);
}

function muatGambar(url) {
  return new Promise((ok) => { const img = new Image(); img.onload = () => ok(img); img.onerror = () => ok(null); img.src = url; });
}

let modePerbarui = perbarui;

async function siapkanDasar(s) {
  spec = s;
  const fonts = [['YSKBold', '/fonts/BarlowCondensed-Bold.ttf'], ['YSKSemiCond', '/fonts/BarlowCondensed-SemiBold.ttf'], ['YSKBody', '/fonts/BarlowSemiCondensed-SemiBold.ttf']];
  for (const [nama, url] of fonts) { const f = new FontFace(nama, `url(${url})`); await f.load(); document.fonts.add(f); }
  font3d = await new Promise((ok, gagal) => new TTFLoader().load('/fonts/BarlowCondensed-Bold.ttf', j => ok(new FontLoader().parse(j)), undefined, gagal));
  for (const [ch, url] of Object.entries(s.ikon || {})) { const img = await muatGambar(url); if (img) ikonImg[ch] = img; }
  renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  const sk = Math.min(1, Math.max(0.4, +(s.skala || 1)));   // skala render internal (server tanpa GPU memakai < 1)
  renderer.setPixelRatio(1); renderer.setSize(Math.round(W * sk), Math.round(H * sk), false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.localClippingEnabled = true;
  document.body.appendChild(renderer.domElement);
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 200);
}

window.siapkan = async (s) => {
  await siapkanDasar(s);
  const foto = {};
  for (const [i, url] of Object.entries(s.gambar || {})) { const img = await muatGambar(url); if (img) foto[i] = img; }
  bangunDunia();
  modePerbarui = perbarui;

  const pop = [];
  s.adegan.forEach((a, idx) => {
    const d = a.akhir - a.mulai;
    const hasil = a.tipe === 'penutup' ? adeganPenutup(s.penutup || {}, d) : (PEMBUAT[a.tipe] || adeganFakta)(a.v || {}, d, foto[idx]);
    hasil.g.visible = false; scene.add(hasil.g);
    adegan.push({ grup: hasil.g, an: hasil.an, mulai: a.mulai, akhir: a.akhir, terakhir: idx === s.adegan.length - 1 });
    for (const x of hasil.an) if (['pop', 'putar', 'naik', 'kiri', 'kanan'].includes(x.jenis)) pop.push(+(a.mulai + x.t0).toFixed(3));
  });
  perbarui(0); renderer.render(scene, camera);
  return { pop, ikonDimuat: Object.keys(ikonImg).length };
};

let modeRender = () => renderer.render(scene, camera);
window.renderFrames = (ts, kualitas = 0.9) => ts.map(t => {
  modePerbarui(t); modeRender();
  return renderer.domElement.toDataURL('image/jpeg', kualitas);
});

// =====================================================================================
// MODE SIMULASI: naskah membawa program Three.js sendiri (export default function(T, K, dunia, waktu))
// yang membangun benda & animasinya. Runtime menyediakan studio, toolkit K, dan kartu penutup SUBSCRIBE.
// =====================================================================================
const papanHadap = [];   // label/ikon yang selalu menghadap kamera
let lantaiSim;

function bangunStudio() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 512; const c = cv.getContext('2d');
  const gr = c.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#0a1322'); gr.addColorStop(0.55, '#16304f'); gr.addColorStop(1, '#0b1626');
  c.fillStyle = gr; c.fillRect(0, 0, 64, 512);
  const bg = new THREE.CanvasTexture(cv); bg.colorSpace = THREE.SRGBColorSpace; scene.background = bg;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.fog = new THREE.Fog('#0e1c30', 30, 75);
  // lantai studio: lingkaran besar dengan grid halus yang memudar ke tepi
  const lv = document.createElement('canvas'); lv.width = lv.height = 1024; const l = lv.getContext('2d');
  const rg = l.createRadialGradient(512, 512, 40, 512, 512, 512); rg.addColorStop(0, '#1d3556'); rg.addColorStop(1, '#0b1626');
  l.fillStyle = rg; l.fillRect(0, 0, 1024, 1024); l.strokeStyle = '#5f8fc8';
  for (let i = 0; i <= 32; i++) { const p = i * 32; l.globalAlpha = i % 4 === 0 ? 0.28 : 0.1; l.lineWidth = i % 4 === 0 ? 2 : 1;
    l.beginPath(); l.moveTo(p, 0); l.lineTo(p, 1024); l.stroke(); l.beginPath(); l.moveTo(0, p); l.lineTo(1024, p); l.stroke(); }
  const lt = new THREE.CanvasTexture(lv); lt.colorSpace = THREE.SRGBColorSpace; lt.anisotropy = 8;
  lantaiSim = new THREE.Mesh(new THREE.CircleGeometry(40, 96), new THREE.MeshStandardMaterial({ map: lt, roughness: 0.8, metalness: 0.05 }));
  lantaiSim.rotation.x = -Math.PI / 2; lantaiSim.position.y = -3.5; lantaiSim.receiveShadow = true; scene.add(lantaiSim);
  scene.add(new THREE.HemisphereLight('#d6e6ff', '#0a1322', 0.7));
  const kunci = new THREE.DirectionalLight('#ffffff', 2.6); kunci.position.set(6, 12, 9); kunci.castShadow = true;
  kunci.shadow.mapSize.set(2048, 2048); Object.assign(kunci.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 45 });
  kunci.shadow.bias = -0.0006; kunci.shadow.radius = 5; scene.add(kunci);
  const isi = new THREE.DirectionalLight('#9cc7ff', 0.8); isi.position.set(-9, 4, 6); scene.add(isi);
  const tepi = new THREE.DirectionalLight(WARNA.biru, 1.4); tepi.position.set(-4, 6, -10); scene.add(tepi);
}

function buatToolkit() {
  const K = { THREE, warna: WARNA, ease: { inOut: easeInOut, out: easeOut, back, linear: p => p }, prog, clamp, acak };
  const siap = m => { m.castShadow = true; m.receiveShadow = true; return m; };
  K.bahan = (warna, o = {}) => {
    if (o.kaca) return new THREE.MeshPhysicalMaterial({ color: warna, transparent: true, opacity: o.opacity ?? 0.3, roughness: o.kasar ?? 0.04,
      metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.4, side: THREE.DoubleSide, depthWrite: false });
    return new THREE.MeshStandardMaterial({ color: warna, roughness: o.kasar ?? 0.42, metalness: o.logam ?? 0.08,
      emissive: o.pijar ? (o.warnaPijar || warna) : '#000000', emissiveIntensity: o.pijar || 0,
      transparent: o.opacity !== undefined, opacity: o.opacity ?? 1, side: o.duaSisi ? THREE.DoubleSide : THREE.FrontSide });
  };
  const mat = b => (b && b.isMaterial ? b : K.bahan(b || '#dfe6ee'));
  K.kotak = (w, h, d, b, o = {}) => siap(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, o.r ?? Math.min(w, h, d) * 0.08), mat(b)));
  K.silinder = (rA, rB, h, b, o = {}) => siap(new THREE.Mesh(new THREE.CylinderGeometry(rA, rB, h, o.seg || 48, 1, !!o.terbuka, o.mulaiSudut || 0, o.sudut || Math.PI * 2), mat(b)));
  K.bola = (r, b) => siap(new THREE.Mesh(new THREE.SphereGeometry(r, 40, 24), mat(b)));
  K.torus = (r, tabung, b, o = {}) => siap(new THREE.Mesh(new THREE.TorusGeometry(r, tabung, 24, 72, o.busur || Math.PI * 2), mat(b)));
  K.kapsul = (r, panjang, b) => siap(new THREE.Mesh(new THREE.CapsuleGeometry(r, panjang, 8, 24), mat(b)));
  K.lathe = (titik, b, o = {}) => siap(new THREE.Mesh(new THREE.LatheGeometry(titik.map(([x, y]) => new THREE.Vector2(x, y)), o.seg || 72), mat(b)));
  K.bentuk = (titik) => { const s = new THREE.Shape(); titik.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
  K.persegiBulat = (w, h, r, cx = 0, cy = 0, sebagaiLubang = false) => {
    const s = sebagaiLubang ? new THREE.Path() : new THREE.Shape(); const x = cx - w / 2, y = cy - h / 2; r = Math.min(r, w / 2, h / 2);
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
  };
  K.lingkaran = (r, cx = 0, cy = 0, sebagaiLubang = true) => { const p = sebagaiLubang ? new THREE.Path() : new THREE.Shape(); p.absarc(cx, cy, r, 0, Math.PI * 2, true); return p; };
  K.ekstrusi = (shape, dalam, b, o = {}) => {
    if (o.lubang) shape.holes.push(...o.lubang);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: dalam, bevelEnabled: o.bevel !== false, bevelThickness: o.bevelTebal ?? Math.min(0.04, dalam * 0.3),
      bevelSize: o.bevelUkuran ?? Math.min(0.04, dalam * 0.3), bevelSegments: 3, curveSegments: o.halus || 32 });
    geo.translate(0, 0, -dalam / 2); return siap(new THREE.Mesh(geo, mat(b)));
  };
  K.tabung = (titik, r, b, o = {}) => {
    const kurva = new THREE.CatmullRomCurve3(titik.map(v => new THREE.Vector3(...v)), !!o.tutup);
    return siap(new THREE.Mesh(new THREE.TubeGeometry(kurva, o.seg || 96, r, 14, !!o.tutup), mat(b)));
  };
  K.panah = (warna = WARNA.kuning, o = {}) => {
    const g = new THREE.Group(), tebal = o.tebal || 0.07, m = K.bahan(warna, { pijar: o.pijar ?? 0.5, kasar: 0.3 });
    const batang = new THREE.Mesh(new THREE.CylinderGeometry(tebal, tebal, 1, 16), m); batang.geometry.translate(0, 0.5, 0);
    const ujung = new THREE.Mesh(new THREE.ConeGeometry(tebal * 2.6, tebal * 6, 24), m);
    batang.castShadow = ujung.castShadow = true; g.add(batang, ujung);
    const A = new THREE.Vector3(), B = new THREE.Vector3(), arah = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    g.atur = (dari, ke, p = 1) => {
      A.set(...dari); B.set(...ke); arah.subVectors(B, A); const pj = arah.length() * clamp(p);
      g.visible = pj > 0.01; if (!g.visible) return g; arah.normalize();
      g.position.copy(A); g.quaternion.setFromUnitVectors(Y, arah);
      const kepala = Math.min(tebal * 6, pj * 0.6); batang.scale.y = Math.max(0.001, pj - kepala); ujung.position.y = pj - kepala / 2;
      ujung.scale.setScalar(Math.min(1, pj / (tebal * 6))); return g;
    };
    return g;
  };
  K.aliran = (titik, o = {}) => {
    const kurva = new THREE.CatmullRomCurve3(titik.map(v => new THREE.Vector3(...v)));
    const n = o.jumlah || 40, rnd = acak(o.seed || 3), r = o.ukuran || 0.06;
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 12, 8), K.bahan(o.warna || WARNA.biru, { pijar: o.pijar ?? 0.7, kasar: 0.3 }), n);
    const acakan = Array.from({ length: n }, () => [rnd(), (rnd() - 0.5) * (o.sebar ?? 0.15), (rnd() - 0.5) * (o.sebar ?? 0.15), (rnd() - 0.5) * (o.sebar ?? 0.15)]);
    const M = new THREE.Matrix4(), P = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion();
    im.perbarui = (t, kuat = 1) => {
      im.visible = kuat > 0.01;
      for (let i = 0; i < n; i++) {
        const u = (acakan[i][0] + t * (o.kecepatan || 0.25)) % 1; kurva.getPointAt(u, P);
        P.x += acakan[i][1]; P.y += acakan[i][2]; P.z += acakan[i][3];
        const s = kuat * Math.sin(Math.PI * u) ** 0.4; S.setScalar(Math.max(0.0001, s)); M.compose(P, Q, S); im.setMatrixAt(i, M);
      }
      im.instanceMatrix.needsUpdate = true; return im;
    };
    im.perbarui(0, 0); return im;
  };
  K.label = (teks, o = {}) => {
    const g = new THREE.Group();
    const k = kanvasTeks(teks, { ukuran: o.ukuranHuruf || 46, keluarga: 'YSKBold', besar: o.besar ?? true, warna: o.warnaTeks || WARNA.gelap, maksBaris: 2, maks: 520 });
    const pad = 22, cv = document.createElement('canvas'); cv.width = (k.w + pad * 2) * 2; cv.height = (k.h + pad) * 2;
    const c = cv.getContext('2d'); c.fillStyle = o.warna || WARNA.kuning; const r = Math.min(cv.height / 2, 60);
    c.beginPath(); c.roundRect(0, 0, cv.width, cv.height, r); c.fill(); c.drawImage(k.cv, pad * 2, pad);
    // ukuran label dalam satuan dunia: tinggi tetap (bawaan 0.32), lebar mengikuti panjang teks
    const tinggi = o.tinggi || 0.32, aspek = cv.width / cv.height;
    const papan = bidangDariKanvas(cv, tinggi * aspek * PX, tinggi * PX);
    papan.material.depthTest = o.depthTest ?? false; papan.renderOrder = 10; g.add(papan); papanHadap.push(papan);
    papan.userData.ukuranLayar = true;   // ukuran tetap di layar: 'tinggi' berlaku pada jarak kamera 10 satuan
    if (o.pos) g.position.set(...o.pos);
    if (o.ke) {
      const ke = new THREE.Vector3(...o.ke).sub(g.position);
      const garis = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), ke]),
        new THREE.LineBasicMaterial({ color: o.warna || WARNA.kuning, depthTest: false, transparent: true }));
      garis.renderOrder = 9; g.add(garis); papan.userData.garis = garis; papan.userData.ke = ke.clone();
      const titik = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshBasicMaterial({ color: o.warna || WARNA.kuning, depthTest: false }));
      titik.position.copy(ke); titik.renderOrder = 9; g.add(titik);
    }
    return g;
  };
  K.ikon = (ch, ukuran = 0.8) => {
    const img = gambarIkon(ch); if (!img) return new THREE.Group();
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; cv.getContext('2d').drawImage(img, 0, 0);
    const s = ukuran / Math.max(img.width, img.height);
    const p = bidangDariKanvas(cv, img.width * s * PX, img.height * s * PX); papanHadap.push(p); return p;
  };
  K.teks3D = (str, ukuran = 0.5, warna = WARNA.teks) => teks3D(str, ukuran, warna);
  K.kanvas = (w, h, gambar) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; gambar(cv.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  K.kunci = (t, daftar, ease = easeInOut) => {   // daftar: [[waktu, nilai], ...]; nilai angka atau array
    if (t <= daftar[0][0]) return daftar[0][1];
    for (let i = 0; i < daftar.length - 1; i++) {
      const [t0, a] = daftar[i], [t1, b] = daftar[i + 1];
      if (t <= t1) { const p = ease(prog(t, t0, Math.max(1e-6, t1 - t0)));
        return Array.isArray(a) ? a.map((x, j) => x + (b[j] - x) * p) : a + (b - a) * p; }
    }
    return daftar[daftar.length - 1][1];
  };
  K.kamera = (t, kunci) => {   // kunci: [{t, pos:[x,y,z], lihat:[x,y,z], fov}]
    const ambil = k => K.kunci(t, kunci.map(x => [x.t, x[k] ?? kunci[0][k]]));
    camera.position.set(...ambil('pos')); camera.lookAt(...ambil('lihat'));
    const fov = kunci[0].fov ? K.kunci(t, kunci.map(x => [x.t, x.fov ?? kunci[0].fov])) : 35;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();   // label yang dijepit ke area aman memakai posisi kamera bingkai INI, bukan bingkai sebelumnya
  };
  K.muncul = (obj, t, t0, dur = 0.5, jenis = 'pop') => {
    if (!obj.userData.skalaAsal) obj.userData.skalaAsal = obj.scale.clone();
    const p = prog(t, t0, dur); obj.visible = t >= t0;
    const s = jenis === 'pop' ? (p < 1 ? Math.max(0.001, back(p)) : 1) : easeOut(p);
    obj.scale.copy(obj.userData.skalaAsal).multiplyScalar(Math.max(0.001, s));
  };
  K.hilang = (obj, t, t0, dur = 0.4) => { if (!obj.userData.skalaAsal) obj.userData.skalaAsal = obj.scale.clone();
    const p = easeInOut(prog(t, t0, dur)); obj.visible = p < 0.999; obj.scale.copy(obj.userData.skalaAsal).multiplyScalar(Math.max(0.001, 1 - p)); };
  K.denyut = (mesh, t, warna = WARNA.kuning, kuat = 0.8) => { const m = mesh.material; if (!m || !m.emissive) return;
    m.emissive.set(warna); m.emissiveIntensity = kuat * (0.5 + 0.5 * Math.sin(t * 6)); };
  K.lantai = (y) => { lantaiSim.position.y = y; };
  K.tepi = (mesh, warna = '#ffffff', o = {}) => {   // garis tepi supaya kaca/benda transparan tetap terbaca
    const g = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, o.sudut ?? 25),
      new THREE.LineBasicMaterial({ color: warna, transparent: true, opacity: o.opacity ?? 0.85 }));
    mesh.add(g); return g;
  };
  K.potong = (mesh, normal, jarak) => { const bidang = new THREE.Plane(new THREE.Vector3(...normal), jarak);
    const ms = Array.isArray(mesh.material) ? mesh.material : [mesh.material]; ms.forEach(m => { m.clippingPlanes = [bidang]; m.clipShadows = true; }); return bidang; };
  return K;
}

let updateSim = () => {}, penutupSim = null, redupSim = null, sceneAtas = null, kameraAtas = null;
window.siapkanSimulasi = async (s) => {
  await siapkanDasar(s);
  bangunStudio();
  camera.fov = 35; camera.updateProjectionMatrix(); camera.position.set(0, 1, 14); camera.lookAt(0, 0, 0);
  const dunia = new THREE.Group(); scene.add(dunia);
  const K = buatToolkit();
  const url = URL.createObjectURL(new Blob([s.kode], { type: 'text/javascript' }));
  const mod = await import(url);
  updateSim = mod.default(THREE, K, dunia, s.waktu) || (() => {});
  // kartu penutup SUBSCRIBE dirender di lapisan terpisah di atas dunia simulasi (dunia diredupkan)
  sceneAtas = new THREE.Scene();
  sceneAtas.add(new THREE.HemisphereLight('#cfe2ff', '#0a1322', 1.1));
  const l = new THREE.DirectionalLight('#ffffff', 2.4); l.position.set(5, 11, 14); sceneAtas.add(l);
  const l2 = new THREE.DirectionalLight(WARNA.biru, 1.0); l2.position.set(-8, 4, -6); sceneAtas.add(l2);
  kameraAtas = new THREE.PerspectiveCamera(30, W / H, 0.1, 200); kameraAtas.position.set(0, 0.55, CAM_Z + 0.2); kameraAtas.lookAt(0, 0.35, 0);
  const seg = s.waktu.segmen[s.waktu.segmen.length - 1];
  const pen = adeganPenutup(s.penutup || {}, seg.akhir - seg.mulai);
  redupSim = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshBasicMaterial({ color: WARNA.bg, transparent: true, opacity: 0, depthWrite: false }));
  redupSim.position.z = -3; sceneAtas.add(redupSim, pen.g); pen.g.visible = false;
  penutupSim = { mulai: seg.mulai, akhir: seg.akhir, an: pen.an, g: pen.g };
  modePerbarui = perbaruiSimulasi; modeRender = renderSimulasi;
  perbaruiSimulasi(0); renderSimulasi();
  return { pop: pen.an.filter(x => ['pop', 'putar', 'naik'].includes(x.jenis)).map(x => +(seg.mulai + x.t0).toFixed(3)), ikonDimuat: Object.keys(ikonImg).length };
};

function perbaruiSimulasi(t) {
  updateSim(t);
  camera.updateMatrixWorld();   // juga untuk program yang menggerakkan kamera sendiri (tanpa K.kamera)
  const q = new THREE.Quaternion(), wp = new THREE.Vector3(), ws = new THREE.Vector3();
  for (const p of papanHadap) {
    if (!p.parent) continue;
    p.parent.updateWorldMatrix(true, false); p.parent.getWorldQuaternion(q); p.quaternion.copy(q.invert().multiply(camera.quaternion));
    if (p.userData.ukuranLayar) {
      // 1) ukuran tetap di layar, 2) jepit ke area aman (di bawah header, di atas subtitle, tidak keluar tepi)
      p.position.set(0, 0, 0); p.updateWorldMatrix(true, false);
      p.getWorldPosition(wp); p.parent.getWorldScale(ws);
      const jarak = Math.max(0.5, wp.distanceTo(camera.position));
      p.scale.setScalar((jarak / 10) / Math.max(1e-3, ws.x));
      const ndc = wp.clone().project(camera);
      const visH = 2 * jarak * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), visW = visH * camera.aspect;
      const hw = p.geometry.parameters.width * (jarak / 10) / visW, hh = p.geometry.parameters.height * (jarak / 10) / visH;
      const cx = clamp(ndc.x, -0.95 + hw, 0.95 - hw), cy = clamp(ndc.y, -0.36 + hh, 0.58 - hh);
      if (ndc.z < 1 && (cx !== ndc.x || cy !== ndc.y)) {
        const baru = new THREE.Vector3(cx, cy, ndc.z).unproject(camera);
        p.position.copy(p.parent.worldToLocal(baru));
      }
      if (p.userData.garis) {
        const pos = p.userData.garis.geometry.attributes.position;
        pos.setXYZ(0, p.position.x, p.position.y, p.position.z); pos.needsUpdate = true;
      }
    }
  }
  const ps = penutupSim; if (!ps) return;
  const aktif = t >= ps.mulai - 0.02;
  ps.g.visible = aktif;
  redupSim.material.opacity = 0.82 * easeOut(prog(t, ps.mulai - 0.05, 0.45));
  ps.atas = redupSim.material.opacity > 0.01 || aktif;
  if (!aktif) return;
  const tl = t - ps.mulai;
  for (const x of ps.an) terapkan(x, tl);
  if (ps.g.userData.khusus) ps.g.userData.khusus(tl);
}

function renderSimulasi() {
  renderer.autoClear = false; renderer.clear();
  renderer.render(scene, camera);
  if (penutupSim && penutupSim.atas) { renderer.clearDepth(); renderer.render(sceneAtas, kameraAtas); }
}

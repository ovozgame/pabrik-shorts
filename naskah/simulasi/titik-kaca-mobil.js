// Simulasi 3D: titik hitam (frit) di kaca depan mobil.
// Segmen: 0 hook (mobil, pita hitam + titik, tiga tugas), 1 frit = enamel keramik dipanggang ke kaca, tak bisa dikerok,
// 2 potongan: kaca dilem urethane, UV melemahkan lem, frit = tabir surya, 3 permukaan kasar = lem mencengkeram + menutupi garis lem,
// 4 oven pembengkok: kaca melengkung, enamel hitam lebih cepat panas, 5 titik memudar meratakan panas -> distorsi berkurang, 6 penutup.
export default function (T, K, dunia, waktu) {
  const S = waktu.segmen, s = i => S[Math.min(i, S.length - 1)];
  K.lantai(0);

  // ---------- bahan ----------
  const cat = K.bahan('#b3231b', { logam: 0.35, kasar: 0.32 });
  const karet = K.bahan('#1b1e23', { kasar: 0.85 });
  const krom = K.bahan('#d9dee5', { logam: 0.95, kasar: 0.15 });
  const kacaGelap = K.bahan('#24405e', { kaca: true, opacity: 0.6 });
  const dasbor = K.bahan('#c3c8cf', { kasar: 0.85 });
  const jok = K.bahan('#d8c6a1', { kasar: 0.85 });

  // ---------- mobil (badan = profil samping diekstrusi selebar mobil, depan menghadap +z) ----------
  const mobil = new T.Group(); dunia.add(mobil);
  const badan = K.ekstrusi(K.bentuk([[-4.45, 0.55], [4.3, 0.55], [4.55, 0.8], [4.6, 1.35], [4.35, 1.62], [1.7, 1.98], [-2.9, 2.08],
    [-4.3, 1.98], [-4.55, 1.55], [-4.55, 0.85]]), 3.4, cat, { bevelTebal: 0.14, bevelUkuran: 0.14 });
  badan.rotation.y = -Math.PI / 2; mobil.add(badan);
  [-1, 1].forEach(sx => {
    [2.85, -2.85].forEach(z => {
      const ban = K.silinder(0.7, 0.7, 0.5, karet, { seg: 40 }); ban.rotation.z = Math.PI / 2; ban.position.set(sx * 1.72, 0.7, z); mobil.add(ban);
      const velg = K.silinder(0.42, 0.42, 0.52, krom, { seg: 32 }); velg.rotation.z = Math.PI / 2; velg.position.set(sx * 1.72, 0.7, z); mobil.add(velg);
      const ruang = K.silinder(0.84, 0.84, 0.02, karet, { mulaiSudut: -0.4, sudut: Math.PI + 0.8 }); ruang.rotation.z = Math.PI / 2;
      ruang.position.set(sx * 1.855, 0.75, z); mobil.add(ruang);
    });
    const lampu = K.kotak(0.95, 0.22, 0.1, K.bahan('#f4f7ff', { pijar: 0.8 }), { r: 0.05 }); lampu.position.set(sx * 1.1, 1.35, 4.62); mobil.add(lampu);
    const spion = K.kotak(0.42, 0.26, 0.2, cat, { r: 0.06 }); spion.position.set(sx * 1.98, 2.25, 1.3); mobil.add(spion);
    mobil.add(K.tabung([[sx * 1.62, 2.02, 1.62], [sx * 1.42, 3.12, -0.05]], 0.08, cat));            // pilar A
    mobil.add(K.tabung([[sx * 1.64, 2.05, -1.05], [sx * 1.44, 3.1, -1.05]], 0.07, karet));          // pilar B
    mobil.add(K.tabung([[sx * 1.42, 3.1, -2.3], [sx * 1.64, 2.06, -3.45]], 0.14, cat));             // pilar C
    const samping = K.ekstrusi(K.bentuk([[1.55, 2.06], [-0.05, 3.06], [-2.3, 3.06], [-3.35, 2.08]]), 0.02, kacaGelap, { bevel: false });
    samping.rotation.y = -Math.PI / 2; samping.position.x = sx * 1.53; samping.castShadow = false; mobil.add(samping);
  });
  const gril = K.kotak(1.5, 0.36, 0.08, karet, { r: 0.05 }); gril.position.set(0, 1.02, 4.63); mobil.add(gril);
  const bemper = K.kotak(3.3, 0.22, 0.1, karet, { r: 0.05 }); bemper.position.set(0, 0.7, 4.6); mobil.add(bemper);
  const atap = K.kotak(2.92, 0.12, 2.38, cat, { r: 0.05 }); atap.position.set(0, 3.14, -1.17); mobil.add(atap);
  const belakang = K.kotak(2.8, 1.55, 0.02, kacaGelap, { r: 0.01 }); belakang.position.set(0, 2.58, -2.88); belakang.rotation.x = 0.835; belakang.castShadow = false; mobil.add(belakang);
  const dash = K.kotak(3.1, 0.4, 0.9, dasbor, { r: 0.12 }); dash.position.set(0, 2.22, 1.0); mobil.add(dash);
  [-1, 1].forEach(sx => {
    const sandaran = K.kotak(1.0, 1.05, 0.22, jok, { r: 0.1 }); sandaran.position.set(sx * 0.72, 2.62, -0.75); sandaran.rotation.x = -0.15; mobil.add(sandaran);
    const dudukan = K.kotak(1.0, 0.25, 0.9, jok, { r: 0.08 }); dudukan.position.set(sx * 0.72, 2.18, -0.3); mobil.add(dudukan);
  });
  const setir = K.torus(0.27, 0.04, karet); setir.position.set(0.72, 2.6, 0.55); setir.rotation.x = -0.5; mobil.add(setir);
  const spionDalam = K.kotak(0.5, 0.15, 0.06, karet, { r: 0.03 }); spionDalam.position.set(0, 2.98, 0.12); mobil.add(spionDalam);

  // ---------- kaca depan: lembar trapesium yang bisa melengkung (geometri dipakai bersama oleh kaca, frit, peta panas) ----------
  const HS = 1.994, WB = 3.3, WT = 2.8, KL = 0.11;
  const geo = new T.PlaneGeometry(1, 1, 44, 22);
  const posA = geo.attributes.position, uvA = geo.attributes.uv;
  let bendTerakhir = -1;
  const lebarDi = v => WB + (WT - WB) * v;
  const zPermukaan = (x, v, bend) => { const xm = lebarDi(v) / 2; return bend * (KL * (xm * xm - x * x) + 0.05 * (1 - 4 * (v - 0.5) ** 2)); };
  function lengkung(bend) {
    if (Math.abs(bend - bendTerakhir) < 1e-4) return;
    bendTerakhir = bend;
    for (let i = 0; i < posA.count; i++) {
      const u = uvA.getX(i), v = uvA.getY(i), x = (u - 0.5) * lebarDi(v);
      posA.setXYZ(i, x, (v - 0.5) * HS, zPermukaan(x, v, bend));
    }
    posA.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
  }
  lengkung(1);
  // tekstur frit: pita hitam di tepi + titik-titik yang mengecil ke arah kaca bening
  const FW = 2048, FH = 1336, BS = 92, BT = 94, BB = 114, ZONA = 135;
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const gambarFrit = titik => (c, w, h) => {
    c.clearRect(0, 0, w, h); c.fillStyle = '#000'; rr(c, 0, 0, w, h, 60); c.fill();
    c.globalCompositeOperation = 'destination-out'; rr(c, BS, BT, w - 2 * BS, h - BT - BB, 30); c.fill(); c.globalCompositeOperation = 'source-over';
    if (!titik) return;
    const p = 27, dy = p * 0.866;
    for (let j = 0, y = BT; y < h - BB; j++, y += dy) for (let x = BS + (j % 2) * p / 2; x < w - BS; x += p) {
      const dd = Math.min(x - BS, w - BS - x, y - BT, h - BB - y); if (dd < 0 || dd > ZONA) continue;
      const r = 0.5 * p * 0.95 * (1 - dd / ZONA) ** 0.8; if (r < 1.5) continue;
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    }
  };
  const texFrit = K.kanvas(FW, FH, gambarFrit(true));
  const texAlfa = K.kanvas(512, 334, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; rr(c, 0, 0, w, h, 15); c.fill(); });
  // peta panas (kamera termal): tajam (tanpa perataan) dan halus (titik meratakan panas)
  const k4 = 0.25, warnaPanas = [[255, 55, 40], [255, 140, 40], [255, 225, 80], [90, 200, 255], [70, 120, 255]];
  const panasDi = f => { const x = K.clamp(f) * (warnaPanas.length - 1), i = Math.min(warnaPanas.length - 2, Math.floor(x)), p = x - i;
    return warnaPanas[i].map((a, j) => Math.round(a + (warnaPanas[i + 1][j] - a) * p)); };
  const gambarPanas = halus => (c, w, h) => {
    const bs = BS * k4, bt = BT * k4, bb = BB * k4, zn = ZONA * k4 * 1.15, n = halus ? 26 : 1;
    c.fillStyle = 'rgb(255,55,40)'; c.fillRect(0, 0, w, h);
    for (let i = 0; i <= n; i++) {
      const f = halus ? i / n : 1, d = halus ? zn * i / n : 0, [r, g, b] = panasDi(f);
      c.fillStyle = `rgb(${r},${g},${b})`; rr(c, bs + d, bt + d, w - 2 * (bs + d), h - bt - bb - 2 * d, 10); c.fill();
    }
  };
  const texTajam = K.kanvas(512, 334, gambarPanas(false)), texHalus = K.kanvas(512, 334, gambarPanas(true));

  const kaca = new T.Group(); dunia.add(kaca);
  const bahanKaca = K.bahan('#bfe3f2', { kaca: true, opacity: 0.24 }); bahanKaca.alphaMap = texAlfa;
  const bahanFrit = new T.MeshStandardMaterial({ map: texFrit, alphaTest: 0.5, roughness: 0.45, metalness: 0, side: T.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, emissive: '#ff7a2e', emissiveIntensity: 0 });
  const meshFrit = new T.Mesh(geo, bahanFrit); meshFrit.castShadow = true; meshFrit.renderOrder = 1; kaca.add(meshFrit);
  const meshKaca = new T.Mesh(geo, bahanKaca); meshKaca.renderOrder = 2; kaca.add(meshKaca);
  const overlay = tex => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ map: tex, alphaMap: texAlfa, transparent: true, opacity: 0, depthWrite: false,
    side: T.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.renderOrder = 3; kaca.add(m); return m; };
  const panasTajam = overlay(texTajam), panasHalus = overlay(texHalus);
  const potongFrit = K.potong(meshFrit, [-1, 0, 0], 100);          // dipakai saat frit "dicetak" ulang (segmen 1)
  // rakel cetak sablon + kape (alat kerok), anak dari kaca supaya ikut kemiringannya
  const rakel = new T.Group(); kaca.add(rakel);
  const karetRakel = K.kotak(0.06, HS * 1.08, 0.14, karet, { r: 0.02 }); rakel.add(karetRakel);
  const gagangRakel = K.kotak(0.14, HS * 1.08, 0.1, K.bahan(K.warna.kuning, { kasar: 0.4 }), { r: 0.03 }); gagangRakel.position.z = 0.11; rakel.add(gagangRakel);
  const kape = new T.Group(); kaca.add(kape);
  const bilah = K.kotak(0.42, 0.26, 0.025, krom, { r: 0.01 }); kape.add(bilah);
  const gagangKape = K.kapsul(0.06, 0.42, K.bahan(K.warna.biru, { kasar: 0.5 })); gagangKape.position.set(0, 0.42, 0.12); gagangKape.rotation.x = -0.45; kape.add(gagangKape);
  const panggang = [[-1.2, -0.92, 0.04], [-0.3, -0.92, 0.04]].map(([x, y, z], i) => {
    const a = K.aliran([[x, y, z], [x + 0.05, y + 0.08, z + 0.35], [x + 0.1, y + 0.15, z + 0.75]], { jumlah: 26, warna: '#ff9a3c', ukuran: 0.035, kecepatan: 0.5, sebar: 0.35, pijar: 1, seed: 4 + i });
    kaca.add(a); return a; });
  // label yang menempel di kaca (koordinat lokal kaca)
  const yBawah = -HS / 2 + 0.06;
  const l1 = K.label('1', { pos: [-1.25, 0.25, 0.35], ke: [-1.6, 0.25, 0.02], warna: K.warna.mint }); kaca.add(l1);
  const l2 = K.label('2', { pos: [-0.6, -0.55, 0.45], ke: [-0.6, yBawah, 0.05], warna: K.warna.mint }); kaca.add(l2);
  const l3 = K.label('3', { pos: [-0.5, 0.55, 0.45], ke: [-0.5, HS / 2 - 0.05, 0.05], warna: K.warna.mint }); kaca.add(l3);
  const lFrit = K.label('frit', { pos: [-0.75, -0.35, 0.5], ke: [-1.0, yBawah, 0.04] }); kaca.add(lFrit);
  const lEnamel = K.label('ceramic enamel', { pos: [-0.85, -0.25, 0.55], warna: K.warna.kuning }); kaca.add(lEnamel);
  const lPanggang = K.label('baked in', { pos: [-0.9, -0.2, 0.6], warna: K.warna.koral }); kaca.add(lPanggang);
  const lKerok = K.label("can't scrape off", { pos: [-0.85, -0.25, 0.6], warna: K.warna.koral }); kaca.add(lKerok);

  // ---------- potongan melintang tepi kaca (segmen 2-3) ----------
  const potong = new T.Group(); potong.position.set(0, 2.2, 0); dunia.add(potong);
  const kacaAtas = new T.Group(); potong.add(kacaAtas);
  const kotak = (w, h, d, m, x, y, z, tepi) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true;
    if (tepi) K.tepi(b, tepi, { opacity: 0.8 }); return b; };
  const lapis = K.bahan('#8fcfe6', { kaca: true, opacity: 0.14 }); lapis.side = T.FrontSide;
  kacaAtas.add(kotak(3.6, 0.15, 3.0, lapis, -0.2, 0.075, 0, '#dff6ff'), kotak(3.6, 0.04, 3.0, K.bahan('#dff0ff', { opacity: 0.14 }), -0.2, 0.17, 0),
    kotak(3.6, 0.15, 3.0, lapis, -0.2, 0.265, 0, '#dff6ff'));
  const bahanFritP = K.bahan('#0a0b0d', { kasar: 0.9, opacity: 1 });
  kacaAtas.add(kotak(1.3, 0.06, 3.0, bahanFritP, -1.35, -0.03, 0));
  const titik = [];
  for (let j = 0, z = -1.42; z < 1.45; j++, z += 0.16) for (let x = -0.62 + (j % 2) * 0.065; x < -0.05; x += 0.13) {
    const r = 0.015 + 0.065 * (1 - (x + 0.7) / 0.65) ** 0.8; if (r > 0.018) titik.push([x, z, r]); }
  const imTitik = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 0.035, 20), bahanFritP, titik.length);
  const M = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), SK = new T.Vector3();
  titik.forEach(([x, z, r], i) => { M.compose(V.set(x, -0.0175, z), Q, SK.set(r, 1, r)); imTitik.setMatrixAt(i, M); });
  imTitik.castShadow = true; kacaAtas.add(imTitik);
  // tonjolan kasar di permukaan frit (segmen 3)
  const bahanKasar = K.bahan('#16181c', { kasar: 0.9 });
  const tonjol = [];
  for (let x = -1.62; x <= -0.88; x += 0.075) for (let z = 0.55; z <= 1.5; z += 0.085) tonjol.push([x + 1.25, z - 1.05]);
  const imKasar = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), bahanKasar, tonjol.length);
  const rk = K.acak(9);
  tonjol.forEach(([x, z], i) => { const r = 0.018 + rk() * 0.014; M.compose(V.set(x, 0, z), Q, SK.set(r, r * 0.8, r)); imKasar.setMatrixAt(i, M); });
  imKasar.position.set(-1.25, -0.062, 1.05); kacaAtas.add(imKasar);
  // lem urethane + leleran berantakan
  const warnaLem = new T.Color('#3d434c'), warnaRusak = new T.Color('#a08c52');
  const bahanLem = K.bahan('#3d434c', { kasar: 0.7 });
  const lem = new T.Group(); potong.add(lem);
  const manik = K.kapsul(0.22, 2.56, bahanLem); manik.rotation.x = Math.PI / 2; manik.position.set(-1.25, -0.28, 0); manik.scale.x = 1.3; lem.add(manik);
  const rl = K.acak(21);
  for (let i = 0; i < 18; i++) { const sisi = i % 2 ? 1 : -1, b = K.bola(0.06 + rl() * 0.07, bahanLem);
    b.position.set(-1.25 + sisi * (0.26 + rl() * 0.14), -0.11, -1.35 + rl() * 2.7); b.scale.y = 0.55; lem.add(b); }
  // flens bodi (pinch weld) berbentuk kotak, warna cat mobil
  potong.add(kotak(1.85, 0.1, 3.0, cat, -1.55, -0.55, 0), kotak(0.1, 0.7, 3.0, cat, -0.68, -0.85, 0), kotak(0.1, 0.7, 3.0, cat, -2.43, -0.85, 0),
    kotak(1.85, 0.1, 3.0, cat, -1.55, -1.2, 0));
  const matahari = K.bola(0.3, K.bahan('#ffd54a', { pijar: 1.1 })); matahari.position.set(-1.75, 1.75, 0.6); potong.add(matahari);
  const UNGU = '#b38cff';
  const uvTembus = K.aliran([[-1.45, 1.6, 1.6], [-0.6, 1.0, 1.6], [0.2, 0.3, 1.6], [0.6, -0.2, 1.6], [1.0, -0.7, 1.6]],
    { jumlah: 40, warna: UNGU, ukuran: 0.05, kecepatan: 0.45, sebar: 0.25, pijar: 0.9, seed: 31 });
  const uvBlok = K.aliran([[-1.6, 1.5, 1.6], [-1.5, 0.9, 1.6], [-1.42, 0.35, 1.6], [-1.37, 0.0, 1.6]],
    { jumlah: 34, warna: UNGU, ukuran: 0.05, kecepatan: 0.45, sebar: 0.2, pijar: 0.9, seed: 32 });
  const uvLem = K.aliran([[-1.6, 1.5, 1.6], [-1.5, 0.9, 1.6], [-1.42, 0.35, 1.6], [-1.32, -0.12, 1.6]],
    { jumlah: 34, warna: UNGU, ukuran: 0.05, kecepatan: 0.45, sebar: 0.2, pijar: 0.9, seed: 33 });
  potong.add(uvTembus, uvBlok, uvLem);
  const panahTarik = K.panah(K.warna.koral, { tebal: 0.05 }); potong.add(panahTarik);
  const PY = 2.2;
  const lLem = K.label('urethane glue', { pos: [-0.2, PY - 0.75, 1.8], ke: [-1.05, PY - 0.3, 1.5] }); dunia.add(lLem);
  const lUV = K.label('UV light', { pos: [-0.5, PY + 1.55, 1.6], warna: UNGU }); dunia.add(lUV);
  const lTanpa = K.label('no frit', { pos: [-0.2, PY + 0.75, 1.6], ke: [-1.2, PY - 0.02, 1.5], warna: K.warna.koral }); dunia.add(lTanpa);
  const lRusak = K.label('glue weakens', { pos: [-0.2, PY - 0.75, 1.8], ke: [-1.05, PY - 0.3, 1.5], warna: K.warna.koral }); dunia.add(lRusak);
  const lTabir = K.label('built-in sunscreen', { pos: [-0.4, PY + 0.75, 1.6], ke: [-1.2, PY - 0.02, 1.5], warna: K.warna.mint }); dunia.add(lTabir);
  const lKasar = K.label('rough surface', { pos: [-0.55, PY + 0.5, 1.7], ke: [-1.2, PY - 0.04, 1.5] }); dunia.add(lKasar);
  const lGrip = K.label('better grip', { pos: [-0.45, PY - 0.95, 1.7], ke: [-1.15, PY - 0.35, 1.5], warna: K.warna.mint }); dunia.add(lGrip);
  const lBerantak = K.label('messy glue line', { pos: [-0.2, PY + 0.4, 0.9], ke: [-1.0, PY - 0.08, 0.3], warna: K.warna.koral }); dunia.add(lBerantak);
  const lTertutup = K.label('hidden', { pos: [-0.2, PY + 0.4, 0.9], ke: [-1.2, PY + 0.34, 0.3], warna: K.warna.mint }); dunia.add(lTertutup);

  // ---------- oven pembengkok kaca (segmen 4-5) ----------
  const OY = 1.15;
  const oven = new T.Group(); dunia.add(oven);
  const baja = K.bahan('#3a414c', { logam: 0.6, kasar: 0.5 });
  const lantaiOven = K.kotak(5.0, 0.12, 3.4, baja, { r: 0.03 }); lantaiOven.position.set(0, 0.06, 0); oven.add(lantaiOven);
  const bahanDinding = K.bahan('#3a414c', { logam: 0.5, kasar: 0.55, pijar: 0.001, warnaPijar: '#ff6a2a' });
  const dindingB = K.kotak(5.0, 2.9, 0.12, bahanDinding, { r: 0.03 }); dindingB.position.set(0, 1.51, -1.7); oven.add(dindingB);
  const dindingK = K.kotak(0.12, 2.9, 3.4, bahanDinding, { r: 0.03 }); dindingK.position.set(-2.5, 1.51, 0); oven.add(dindingK);
  const bahanPemanas = K.bahan('#ff6a2a', { pijar: 0.2, kasar: 0.4 });
  const pemanas = new T.Group(); pemanas.position.y = 2.85; oven.add(pemanas);
  for (let i = 0; i < 5; i++) { const p = K.silinder(0.04, 0.04, 4.8, bahanPemanas, { seg: 16 }); p.rotation.z = Math.PI / 2; p.position.set(0, 0, -1.3 + i * 0.6); p.castShadow = false; pemanas.add(p); }
  const tepiCincin = [];
  [[-WB / 2, -HS / 2], [WB / 2, -HS / 2], [WT / 2, HS / 2], [-WT / 2, HS / 2]].forEach(([x, z], i, a) => {
    const [x2, z2] = a[(i + 1) % 4]; for (let k = 0; k < 4; k++) tepiCincin.push([x + (x2 - x) * k / 4, OY - 0.03, z + (z2 - z) * k / 4]); });
  oven.add(K.tabung(tepiCincin, 0.035, krom, { tutup: true, seg: 160 }));
  [[-WB / 2, -HS / 2], [WB / 2, -HS / 2], [WT / 2, HS / 2], [-WT / 2, HS / 2]].forEach(([x, z]) => {
    const kaki = K.silinder(0.04, 0.04, OY - 0.12, krom); kaki.position.set(x, (OY + 0.12) / 2 - 0.03, z); oven.add(kaki); });
  const cahayaOven = new T.PointLight('#ff8a3d', 0, 9, 2); cahayaOven.position.set(0, 2.1, 0.4); oven.add(cahayaOven);
  const uap = [[[-1.55, OY, -0.5], [-1.5, OY + 0.6, -0.4], [-1.45, OY + 1.1, -0.3]], [[1.5, OY, 0.3], [1.45, OY + 0.6, 0.35], [1.4, OY + 1.1, 0.4]],
    [[0.2, OY, -0.93], [0.25, OY + 0.6, -0.85], [0.3, OY + 1.1, -0.8]]].map((p, i) => {
    const a = K.aliran(p, { jumlah: 22, warna: '#ff9a3c', ukuran: 0.035, kecepatan: 0.4, sebar: 0.35, pijar: 1, seed: 50 + i }); oven.add(a); return a; });
  // papan garis-garis di bawah kaca untuk melihat distorsi optik (segmen 5)
  const texGaris = K.kanvas(512, 512, (c, w, h) => { c.fillStyle = '#eef2f7'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a1f29';
    for (let i = 0; i < 18; i++) c.fillRect(0, i * (h / 18), w, h / 36); });
  const papan = new T.Mesh(new T.PlaneGeometry(3.6, 2.4), new T.MeshStandardMaterial({ map: texGaris, roughness: 0.8 }));
  papan.rotation.x = -Math.PI / 2; papan.position.set(0, 0.125, 0); papan.receiveShadow = true; oven.add(papan);
  const geoLensa = new T.PlaneGeometry(1.3, 2.3, 80, 60), uvL = geoLensa.attributes.uv, posL = geoLensa.attributes.position;
  const lensa = new T.Mesh(geoLensa, new T.MeshStandardMaterial({ map: texGaris, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  lensa.rotation.x = -Math.PI / 2; lensa.position.set(-1.15, 0.127, 0); lensa.receiveShadow = true; oven.add(lensa);
  let ampTerakhir = -1;
  function distorsi(A) {
    if (Math.abs(A - ampTerakhir) < 1e-4) return; ampTerakhir = A;
    for (let i = 0; i < posL.count; i++) {
      // titik papan -> titik kaca yang menutupinya dilihat dari kamera segmen 5 (koreksi paralaks)
      const x = -1.15 + posL.getX(i), z = -posL.getY(i), xg = (x - 0.408) / 1.255, zg = (z + 0.587) / 1.255;
      const vz = K.clamp((zg + HS / 2) / HS), d = xg + lebarDi(vz) / 2;
      const bump = Math.exp(-(((d - 0.3) / 0.16) ** 2)) * K.clamp((0.92 - Math.abs(zg)) / 0.25);
      uvL.setXY(i, (x + 1.8) / 3.6, (1.2 - z) / 2.4 + A * 0.024 * Math.sin(x * 30 + z * 4) * bump);
    }
    uvL.needsUpdate = true;
  }
  distorsi(0);
  const lKenapa = K.label('why dots?', { pos: [-0.8, OY + 0.75, 1.0], ke: [-1.38, OY + 0.03, 0.55] }); dunia.add(lKenapa);
  const lCepat = K.label('black heats faster', { pos: [-0.6, OY + 1.0, 1.1], ke: [-1.45, OY + 0.03, 0.4], warna: K.warna.koral }); dunia.add(lCepat);
  const lLambat = K.label('clear glass slower', { pos: [0.4, OY - 0.65, 1.3], ke: [0.3, OY - 0.3, 0.3], warna: K.warna.biru }); dunia.add(lLambat);
  const lRata = K.label('even heat', { pos: [-0.5, OY + 0.55, 0.9], ke: [-1.25, OY + 0.02, 0.3], warna: K.warna.mint }); dunia.add(lRata);
  const lDistorsi = K.label('less distortion', { pos: [-0.6, OY - 0.6, 1.2], ke: [-1.05, 0.14, 0.75], warna: K.warna.biru }); dunia.add(lDistorsi);

  const P_MOBIL = [0, 2.575, 0.785], R_MOBIL = -0.993, P_OVEN = [0, OY, 0], R_OVEN = Math.PI / 2;

  return (t) => {
    const t1 = s(1).mulai, t2 = s(2).mulai, t3 = s(3).mulai, t4 = s(4).mulai, t5 = s(5).mulai, t6 = s(6).mulai;

    // ---- siapa yang tampil: mobil (hook, seg 1, penutup), potongan (seg 2-3), oven (seg 4-5) ----
    mobil.visible = t < t2 + 0.4 || t >= t6 - 0.15;
    if (t >= t2 && t < t2 + 0.4) K.hilang(mobil, t, t2, 0.4); else if (t >= t6 - 0.15) K.muncul(mobil, t, t6 - 0.15, 0.6); else mobil.scale.setScalar(1);
    potong.visible = t >= t2 - 0.05 && t < t4 + 0.4;
    if (potong.visible) { if (t < t4) K.muncul(potong, t, t2 - 0.05, 0.5); else K.hilang(potong, t, t4, 0.4); }
    oven.visible = t >= t4 - 0.05 && t < t6 + 0.35;
    if (oven.visible) { if (t < t6 - 0.15) K.muncul(oven, t, t4 - 0.05, 0.5); else K.hilang(oven, t, t6 - 0.15, 0.5); }

    // ---- kaca depan: di mobil -> di oven (datar lalu melengkung) -> kembali ke mobil ----
    kaca.visible = t < t2 + 0.4 || t >= t4 - 0.05;
    if (t >= t2 && t < t2 + 0.4) K.hilang(kaca, t, t2, 0.4); else if (t >= t4 - 0.05 && t < t4 + 0.6) K.muncul(kaca, t, t4 - 0.05, 0.5); else kaca.scale.setScalar(1);
    const kembali = K.kunci(t, [[t6 - 0.1, 0], [t6 + 0.9, 1]]);
    if (t < t4 - 0.05) { kaca.position.set(...P_MOBIL); kaca.rotation.x = R_MOBIL; lengkung(1); }
    else {
      kaca.position.set(P_OVEN[0] + (P_MOBIL[0] - P_OVEN[0]) * kembali, P_OVEN[1] + (P_MOBIL[1] - P_OVEN[1]) * kembali, P_OVEN[2] + (P_MOBIL[2] - P_OVEN[2]) * kembali);
      kaca.rotation.x = R_OVEN + (R_MOBIL - R_OVEN) * kembali;
      lengkung(Math.max(kembali, K.kunci(t, [[t4 + 1.4, 0], [t4 + 3.3, 1]])));
    }

    // ---- segmen 1: frit dicetak ulang dengan rakel, dipanggang, lalu dikerok (tetap utuh) ----
    const sapu = t >= t1 + 2.0 && t < t1 + 3.6;
    potongFrit.constant = sapu ? K.kunci(t, [[t1 + 2.2, -1.9], [t1 + 3.3, 0.3], [t1 + 3.5, 1.9]], K.ease.linear) : 100;
    rakel.visible = sapu;
    if (sapu) { const c = potongFrit.constant; rakel.position.set(c, 0, zPermukaan(c, 0.5, 1) + 0.09); }
    const bakar = K.kunci(t, [[t1 + 3.4, 0], [t1 + 3.8, 1], [t1 + 4.8, 1], [t1 + 5.2, 0]]);
    const panasOven = K.kunci(t, [[t4 + 1.3, 0], [t4 + 3.4, 0.12], [t4 + 4.0, 1.2], [t5 + 0.4, 1.2], [t5 + 1.6, 0.45], [t6 - 0.2, 0.3], [t6 + 0.3, 0]]);
    bahanFrit.emissiveIntensity = Math.max(bakar * (0.7 + 0.3 * Math.sin(t * 7)), panasOven);
    bahanKaca.emissive.set('#ff7a2e'); bahanKaca.emissiveIntensity = Math.max(bakar * 0.12, K.kunci(t, [[t4 + 1.3, 0], [t4 + 2.2, 0.08], [t6 - 0.2, 0.08], [t6 + 0.3, 0]]));
    panggang.forEach(a => a.perbarui(t, bakar));
    const kerok = t >= t1 + 4.8 && t < t2 + 0.1;
    kape.visible = kerok;
    if (kerok) { const x = -1.05 + 0.32 * Math.sin((t - t1 - 4.8) * 5.5); kape.position.set(x, yBawah + 0.07, zPermukaan(x, 0.03, 1) + 0.05); kape.rotation.set(0.5, 0, 0); }

    // ---- segmen 2: kaca dipasang di atas lem; UV tanpa frit merusak lem; frit = tabir surya ----
    kacaAtas.position.y = K.kunci(t, [[t2 + 0.2, 1.3], [t2 + 1.4, 0]]);
    const hantu = Math.max(K.kunci(t, [[t2 + 2.5, 0], [t2 + 2.9, 1], [t2 + 4.7, 1], [t2 + 5.1, 0]]),
      K.kunci(t, [[t3 + 3.1, 0], [t3 + 3.5, 1], [t3 + 4.4, 1], [t3 + 4.8, 0]]));
    bahanFritP.opacity = 1 - 0.88 * hantu; bahanFritP.depthWrite = hantu < 0.05;
    const uvAktif = t >= t2 + 2.4 && t < t3 + 0.3;
    const tanpaFrit = t < t2 + 4.8;
    uvTembus.perbarui(t, uvAktif ? K.kunci(t, [[t2 + 2.4, 0], [t2 + 2.8, 1], [t3, 1], [t3 + 0.3, 0]]) : 0);
    uvLem.perbarui(t, uvAktif && tanpaFrit ? K.kunci(t, [[t2 + 2.4, 0], [t2 + 2.8, 1]]) : 0);
    uvBlok.perbarui(t, uvAktif && !tanpaFrit ? K.kunci(t, [[t2 + 4.8, 0], [t2 + 5.1, 1], [t3, 1], [t3 + 0.3, 0]]) : 0);
    matahari.visible = t >= t2 + 2.2 && t < t3 + 0.4;
    if (matahari.visible) { if (t < t3) K.muncul(matahari, t, t2 + 2.2, 0.4); else K.hilang(matahari, t, t3, 0.4); }
    const rusak = K.kunci(t, [[t2 + 3.0, 0], [t2 + 4.3, 1], [t2 + 5.0, 1], [t2 + 5.8, 0]]);
    bahanLem.color.lerpColors(warnaLem, warnaRusak, rusak);
    if (t >= t2 + 0.9 && t < t2 + 2.4) K.denyut(manik, t, K.warna.kuning, 0.5);
    else if (rusak > 0.05) K.denyut(manik, t, K.warna.koral, 0.5 * rusak);
    else if (t >= t3 + 1.9 && t < t3 + 3.0) K.denyut(manik, t, K.warna.mint, 0.6);
    else bahanLem.emissiveIntensity = 0;

    // ---- segmen 3: permukaan kasar mencengkeram lem; dari luar garis lem tertutup ----
    imKasar.visible = t >= t3 + 0.5 && t < t3 + 3.3;
    if (imKasar.visible) { if (t < t3 + 3.0) K.muncul(imKasar, t, t3 + 0.5, 0.5); else K.hilang(imKasar, t, t3 + 3.0, 0.3); K.denyut(imKasar, t, K.warna.kuning, 0.9); }
    const tarik = t >= t3 + 1.9 && t < t3 + 3.0 ? K.kunci(t, [[t3 + 1.9, 0], [t3 + 2.3, 1]]) : 0;
    panahTarik.atur([-1.25, 0.42, 1.55], [-1.25, 1.25, 1.55], tarik);
    kacaAtas.position.y += tarik * 0.015 * Math.sin(t * 40);

    // ---- segmen 4: oven menyala, kaca melengkung, pita hitam lebih cepat panas ----
    bahanPemanas.emissiveIntensity = K.kunci(t, [[t4 + 0.6, 0.2], [t4 + 1.4, 1.1]]);
    bahanDinding.emissiveIntensity = K.kunci(t, [[t4 + 0.6, 0], [t4 + 1.6, 0.15], [t5 + 0.2, 0.15], [t5 + 0.8, 0]]);
    pemanas.visible = t < t5 + 0.6; if (t >= t5 + 0.2) K.hilang(pemanas, t, t5 + 0.2, 0.4); else pemanas.scale.setScalar(1);
    cahayaOven.intensity = K.kunci(t, [[t4 + 0.6, 0], [t4 + 1.4, 5], [t5 + 1.0, 5], [t5 + 2.2, 1.5], [t6, 0]]);
    uap.forEach(a => a.perbarui(t, t >= t4 + 3.4 && t < t5 + 1.6 ? K.kunci(t, [[t4 + 3.4, 0], [t4 + 3.9, 1], [t5 + 1.0, 1], [t5 + 1.6, 0]]) : 0));
    // peta panas: tajam saat pita hitam memanas, lalu menghalus lewat titik-titik
    const rata = K.kunci(t, [[t5 + 0.5, 0], [t5 + 1.7, 1]]);
    const peta = K.kunci(t, [[t4 + 3.5, 0], [t4 + 3.95, 0.62], [t5 + 2.3, 0.62], [t5 + 2.9, 0.3], [t6 - 0.2, 0.3], [t6 + 0.2, 0]]);
    panasTajam.material.opacity = peta * (1 - rata); panasHalus.material.opacity = peta * rata;
    panasTajam.visible = panasTajam.material.opacity > 0.01; panasHalus.visible = panasHalus.material.opacity > 0.01;
    // segmen 5: papan garis terlihat bergelombang lalu lurus
    papan.visible = lensa.visible = t >= t5 - 0.2 && t < t6 + 0.35;
    distorsi(K.kunci(t, [[t5 + 1.0, 1], [t5 + 2.6, 0]]));

    // ---- label ----
    [[l1, 3.35], [l2, 3.65], [l3, 3.95]].forEach(([l, d]) => { K.muncul(l, t, d, 0.4); if (t > t1 + 0.3) K.hilang(l, t, t1 + 0.3); });
    K.muncul(lFrit, t, t1 + 1.1, 0.45); if (t > t1 + 2.0) K.hilang(lFrit, t, t1 + 2.0);
    K.muncul(lEnamel, t, t1 + 2.4, 0.45); if (t > t1 + 3.1) K.hilang(lEnamel, t, t1 + 3.1, 0.3);
    K.muncul(lPanggang, t, t1 + 3.55, 0.45); if (t > t1 + 4.8) K.hilang(lPanggang, t, t1 + 4.8);
    K.muncul(lKerok, t, t1 + 5.1, 0.45); if (t > t2) K.hilang(lKerok, t, t2);
    K.muncul(lLem, t, t2 + 1.2, 0.45); if (t > t2 + 2.6) K.hilang(lLem, t, t2 + 2.6);
    K.muncul(lUV, t, t2 + 2.6, 0.45); if (t > t3) K.hilang(lUV, t, t3);
    K.muncul(lTanpa, t, t2 + 2.8, 0.45); if (t > t2 + 4.7) K.hilang(lTanpa, t, t2 + 4.7);
    K.muncul(lRusak, t, t2 + 3.5, 0.45); if (t > t2 + 4.9) K.hilang(lRusak, t, t2 + 4.9);
    K.muncul(lTabir, t, t2 + 5.0, 0.45); if (t > t3) K.hilang(lTabir, t, t3);
    K.muncul(lKasar, t, t3 + 0.7, 0.45); if (t > t3 + 1.9) K.hilang(lKasar, t, t3 + 1.9);
    K.muncul(lGrip, t, t3 + 2.0, 0.45); if (t > t3 + 3.0) K.hilang(lGrip, t, t3 + 3.0);
    K.muncul(lBerantak, t, t3 + 3.5, 0.45); if (t > t3 + 4.4) K.hilang(lBerantak, t, t3 + 4.4);
    K.muncul(lTertutup, t, t3 + 4.8, 0.45); if (t > t4) K.hilang(lTertutup, t, t4);
    K.muncul(lKenapa, t, t4 + 0.2, 0.45); if (t > t4 + 1.5) K.hilang(lKenapa, t, t4 + 1.5);
    K.muncul(lCepat, t, t4 + 3.55, 0.45); if (t > t5) K.hilang(lCepat, t, t5);
    K.muncul(lLambat, t, t4 + 4.6, 0.45); if (t > t5) K.hilang(lLambat, t, t5);
    K.muncul(lRata, t, t5 + 1.4, 0.45); if (t > t6) K.hilang(lRata, t, t6);
    K.muncul(lDistorsi, t, t5 + 2.8, 0.45); if (t > t6) K.hilang(lDistorsi, t, t6);

    // ---- kamera ----
    K.kamera(t, [
      { t: 0, pos: [-7.0, 7.4, 16.5], lihat: [0, 1.7, 0.4] },
      { t: 2.5, pos: [-3.7, 5.0, 7.2], lihat: [-0.5, 2.45, 0.9] },
      { t: t1 - 0.2, pos: [-3.5, 4.9, 6.8], lihat: [-0.55, 2.4, 0.9] },
      { t: t1 + 0.9, pos: [-2.9, 4.2, 5.5], lihat: [-0.9, 2.3, 1.2] },
      { t: t2 - 0.2, pos: [-2.8, 4.15, 5.4], lihat: [-0.9, 2.3, 1.2] },
      { t: t2 + 0.8, pos: [-0.35, 2.95, 10.6], lihat: [-0.9, 2.3, 0.3] },
      { t: t3 - 0.2, pos: [-0.4, 2.95, 10.3], lihat: [-0.9, 2.3, 0.3] },
      { t: t3 + 0.8, pos: [-0.3, 2.75, 5.2], lihat: [-1.15, 2.0, 1.2] },
      { t: t3 + 2.8, pos: [-0.3, 2.7, 5.0], lihat: [-1.15, 2.0, 1.2] },
      { t: t3 + 3.4, pos: [-0.7, 6.0, 5.6], lihat: [-1.05, 2.15, 0.4] },
      { t: t4 - 0.2, pos: [-0.7, 6.0, 5.4], lihat: [-1.05, 2.15, 0.4] },
      { t: t4 + 0.6, pos: [-2.1, 3.1, 3.6], lihat: [-1.25, 1.15, 0.4] },
      { t: t4 + 1.6, pos: [-2.0, 3.1, 3.6], lihat: [-1.2, 1.15, 0.4] },
      { t: t4 + 2.6, pos: [1.3, 5.4, 6.8], lihat: [0, 1.1, -0.15] },
      { t: t5 - 0.2, pos: [1.25, 5.35, 6.6], lihat: [0, 1.1, -0.15] },
      { t: t5 + 0.9, pos: [-1.6, 4.9, 2.3], lihat: [-1.2, 0.8, 0.15] },
      { t: t6 - 0.2, pos: [-1.65, 4.8, 2.4], lihat: [-1.2, 0.8, 0.15] },
      { t: t6 + 1.5, pos: [-7.0, 7.4, 16.5], lihat: [0, 1.7, 0.4] },
    ]);
  };
}

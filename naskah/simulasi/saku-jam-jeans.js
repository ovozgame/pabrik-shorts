// Simulasi 3D: saku kecil di jeans (watch pocket).
// Segmen: 0 hook (saku kecil, bukan untuk koin), 1 namanya watch pocket: jam saku masuk pas, 2 jam yang menjuntai rusak saat kerja,
// 3 sudah ada di celana tertua di arsip (1879), 4 paku keling tembaga (paten 1873) memperkuat titik tegang,
// 5 jam saku sudah hilang, sakunya tetap (desain asli), 6 penutup.
export default function (T, K, dunia, waktu) {
  const S = waktu.segmen, s = i => S[Math.min(i, S.length - 1)];
  const BAWAH = -6.3; K.lantai(BAWAH);
  const ZF = 0.83;                                   // permukaan depan celana

  // ---- tekstur denim: twill diagonal + bintik pudar ----
  const denimTex = K.kanvas(512, 512, (c, w, h) => {
    c.fillStyle = '#2f568c'; c.fillRect(0, 0, w, h); c.lineWidth = 5;
    for (let i = -h; i < w + h; i += 16) {
      c.strokeStyle = 'rgba(130,170,225,0.32)'; c.beginPath(); c.moveTo(i, h); c.lineTo(i + h, 0); c.stroke();
      c.strokeStyle = 'rgba(12,30,62,0.35)'; c.beginPath(); c.moveTo(i + 8, h); c.lineTo(i + 8 + h, 0); c.stroke();
    }
    const r = K.acak(11);
    for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(225,238,255,${0.04 + r() * 0.1})`; c.fillRect(r() * w, r() * h, 1 + r() * 4, 1.5); }
  });
  denimTex.wrapS = denimTex.wrapT = T.RepeatWrapping; denimTex.repeat.set(1.6, 1.6);
  const warnaBaru = new T.Color('#93a8cf'), warnaTua = new T.Color('#55658f');
  const bahanCelana = new T.MeshStandardMaterial({ map: denimTex, color: warnaBaru.clone(), roughness: 0.93, metalness: 0 });
  const bahanSaku = new T.MeshStandardMaterial({ map: denimTex, color: '#a9bcde', roughness: 0.9, metalness: 0, transparent: true, opacity: 1 });
  const jahitan = K.bahan('#e2a644', { kasar: 0.6 });
  const gelap = K.bahan('#0b1628', { kasar: 0.9 });
  const tembaga = K.bahan('#c0763c', { logam: 0.85, kasar: 0.3 });
  const tembagaB = K.bahan('#c0763c', { logam: 0.85, kasar: 0.3 });
  const kuningan = K.bahan('#c9a35c', { logam: 0.85, kasar: 0.28 });

  // ---- celana: siluet depan diekstrusi (pinggang, pinggul, dua kaki) ----
  const celana = new T.Group(); dunia.add(celana);
  const b = new T.Shape();
  b.moveTo(-1.75, 3.0); b.lineTo(1.75, 3.0); b.quadraticCurveTo(1.98, 2.0, 2.08, 0.6); b.lineTo(1.92, -6.1); b.lineTo(0.22, -6.1);
  b.lineTo(0.1, 0.15); b.quadraticCurveTo(0, 0.55, -0.1, 0.15); b.lineTo(-0.22, -6.1); b.lineTo(-1.92, -6.1); b.lineTo(-2.08, 0.6);
  b.quadraticCurveTo(-1.98, 2.0, -1.75, 3.0);
  celana.add(K.ekstrusi(b, 1.1, bahanCelana, { bevelTebal: 0.28, bevelUkuran: 0.18 }));
  // ban pinggang
  celana.add(K.ekstrusi(K.persegiBulat(3.78, 0.46, 0.08, 0, 2.77), 1.74, bahanCelana, { bevelTebal: 0.05, bevelUkuran: 0.05 }));
  const jahit = (titik, r = 0.013, m = jahitan) => { const j = K.tabung(titik, r, m); j.castShadow = false; celana.add(j); return j; };
  const kurva = (A, C, B, n, z) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, a = (1 - u) ** 2, bb = 2 * u * (1 - u), c = u * u;
    return [a * A[0] + bb * C[0] + c * B[0], a * A[1] + bb * C[1] + c * B[1], z]; });
  [2.6, 2.94].forEach(y => jahit([[-1.86, y, 0.925], [1.86, y, 0.925]]));
  // ritsleting: jahitan J + garis tengah
  jahit([[0.42, 2.5, ZF + 0.01], [0.42, 1.5, ZF + 0.01], [0.36, 1.05, ZF + 0.01], [0.19, 0.8, ZF + 0.01], [0.02, 0.72, ZF + 0.01]]);
  jahit([[0.34, 2.5, ZF + 0.01], [0.34, 1.5, ZF + 0.01], [0.29, 1.1, ZF + 0.01], [0.16, 0.89, ZF + 0.01], [0.02, 0.83, ZF + 0.01]]);
  jahit([[0, 2.52, ZF + 0.01], [0, 0.6, ZF + 0.01]], 0.014, gelap);
  // bukaan saku depan kiri & kanan (lengkung) + jahitan sejajar
  [-1, 1].forEach(sx => {
    const m = p => [p[0] * -sx, p[1], p[2]];
    jahit(kurva([-0.5, 2.52], [-0.6, 1.45], [-1.97, 1.3], 16, ZF + 0.01).map(m), 0.032, gelap);
    jahit(kurva([-0.41, 2.52], [-0.5, 1.36], [-1.97, 1.19], 16, ZF + 0.012).map(m));
  });
  // jahitan keliman bawah
  [[-1.9, -0.24], [0.24, 1.9]].forEach(([a, c]) => jahit([[a, -5.85, ZF + 0.01], [c, -5.85, ZF + 0.01]]));

  // ---- watch pocket: tambalan kecil di sisi kanan pemakai (kiri layar) ----
  const SX = -1.27, SY = 2.12, SW = 0.66, SH = 0.7;
  const saku = new T.Group(); celana.add(saku);
  const tambal = K.ekstrusi(K.persegiBulat(SW, SH, 0.04, SX, SY), 0.1, bahanSaku, { bevelTebal: 0.015, bevelUkuran: 0.015 });
  tambal.position.z = 0.9; tambal.castShadow = false; saku.add(tambal);
  const garisSaku = K.tepi(tambal, K.warna.kuning, { opacity: 0 });
  const zJ = 0.972, kiri = SX - SW / 2 + 0.05, kanan = SX + SW / 2 - 0.05, atas = SY + SH / 2, bawah = SY - SH / 2 + 0.05;
  const jahitSaku = [[[kiri, atas - 0.02, zJ], [kiri, bawah, zJ]], [[kiri, bawah, zJ], [kanan, bawah, zJ]], [[kanan, bawah, zJ], [kanan, atas - 0.02, zJ]],
    [[kiri - 0.03, atas - 0.08, zJ], [kanan + 0.03, atas - 0.08, zJ]]].map(p => { const j = K.tabung(p, 0.012, jahitan); saku.add(j); return j; });

  // ---- paku keling tembaga ----
  function keling(x, y, z, m) {
    const g = new T.Group(); g.position.set(x, y, z);
    const flens = K.silinder(0.062, 0.066, 0.022, m, { seg: 32 }); flens.rotation.x = Math.PI / 2; g.add(flens);
    const kubah = K.bola(0.05, m); kubah.scale.z = 0.5; kubah.position.z = 0.012; g.add(kubah);
    const batang = K.silinder(0.026, 0.026, 0.2, m, { seg: 20 }); batang.rotation.x = Math.PI / 2; batang.position.z = -0.1; g.add(batang);
    celana.add(g); return g;
  }
  const posKeling = [[SX - SW / 2 + 0.07, atas - 0.06, 0.975], [SX + SW / 2 - 0.07, atas - 0.06, 0.975], [-0.52, 2.44, ZF + 0.012],
    [0.52, 2.44, ZF + 0.012], [1.88, 1.33, ZF + 0.012]];
  const keling5 = posKeling.map(([x, y, z]) => keling(x, y, z, tembaga));
  const KB = [-1.88, 1.33, ZF + 0.012];                     // paku keling yang diperagakan (sudut saku depan, titik tegang)
  const kelingB = keling(...KB, tembagaB);
  const lubangB = K.silinder(0.03, 0.03, 0.006, gelap); lubangB.rotation.x = Math.PI / 2; lubangB.position.set(KB[0], KB[1], ZF + 0.004); celana.add(lubangB);
  const kilat = K.torus(0.1, 0.012, K.bahan(K.warna.kuning, { pijar: 1.2, opacity: 1 })); kilat.position.set(KB[0], KB[1], ZF + 0.03); celana.add(kilat);

  // kancing utama, tali ikat pinggang (modern), kancing suspender (1879)
  const kancing = K.silinder(0.16, 0.16, 0.05, kuningan, { seg: 40 }); kancing.rotation.x = Math.PI / 2; kancing.position.set(0, 2.77, 0.945); celana.add(kancing);
  const cincinK = K.torus(0.115, 0.018, kuningan); cincinK.position.set(0, 2.77, 0.975); celana.add(cincinK);
  const loop = [-1.74, -0.82, 0.82, 1.74].map(x => {
    const g = new T.Group(); g.position.set(x, 2.78, 0.965);
    g.add(K.kotak(0.17, 0.58, 0.08, bahanCelana, { r: 0.03 }));
    [0.23, -0.23].forEach(y => { const j = K.kotak(0.14, 0.022, 0.01, jahitan, { r: 0.004 }); j.position.set(0, y, 0.043); g.add(j); });
    celana.add(g); return g;
  });
  const suspender = [-1.42, -0.98, 0.98, 1.42].map(x => {
    const k = K.silinder(0.085, 0.085, 0.04, kuningan, { seg: 28 }); k.rotation.x = Math.PI / 2; k.position.set(x, 2.77, 0.94); celana.add(k); return k; });

  // ---- label arsip 1879 (kartu tergantung di kancing suspender) ----
  const tagTex = K.kanvas(400, 560, (c, w, h) => {
    c.fillStyle = '#f2e7c9'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8a6a3a'; c.lineWidth = 10; c.strokeRect(14, 14, w - 28, h - 28);
    c.fillStyle = '#5a4526'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '64px YSKBold'; c.fillText('ARCHIVE', w / 2, 175);
    c.font = '170px YSKBold'; c.fillStyle = '#1d2a3f'; c.fillText('1879', w / 2, 340);
    c.beginPath(); c.arc(w / 2, 70, 24, 0, 7); c.fillStyle = '#c8b58c'; c.fill();
  });
  const tag = new T.Group(); tag.position.set(1.42, 2.77, 0.99); dunia.add(tag);
  const kartu = new T.Mesh(new T.PlaneGeometry(1.0, 1.4), new T.MeshStandardMaterial({ map: tagTex, roughness: 0.8, side: T.DoubleSide }));
  kartu.position.set(-0.12, -1.3, 0.08); kartu.castShadow = true; tag.add(kartu);
  tag.add(K.tabung([[0, 0, 0], [-0.06, -0.3, 0.05], [-0.12, -0.72, 0.08]], 0.01, K.bahan('#efe6d0')));

  // ---- jam saku + rantai ----
  const emas = K.bahan('#dcb55e', { logam: 0.95, kasar: 0.22 });
  const jam = new T.Group(); dunia.add(jam);
  const kasing = K.silinder(0.235, 0.235, 0.07, emas, { seg: 64 }); kasing.rotation.x = Math.PI / 2; jam.add(kasing);
  const bezel = K.torus(0.222, 0.02, emas); bezel.position.z = 0.036; jam.add(bezel);
  const dialTex = K.kanvas(512, 512, (c, w, h) => {
    c.fillStyle = '#f7f1e2'; c.beginPath(); c.arc(256, 256, 256, 0, 7); c.fill(); c.strokeStyle = '#26221c';
    for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, p = i % 5 === 0 ? 38 : 16; c.lineWidth = i % 5 === 0 ? 9 : 3;
      c.beginPath(); c.moveTo(256 + Math.sin(a) * 236, 256 - Math.cos(a) * 236); c.lineTo(256 + Math.sin(a) * (236 - p), 256 - Math.cos(a) * (236 - p)); c.stroke(); }
    c.fillStyle = '#1f1b16'; c.font = '96px YSKBold'; c.textAlign = 'center'; c.textBaseline = 'middle';
    [['12', 0], ['3', 3], ['6', 6], ['9', 9]].forEach(([n, j]) => { const a = j / 12 * Math.PI * 2; c.fillText(n, 256 + Math.sin(a) * 160, 262 - Math.cos(a) * 160); });
    const tangan = (a, p, l) => { c.lineWidth = l; c.lineCap = 'round'; c.beginPath(); c.moveTo(256, 256); c.lineTo(256 + Math.sin(a) * p, 256 - Math.cos(a) * p); c.stroke(); };
    c.strokeStyle = '#1f1b16'; tangan(-Math.PI / 3, 110, 16); tangan(Math.PI / 3, 178, 10);
    c.beginPath(); c.arc(256, 256, 16, 0, 7); c.fill();
  });
  const dial = new T.Mesh(new T.CircleGeometry(0.205, 64), new T.MeshStandardMaterial({ map: dialTex, roughness: 0.5 })); dial.position.z = 0.0365; jam.add(dial);
  const retakTex = K.kanvas(512, 512, (c, w, h) => {
    const r = K.acak(7); c.strokeStyle = 'rgba(40,40,48,0.95)'; c.lineCap = 'round';
    const pusat = [150, 170];
    for (let i = 0; i < 11; i++) { let a = i / 11 * Math.PI * 2 + r() * 0.4, x = pusat[0], y = pusat[1]; c.lineWidth = 7; c.beginPath(); c.moveTo(x, y);
      for (let k = 0; k < 6; k++) { a += (r() - 0.5) * 0.6; const l = 40 + r() * 50; x += Math.cos(a) * l; y += Math.sin(a) * l; c.lineTo(x, y); c.lineWidth = 6 - k * 0.7; }
      c.stroke(); }
    c.lineWidth = 5; [60, 120].forEach(rr => { c.beginPath(); c.arc(pusat[0], pusat[1], rr, 0.2, 5.4); c.stroke(); });
  });
  const retak = new T.Mesh(new T.CircleGeometry(0.205, 64), new T.MeshBasicMaterial({ map: retakTex, transparent: true, opacity: 0, depthWrite: false }));
  retak.position.z = 0.05; jam.add(retak);
  const kristal = K.bola(0.205, K.bahan('#ffffff', { kaca: true, opacity: 0.16 })); kristal.scale.z = 0.1; kristal.position.z = 0.036; jam.add(kristal);
  const leher = K.silinder(0.035, 0.045, 0.07, emas); leher.position.y = 0.265; jam.add(leher);
  const mahkota = K.silinder(0.05, 0.05, 0.06, emas, { seg: 16 }); mahkota.position.y = 0.325; jam.add(mahkota);
  const busur = K.torus(0.075, 0.014, emas); busur.position.y = 0.42; jam.add(busur);
  const BUSUR = 0.48;                                          // titik kait rantai di atas busur (lokal)
  const rantai = Array.from({ length: 34 }, () => { const m = K.bola(0.017, emas); m.castShadow = false; dunia.add(m); return m; });
  // rantai dikaitkan ke tali ikat pinggang (jeans modern) atau ke kancing suspender (jeans awal, belum ada tali ikat pinggang)
  const J_LOOP = [-1.74, 2.53, 1.03], J_SUS = [-1.42, 2.72, 1.0];

  // ---- meja kerja + palu (segmen 2) ----
  const kayu = K.bahan('#a8753f', { kasar: 0.75 }), kayuTua = K.bahan('#6e4a28', { kasar: 0.8 });
  const meja = new T.Group(); dunia.add(meja);
  const papan = K.kotak(2.6, 0.24, 1.8, kayu, { r: 0.03 }); papan.position.set(-3.95, 0.8, 0.45); meja.add(papan);
  [[-5.1, -0.3], [-2.85, -0.3], [-5.1, 1.2], [-2.85, 1.2]].forEach(([x, z]) => { const k = K.kotak(0.16, 0.68 - BAWAH, 0.16, kayuTua, { r: 0.02 });
    k.position.set(x, (0.68 + BAWAH) / 2, z); meja.add(k); });
  const gagang = K.silinder(0.045, 0.05, 1.05, kayuTua); gagang.rotation.z = Math.PI / 2; gagang.position.set(-4.0, 0.97, 0.8); meja.add(gagang);
  const kepalaPalu = K.kotak(0.2, 0.2, 0.46, K.bahan('#7d8794', { logam: 0.8, kasar: 0.35 }), { r: 0.03 }); kepalaPalu.position.set(-3.48, 0.98, 0.8); meja.add(kepalaPalu);
  // percikan benturan
  const benturan = new T.Group(); benturan.position.set(-2.66, 0.84, 1.12); dunia.add(benturan);
  const bahanBentur = K.bahan(K.warna.koral, { pijar: 1.2 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, p = K.kotak(0.16, 0.035, 0.035, bahanBentur, { r: 0.01 });
    p.position.set(Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0); p.rotation.z = a; benturan.add(p); }

  // ---- koin (hook) + tanda silang ----
  const koin = new T.Group(); dunia.add(koin);
  const badanKoin = K.silinder(0.17, 0.17, 0.035, K.bahan('#cfd5dd', { logam: 0.9, kasar: 0.25 }), { seg: 40 }); badanKoin.rotation.x = Math.PI / 2; koin.add(badanKoin);
  const silang = new T.Group(); koin.add(silang); silang.position.z = 0.06;
  [Math.PI / 4, -Math.PI / 4].forEach(a => { const x = K.kotak(0.62, 0.09, 0.04, K.bahan(K.warna.koral, { pijar: 0.8 }), { r: 0.03 }); x.rotation.z = a; silang.add(x); });

  // ---- partikel emas saat jam "menghilang" (segmen 5) ----
  const debu = K.aliran([[SX, 2.15, 0.95], [SX + 0.1, 2.6, 1.3], [SX + 0.4, 3.3, 1.7], [SX + 0.8, 4.1, 2.0]],
    { jumlah: 50, warna: '#ffd27a', ukuran: 0.03, kecepatan: 0.45, sebar: 0.3, pijar: 0.8 });
  dunia.add(debu);
  // panah tegangan (segmen 4)
  const panahA = K.panah(K.warna.koral, { tebal: 0.035 }), panahB = K.panah(K.warna.koral, { tebal: 0.035 }); dunia.add(panahA, panahB);

  // ---- label ----
  const lSaku = K.label('tiny pocket', { pos: [-0.5, 1.7, 1.4], ke: [SX + 0.2, SY - 0.1, 0.98] }); dunia.add(lSaku);
  const lNama = K.label('watch pocket', { pos: [-0.45, 1.5, 1.3], ke: [SX + 0.2, SY - 0.15, 0.98] }); dunia.add(lNama);
  const lPas = K.label('snug & safe', { pos: [-0.75, 1.55, 1.3], warna: K.warna.mint }); dunia.add(lPas);
  const lRusak = K.label('damaged', { pos: [-2.1, 2.05, 1.4], ke: [-2.45, 0.95, 1.15], warna: K.warna.koral }); dunia.add(lRusak);
  const lTua = K.label('oldest pair', { pos: [0, -1.4, 1.3], warna: K.warna.biru }); dunia.add(lTua);
  const lSaku3 = K.label('watch pocket', { pos: [-1.4, 3.75, 1.0], ke: [SX, SY + 0.1, 0.98] }); dunia.add(lSaku3);
  const lKeling = K.label('copper rivets', { pos: [-0.9, 2.95, 1.2], ke: [SX + SW / 2 - 0.07, atas - 0.06, 1.0], warna: '#f0a46a' }); dunia.add(lKeling);
  const lPaten = K.label('patented 1873', { pos: [-2.25, 2.1, 1.2], warna: K.warna.biru }); dunia.add(lPaten);
  const lTegang = K.label('stress point', { pos: [-2.45, 0.85, 1.3], ke: [KB[0], KB[1], 0.88], warna: K.warna.koral }); dunia.add(lTegang);
  const lAsli = K.label('original design', { pos: [-0.5, 3.2, 1.3], ke: [SX + 0.1, SY + 0.15, 0.98], warna: K.warna.mint }); dunia.add(lAsli);

  // posisi jam: [x, y, z]
  const P_ATAS = [SX, 2.95, 1.25], P_MULUT = [SX, 2.74, 1.08], P_SAKU = [SX, 2.13, 0.9];
  const R = 2.16, TH_KENA = -0.476;                         // jarak jangkar ke pusat jam, sudut saat membentur meja
  const A0 = new T.Vector3(), A1 = new T.Vector3(), A2 = new T.Vector3();

  return (t) => {
    const t1 = s(1).mulai, t2 = s(2).mulai, t3 = s(3).mulai, t4 = s(4).mulai, t5 = s(5).mulai, t6 = s(6).mulai;
    const h1 = t2 + 3.0, h2 = t2 + 4.35;                     // dua benturan jam ke meja

    // ---- celana: modern -> jeans awal / 1879 (segmen 2-4) -> modern ----
    const tua = K.kunci(t, [[t2 + 0.1, 0], [t2 + 1.0, 1], [t5 - 0.2, 1], [t5 + 0.5, 0]]);
    const JANGKAR = K.kunci(t, [[t2 + 0.2, J_LOOP], [t2 + 1.0, J_SUS], [t5 - 0.2, J_SUS], [t5, J_LOOP]]);
    bahanCelana.color.lerpColors(warnaBaru, warnaTua, tua);
    loop.forEach((l, i) => { const k = 1 - K.clamp(tua * 1.25 - i * 0.08); l.scale.set(1, Math.max(0.001, k), 1); l.visible = k > 0.01; });
    suspender.forEach((k, i) => { const v = K.clamp(tua * 1.3 - i * 0.08); k.scale.setScalar(Math.max(0.001, v)); k.visible = v > 0.01; });

    // ---- jam saku ----
    let jx, jy, jz, th = 0, sag = 0.28;
    if (t < t2 + 0.2 || t >= t5 - 0.3) {
      const p = t < t5 - 0.3 ? K.kunci(t, [[t1 + 3.4, P_ATAS], [t1 + 4.0, P_MULUT], [t1 + 4.6, P_SAKU]]) : P_SAKU;
      [jx, jy, jz] = p;
    } else {
      const A = K.kunci(t, [[t2 + 1.1, 0], [t2 + 2.2, 0.55]]), w = Math.PI * 2 / (h2 - h1);
      th = -A * Math.cos(w * (t - h1));
      if (th < TH_KENA) th = TH_KENA + (TH_KENA - th) * 0.25;
      const gantung = [JANGKAR[0] + R * Math.sin(th), JANGKAR[1] - R * Math.cos(th), 1.12];
      if (t < t2 + 1.1) { [jx, jy, jz] = K.kunci(t, [[t2 + 0.2, P_SAKU], [t2 + 0.65, P_MULUT], [t2 + 1.1, gantung]]); th *= K.prog(t, t2 + 0.65, 0.45); }
      else [jx, jy, jz] = gantung;
      sag = K.kunci(t, [[t2 + 0.3, 0.28], [t2 + 1.1, 0.0]]);
    }
    jam.position.set(jx, jy, jz); jam.rotation.set(0, 0, th);
    // tampil: segmen 1-2, lalu sebentar di segmen 5 sebelum menghilang
    const tampilJam = (t >= t1 + 0.5 && t < t3 + 0.4) || (t >= t5 + 0.3 && t < t5 + 2.2);
    jam.visible = tampilJam;
    if (t >= t1 + 0.5 && t < t3) K.muncul(jam, t, t1 + 0.5, 0.5);
    else if (t >= t3 && t < t3 + 0.4) K.hilang(jam, t, t3, 0.4);
    else if (t >= t5 + 0.3 && t < t5 + 1.3) K.muncul(jam, t, t5 + 0.3, 0.5);
    else if (t >= t5 + 1.3) K.hilang(jam, t, t5 + 1.3, 0.8);
    retak.material.opacity = t < t3 ? (t >= h2 ? 1 : t >= h1 ? 0.55 : 0) : 0;
    // rantai: kurva dari tali ikat pinggang ke busur jam
    const skalaJam = jam.visible ? jam.scale.x : 0;
    A0.set(...JANGKAR);
    A2.set(jx - Math.sin(th) * BUSUR * skalaJam, jy + Math.cos(th) * BUSUR * skalaJam, jz);
    A1.addVectors(A0, A2).multiplyScalar(0.5); A1.y -= sag; A1.z += 0.1 * sag / 0.28;
    rantai.forEach((m, i) => {
      const u = i / (rantai.length - 1), a = (1 - u) ** 2, c = 2 * u * (1 - u), d = u * u;
      m.position.set(a * A0.x + c * A1.x + d * A2.x, a * A0.y + c * A1.y + d * A2.y, a * A0.z + c * A1.z + d * A2.z);
      m.visible = jam.visible && skalaJam > 0.3;
    });

    // ---- saku: tembus pandang saat jam di dalam (x-ray), menyala saat ditunjuk ----
    const xray = Math.max(K.kunci(t, [[t1 + 4.3, 0], [t1 + 4.8, 1], [t2 + 0.1, 1], [t2 + 0.5, 0]]),
      K.kunci(t, [[t5 + 0.2, 0], [t5 + 0.6, 1], [t5 + 1.9, 1], [t5 + 2.3, 0]]));
    bahanSaku.opacity = 1 - 0.62 * xray; bahanSaku.depthWrite = xray < 0.05;
    garisSaku.material.opacity = 0.9 * xray;
    const sorot = (t > 0.8 && t < t1) || (t > t3 + 1.3 && t < t4) || (t > t5 + 2.3 && t < t6);
    if (sorot) K.denyut(tambal, t, K.warna.kuning, 0.3); else bahanSaku.emissiveIntensity = 0;
    if (sorot) garisSaku.material.opacity = Math.max(garisSaku.material.opacity, 0.6 + 0.4 * Math.sin(t * 6));

    // ---- koin (hook): jatuh ke arah saku lalu dicoret ----
    koin.visible = t >= 2.2 && t < t1 + 0.2;
    if (koin.visible) {
      koin.position.set(...K.kunci(t, [[2.2, [-0.35, 3.2, 1.8]], [3.0, [SX + 0.05, 2.62, 1.25]], [3.4, [SX + 0.2, 2.95, 1.3]]]));
      koin.rotation.set(0.3, K.kunci(t, [[2.2, 2.5], [3.0, 0.3]]), 0);
      silang.visible = t >= 3.3; if (silang.visible) K.muncul(silang, t, 3.3, 0.35);
      if (t >= t1 - 0.3) K.hilang(koin, t, t1 - 0.3, 0.4); else K.muncul(koin, t, 2.2, 0.3);
    }

    // ---- meja kerja + benturan (segmen 2) ----
    meja.visible = t >= t2 + 0.2 && t < t3 + 0.5;
    meja.position.x = K.kunci(t, [[t2 + 0.2, -4.5], [t2 + 1.3, 0], [t3, 0], [t3 + 0.5, -5]]);
    const kena = h => (t >= h ? Math.exp(-(t - h) * 7) : 0);
    const ledak = Math.max(kena(h1), kena(h2));
    benturan.visible = ledak > 0.03 && t < t3; benturan.scale.setScalar(0.6 + (1 - ledak) * 1.2);

    // ---- paku keling (segmen 4) ----
    const bump = x => (x > 0 && x < 0.45 ? Math.sin(Math.PI * x / 0.45) : 0);
    keling5.forEach((k, i) => k.scale.setScalar(1 + 0.8 * bump(t - (t4 + 1.0 + i * 0.12))));
    const angkat = K.kunci(t, [[t4 + 2.2, 0], [t4 + 2.9, 1], [t4 + 3.9, 1], [t4 + 4.15, 0]]);
    kelingB.position.set(KB[0] + 0.2 * angkat, KB[1] + 0.12 * angkat, KB[2] + 0.6 * angkat);
    kelingB.rotation.y = -1.15 * angkat;
    kelingB.scale.setScalar((1 + 0.8 * bump(t - (t4 + 1.0 + 5 * 0.12))) * (1 + 0.6 * angkat));
    lubangB.visible = angkat > 0.02;
    const pukul = t >= t4 + 4.15 && t < t4 + 4.75;
    kilat.visible = pukul; if (pukul) { const p = K.prog(t, t4 + 4.15, 0.6); kilat.scale.setScalar(0.5 + p * 2.2); kilat.material.opacity = 1 - p; }
    const kelingNyala = t >= t4 + 0.9 && t < t4 + 2.2;
    if (kelingNyala) K.denyut(keling5[0].children[0], t, '#ffb36b', 0.6); else tembaga.emissiveIntensity = 0;
    if (kelingNyala) K.denyut(kelingB.children[0], t, '#ffb36b', 0.6);
    else if (t >= t4 + 6.0 && t < t5) K.denyut(kelingB.children[0], t, K.warna.mint, 0.9);
    else tembagaB.emissiveIntensity = 0;
    const tarik = t >= t4 + 6.0 && t < t5 ? K.kunci(t, [[t4 + 6.0, 0], [t4 + 6.6, 1]]) : 0;
    const goyang = 0.06 * Math.sin(t * 9) * tarik;
    panahA.atur([KB[0] - 0.12, KB[1] + 0.1, 0.95], [KB[0] - 0.62 - goyang, KB[1] + 0.62 + goyang, 0.95], tarik);
    panahB.atur([KB[0] + 0.12, KB[1] - 0.1, 0.95], [KB[0] + 0.62 + goyang, KB[1] - 0.62 - goyang, 0.95], tarik);

    // ---- label arsip 1879 (segmen 3) ----
    tag.visible = t >= t3 + 2.6 && t < t4 + 0.6;
    if (tag.visible) { if (t < t4) K.muncul(tag, t, t3 + 2.6, 0.5); else K.hilang(tag, t, t4, 0.5); }
    tag.rotation.z = 0.05 * Math.sin(t * 1.6);

    // ---- debu emas: jam saku sudah tidak dipakai ----
    debu.perbarui(t, K.kunci(t, [[t5 + 1.2, 0], [t5 + 1.5, 1], [t5 + 2.4, 1], [t5 + 2.9, 0]]));

    // ---- label ----
    K.muncul(lSaku, t, 1.0, 0.45); if (t > t1 - 0.2) K.hilang(lSaku, t, t1 - 0.2);
    K.muncul(lNama, t, t1 + 2.0, 0.45); if (t > t1 + 4.6) K.hilang(lNama, t, t1 + 4.6);
    K.muncul(lPas, t, t1 + 4.9, 0.45); if (t > t2) K.hilang(lPas, t, t2);
    K.muncul(lRusak, t, h2 - 0.05, 0.4); if (t > t3) K.hilang(lRusak, t, t3);
    K.muncul(lSaku3, t, t3 + 1.4, 0.45); if (t > t4) K.hilang(lSaku3, t, t4);
    K.muncul(lTua, t, t3 + 2.9, 0.45); if (t > t4) K.hilang(lTua, t, t4);
    K.muncul(lKeling, t, t4 + 1.3, 0.45); if (t > t4 + 2.3) K.hilang(lKeling, t, t4 + 2.3);
    K.muncul(lPaten, t, t4 + 2.6, 0.45); if (t > t4 + 5.9) K.hilang(lPaten, t, t4 + 5.9);
    K.muncul(lTegang, t, t4 + 6.3, 0.45); if (t > t5) K.hilang(lTegang, t, t5);
    K.muncul(lAsli, t, t5 + 2.6, 0.45); if (t > t6) K.hilang(lAsli, t, t6);

    // ---- kamera ----
    K.kamera(t, [
      { t: 0, pos: [0.4, 2.9, 15.0], lihat: [0, 1.6, 0] },
      { t: 2.2, pos: [-1.2, 3.2, 8.6], lihat: [-0.85, 2.3, 0.6] },
      { t: t1 - 0.2, pos: [-1.3, 3.2, 8.2], lihat: [-0.9, 2.3, 0.6] },
      { t: t1 + 1.0, pos: [-1.95, 3.05, 7.4], lihat: [-1.15, 2.45, 0.8] },
      { t: t2 - 0.2, pos: [-1.85, 2.95, 7.0], lihat: [-1.2, 2.35, 0.8] },
      { t: t2 + 1.2, pos: [-0.75, 2.2, 10.8], lihat: [-1.8, 1.25, 0.6] },
      { t: t3 - 0.2, pos: [-0.85, 2.2, 10.4], lihat: [-1.8, 1.25, 0.6] },
      { t: t3 + 1.3, pos: [1.6, 1.2, 21.0], lihat: [0, -0.6, 0] },
      { t: t4 - 0.2, pos: [1.4, 1.1, 20.4], lihat: [0, -0.6, 0] },
      { t: t4 + 1.0, pos: [-1.6, 2.7, 6.6], lihat: [-1.15, 1.95, 0.8] },
      { t: t4 + 2.2, pos: [-1.8, 2.6, 6.3], lihat: [-1.25, 1.9, 0.8] },
      { t: t4 + 3.0, pos: [-0.35, 2.1, 5.8], lihat: [-1.75, 1.7, 0.9] },
      { t: t4 + 5.6, pos: [-0.45, 2.1, 5.9], lihat: [-1.75, 1.7, 0.9] },
      { t: t4 + 6.4, pos: [-0.55, 2.1, 6.0], lihat: [-1.8, 1.65, 0.8] },
      { t: t5 - 0.2, pos: [-0.6, 2.1, 6.0], lihat: [-1.8, 1.65, 0.8] },
      { t: t5 + 0.8, pos: [-1.5, 3.0, 7.4], lihat: [-0.9, 1.95, 0.6] },
      { t: t6 - 0.2, pos: [-1.3, 2.9, 7.6], lihat: [-0.85, 1.9, 0.6] },
      { t: t6 + 1.5, pos: [1.2, 1.4, 21.5], lihat: [0, -0.6, 0] },
    ]);
  };
}

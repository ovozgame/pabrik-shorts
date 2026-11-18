// Simulasi 3D: kenapa kertas A4 berukuran 210 x 297 mm.
// Segmen: 0 hook (ukuran 210 x 297), 1 rasio akar 2 (diagonal persegi sisi pendek = sisi panjang),
// 2 lipat / potong A3 jadi dua A4 yang bentuknya sama, 3 A0 = 1 m2 dan A4 = 1/16,
// 4 cap DIN 476 (1921) lalu ISO 216 (1975), 5 A4 vs Letter (AS & Kanada), 6 penutup.
// Satuan: 1 = 100 mm. Kertas berbaring di lantai (y = 0), sisi panjang searah sumbu z.
export default function (T, K, dunia, waktu) {
  const S = waktu.segmen, s = i => S[Math.min(i, S.length - 1)];
  K.lantai(0);
  const W4 = 2.1, H4 = 2.97, TB = 0.008;
  const W0 = 8.41, H0 = 11.89;

  function lembar(w, h, warna = '#f6f7f9', tepi = '#8ea3bf') {
    const m = new T.Mesh(new T.BoxGeometry(w, TB, h), K.bahan(warna, { kasar: 0.9 }));
    m.castShadow = true; m.receiveShadow = true;
    K.tepi(m, tepi, { opacity: 0.85 });
    return m;
  }
  const garis = (w, d, warna, pijar = 0.9) => K.kotak(w, 0.012, d, K.bahan(warna, { pijar, kasar: 0.4 }), { r: 0.004 });

  // ---- lembar A4 utama (grup supaya bisa diangkat / dipindah) ----
  const a4 = new T.Group(); dunia.add(a4);
  const a4m = lembar(W4, H4); a4m.position.y = TB / 2; a4.add(a4m);
  // kembarannya: separuh kanan dari A3, berengsel di garis lipat x = 0
  const engsel = new T.Group(); dunia.add(engsel);
  const P = 0.009;
  const a4b = lembar(W4, H4); a4b.position.set(W4 / 2, TB / 2 - P, 0); engsel.add(a4b);

  // ---- hook: garis ukur 210 dan 297 ----
  const zD = H4 / 2 + 0.34, xD = -W4 / 2 - 0.34;
  const ukur = [0, 1, 2, 3].map(() => { const p = K.panah(K.warna.kuning, { tebal: 0.028 }); dunia.add(p); return p; });
  const tik = [[-W4 / 2, zD, 0], [W4 / 2, zD, 0], [xD, -H4 / 2, 1], [xD, H4 / 2, 1]].map(([x, z, rot]) => {
    const b = garis(rot ? 0.32 : 0.03, rot ? 0.03 : 0.32, K.warna.kuning, 0.6); b.position.set(x, 0.01, z); dunia.add(b); return b; });
  const l210 = K.label('210 mm', { pos: [0, 0.25, zD + 0.05], besar: false, tinggi: 0.4 }); dunia.add(l210);
  const l297 = K.label('297 mm', { pos: [xD, 0.25, -0.2], besar: false, tinggi: 0.4 }); dunia.add(l297);

  // ---- segmen 1: persegi dari sisi pendek, diagonalnya diputar ke sisi panjang ----
  const zPersegi = (H4 / 2 + (H4 / 2 - W4)) / 2;
  const isi = new T.Mesh(new T.PlaneGeometry(W4, W4), new T.MeshBasicMaterial({ color: K.warna.kuning, transparent: true, opacity: 0, depthWrite: false }));
  isi.rotation.x = -Math.PI / 2; isi.position.set(0, TB + 0.003, zPersegi); dunia.add(isi);
  const batasPersegi = garis(W4, 0.05, '#e3a500'); batasPersegi.position.set(0, TB + 0.004, H4 / 2 - W4); dunia.add(batasPersegi);
  const poros = new T.Group(); poros.position.set(-W4 / 2, TB + 0.012, H4 / 2); dunia.add(poros);
  const tumbuh = new T.Group(); poros.add(tumbuh);
  const diag = K.kotak(0.085, 0.024, H4, K.bahan(K.warna.koral, { pijar: 0.9 }), { r: 0.01 }); diag.position.z = -H4 / 2; tumbuh.add(diag);
  const busur = Array.from({ length: 16 }, (_, i) => {
    const th = -Math.PI / 4 + (i / 15) * Math.PI / 4, b = K.bola(0.042, K.bahan(K.warna.koral, { pijar: 0.8 }));
    b.position.set(-W4 / 2 - Math.sin(th) * H4, TB + 0.012, H4 / 2 - Math.cos(th) * H4); b.userData.th = th; dunia.add(b); return b; });
  const sisiPanjang = garis(0.1, H4, K.warna.mint); sisiPanjang.position.set(-W4 / 2 + 0.05, TB + 0.006, 0); dunia.add(sisiPanjang);
  const lPendek = K.label('short side', { pos: [0.2, 0.35, H4 / 2 + 0.45], ke: [0.2, 0.01, H4 / 2], warna: K.warna.kuning }); dunia.add(lPendek);
  const lAkar = K.label('long = short × √2', { pos: [0.3, 0.5, -H4 / 2 - 0.3], warna: K.warna.mint, tinggi: 0.36 }); dunia.add(lAkar);
  const l1414 = K.label('≈ 1.414', { pos: [-0.25, 0.5, -0.1], ke: [-W4 / 2 + 0.05, 0.02, -0.1], warna: K.warna.koral, tinggi: 0.42 }); dunia.add(l1414);

  // ---- segmen 2: A3 dilipat & dipotong jadi dua A4 ----
  const potong = garis(0.035, H4, K.warna.koral); potong.position.set(0, TB + 0.005, 0); dunia.add(potong);
  const bingkai = new T.Group(); dunia.add(bingkai);
  [[0, 2.97 / 2, 4.2, 0.05], [0, -2.97 / 2, 4.2, 0.05], [2.1, 0, 0.05, 2.97], [-2.1, 0, 0.05, 2.97]].forEach(([x, z, w, d]) => {
    const b = garis(w, d, K.warna.kuning, 1.0); b.position.set(x, 0, z); bingkai.add(b); });
  const lA3 = K.label('A3', { pos: [0, 0.4, -H4 / 2 - 0.35], tinggi: 0.45 }); dunia.add(lA3);
  const lA4a = K.label('A4', { pos: [-1.3, 0.4, 0.2], tinggi: 0.45, warna: K.warna.mint }); dunia.add(lA4a);
  const lA4b = K.label('A4', { pos: [1.3, 0.4, 0.2], tinggi: 0.45, warna: K.warna.mint }); dunia.add(lA4b);
  const lSama = K.label('same shape', { pos: [0, 0.6, -H4 / 2 - 0.6], warna: K.warna.kuning, tinggi: 0.4 }); dunia.add(lSama);

  // ---- segmen 3: A0 (1 m2) dibagi jadi 16 lembar A4 ----
  const a0 = new T.Mesh(new T.BoxGeometry(W0, 0.004, H0), K.bahan('#eef1f5', { kasar: 0.9 }));
  a0.receiveShadow = true; a0.position.y = 0.002; K.tepi(a0, '#8ea3bf'); dunia.add(a0);
  const kisi = new T.Group(); a0.add(kisi);
  [-W0 / 4, 0, W0 / 4].forEach(x => { const b = garis(0.04, H0, '#7f95b3', 0.05); b.position.set(x, 0.004, 0); kisi.add(b); });
  [-H0 / 4, 0, H0 / 4].forEach(z => { const b = garis(W0, 0.04, '#7f95b3', 0.05); b.position.set(0, 0.004, z); kisi.add(b); });
  const belah = [[0, 0, W0, 0.08], [0, H0 / 4, 0.08, H0 / 2], [W0 / 4, H0 / 4, W0 / 2, 0.08], [W0 / 4, H0 * 3 / 8, 0.08, H0 / 4]]
    .map(([x, z, w, d]) => { const b = garis(w === W0 || w === W0 / 2 ? w : 0.09, d === 0.08 ? 0.09 : d, '#2f7fd8', 0.35); b.position.set(x, 0.009, z); dunia.add(b); return b; });
  const cetak = [['A1', 1.5, 0, -H0 / 4], ['A2', 1.1, -W0 / 4, H0 / 4], ['A3', 0.8, W0 / 4, H0 / 8]].map(([teks, uk, x, z]) => {
    const m = K.teks3D(teks, uk, '#5f86c0'); m.scale.z = 0.05; m.rotation.x = -Math.PI / 2; m.position.set(x, 0.006, z + uk / 2); m.castShadow = false; dunia.add(m); return m; });
  // titik tengah tiap potongan saat dibelah (A1, A2, A3, A4)
  const tA4 = [W0 * 3 / 8, H0 * 3 / 8];
  const lA0 = K.label('A0 = 1 m²', { pos: [0, 0.6, -H0 / 2 - 0.9], besar: false, tinggi: 0.42 }); dunia.add(lA0);
  const lPer16 = K.label('A4 = 1/16', { pos: [1.9, 4.4, 5.6], warna: K.warna.koral, tinggi: 0.42 }); dunia.add(lPer16);

  // ---- segmen 4: dua cap standar ----
  function cap(warnaKaret) {
    const g = new T.Group();
    const kayu = K.bahan('#a8743f', { kasar: 0.6 });
    const karet = K.kotak(1.74, 0.07, 0.9, K.bahan(warnaKaret, { kasar: 0.7 }), { r: 0.02 }); karet.position.y = 0.035; g.add(karet);
    const balok = K.kotak(1.84, 0.28, 1.0, kayu, { r: 0.06 }); balok.position.y = 0.21; g.add(balok);
    const leher = K.silinder(0.16, 0.22, 0.4, kayu); leher.position.y = 0.55; g.add(leher);
    const kenop = K.bola(0.3, K.bahan('#3a2a1d', { kasar: 0.4 })); kenop.scale.set(1, 0.8, 1); kenop.position.y = 0.9; g.add(kenop);
    return g;
  }
  function jejak(baris1, baris2, tinta, garisBendera) {
    const tex = K.kanvas(640, 300, (c, w, h) => {
      c.clearRect(0, 0, w, h); c.strokeStyle = tinta; c.fillStyle = tinta; c.lineWidth = 12;
      c.beginPath(); c.roundRect(10, 10, w - 20, h - 20, 26); c.stroke();
      c.textAlign = 'center'; c.font = 'bold 132px YSKBold'; c.fillText(baris1, w / 2, 152);
      c.font = 'bold 74px YSKBold'; c.fillText(baris2, w / 2, 250);
      if (garisBendera) garisBendera.forEach((wr, i) => { c.fillStyle = wr; c.fillRect(34, 30 + i * 15, 66, 15); });
    });
    const m = new T.Mesh(new T.PlaneGeometry(1.7, 0.8), new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.renderOrder = 2; return m;
  }
  const capDin = cap('#c8323c'); dunia.add(capDin);
  const capIso = cap('#1f5fbf'); dunia.add(capIso);
  const jejakDin = jejak('DIN 476', '1921 · GERMANY', '#c8323c', ['#1b1b1b', '#d0262b', '#f1c40f']); jejakDin.position.set(0, TB + 0.004, -0.7); a4.add(jejakDin);
  const jejakIso = jejak('ISO 216', '1975 · WORLD', '#1f5fbf'); jejakIso.position.set(0, TB + 0.004, 0.72); a4.add(jejakIso);

  // ---- segmen 5: A4 vs Letter (8.5 x 11 in = 215.9 x 279.4 mm) ----
  const WL = 2.159, HL = 2.794;
  const letter = lembar(WL, HL, '#ffd6b3', K.warna.koral); dunia.add(letter);
  const xL = -W4 / 2 + WL / 2, zL = H4 / 2 - HL / 2;           // rata di sudut kiri-dekat
  const lebihA4 = garis(W4, H4 - HL, K.warna.mint, 0.7); lebihA4.position.set(0, TB + 0.004, -H4 / 2 + (H4 - HL) / 2); dunia.add(lebihA4);
  const lebihL = garis(WL - W4, HL, K.warna.koral, 0.9); lebihL.position.set(W4 / 2 + (WL - W4) / 2, 2 * TB + 0.006, zL); dunia.add(lebihL);
  const lA4dunia = K.label('A4 · most of the world', { pos: [-0.2, 0.45, -H4 / 2 - 0.35], ke: [-0.2, 0.02, -H4 / 2 + 0.08], warna: K.warna.mint }); dunia.add(lA4dunia);
  const lLetter = K.label('Letter · US & Canada', { pos: [0.3, 0.45, H4 / 2 + 0.55], warna: K.warna.koral }); dunia.add(lLetter);

  return (t) => {
    const t1 = s(1).mulai, t2 = s(2).mulai, t3 = s(3).mulai, t4 = s(4).mulai, t5 = s(5).mulai, t6 = s(6).mulai;

    // ---------- lembar utama: jatuh melayang (hook), geser kiri (A3), ke petak A4 di A0, kembali ke tengah ----------
    const jatuh = K.clamp(t / 1.3);
    let ax = K.kunci(t, [[t2, 0], [t2 + 0.6, -W4 / 2], [t2 + 2.9, -W4 / 2], [t2 + 3.5, -1.3], [t3 + 0.5, -1.3], [t3 + 1.6, tA4[0]], [t3 + 4.4, tA4[0]], [t3 + 5.2, 1.9], [t4 + 0.2, 1.9], [t4 + 1.0, 0]]);
    let az = K.kunci(t, [[t3 + 0.5, 0], [t3 + 1.6, tA4[1]], [t3 + 4.4, tA4[1]], [t3 + 5.2, 6.4], [t4 + 0.2, 6.4], [t4 + 1.0, 0]]);
    const yJatuh = 3.0 * (1 - K.ease.inOut(jatuh));
    let ay = yJatuh + K.kunci(t, [[t3 + 0.3, 0], [t3 + 0.6, 0.004], [t3 + 4.4, 0.004], [t3 + 5.2, 2.4], [t4 + 0.2, 2.4], [t4 + 1.0, 0]]);
    a4.position.set(ax, ay, az);
    a4.rotation.set(0.07 * yJatuh * Math.sin(t * 5), 0, 0.09 * yJatuh * Math.sin(t * 4 + 1));
    a4.rotation.x += K.kunci(t, [[t3 + 4.4, 0], [t3 + 5.2, 0.35], [t4 + 0.2, 0.35], [t4 + 1.0, 0]]);
    const sorotA4 = t >= t3 + 4.4 && t < t4 + 0.8;
    a4m.material.color.set(sorotA4 ? '#ff9c86' : '#f6f7f9'); if (sorotA4) K.denyut(a4m, t, K.warna.koral, 0.35); else a4m.material.emissiveIntensity = 0;

    // ---------- kembaran (separuh kanan A3): muncul, dilipat, dibuka, dipotong & digeser ----------
    engsel.visible = t >= t2 + 0.3 && t < t3 + 1.2;
    if (engsel.visible) {
      K.muncul(a4b, t, t2 + 0.3, 0.5, 'naik');
      if (t > t3 + 0.6) K.hilang(a4b, t, t3 + 0.6, 0.5);
    }
    engsel.rotation.z = K.kunci(t, [[t2 + 0.9, 0], [t2 + 2.0, Math.PI], [t2 + 2.3, Math.PI], [t2 + 3.0, 0]]);
    engsel.position.set(K.kunci(t, [[t2 + 2.9, 0], [t2 + 3.5, 0.25]]), P, 0);
    potong.visible = t >= t2 + 2.6 && t < t2 + 3.6; if (potong.visible) K.denyut(potong, t, K.warna.koral, 1.2);

    // ---------- garis ukur (hook) ----------
    const u = K.kunci(t, [[1.4, 0], [2.2, 1], [t1 + 0.2, 1], [t1 + 0.6, 0]]);
    ukur[0].atur([0, 0.012, zD], [-W4 / 2, 0.012, zD], u); ukur[1].atur([0, 0.012, zD], [W4 / 2, 0.012, zD], u);
    ukur[2].atur([xD, 0.012, 0], [xD, 0.012, -H4 / 2], u); ukur[3].atur([xD, 0.012, 0], [xD, 0.012, H4 / 2], u);
    tik.forEach(b => { b.visible = u > 0.05; b.scale.setScalar(Math.max(0.001, u)); });
    K.muncul(l210, t, 2.0, 0.45); if (t > t1 + 0.2) K.hilang(l210, t, t1 + 0.2);
    K.muncul(l297, t, 2.6, 0.45); if (t > t1 + 0.2) K.hilang(l297, t, t1 + 0.2);

    // ---------- segmen 1: persegi, diagonal tumbuh lalu berayun ke sisi panjang ----------
    const seg1 = t >= t1 && t < t2;
    isi.visible = seg1; isi.material.opacity = 0.32 * K.kunci(t, [[t1 + 0.3, 0], [t1 + 0.9, 1]]);
    batasPersegi.visible = seg1; if (seg1) K.muncul(batasPersegi, t, t1 + 0.3, 0.5);
    const tumbuhP = K.kunci(t, [[t1 + 1.6, 0], [t1 + 2.6, 1]]);
    poros.visible = seg1 && tumbuhP > 0.01; tumbuh.scale.set(1, 1, Math.max(0.001, tumbuhP));
    const ayun = K.kunci(t, [[t1 + 3.0, 0], [t1 + 4.3, 1]]);
    poros.rotation.y = -Math.PI / 4 * (1 - ayun);
    busur.forEach(b => { b.visible = seg1 && ayun > 0.02 && poros.rotation.y >= b.userData.th - 0.01; });
    sisiPanjang.visible = seg1 && ayun > 0.98; if (sisiPanjang.visible) K.denyut(sisiPanjang, t, K.warna.mint, 1.0);
    K.muncul(lPendek, t, t1 + 0.6, 0.45); if (t > t1 + 3.0) K.hilang(lPendek, t, t1 + 3.0);
    K.muncul(lAkar, t, t1 + 4.2, 0.45); if (t > t2) K.hilang(lAkar, t, t2);
    K.muncul(l1414, t, t1 + 5.4, 0.45); if (t > t2) K.hilang(l1414, t, t2);

    // ---------- segmen 2: bingkai A3 menyusut & berputar tepat menutupi satu A4 ----------
    const bk = K.kunci(t, [[t2 + 4.0, 0], [t2 + 5.2, 1]]);
    bingkai.visible = t >= t2 + 3.6 && t < t3 + 0.3;
    if (bingkai.visible) {
      const sk = 1 - (1 - Math.SQRT1_2) * bk;
      bingkai.scale.set(sk, 1, sk); bingkai.rotation.y = (Math.PI / 2) * bk; bingkai.position.set(1.3 * bk, TB * 2 + 0.01, 0);
      if (t < t2 + 4.0) bingkai.scale.multiplyScalar(Math.max(0.001, K.ease.out(K.prog(t, t2 + 3.6, 0.4))));
    }
    K.muncul(lA3, t, t2 + 0.6, 0.45); if (t > t2 + 2.6) K.hilang(lA3, t, t2 + 2.6);
    K.muncul(lSama, t, t2 + 4.8, 0.45); if (t > t3) K.hilang(lSama, t, t3);
    K.muncul(lA4a, t, t2 + 5.6, 0.45); if (t > t3) K.hilang(lA4a, t, t3);
    K.muncul(lA4b, t, t2 + 5.8, 0.45); if (t > t3) K.hilang(lA4b, t, t3);

    // ---------- segmen 3: A0 muncul, dibelah 4 kali, kisi 16 petak ----------
    a0.visible = t >= t3 && t < t4 + 0.6;
    if (a0.visible) { K.muncul(a0, t, t3, 0.8, 'tumbuh'); if (t > t4) K.hilang(a0, t, t4, 0.6); }
    cetak.forEach((m, i) => { m.visible = t >= t3 + 1.9 + i * 0.55 && t < t4; if (m.visible) K.muncul(m, t, t3 + 1.9 + i * 0.55, 0.4); });
    belah.forEach((b, i) => {
      const t0 = t3 + 1.6 + i * 0.55;
      b.visible = t >= t0 && t < t4; if (b.visible) { b.scale.set(1, 1, 1); const p = K.ease.out(K.prog(t, t0, 0.45)); if (i % 2) b.scale.z = Math.max(0.001, p); else b.scale.x = Math.max(0.001, p); }
    });
    kisi.visible = t >= t3 + 3.9;
    if (kisi.visible) K.muncul(kisi, t, t3 + 3.9, 0.5, 'tumbuh');
    K.muncul(lA0, t, t3 + 0.9, 0.45); if (t > t4) K.hilang(lA0, t, t4);
    K.muncul(lPer16, t, t3 + 4.9, 0.45); if (t > t4) K.hilang(lPer16, t, t4);

    // ---------- segmen 4: cap DIN 476 lalu ISO 216 ----------
    const capan = (g, j, tc, z) => {
      g.visible = t >= tc - 0.7 && t < tc + 1.4;
      const y = K.kunci(t, [[tc - 0.7, 2.6], [tc - 0.05, TB + 0.01], [tc + 0.35, TB + 0.01], [tc + 1.0, 2.6]]);
      g.position.set(K.kunci(t, [[tc + 0.4, 0], [tc + 1.0, 2.6]]), y, z); g.rotation.y = 0.05;
      if (g.visible) { K.muncul(g, t, tc - 0.7, 0.35); if (t > tc + 1.0) K.hilang(g, t, tc + 1.0, 0.35); }
      j.material.opacity = K.kunci(t, [[tc - 0.02, 0], [tc + 0.05, 0.95], [t5 + 0.1, 0.95], [t5 + 0.6, 0]]);
      j.visible = j.material.opacity > 0.01;
    };
    capan(capDin, jejakDin, t4 + 1.8, -0.7);
    capan(capIso, jejakIso, t4 + 5.6, 0.72);

    // ---------- segmen 5: Letter diletakkan di atas A4 ----------
    letter.visible = t >= t5 + 0.2;
    const lx = K.kunci(t, [[t5 + 0.2, 4.6], [t5 + 1.3, xL]]);
    letter.position.set(lx, TB * 1.5 + 0.004 + 0.25 * Math.sin(Math.PI * K.prog(t, t5 + 0.2, 1.1)), zL);
    letter.rotation.z = -0.25 * Math.sin(Math.PI * K.prog(t, t5 + 0.2, 1.1));
    const tampakLebih = t >= t5 + 1.5;
    lebihA4.visible = tampakLebih; lebihL.visible = tampakLebih;
    if (tampakLebih) { K.denyut(lebihA4, t, K.warna.mint, 0.9); K.denyut(lebihL, t, K.warna.koral, 1.2); }
    K.muncul(lA4dunia, t, t5 + 1.7, 0.45); if (t > t6) K.hilang(lA4dunia, t, t6);
    K.muncul(lLetter, t, t5 + 2.6, 0.45); if (t > t6) K.hilang(lLetter, t, t6);

    // ---------- kamera ----------
    K.kamera(t, [
      { t: 0, pos: [0, 6.6, 8.6], lihat: [0, 0.2, 0.5] },
      { t: 2.4, pos: [0.5, 6.0, 6.9], lihat: [-0.15, 0, 0.45] },
      { t: t1 - 0.3, pos: [0.7, 6.0, 6.6], lihat: [-0.15, 0, 0.45] },
      { t: t1 + 0.8, pos: [0.3, 7.4, 5.0], lihat: [0, 0, 0.3] },
      { t: t2 - 0.3, pos: [0.3, 7.4, 4.8], lihat: [0, 0, 0.3] },
      { t: t2 + 0.8, pos: [0, 10.4, 11.8], lihat: [0, 0.35, 0.5] },
      { t: t3 - 0.3, pos: [0, 10.8, 11.4], lihat: [0, 0.2, 0.5] },
      { t: t3 + 1.4, pos: [0, 22.5, 24.0], lihat: [0, 0, 1.3] },
      { t: t4 - 0.2, pos: [0, 23.0, 24.5], lihat: [0, 0, 1.3] },
      { t: t4 + 1.0, pos: [0, 6.6, 6.6], lihat: [0, 0.35, 0.2] },
      { t: t5 - 0.3, pos: [0.3, 6.6, 6.4], lihat: [0, 0.35, 0.2] },
      { t: t5 + 0.9, pos: [0.6, 7.0, 5.8], lihat: [0.15, 0, 0.3] },
      { t: t6, pos: [0.5, 7.0, 5.6], lihat: [0.15, 0, 0.3] },
      { t: t6 + 1.5, pos: [0, 8.5, 9.5], lihat: [0, 0, 0.4] },
    ]);
  };
}

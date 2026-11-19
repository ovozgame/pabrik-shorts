// Simulasi 3D: kenapa tutup got (manhole) bulat.
// Segmen: 0 hook, 1 tutup bulat tidak bisa jatuh ke lubangnya, 2 tutup persegi jatuh lewat diagonal,
// 3 berat tapi bisa digelindingkan, 4 pas di sudut mana pun, 5 tutup segitiga Nashua (arah aliran), 6 penutup.
export default function (T, K, dunia, waktu) {
  const S = waktu.segmen, s = i => S[Math.min(i, S.length - 1)];
  K.lantai(-3.6);
  const PI = Math.PI, R = 1.3, RL = 1.12, GESER = 14;
  const aspal = () => K.bahan('#3b4048', { kasar: 0.92 });
  const gelap = K.bahan('#0f1216', { kasar: 1, duaSisi: true });
  const besi = () => K.bahan('#7c828c', { logam: 0.65, kasar: 0.45 });

  const jalan = (lubang) => { const j = K.ekstrusi(K.persegiBulat(GESER, GESER, 0.05), 0.5, aspal(), { lubang: [lubang] });
    j.rotation.x = -PI / 2; j.position.y = -0.29; j.castShadow = false; return j; };
  const garisJalan = (g) => { [-4.6, 4.6].forEach(z => { const m = K.kotak(GESER, 0.02, 0.22, K.bahan('#e9edf2', { kasar: 0.8 })); m.position.set(0, 0.0, z); g.add(m); }); };
  const pola = (bulat) => K.kanvas(512, 512, (c, w, h) => {
    c.fillStyle = '#7a808a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#4b5059'; c.lineWidth = 12;
    if (bulat) {
      [236, 176, 116, 56].forEach(r => { c.beginPath(); c.arc(256, 256, r, 0, 7); c.stroke(); });
      for (let i = 0; i < 12; i++) { const a = i * PI / 6; c.beginPath(); c.moveTo(256 + 56 * Math.cos(a), 256 + 56 * Math.sin(a)); c.lineTo(256 + 236 * Math.cos(a), 256 + 236 * Math.sin(a)); c.stroke(); }
    } else {
      for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, h); c.stroke(); c.beginPath(); c.moveTo(0, i * 64); c.lineTo(w, i * 64); c.stroke(); }
      c.strokeRect(6, 6, w - 12, h - 12);
    }
    c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(256, 86, 24, 0, 7); c.fill();   // penanda supaya putaran terlihat
  });
  const muka = (geo, tex, y, bawah) => { const m = new T.Mesh(geo, new T.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.45 }));
    m.rotation.x = bawah ? PI / 2 : -PI / 2; m.position.y = y; return m; };

  // ---- A: jalan + lubang bulat + tutup bulat ----
  const A = new T.Group(); dunia.add(A);
  A.add(jalan(K.lingkaran(RL, 0, 0))); garisJalan(A);
  const sumurA = K.silinder(RL + 0.02, RL + 0.02, 3.2, gelap, { terbuka: true }); sumurA.position.y = -2.0; sumurA.castShadow = false; A.add(sumurA);
  const dasarA = K.silinder(RL, RL, 0.05, gelap); dasarA.position.y = -3.5; A.add(dasarA);
  const arah = new T.Group(), miring = new T.Group(), cakram = new T.Group(); A.add(arah); arah.add(miring); miring.add(cakram);
  const badanBulat = K.silinder(R, R, 0.14, besi()); cakram.add(badanBulat);
  const texB = pola(true);
  cakram.add(muka(new T.CircleGeometry(R * 0.97, 48), texB, 0.072, false), muka(new T.CircleGeometry(R * 0.97, 48), texB, -0.072, true));

  // ---- B: jalan + lubang persegi + tutup persegi ----
  const B = new T.Group(); dunia.add(B);
  B.add(jalan(K.persegiBulat(2.0, 2.0, 0.03, 0, 0, true))); garisJalan(B);
  [[0, 1.02, 0], [0, -1.02, 0], [1.02, 0, PI / 2], [-1.02, 0, PI / 2]].forEach(([x, z, ry]) => { const d = K.kotak(2.08, 3.2, 0.04, gelap, { r: 0.005 }); d.position.set(x, -2.0, z); d.rotation.y = ry; d.castShadow = false; B.add(d); });
  const dasarB = K.kotak(2.0, 0.05, 2.0, gelap, { r: 0.005 }); dasarB.position.y = -3.5; B.add(dasarB);
  const arahB = new T.Group(), miringB = new T.Group(); B.add(arahB); arahB.add(miringB);
  const badanPersegi = K.kotak(2.3, 0.14, 2.3, besi(), { r: 0.03 }); miringB.add(badanPersegi);
  const texP = pola(false);
  miringB.add(muka(new T.PlaneGeometry(2.2, 2.2), texP, 0.072, false), muka(new T.PlaneGeometry(2.2, 2.2), texP, -0.072, true));

  // ---- C: jalan + lubang segitiga + tutup segitiga (Nashua) ----
  const C = new T.Group(); dunia.add(C);
  const segitiga = (r) => [[r, 0], [-r / 2, r * 0.866], [-r / 2, -r * 0.866]];
  const lubangC = new T.Path(); segitiga(1.15).forEach(([x, y], i) => (i ? lubangC.lineTo(x, y) : lubangC.moveTo(x, y))); lubangC.closePath();
  C.add(jalan(lubangC)); garisJalan(C);
  const sumurC = K.silinder(1.2, 1.2, 3.0, gelap, { terbuka: true }); sumurC.position.y = -2.05; sumurC.castShadow = false; C.add(sumurC);
  const airC = K.silinder(1.18, 1.18, 0.05, K.bahan('#1d5f9c', { kasar: 0.2, pijar: 0.25 })); airC.position.y = -1.5; C.add(airC);
  const tutupC = K.ekstrusi(K.bentuk(segitiga(1.5)), 0.14, besi()); tutupC.rotation.x = -PI / 2; C.add(tutupC);
  const arusC = K.aliran([[-1.0, -1.35, 0], [0, -1.35, 0], [1.0, -1.35, 0]], { jumlah: 36, warna: '#7fd0ff', ukuran: 0.07, kecepatan: 0.45, sebar: 0.5 }); C.add(arusC);
  const panahC = K.panah(K.warna.biru, { tebal: 0.09 }); C.add(panahC);

  // ---- penanda ----
  const panahLebar1 = K.panah(K.warna.kuning, { tebal: 0.05 }), panahLebar2 = K.panah(K.warna.kuning, { tebal: 0.05 }); arah.add(panahLebar1, panahLebar2);
  const panahGelinding = K.panah(K.warna.mint, { tebal: 0.08 }); A.add(panahGelinding);
  const lTutup = K.label('manhole cover', { pos: [0, 1.5, 0.4], ke: [0.5, 0.1, 0.6], tinggi: 0.4 }); dunia.add(lTutup);
  const lLebar = K.label('always wider', { pos: [0, 2.6, 0], warna: K.warna.mint, tinggi: 0.42 }); dunia.add(lLebar);
  const lJatuh = K.label('falls in', { pos: [0, 1.6, 0], warna: K.warna.koral, tinggi: 0.46 }); dunia.add(lJatuh);
  const lDiagonal = K.label('diagonal', { pos: [0.2, 3.9, 0], warna: K.warna.kuning, tinggi: 0.42 }); dunia.add(lDiagonal);
  const lBerat = K.label('100–300 lb', { pos: [0, 3.5, 1.9], warna: K.warna.kuning, tinggi: 0.46 }); dunia.add(lBerat);
  const lGelinding = K.label('just roll it', { pos: [0, 3.5, 1.9], warna: K.warna.mint, tinggi: 0.42 }); dunia.add(lGelinding);
  const lSudut = K.label('fits any angle', { pos: [0, 2.7, 0], warna: K.warna.mint, tinggi: 0.42 }); dunia.add(lSudut);
  const lAliran = K.label('flow direction', { pos: [0, 2.6, 0], warna: K.warna.biru, tinggi: 0.42 }); dunia.add(lAliran);

  return (t) => {
    const t1 = s(1).mulai, t2 = s(2).mulai, t3 = s(3).mulai, t4 = s(4).mulai, t5 = s(5).mulai, t6 = s(6).mulai;
    const d3 = t4 - t3, d4 = t5 - t4;
    // ban berjalan: A, B, C bergantian masuk layar
    A.position.x = K.kunci(t, [[t2 - 0.35, 0], [t2 + 0.35, -GESER], [t3 - 0.4, -GESER], [t3 + 0.3, 0], [t5 - 0.35, 0], [t5 + 0.35, -GESER], [t6 - 0.4, -GESER], [t6 + 0.3, 0]]);
    B.position.x = K.kunci(t, [[t2 - 0.35, GESER], [t2 + 0.35, 0], [t3 - 0.4, 0], [t3 + 0.3, GESER]]);
    C.position.x = K.kunci(t, [[t5 - 0.35, GESER], [t5 + 0.35, 0], [t6 - 0.4, 0], [t6 + 0.3, GESER]]);
    B.visible = Math.abs(B.position.x) < GESER - 0.01; C.visible = Math.abs(C.position.x) < GESER - 0.01;

    // tutup bulat: [x, y, z, miring]
    const datar = [0, 0.07, 0, 0], atas = [0, 1.7, 0, 0];
    const p = K.kunci(t, [
      [t1 + 0.2, datar], [t1 + 0.9, [0, 2.1, 0, 0]], [t1 + 1.5, [0, 2.1, 0, PI / 2]], [t1 + 2.2, [0, 0.63, 0, PI / 2]], [t2 + 0.5, [0, 0.63, 0, PI / 2]],
      [t2 + 0.6, [-0.9, R, 1.9, PI / 2]], [t3 + 0.5, [-0.9, R, 1.9, PI / 2]], [t3 + d3 * 0.55, [0.9, R, 1.9, PI / 2]], [t4 - 0.4, [-0.3, R, 1.9, PI / 2]],
      [t4 + 0.5, atas], [t4 + d4 * 0.38, atas], [t4 + d4 * 0.5, datar], [t4 + d4 * 0.6, datar], [t4 + d4 * 0.7, atas], [t4 + d4 * 0.84, atas], [t4 + d4 * 0.95, datar],
    ]);
    arah.position.set(p[0], p[1], p[2]); miring.rotation.x = p[3];
    arah.rotation.y = t > t1 + 2.2 && t < t2 + 0.5 ? (t - t1 - 2.2) * 1.5 : 0;
    cakram.rotation.y = t >= t2 + 0.6 && t < t4 - 0.4 ? -p[0] / R
      : K.kunci(t, [[t4 - 0.4, 0.23], [t4 + 0.5, 0], [t4 + d4 * 0.12, 0], [t4 + d4 * 0.36, 2.2], [t4 + d4 * 0.62, 2.2], [t4 + d4 * 0.82, 4.9], [t6, 4.9], [t6 + 0.6, PI * 2]]);
    if (t < t1) cakram.rotation.y = 0;
    // panah ganda: lebar tutup selalu lebih besar dari lubang
    const lebar = t > t1 + 2.3 && t < t2 ? K.kunci(t, [[t1 + 2.3, 0], [t1 + 2.9, 1]]) : 0;
    panahLebar1.atur([0, 0.75, 0.2], [R, 0.75, 0.2], lebar); panahLebar2.atur([0, 0.75, 0.2], [-R, 0.75, 0.2], lebar);
    if (t < t1) K.denyut(badanBulat, t, K.warna.kuning, 0.5); else badanBulat.material.emissiveIntensity = 0;
    // gelinding
    panahGelinding.atur([-1.0, 0.25, 3.1], [1.0, 0.25, 3.1], t > t3 + 0.5 && t < t4 - 0.3 ? K.kunci(t, [[t3 + 0.5, 0], [t3 + 1.3, 1]]) : 0);

    // tutup persegi: angkat, miringkan, putar ke diagonal, jatuh
    const q = K.kunci(t, [[t2 + 0.9, [0.07, 0, 0]], [t2 + 1.7, [2.5, 0, 0]], [t2 + 2.5, [2.5, PI / 2, PI / 4]], [t2 + 3.0, [2.5, PI / 2, PI / 4]], [t2 + 3.8, [-2.3, PI / 2, PI / 4]]]);
    arahB.position.y = q[0]; miringB.rotation.x = q[1]; arahB.rotation.y = q[2];

    // tutup segitiga terangkat, aliran di bawahnya
    const naik = K.kunci(t, [[t5 + 1.0, 0], [t5 + 1.9, 1], [t6 - 0.7, 1], [t6 - 0.3, 0]]);
    tutupC.position.y = 0.07 + 1.25 * naik;
    arusC.perbarui(t, C.visible ? 1 : 0);
    panahC.atur([-0.8, 1.75, 0], [1.0, 1.75, 0], t > t5 + 1.6 && t < t6 - 0.4 ? K.kunci(t, [[t5 + 1.6, 0], [t5 + 2.3, 1]]) : 0);

    // label
    K.muncul(lTutup, t, 1.3, 0.45); if (t > t1) K.hilang(lTutup, t, t1);
    K.muncul(lLebar, t, t1 + 2.6, 0.45); if (t > t2 - 0.4) K.hilang(lLebar, t, t2 - 0.4);
    K.muncul(lDiagonal, t, t2 + 2.4, 0.45); if (t > t2 + 3.3) K.hilang(lDiagonal, t, t2 + 3.3);
    K.muncul(lJatuh, t, t2 + 3.7, 0.45); if (t > t3 - 0.4) K.hilang(lJatuh, t, t3 - 0.4);
    K.muncul(lBerat, t, t3 + 0.6, 0.45); if (t > t3 + d3 * 0.55) K.hilang(lBerat, t, t3 + d3 * 0.55);
    K.muncul(lGelinding, t, t3 + d3 * 0.55 + 0.4, 0.45); if (t > t4 - 0.4) K.hilang(lGelinding, t, t4 - 0.4);
    K.muncul(lSudut, t, t4 + d4 * 0.5, 0.45); if (t > t5 - 0.4) K.hilang(lSudut, t, t5 - 0.4);
    K.muncul(lAliran, t, t5 + 2.0, 0.45); if (t > t6 - 0.5) K.hilang(lAliran, t, t6 - 0.5);

    K.kamera(t, [
      { t: 0, pos: [0, 8.5, 9.5], lihat: [0, 0, 0] },
      { t: t1 - 0.3, pos: [0, 5.8, 7.2], lihat: [0, 0, 0] },
      { t: t1 + 1.4, pos: [3.2, 3.6, 8.2], lihat: [0, 0.7, 0] },
      { t: t2 - 0.4, pos: [3.6, 3.4, 8.0], lihat: [0, 0.7, 0] },
      { t: t2 + 0.6, pos: [2.4, 6.5, 8.6], lihat: [0, 0.8, 0] },
      { t: t2 + 2.8, pos: [2.6, 7.6, 7.4], lihat: [0, 0.4, 0] },
      { t: t3 - 0.4, pos: [2.2, 8.6, 6.0], lihat: [0, -0.8, 0] },
      { t: t3 + 0.4, pos: [0, 4.4, 15.5], lihat: [0, 1.2, 1.5] },
      { t: t4 - 0.4, pos: [0, 4.4, 15.5], lihat: [0, 1.2, 1.5] },
      { t: t4 + 0.6, pos: [2.6, 6.4, 8.0], lihat: [0, 0.7, 0] },
      { t: t5 - 0.4, pos: [2.2, 6.8, 7.6], lihat: [0, 0.6, 0] },
      { t: t5 + 0.6, pos: [0, 8.0, 7.4], lihat: [0, 0.4, 0] },
      { t: t6 - 0.4, pos: [0.6, 7.4, 8.0], lihat: [0, 0.4, 0] },
      { t: t6 + 0.4, pos: [0, 5.8, 7.2], lihat: [0, 0, 0] },
      { t: t6 + 2.0, pos: [0, 8.5, 9.5], lihat: [0, 0, 0] },
    ]);
  };
}

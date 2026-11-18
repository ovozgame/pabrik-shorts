// Simulasi 3D: kait meteran yang longgar ("true zero").
// Segmen: 0 hook, 1 kait bergeser setebal dirinya, 2 ditarik dari tepi (nol = sisi dalam), 3 didorong ke dinding (nol = sisi luar),
// 4 true zero, 5 jangan kencangkan paku keling / jangan bengkokkan, 6 penutup.
export default function (T, K, dunia, waktu) {
  const S = waktu.segmen, s = i => S[Math.min(i, S.length - 1)];
  K.lantai(-1.62);
  const G = 0.12;                                   // jarak geser kait (dibesarkan supaya terlihat)
  const baja = K.bahan('#c9ced6', { logam: 0.85, kasar: 0.25 });
  const kuningCase = K.bahan('#ffc21a', { kasar: 0.35 });
  const hitam = K.bahan('#1d232c', { kasar: 0.5 });

  // ---- badan meteran + pita (bergerak bersama) ----
  const alat = new T.Group(); dunia.add(alat);
  const badan = K.kotak(1.9, 1.9, 0.95, kuningCase, { r: 0.28 }); badan.position.set(2.3, 0.95, 0); alat.add(badan);
  [0.5, -0.5].forEach(z => { const tutup = K.silinder(0.72, 0.72, 0.06, hitam); tutup.rotation.x = Math.PI / 2; tutup.position.set(2.3, 0.95, z); alat.add(tutup); });
  const kunciTombol = K.kotak(0.5, 0.18, 0.4, hitam, { r: 0.06 }); kunciTombol.position.set(1.75, 1.92, 0); alat.add(kunciTombol);
  const pita = K.kotak(3.95, 0.03, 0.55, K.bahan('#e9d36a', { logam: 0.3, kasar: 0.35 }), { r: 0.01 }); pita.position.set(-0.1, 0.03, 0); alat.add(pita);
  const skala = K.kanvas(2048, 288, (c, w, h) => {
    c.fillStyle = '#f2d75a'; c.fillRect(0, 0, w, h); c.fillStyle = '#111';
    for (let i = 0; i <= 64; i++) { const x = w - 18 - i * ((w - 36) / 64), panjang = i % 16 === 0 ? 150 : i % 8 === 0 ? 110 : i % 4 === 0 ? 80 : 50;
      c.fillRect(x - 3, 0, 6, panjang); if (i % 16 === 0 && i) { c.font = 'bold 96px YSKBold'; c.fillText(String(i / 16), x - 18 - 50, 250); } }
  });
  const cetak = new T.Mesh(new T.PlaneGeometry(3.9, 0.55), new T.MeshStandardMaterial({ map: skala, roughness: 0.5 }));
  cetak.rotation.x = -Math.PI / 2; cetak.position.set(-0.1, 0.047, 0); alat.add(cetak);
  // celah tempat paku keling bergeser (tetap di pita)
  const celah = [0.16, -0.16].map(z => { const c = K.kotak(0.26, 0.004, 0.09, hitam, { r: 0.02 }); c.position.set(-1.73, 0.05, z); alat.add(c); return c; });

  // ---- kait (bergeser relatif terhadap pita) ----
  const kait = new T.Group(); dunia.add(kait);
  const tab = K.kotak(0.42, 0.025, 0.56, baja, { r: 0.008 }); tab.position.set(-1.84, 0.062, 0); kait.add(tab);
  const pelat = K.kotak(0.045, 0.46, 0.64, baja, { r: 0.01 }); pelat.position.set(-2.06, -0.16, 0); kait.add(pelat);
  const paku = [0.16, -0.16].map(z => { const p = K.silinder(0.045, 0.045, 0.035, K.bahan('#e8ecf2', { logam: 0.9, kasar: 0.2 })); p.position.set(-1.73, 0.085, z); kait.add(p); return p; });

  // ---- properti: balok kayu (skenario tarik) & dinding (skenario dorong) ----
  const balok = K.kotak(2.6, 1.6, 1.3, K.bahan('#b9824c', { kasar: 0.75 }), { r: 0.03 }); balok.position.set(-0.75, -0.81, 0); dunia.add(balok);
  const dinding = K.kotak(0.25, 2.4, 2.4, K.bahan('#d8dee6', { kasar: 0.8 }), { r: 0.02 }); dinding.position.set(-2.24, 0.1, 0); dunia.add(dinding);
  // garis titik nol yang menyala
  const nol = K.kotak(0.014, 0.95, 0.78, K.bahan(K.warna.koral, { pijar: 1.2 }), { r: 0.004 }); dunia.add(nol);
  const panahTarik = K.panah(K.warna.mint, { tebal: 0.07 }); dunia.add(panahTarik);
  const panahDorong = K.panah(K.warna.biru, { tebal: 0.07 }); dunia.add(panahDorong);
  const geserA = K.panah(K.warna.kuning, { tebal: 0.03 }), geserB = K.panah(K.warna.kuning, { tebal: 0.03 }); dunia.add(geserA, geserB);

  const lKait = K.label('loose hook', { pos: [-2.3, 0.75, 0.6], ke: [-2.06, 0.05, 0.2] }); dunia.add(lKait);
  const lGeser = K.label('slides its own thickness', { pos: [-1.9, 0.75, 0.4], warna: K.warna.kuning }); dunia.add(lGeser);
  const lDalam = K.label('zero = inside face', { pos: [-1.95, 0.85, 0.5], warna: K.warna.koral }); dunia.add(lDalam);
  const lLuar = K.label('zero = outside face', { pos: [-1.95, 0.95, 0.5], warna: K.warna.koral }); dunia.add(lLuar);
  const lTrue = K.label('true zero', { pos: [-1.4, 1.05, 0.4], warna: K.warna.mint, tinggi: 0.45 }); dunia.add(lTrue);
  const lPaku = K.label("don't tighten", { pos: [-1.5, 0.6, 0.6], ke: [-1.73, 0.1, 0.16], warna: K.warna.koral }); dunia.add(lPaku);

  return (t) => {
    const t1 = s(1).mulai, t2 = s(2).mulai, t3 = s(3).mulai, t4 = s(4).mulai, t5 = s(5).mulai, t6 = s(6).mulai;
    // posisi pita (alatX) dan posisi kait relatif (rel: 0 = terdorong masuk, -G = tertarik keluar)
    let alatX = 0, rel = -G / 2;
    if (t < t2) rel = -G / 2 + Math.sin(t * (t < t1 ? 5 : 3.2)) * G / 2;                        // kait goyang longgar
    else if (t < t3) { const p = K.kunci(t, [[t2 + 0.6, 0], [t2 + 1.6, 1]]); alatX = 0.15 * p; rel = -G * K.clamp(p * 1.4); }   // tarik
    else if (t < t4) { const p = K.kunci(t, [[t3 + 0.5, 0], [t3 + 1.5, 1]]); alatX = 0.02 - 0.12 * p; rel = -G * (1 - K.clamp(p * 1.4)); } // dorong
    else if (t < t5) rel = -G / 2 + Math.sin((t - t4) * 3.2) * G / 2;
    else rel = -G / 2;
    alat.position.x = alatX; kait.position.x = alatX + rel;
    // pelat kait sedikit bengkok di segmen 5 (peringatan)
    pelat.rotation.z = K.kunci(t, [[t5 + 1.6, 0], [t5 + 2.3, 0.35], [t6 - 0.2, 0.35], [t6 + 0.2, 0]]);

    // properti muncul sesuai skenario
    balok.visible = t >= t2 - 0.3 && t < t3 + 0.2; if (balok.visible) K.muncul(balok, t, t2 - 0.3, 0.5, 'naik');
    dinding.visible = t >= t3 - 0.1 && t < t4 + 0.3; if (dinding.visible) K.muncul(dinding, t, t3 - 0.1, 0.5, 'naik');
    dinding.position.x = -2.28 + 0.12 - 0.12;  // menempel di sisi luar pelat saat terdorong
    // garis nol: sisi dalam pelat (tarik) atau sisi luar (dorong)
    const nolTampil = (t >= t2 + 1.4 && t < t3) || (t >= t3 + 1.3 && t < t4 + 1.5);
    nol.visible = nolTampil;
    const xPelat = kait.position.x - 2.06;
    nol.position.set(t < t3 ? xPelat + 0.03 : xPelat - 0.03, 0.15, 0);
    // panah tarik/dorong pada badan
    panahTarik.atur([3.4, 0.95, 0], [4.4, 0.95, 0], t >= t2 + 0.4 && t < t3 ? K.kunci(t, [[t2 + 0.4, 0], [t2 + 1.0, 1]]) : 0);
    panahDorong.atur([4.4, 0.95, 0], [3.4, 0.95, 0], t >= t3 + 0.3 && t < t4 ? K.kunci(t, [[t3 + 0.3, 0], [t3 + 0.9, 1]]) : 0);
    // panah ganda kecil: jarak geser
    const g = t >= t1 + 0.4 && t < t2 ? 1 : 0;
    geserA.atur([-2.06, 0.42, 0.42], [-2.06 - 0.32, 0.42, 0.42], g); geserB.atur([-2.06, 0.42, 0.42], [-2.06 + 0.32, 0.42, 0.42], g);
    geserA.position.x += kait.position.x; geserB.position.x += kait.position.x;
    if (t >= t1 && t < t2) K.denyut(pelat, t, K.warna.kuning, 0.9); else pelat.material.emissiveIntensity = 0;
    if (t >= t5 && t < t6) paku.forEach(p => K.denyut(p, t, K.warna.koral, 1.2)); else paku.forEach(p => { p.material.emissiveIntensity = 0; });

    // label
    K.muncul(lKait, t, 1.4, 0.45); if (t > t1) K.hilang(lKait, t, t1);
    K.muncul(lGeser, t, t1 + 0.6, 0.45); if (t > t2) K.hilang(lGeser, t, t2);
    K.muncul(lDalam, t, t2 + 1.6, 0.45); if (t > t3) K.hilang(lDalam, t, t3);
    K.muncul(lLuar, t, t3 + 1.5, 0.45); if (t > t4) K.hilang(lLuar, t, t4);
    K.muncul(lTrue, t, t4 + 0.4, 0.5); if (t > t5) K.hilang(lTrue, t, t5);
    K.muncul(lPaku, t, t5 + 0.4, 0.45); if (t > t6) K.hilang(lPaku, t, t6);
    [lDalam, lLuar].forEach(l => { l.position.x = xPelat + 0.1; });

    // kamera
    K.kamera(t, [
      { t: 0, pos: [-5.6, 4.6, 8.6], lihat: [-0.2, 0.1, 0] },
      { t: t1 - 0.5, pos: [-5.0, 3.0, 6.0], lihat: [-1.0, 0.0, 0] },
      { t: t1 + 0.8, pos: [-3.9, 1.25, 2.9], lihat: [-1.95, -0.05, 0] },
      { t: t2 - 0.2, pos: [-3.7, 1.15, 2.7], lihat: [-1.95, -0.05, 0] },
      { t: t2 + 0.8, pos: [-4.6, 2.4, 5.8], lihat: [-0.6, -0.3, 0] },
      { t: t3 - 0.2, pos: [-4.4, 2.2, 5.6], lihat: [-0.7, -0.3, 0] },
      { t: t3 + 0.8, pos: [-4.4, 2.0, 5.4], lihat: [-0.8, 0.1, 0] },
      { t: t4 - 0.2, pos: [-4.2, 1.9, 5.2], lihat: [-0.8, 0.1, 0] },
      { t: t4 + 0.8, pos: [-3.8, 1.3, 3.0], lihat: [-1.9, 0.0, 0] },
      { t: t5 - 0.2, pos: [-3.6, 1.3, 2.9], lihat: [-1.9, 0.0, 0] },
      { t: t5 + 0.8, pos: [-2.6, 1.8, 2.4], lihat: [-1.8, 0.0, 0] },
      { t: t6, pos: [-5.0, 3.8, 7.4], lihat: [-0.2, 0.1, 0] },
      { t: t6 + 1.5, pos: [-5.6, 4.6, 8.6], lihat: [-0.2, 0.1, 0] },
    ]);
  };
}

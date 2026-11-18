// Simulasi 3D: gerigi (reeding) di tepi koin.
// Segmen: 0 hook (quarter bergerigi vs penny polos), 1 namanya reeding, koin dulu perak, 2 clipping: tepi koin polos dikikis,
// 3 gerigi membuat kikisan langsung terlihat, 4 dime 118 vs quarter 119, 5 tradisi + diraba jari, 6 penutup.
export default function (T, K, dunia, waktu) {
  const S = waktu.segmen, s = i => S[Math.min(i, S.length - 1)];
  const LANTAI = -1.6; K.lantai(LANTAI);
  const perak = K.bahan('#d3d8df', { logam: 0.9, kasar: 0.22 });
  const perakTua = K.bahan('#e2e4e8', { logam: 0.95, kasar: 0.18 });
  const tembaga = K.bahan('#c4733f', { logam: 0.85, kasar: 0.3 });
  const gerigiQ = K.bahan('#c3c9d1', { logam: 0.9, kasar: 0.25 });
  const gerigiD = K.bahan('#c3c9d1', { logam: 0.9, kasar: 0.25 });

  // koin berdiri: sumbu silinder (y lokal) diputar menjadi z dunia, jadi permukaan menghadap kamera
  function koin(r, tebal, bahan, nGerigi, bahanGerigi) {
    const luar = new T.Group(), dalam = new T.Group(); luar.add(dalam); dalam.rotation.x = Math.PI / 2;
    const badan = K.silinder(r - (nGerigi ? 0.012 : 0), r - (nGerigi ? 0.012 : 0), tebal, bahan, { seg: 96 }); dalam.add(badan);
    // cincin timbul di permukaan (rim) supaya terbaca sebagai koin
    [1, -1].forEach(sisi => { const rim = K.torus(r - 0.07, 0.025, bahan); rim.rotation.x = Math.PI / 2; rim.position.y = sisi * tebal / 2; dalam.add(rim);
      const muka = K.silinder(r * 0.55, r * 0.55, 0.012, bahan, { seg: 64 }); muka.position.y = sisi * (tebal / 2); dalam.add(muka); });
    const gerigi = [];
    for (let i = 0; i < nGerigi; i++) {
      const a = (i / nGerigi) * Math.PI * 2;
      const g = K.kotak(0.05, tebal * 0.96, 0.028, bahanGerigi, { r: 0.008 });
      g.position.set(r * Math.cos(a), 0, r * Math.sin(a)); g.rotation.y = -a; g.userData.a = a; dalam.add(g); gerigi.push(g);
    }
    luar.userData = { r, gerigi, dalam };
    return luar;
  }

  const RQ = 1.2, RP = 0.94, RD = 0.89;
  const quarter = koin(RQ, 0.17, perak, 119, gerigiQ); dunia.add(quarter);
  const penny = koin(RP, 0.15, tembaga, 0); dunia.add(penny);
  const dime = koin(RD, 0.13, perak, 118, gerigiD); dunia.add(dime);
  const koinLama = koin(RQ, 0.19, perakTua, 0); dunia.add(koinLama);

  // bagian tepi quarter yang "dikikis" (segmen 3): gerigi di puncak koin disembunyikan, diganti busur merah menyala
  const A0 = Math.PI * 1.5 - 0.3, A1 = Math.PI * 1.5 + 0.3;
  const busurWadah = new T.Group(); quarter.userData.dalam.add(busurWadah); busurWadah.rotation.y = -A0;
  const busur = K.torus(RQ - 0.015, 0.035, K.bahan(K.warna.koral, { pijar: 1.0 }), { busur: A1 - A0 });
  busur.rotation.x = Math.PI / 2; busurWadah.add(busur);
  const kikisanQ = quarter.userData.gerigi.filter(g => g.userData.a > A0 && g.userData.a < A1);

  // kikir (segmen 2) + serpihan perak yang jatuh
  const kikir = K.kotak(1.1, 0.07, 0.42, K.bahan('#5b636e', { logam: 0.7, kasar: 0.55 }), { r: 0.02 }); dunia.add(kikir);
  const serpih = K.aliran([[0, 0.82, 0.25], [0.5, 0.95, 0.55], [1.0, 0.3, 0.7], [1.15, -0.6, 0.7], [1.2, -1.5, 0.7]],
    { jumlah: 46, warna: '#e8ebf0', ukuran: 0.035, kecepatan: 0.35, sebar: 0.18, pijar: 0.3 }); dunia.add(serpih);
  const tumpukan = K.silinder(0.05, 0.32, 0.14, perakTua, { seg: 32 }); tumpukan.position.set(1.2, LANTAI + 0.07, 0.7); dunia.add(tumpukan);

  // ujung jari (segmen 5) dan panah usapan
  const jari = K.kapsul(0.12, 0.34, K.bahan('#e2b48f', { kasar: 0.6 })); jari.rotation.z = Math.PI / 2.4; dunia.add(jari);
  const panahUsap = K.panah(K.warna.mint, { tebal: 0.04 }); dunia.add(panahUsap);

  const lGerigi = K.label('reeding', { pos: [0.9, 1.45, 0.5], ke: [0.75, 0.55, 0.1] }); dunia.add(lGerigi);
  const lPerak = K.label('once real silver', { pos: [-0.7, 1.3, 0.3], warna: K.warna.biru }); dunia.add(lPerak);
  const lClip = K.label('clipping', { pos: [-0.9, 1.35, 0.4], ke: [-0.2, 0.85, 0.1], warna: K.warna.koral }); dunia.add(lClip);
  const lSerpih = K.label('free silver', { pos: [1.0, -0.9, 1.2], ke: [1.2, -1.3, 0.7], warna: K.warna.kuning }); dunia.add(lSerpih);
  const lKetahuan = K.label('shaved = obvious', { pos: [0, 1.4, 0.4], ke: [0, 0.82, 0.1], warna: K.warna.koral }); dunia.add(lKetahuan);
  const l119 = K.label('119 reeds', { pos: [-0.85, 1.6, 0.3], warna: K.warna.mint }); dunia.add(l119);
  const l118 = K.label('118 reeds', { pos: [1.15, 1.2, 0.3], warna: K.warna.mint }); dunia.add(l118);
  const lRaba = K.label('feel by touch', { pos: [0, 1.4, 0.4], warna: K.warna.mint }); dunia.add(lRaba);

  return (t) => {
    const t1 = s(1).mulai, t2 = s(2).mulai, t3 = s(3).mulai, t4 = s(4).mulai, t5 = s(5).mulai, t6 = s(6).mulai;
    const yDari = r => LANTAI + r + 0.01;

    // ---- posisi koin per segmen ----
    const qx = K.kunci(t, [[t1 - 0.4, -0.75], [t1 + 0.4, 0], [t4 - 0.3, 0], [t4 + 0.5, -0.85], [t6 - 0.3, -0.85], [t6 + 0.5, 0], [t6 + 1.0, -0.2]]);
    quarter.position.set(qx, yDari(RQ), 0);
    quarter.visible = t < t2 || t >= t3 - 0.1;
    if (t >= t3 - 0.1 && t < t3 + 0.6) K.muncul(quarter, t, t3 - 0.1, 0.5); else if (t < t2 && t > t2 - 0.4) K.hilang(quarter, t, t2 - 0.4, 0.4); else quarter.scale.setScalar(1);
    quarter.rotation.y = 0.35 * Math.sin(t * 0.7) + (t < t1 ? 0.25 : 0);

    // penny: hook dan penutup
    penny.position.set(K.kunci(t, [[t6, 1.05], [t6 + 0.5, 1.5]]), yDari(RP), -0.2);
    K.muncul(penny, t, 0.2, 0.5); if (t > t1 - 0.4 && t < t6) K.hilang(penny, t, t1 - 0.4); if (t >= t6) K.muncul(penny, t, t6, 0.5);
    penny.rotation.y = -0.3 + 0.2 * Math.sin(t * 0.6);

    // dime: segmen 4 dan penutup
    dime.position.set(K.kunci(t, [[t6 - 0.3, 1.1], [t6 + 0.5, -1.55]]), yDari(RD), 0.1);
    dime.visible = t >= t4;
    if (t >= t4 && t < t5) K.muncul(dime, t, t4, 0.5); else if (t >= t5 && t < t6) K.hilang(dime, t, t5, 0.4); else if (t >= t6) K.muncul(dime, t, t6, 0.5);
    dime.rotation.y = 0.3 * Math.sin(t * 0.8 + 1);

    // koin perak lama (polos) untuk clipping
    koinLama.position.set(0, yDari(RQ), 0); koinLama.rotation.y = 0.15;
    koinLama.visible = t >= t2 - 0.1 && t < t3;
    if (koinLama.visible) { K.muncul(koinLama, t, t2 - 0.1, 0.5); if (t > t3 - 0.4) K.hilang(koinLama, t, t3 - 0.4); }

    // kikir menggesek puncak koin lama
    const kikirAktif = t >= t2 + 0.3 && t < t3 - 0.3;
    kikir.visible = kikirAktif;
    kikir.position.set(0.25 * Math.sin((t - t2) * 7), yDari(RQ) + RQ + 0.05, 0); kikir.rotation.y = 0.15;
    serpih.perbarui(t, kikirAktif ? K.kunci(t, [[t2 + 0.5, 0], [t2 + 1.2, 1]]) : 0);
    tumpukan.visible = t >= t2 + 1.2 && t < t3;
    if (tumpukan.visible) tumpukan.scale.set(1, K.kunci(t, [[t2 + 1.2, 0.05], [t3 - 0.5, 1]]), 1);

    // bagian terkikis pada quarter
    const kikis = t >= t3 + 0.9 && t < t4;
    kikisanQ.forEach(g => { g.visible = !kikis; });
    busur.visible = kikis; if (kikis) K.denyut(busur, t, K.warna.koral, 1.4);

    // gerigi menyala: segmen 1 (quarter), segmen 4 (dua-duanya), segmen 5 (saat diraba)
    if ((t >= t1 && t < t2) || (t >= t4 && t < t6)) K.denyut(quarter.userData.gerigi[0], t, K.warna.kuning, 0.7); else gerigiQ.emissiveIntensity = 0;
    if (t >= t4 && t < t5) K.denyut(dime.userData.gerigi[0], t, K.warna.kuning, 0.7); else gerigiD.emissiveIntensity = 0;

    // jari mengusap tepi atas quarter (segmen 5)
    const raba = t >= t5 + 0.3 && t < t6;
    jari.visible = raba;
    const jx = 0.35 * Math.sin((t - t5) * 2.4);
    jari.position.set(quarter.position.x + jx, quarter.position.y + RQ + 0.12, 0.15);
    panahUsap.atur([quarter.position.x - 0.55, quarter.position.y + RQ + 0.45, 0.15], [quarter.position.x + 0.55, quarter.position.y + RQ + 0.45, 0.15],
      raba ? K.kunci(t, [[t5 + 0.5, 0], [t5 + 1.1, 1]]) : 0);

    // label
    K.muncul(lGerigi, t, t1 + 0.4, 0.45); if (t > t1 + (t2 - t1) * 0.5) K.hilang(lGerigi, t, t1 + (t2 - t1) * 0.5);
    K.muncul(lPerak, t, t1 + (t2 - t1) * 0.5 + 0.2, 0.45); if (t > t2) K.hilang(lPerak, t, t2);
    K.muncul(lClip, t, t2 + 0.6, 0.45); if (t > t3 - 0.4) K.hilang(lClip, t, t3 - 0.4);
    K.muncul(lSerpih, t, t2 + 1.6, 0.45); if (t > t3 - 0.4) K.hilang(lSerpih, t, t3 - 0.4);
    K.muncul(lKetahuan, t, t3 + 1.1, 0.45); if (t > t4) K.hilang(lKetahuan, t, t4);
    K.muncul(l119, t, t4 + 0.8, 0.45); if (t > t5) K.hilang(l119, t, t5);
    K.muncul(l118, t, t4 + 1.2, 0.45); if (t > t5) K.hilang(l118, t, t5);
    K.muncul(lRaba, t, t5 + 0.8, 0.45); if (t > t6) K.hilang(lRaba, t, t6);
    lRaba.position.x = quarter.position.x;

    // kamera
    const cy = yDari(RQ);
    K.kamera(t, [
      { t: 0, pos: [0.8, cy + 3.2, 13.2], lihat: [0.1, cy, 0] },
      { t: t1 - 0.4, pos: [0.6, cy + 2.8, 12.4], lihat: [0.1, cy, 0] },
      { t: t1 + 0.8, pos: [2.4, cy + 2.6, 7.6], lihat: [0.2, cy + 0.4, 0] },
      { t: t2 - 0.2, pos: [2.2, cy + 2.4, 7.8], lihat: [0.2, cy + 0.3, 0] },
      { t: t2 + 0.8, pos: [1.4, cy + 2.4, 11.2], lihat: [0.3, cy + 0.1, 0.2] },
      { t: t3 - 0.2, pos: [1.2, cy + 2.3, 11.0], lihat: [0.3, cy + 0.1, 0.2] },
      { t: t3 + 0.8, pos: [0.5, cy + 3.0, 7.2], lihat: [0, cy + 0.6, 0] },
      { t: t4 - 0.2, pos: [0.4, cy + 2.9, 7.0], lihat: [0, cy + 0.6, 0] },
      { t: t4 + 0.8, pos: [0.2, cy + 2.6, 13.0], lihat: [0.1, cy + 0.1, 0] },
      { t: t5 - 0.2, pos: [0.0, cy + 2.6, 12.6], lihat: [0.1, cy + 0.1, 0] },
      { t: t5 + 0.8, pos: [-0.5, cy + 2.8, 8.4], lihat: [-0.85, cy + 0.4, 0] },
      { t: t6, pos: [-0.3, cy + 2.8, 9.4], lihat: [-0.5, cy + 0.3, 0] },
      { t: t6 + 1.5, pos: [0.2, cy + 3.4, 15.5], lihat: [0, cy, 0] },
    ]);
  };
}

// Simulasi 3D: pelat landasan (anvil) stapler yang bisa diputar.
// Segmen: 0 hook (pelat kecil di bawah hidung stapler), 1 staples menembus kertas, kaki mendarat di alur,
// 2 posisi normal: kaki melipat ke dalam, 3 pelat diputar 180°, 4 kaki melipat ke luar (pinning),
// 5 mudah dicabut, 6 penutup. Celah kertas-landasan dibesarkan supaya lipatan kaki terlihat.
export default function (T, K, dunia, waktu) {
  const S = waktu.segmen, s = i => S[Math.min(i, S.length - 1)];
  K.lantai(-0.06);
  const merah = K.bahan('#c8372d', { kasar: 0.35 });
  const baja = K.bahan('#c9ced6', { logam: 0.85, kasar: 0.25 });
  const hitam = K.bahan('#1d232c', { kasar: 0.6 });
  const XS = -2.08;                                  // posisi x tempat staples jatuh
  const Y_KERTAS = 0.6, T_KERTAS = 0.2, Y_AKHIR = 0.82, Y_TEMBUS = 0.93;

  // ---- alas stapler ----
  const karet = K.kotak(4.9, 0.06, 1.3, hitam, { r: 0.02 }); karet.position.set(0, -0.03, 0); dunia.add(karet);
  const alas = K.kotak(5, 0.3, 1.4, merah, { r: 0.1 }); alas.position.set(0, 0.15, 0); dunia.add(alas);
  const tiang = K.kotak(0.7, 0.9, 1.15, merah, { r: 0.12 }); tiang.position.set(2.15, 0.6, 0); dunia.add(tiang);
  const pin = K.silinder(0.09, 0.09, 1.3, baja); pin.rotation.x = Math.PI / 2; pin.position.set(2.3, 1.0, 0); dunia.add(pin);

  // ---- pelat landasan (berputar pada porosnya) ----
  const pelat = new T.Group(); pelat.position.set(-1.9, 0.33, 0); dunia.add(pelat);
  const badanPelat = K.kotak(0.72, 0.06, 1.25, K.bahan('#dfe4ea', { logam: 0.85, kasar: 0.22 }), { r: 0.02 }); pelat.add(badanPelat);
  const poros = K.silinder(0.07, 0.07, 0.03, K.bahan('#8b94a1', { logam: 0.9, kasar: 0.3 })); poros.position.y = 0.04; pelat.add(poros);
  const bAlurA = K.bahan('#2a323d', { kasar: 0.5 }), bAlurB = K.bahan('#2a323d', { kasar: 0.5 });
  const alurA = [0.15, -0.15].map(z => { const a = K.kotak(0.09, 0.014, 0.26, bAlurA, { r: 0.005 }); a.position.set(-0.18, 0.034, z); pelat.add(a); return a; });
  const alurB = [0.4, -0.4].map(z => { const a = K.kotak(0.09, 0.014, 0.3, bAlurB, { r: 0.005 }); a.position.set(0.18, 0.034, z); pelat.add(a); return a; });
  const busur = K.torus(0.5, 0.03, K.bahan(K.warna.kuning, { pijar: 0.9 }), { busur: Math.PI * 1.3 });
  busur.rotation.x = Math.PI / 2; busur.position.y = 0.25; pelat.add(busur);

  // ---- lengan atas (berengsel di belakang) ----
  const lengan = new T.Group(); lengan.position.set(2.3, 1.0, 0); dunia.add(lengan);
  const tutup = K.kotak(4.9, 0.42, 1.0, merah, { r: 0.18 }); tutup.position.set(-2.4, 0.05, 0); lengan.add(tutup);
  const magasin = K.kotak(4.5, 0.2, 0.74, baja, { r: 0.03 }); magasin.position.set(-2.3, -0.17, 0); lengan.add(magasin);
  const bantal = K.kotak(1.5, 0.08, 0.8, hitam, { r: 0.04 }); bantal.position.set(-3.6, 0.27, 0); lengan.add(bantal);

  // ---- staples: mahkota + dua kaki bersendi (melipat ke dalam / ke luar) ----
  const bStaples = K.bahan('#eef1f5', { logam: 0.75, kasar: 0.25 });
  function buatStaples() {
    const g = new T.Group(), W = 0.05, sendi = [];
    const mahkota = K.kotak(W, W, 0.56 + W, bStaples, { r: 0.01 }); g.add(mahkota);
    [1, -1].forEach(sisi => {
      const kaki = new T.Group(); kaki.position.set(0, 0, 0.28 * sisi); g.add(kaki);
      const atas = K.kotak(W, 0.26, W, bStaples, { r: 0.01 }); atas.position.y = -0.13; kaki.add(atas);
      let induk = kaki, y = -0.26;
      for (let i = 0; i < 3; i++) {
        const j = new T.Group(); j.position.y = y; induk.add(j);
        const ruas = K.kotak(W, 0.1, W, bStaples, { r: 0.01 }); ruas.position.y = -0.04; j.add(ruas);
        sendi.push([j, sisi]); induk = j; y = -0.08;
      }
    });
    // p 0..1 = seberapa terlipat; arah +1 ke dalam, -1 ke luar
    g.lipat = (p, arah) => sendi.forEach(([j, sisi]) => { j.rotation.x = sisi * arah * p * Math.PI / 6; });
    return g;
  }
  const bKertas = K.bahan('#fbf6e6', { kasar: 0.9 });
  function buatPaket() {
    const g = new T.Group(); dunia.add(g);
    const kertas = K.kotak(0.95, T_KERTAS, 3.1, bKertas, { r: 0.01 }); kertas.position.set(-1.975, Y_KERTAS + T_KERTAS / 2, 0.65); g.add(kertas);
    for (let i = 1; i < 5; i++) { const garis = K.kotak(0.96, 0.006, 3.11, K.bahan('#cfc8b4', { kasar: 0.9 })); garis.position.set(-1.975, Y_KERTAS + i * 0.04, 0.65); g.add(garis); }
    const st = buatStaples(); st.position.x = XS; g.add(st); g.staples = st;
    return g;
  }
  const paket1 = buatPaket(), paket2 = buatPaket();

  // ---- penanda ----
  const panahTekan = K.panah(K.warna.kuning, { tebal: 0.07 }); dunia.add(panahTekan);
  const panahCabut = K.panah(K.warna.mint, { tebal: 0.06 }); dunia.add(panahCabut);
  const lPelat = K.label('this plate', { pos: [-2.6, 1.15, 0.9], ke: [-1.9, 0.38, 0.3] }); dunia.add(lPelat);
  const lAnvil = K.label('anvil', { pos: [-2.6, 1.3, 0.35], ke: [-2.26, 0.38, 0.5], warna: K.warna.kuning, tinggi: 0.3 }); dunia.add(lAnvil);
  const lDalam = K.label('legs bend inward', { pos: [-2.6, 1.3, 0.05], warna: K.warna.mint, tinggi: 0.28 }); dunia.add(lDalam);
  const lPutar = K.label('turn 180°', { pos: [-1.9, 1.15, 0.2], warna: K.warna.kuning, tinggi: 0.26 }); dunia.add(lPutar);
  const lLuar = K.label('legs bend outward', { pos: [-2.6, 1.3, 0.05], warna: K.warna.koral, tinggi: 0.28 }); dunia.add(lLuar);
  const lCabut = K.label('easy to remove', { pos: [-2.6, 1.95, 0.05], warna: K.warna.mint, tinggi: 0.28 }); dunia.add(lCabut);

  const DIAM = -0.2;                                  // sudut lengan terbuka
  const sudutUntuk = y => -(y + 0.03 - 0.8) / 4.38;  // sudut lengan supaya hidungnya menekan mahkota staples di tinggi y

  return (t) => {
    const t1 = s(1).mulai, t2 = s(2).mulai, t3 = s(3).mulai, t4 = s(4).mulai, t5 = s(5).mulai, t6 = s(6).mulai;
    const d1 = s(1).akhir - t1, d2 = s(2).akhir - t2, d4 = s(4).akhir - t4;

    // --- staples 1: turun (seg 1), melipat ke dalam (seg 2) ---
    const yA = K.kunci(t, [[t1 + d1 * 0.3, 1.62], [t1 + d1 * 0.8, Y_TEMBUS], [t2 + d2 * 0.3, Y_TEMBUS], [t2 + d2 * 0.6, Y_AKHIR]]);
    const pA = K.kunci(t, [[t2 + d2 * 0.3, 0], [t2 + d2 * 0.6, 1]]);
    paket1.staples.position.y = yA; paket1.staples.lipat(pA, 1);
    paket1.staples.visible = t >= t1 + d1 * 0.25;
    // kertas 1 masuk di hook-akhir, keluar di awal seg 3
    paket1.position.z = K.kunci(t, [[t1 - 0.5, 4.2], [t1 + 0.4, 0], [t3 + 0.1, 0], [t3 + 0.9, 4.6]]);
    paket1.visible = t >= t1 - 0.5 && t < t3 + 0.9;

    // --- staples 2: turun dan melipat ke luar (seg 4), dicabut (seg 5) ---
    const yB = K.kunci(t, [[t4 + d4 * 0.1, 1.62], [t4 + d4 * 0.45, Y_TEMBUS], [t4 + d4 * 0.75, Y_AKHIR], [t5 + 1.6, Y_AKHIR], [t5 + 3.0, 1.35]]);
    const pB = K.kunci(t, [[t4 + d4 * 0.45, 0], [t4 + d4 * 0.75, 1], [t5 + 1.6, 1], [t5 + 2.5, 0.5]]);
    paket2.staples.position.y = yB; paket2.staples.lipat(pB, -1);
    paket2.staples.visible = t >= t4 + d4 * 0.08 && t < t6 + 0.2;
    paket2.position.z = K.kunci(t, [[t4 - 0.9, 4.6], [t4 - 0.1, 0], [t6 + 0.2, 0], [t6 + 1.0, 4.6]]);
    paket2.visible = t >= t4 - 0.9 && t < t6 + 1.0;

    // --- lengan: mengikuti staples saat menekan, selain itu terbuka ---
    let sudut = DIAM + Math.sin(t * 2.2) * 0.02 * (t < t1 - 0.5 ? 1 : 0);
    if (t >= t1 && t < t3) sudut = Math.max(DIAM, sudutUntuk(yA)) + 0;
    if (t >= t1 && t < t3) sudut = K.kunci(t, [[t1, DIAM], [t1 + d1 * 0.3, DIAM], [t1 + d1 * 0.8, sudutUntuk(Y_TEMBUS)], [t2 + d2 * 0.3, sudutUntuk(Y_TEMBUS)], [t2 + d2 * 0.6, sudutUntuk(Y_AKHIR)], [t3 - 0.7, sudutUntuk(Y_AKHIR)], [t3 - 0.1, -0.3]]);
    else if (t >= t3 && t < t4) sudut = -0.3;
    else if (t >= t4 && t < t6) sudut = K.kunci(t, [[t4, -0.3], [t4 + d4 * 0.1, DIAM], [t4 + d4 * 0.45, sudutUntuk(Y_TEMBUS)], [t4 + d4 * 0.75, sudutUntuk(Y_AKHIR)], [t5 + 0.3, sudutUntuk(Y_AKHIR)], [t5 + 1.2, -0.3]]);
    else if (t >= t6) sudut = K.kunci(t, [[t6, -0.3], [t6 + 1.2, -0.1]]);
    lengan.rotation.z = sudut;

    // --- pelat berputar 180° di seg 3 ---
    const d3 = t4 - t3;
    const putar = K.kunci(t, [[t3 + d3 * 0.3, 0], [t3 + d3 * 0.75, 1]]);
    pelat.rotation.y = putar * Math.PI;
    pelat.position.y = 0.33 + Math.sin(putar * Math.PI) * 0.12;
    busur.visible = t >= t3 + 0.5 && t < t4 - 0.4;
    busur.rotation.z = -t * 1.5;

    // sorotan
    if (t < t1) K.denyut(badanPelat, t, K.warna.kuning, 0.9); else badanPelat.material.emissiveIntensity = 0;
    if ((t >= t1 + d1 * 0.5 && t < t3)) K.denyut(alurA[0], t, K.warna.mint, 1.6); else bAlurA.emissiveIntensity = 0;
    if ((t >= t3 + d3 * 0.7 && t < t5)) K.denyut(alurB[0], t, K.warna.koral, 1.6); else bAlurB.emissiveIntensity = 0;

    // panah
    panahTekan.atur([XS, 2.35, 0], [XS, 1.75, 0], 0);
    panahCabut.atur([XS, 0.95, 0.5], [XS, 1.5, 0.5], t >= t5 + 1.4 && t < t6 ? K.kunci(t, [[t5 + 1.4, 0], [t5 + 2.0, 1]]) : 0);

    // label
    K.muncul(lPelat, t, 1.5, 0.45); if (t > t1 - 0.5) K.hilang(lPelat, t, t1 - 0.5);
    K.muncul(lAnvil, t, t1 + 0.5, 0.45); if (t > t2) K.hilang(lAnvil, t, t2);
    K.muncul(lDalam, t, t2 + d2 * 0.55, 0.45); if (t > t3) K.hilang(lDalam, t, t3);
    K.muncul(lPutar, t, t3 + 0.7, 0.45); if (t > t4 - 0.4) K.hilang(lPutar, t, t4 - 0.4);
    K.muncul(lLuar, t, t4 + d4 * 0.7, 0.45); if (t > t5) K.hilang(lLuar, t, t5);
    K.muncul(lCabut, t, t5 + 1.2, 0.45); if (t > t6) K.hilang(lCabut, t, t6);

    // kamera
    const dekat = { pos: [-6.0, 1.0, 1.7], lihat: [XS, 0.7, 0.05] };
    K.kamera(t, [
      { t: 0, pos: [-12, 6.2, 8.4], lihat: [0, 0.7, 0] },
      { t: 1.7, pos: [-11.5, 5.8, 8.0], lihat: [0, 0.7, 0] },
      { t: t1 - 0.6, pos: [-5.6, 2.6, 2.6], lihat: [-1.9, 0.6, 0] },
      { t: t1 + 0.9, pos: [-6.4, 1.5, 2.6], lihat: [XS, 1.0, 0.05] },
      { t: t1 + d1 * 0.8, ...dekat },
      { t: t3 - 0.3, pos: [-5.8, 0.95, 1.4], lihat: dekat.lihat },
      { t: t3 + 0.9, pos: [-4.7, 2.5, 1.7], lihat: [-1.9, 0.45, 0] },
      { t: t4 - 0.5, pos: [-4.5, 2.4, 1.5], lihat: [-1.9, 0.45, 0] },
      { t: t4 + d4 * 0.4, ...dekat },
      { t: t5 + 0.5, pos: [-5.8, 0.95, 1.4], lihat: dekat.lihat },
      { t: t5 + 1.8, pos: [-6.6, 1.3, 1.9], lihat: [XS, 1.0, 0.05] },
      { t: t6, pos: [-7.2, 1.8, 2.8], lihat: [-1.8, 0.9, 0] },
      { t: t6 + 1.5, pos: [-12, 6.2, 8.4], lihat: [0, 0.7, 0] },
    ]);
  };
}

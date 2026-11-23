// Simulasi 3D: ketel listrik mati sendiri saat air mendidih (pipa uap + strip bimetal).
// Segmen: 0 hook, 1 uap sedikit lalu banyak, 2 pipa membawa uap ke saklar, 3 strip bimetal melengkung (tampilan detail),
// 4 arus putus & pemanas padam (tampilan detail), 5 tahun 1955 + tetap bekerja di gunung, 6 penutup.
export default function (T, K, dunia, waktu) {
  const S = waktu.segmen, s = i => S[Math.min(i, S.length - 1)];
  const LANTAI = -1.97; K.lantai(LANTAI);
  const gelap = K.bahan('#2a323d', { kasar: 0.45 });

  // ---- gunung (segmen 5), di belakang kiri ketel ----
  const gunung = new T.Group(); gunung.position.set(-2.0, LANTAI, -4.5); dunia.add(gunung);
  const batu = K.silinder(0, 1.2, 3.6, K.bahan('#4f5967', { kasar: 0.95 }), { seg: 6 }); batu.position.y = 1.8;
  const salju = K.silinder(0, 0.4, 1.2, K.bahan('#dfe8f2', { kasar: 0.8 }), { seg: 6 }); salju.position.y = 3.01;
  gunung.add(batu, salju); gunung.visible = false;

  // ---- ketel ----
  const ketel = new T.Group(); dunia.add(ketel);
  const badan = K.lathe([[1.0, -1.4], [1.12, -0.8], [1.08, 0.2], [0.92, 1.0], [0.8, 1.4]], K.bahan('#cfe6ff', { kaca: true, opacity: 0.22 }));
  badan.castShadow = false; K.tepi(badan, '#ffffff', { opacity: 0.5 }); ketel.add(badan);
  const air = K.lathe([[0.001, -1.34], [0.96, -1.34], [1.07, -0.8], [1.03, 0.2], [0.95, 0.7], [0.001, 0.7]], K.bahan('#4aa3ff', { opacity: 0.38, kasar: 0.1 }));
  air.castShadow = false; air.material.depthWrite = false; ketel.add(air);
  const tutup = K.silinder(0.78, 0.84, 0.14, gelap); tutup.position.y = 1.47; ketel.add(tutup);
  const kenop = K.bola(0.14, gelap); kenop.position.y = 1.62; ketel.add(kenop);
  const cerat = K.silinder(0.13, 0.3, 0.55, K.bahan('#dfe6ee', { logam: 0.6, kasar: 0.3 })); cerat.position.set(-0.98, 1.2, 0); cerat.rotation.z = 0.95; ketel.add(cerat);
  const gagang = K.tabung([[0.8, 1.3, 0], [1.55, 1.35, 0], [1.92, 0.7, 0], [1.88, -0.4, 0], [1.1, -1.05, 0]], 0.13, gelap); ketel.add(gagang);
  const elemen = K.silinder(0.93, 0.93, 0.07, K.bahan('#6b4a44', { pijar: 1.2, warnaPijar: '#ff5a2a', logam: 0.4 })); elemen.position.y = -1.39; ketel.add(elemen);
  const dasar = K.silinder(1.14, 1.2, 0.5, K.bahan('#4b5665', { kaca: true, opacity: 0.3 })); dasar.position.y = -1.68; dasar.castShadow = false;
  K.tepi(dasar, '#aab6c6', { opacity: 0.6 }); ketel.add(dasar);
  const alas = K.silinder(1.2, 1.2, 0.05, gelap); alas.position.y = -1.945; ketel.add(alas);
  const lampu = K.bola(0.08, K.bahan('#5a4636', { pijar: 1.6, warnaPijar: '#ff8a2a' })); lampu.position.set(-0.55, -1.68, 1.08); ketel.add(lampu);
  const kabel = K.tabung([[1.15, -1.82, 0], [2.0, -1.88, 0.25], [3.4, -1.9, 1.0]], 0.05, gelap); ketel.add(kabel);
  // pipa uap: dari atas permukaan air turun ke saklar di dasar
  const pipa = K.tabung([[0.72, 1.25, 0], [0.72, -1.3, 0], [0.8, -1.5, 0], [0.9, -1.6, 0]], 0.07, K.bahan('#f4f7fb', { opacity: 0.55, kasar: 0.2 }), { seg: 60 });
  pipa.castShadow = false; ketel.add(pipa);

  // ---- saklar kecil di dasar ketel: strip bimetal (rantai ruas) ----
  const X0 = 0.95, Y0 = -1.7, N = 7, L = 0.13;
  const tembaga = K.bahan('#d98a45', { logam: 0.7, kasar: 0.3 }), besi = K.bahan('#b9c2ce', { logam: 0.8, kasar: 0.3 });
  const emas = K.bahan('#ffe27a', { logam: 0.9, kasar: 0.2 }), kw = K.bahan('#ffc21a', { logam: 0.6 });
  const jepit = K.kotak(0.12, 0.16, 0.34, gelap, { r: 0.02 }); jepit.position.set(X0 + 0.05, Y0, 0); ketel.add(jepit);
  const ruas = []; let induk = new T.Group(); induk.position.set(X0, Y0, 0); ketel.add(induk);
  for (let i = 0; i < N; i++) {
    const g = new T.Group(); if (i) g.position.x = -L; induk.add(g);
    const atas = K.kotak(L * 1.04, 0.022, 0.26, besi); atas.position.set(-L / 2, 0.011, 0);
    const bawah = K.kotak(L * 1.04, 0.022, 0.26, tembaga); bawah.position.set(-L / 2, -0.011, 0);
    g.add(atas, bawah); ruas.push(g); induk = g;
  }
  const XK = X0 - N * L + 0.03;
  const kontakDiam = K.silinder(0.04, 0.05, 0.12, emas); kontakDiam.position.set(XK, Y0 - 0.1, 0); ketel.add(kontakDiam);
  ketel.add(K.tabung([[XK, Y0 - 0.16, 0], [XK - 0.25, Y0 - 0.18, 0], [XK - 0.45, -1.55, 0], [XK - 0.5, -1.42, 0]], 0.018, kw));

  // ---- partikel ketel ----
  const gelembung = K.aliran([[0, -1.3, 0], [0.1, -0.3, 0], [-0.05, 0.66, 0]], { jumlah: 60, warna: '#eaf6ff', ukuran: 0.045, kecepatan: 0.55, sebar: 1.1, pijar: 0.3, seed: 7 });
  const uap = K.aliran([[0, 0.8, 0], [-0.4, 1.1, 0], [-1.0, 1.3, 0], [-1.45, 1.9, 0], [-1.5, 2.7, 0], [-1.3, 3.4, 0]], { jumlah: 70, warna: '#ffffff', ukuran: 0.07, kecepatan: 0.3, sebar: 0.3, pijar: 0.5, seed: 11 });
  const uapPipa = K.aliran([[0.2, 0.85, 0], [0.6, 1.3, 0], [0.72, 1.2, 0], [0.72, -1.3, 0], [0.9, -1.62, 0]], { jumlah: 45, warna: '#ffffff', ukuran: 0.045, kecepatan: 0.4, sebar: 0.05, pijar: 0.9, seed: 5 });
  const arus = K.aliran([[3.4, -1.9, 1.0], [2.0, -1.88, 0.25], [1.15, -1.8, 0], [X0, Y0, 0], [XK, Y0, 0], [XK, Y0 - 0.16, 0], [XK - 0.45, -1.55, 0], [XK - 0.5, -1.42, 0]], { jumlah: 40, warna: K.warna.kuning, ukuran: 0.04, kecepatan: 0.5, sebar: 0.02, pijar: 1.4, seed: 9 });
  ketel.add(gelembung, uap, uapPipa, arus);

  // ---- tampilan detail saklar (segmen 3-4): model besar, ketel disembunyikan ----
  const detail = new T.Group(); dunia.add(detail); detail.visible = false;
  const papan = K.kotak(3.7, 3.7, 0.1, K.bahan('#39424f', { kasar: 0.7 }), { r: 0.15 }); papan.position.set(0.1, 0.1, -0.7); detail.add(papan);
  const DX = 1.2, DY = 0.45, DN = 8, DL = 0.3, TB = 0.07;
  const jepitB = K.kotak(0.42, 0.6, 0.9, gelap, { r: 0.05 }); jepitB.position.set(DX + 0.2, DY, 0); detail.add(jepitB);
  const ruasB = []; let indB = new T.Group(); indB.position.set(DX, DY, 0); detail.add(indB);
  for (let i = 0; i < DN; i++) {
    const g = new T.Group(); if (i) g.position.x = -DL; indB.add(g);
    const atas = K.kotak(DL * 1.05, TB, 0.7, besi); atas.position.set(-DL / 2, TB / 2, 0);
    const bawah = K.kotak(DL * 1.05, TB, 0.7, tembaga); bawah.position.set(-DL / 2, -TB / 2, 0);
    g.add(atas, bawah); ruasB.push(g); indB = g;
  }
  const kontakB = K.bola(0.1, emas); kontakB.position.set(-DL + 0.12, -TB - 0.06, 0); indB.add(kontakB);
  const TX = DX - DN * DL + 0.12, TY = DY - TB - 0.16;
  const tiang = K.silinder(0.1, 0.1, 0.7, emas); detail.add(tiang);
  const pemanas = K.kapsul(0.13, 1.9, K.bahan('#6b4a44', { pijar: 1.2, warnaPijar: '#ff5a2a', logam: 0.4 })); pemanas.rotation.z = Math.PI / 2; pemanas.position.set(0.1, -1.15, 0); detail.add(pemanas);
  detail.add(K.tabung([[TX, TY - 0.3, 0], [TX, -0.9, 0], [TX + 0.1, -1.12, 0], [TX + 0.3, -1.15, 0]], 0.035, kw));
  detail.add(K.tabung([[DX + 0.4, DY, 0], [1.75, DY - 0.2, 0], [1.75, -1.0, 0], [1.2, -1.15, 0]], 0.035, kw));
  const pipaB = K.silinder(0.24, 0.24, 0.8, K.bahan('#f4f7fb', { opacity: 0.45, kasar: 0.2, duaSisi: true }), { terbuka: true }); pipaB.castShadow = false;
  pipaB.position.set(0.55, 1.5, 0); detail.add(pipaB);
  const uapB = K.aliran([[0.55, 1.9, 0], [0.55, 1.1, 0], [0.45, 0.75, 0], [-0.1, 0.7, 0], [-0.9, 0.9, 0]], { jumlah: 55, warna: '#ffffff', ukuran: 0.06, kecepatan: 0.45, sebar: 0.22, pijar: 0.8, seed: 13 });
  const arusB = K.aliran([[1.2, -1.15, 0], [1.75, -1.0, 0], [1.75, DY - 0.2, 0], [DX, DY, 0], [TX, DY, 0], [TX, -0.9, 0], [TX + 0.3, -1.15, 0], [1.0, -1.15, 0]], { jumlah: 46, warna: K.warna.kuning, ukuran: 0.05, kecepatan: 0.4, sebar: 0.03, pijar: 1.5, seed: 17 });
  detail.add(uapB, arusB);
  const panahB = K.panah(K.warna.mint, { tebal: 0.05 }); detail.add(panahB);
  const a6 = 0.065 * 0.6; let batas = 0; for (let i = 1; i <= DN; i++) batas += DL * Math.sin(i * a6);

  // ---- label ----
  const L_ = (teks, o) => { const l = K.label(teks, o); dunia.add(l); return l; };
  const lKlik = L_('click!', { pos: [-0.2, -0.75, 1.6], ke: [-0.55, -1.68, 1.1], tinggi: 0.4 });
  const lSedikit = L_('little steam', { pos: [-0.5, 2.5, 0.4], warna: '#ffffff', tinggi: 0.4 });
  const lBanyak = L_('full boil', { pos: [-0.3, 2.55, 0.4], warna: K.warna.koral, tinggi: 0.44 });
  const lPipa = L_('steam pipe', { pos: [-0.1, 0.4, 1.5], ke: [0.72, 0.0, 0.08], tinggi: 0.38 });
  const lSaklar = L_('hidden switch', { pos: [0.1, -1.0, 1.5], ke: [0.5, -1.68, 0.15], warna: K.warna.mint, tinggi: 0.38 });
  const lUap = L_('hot steam', { pos: [-0.75, 1.55, 0.5], ke: [0.4, 1.3, 0.2], warna: '#ffffff', tinggi: 0.32 });
  const lDua = L_('two metals', { pos: [0.3, -0.35, 0.6], ke: [0.3, DY - TB, 0.36], tinggi: 0.36 });
  const lLengkung = L_('it bends', { pos: [-0.55, 1.6, 0.5], warna: K.warna.mint, tinggi: 0.38 });
  const lPutus = L_('current off', { pos: [-0.35, -0.5, 0.6], ke: [TX, TY + 0.12, 0.1], warna: K.warna.koral, tinggi: 0.36 });
  const lTahun = L_('1955', { pos: [0.2, 2.55, 0.5], tinggi: 0.6 });
  const lGunung = L_('works up high', { pos: [-0.7, 2.6, -1.0], warna: K.warna.mint, tinggi: 0.42 });

  return (t) => {
    const t1 = s(1).mulai, t2 = s(2).mulai, t3 = s(3).mulai, t4 = s(4).mulai, t5 = s(5).mulai, t6 = s(6).mulai;
    const d1 = t2 - t1, d3 = t4 - t3, d4 = t5 - t4, d5 = t6 - t5;
    const mode = t >= t3 + 0.5 && t < t5;                     // tampilan detail
    detail.visible = mode; ketel.visible = !mode;
    const tPutus = t4 + 0.3 * d4;                              // saat kontak lepas
    // lengkung strip (0..1); kontak mengikuti sampai 0.6 lalu lepas
    const tekuk = K.kunci(t, [[0, 0], [0.9, 0], [1.4, 1], [t1 - 0.6, 1], [t1 - 0.1, 0], [t3 + 0.5 * d3, 0], [t3 + 0.95 * d3, 0.6],
      [tPutus - 0.5, 0.6], [tPutus + 0.3, 1], [t5 - 0.1, 1], [t5 + 0.4, 0], [t6 + 0.2, 0], [t6 + 0.7, 1]]);
    ruas.forEach((g, i) => { g.rotation.z = i ? -0.075 * tekuk : -0.02 * tekuk; });
    const a = 0.065 * tekuk; let naik = 0;
    for (let i = 0; i < DN; i++) { ruasB[i].rotation.z = -a; naik += DL * Math.sin((i + 1) * a); }
    tiang.position.set(TX, TY - 0.35 + Math.min(naik, batas) * 0.92, 0);
    // nyala pemanas
    const nyala = t < t1 ? K.kunci(t, [[1.2, 1], [1.5, 0], [t1 - 0.4, 0], [t1, 1]])
      : K.kunci(t, [[tPutus, 1], [tPutus + 0.35, 0], [t5 - 0.1, 0], [t5 + 0.4, 1], [t6 + 0.3, 1], [t6 + 0.7, 0]]);
    elemen.material.emissiveIntensity = 0.02 + 1.4 * nyala; pemanas.material.emissiveIntensity = 0.02 + 1.6 * nyala;
    lampu.material.emissiveIntensity = 0.02 + 1.8 * nyala;
    arus.perbarui(t, !mode ? nyala : 0); arusB.perbarui(t, mode ? nyala : 0);
    // didih
    const didih = t < t1 ? K.kunci(t, [[0, 1], [1.4, 1], [2.6, 0.15]])
      : K.kunci(t, [[t1, 0.2], [t1 + 0.5 * d1, 0.22], [t1 + 0.68 * d1, 1], [t6 + 0.5, 1], [t6 + 1.6, 0.15]]);
    gelembung.perbarui(t, mode ? 0 : didih);
    uap.perbarui(t, mode ? 0 : (didih < 0.3 ? didih * 0.5 : didih));
    uapPipa.perbarui(t, !mode && t >= t2 - 0.3 ? K.kunci(t, [[t2 - 0.3, 0], [t2 + 0.4, 1], [t6 + 0.5, 1], [t6 + 1.2, 0]]) : 0);
    uapB.perbarui(t, mode ? K.kunci(t, [[tPutus + 0.6, 1], [t5 - 0.3, 0.25]]) : 0);
    if (t >= t2 && t < t3) K.denyut(pipa, t, K.warna.kuning, 0.7); else pipa.material.emissiveIntensity = 0;
    const pl = mode && t >= t3 + 0.6 * d3 && t < tPutus + 1.2 ? K.kunci(t, [[t3 + 0.6 * d3, 0], [t3 + 0.8 * d3, 1]]) : 0;
    panahB.atur([TX - 0.35, DY + 0.1, 0.3], [TX - 0.35, DY + 0.95, 0.3], pl);
    // gunung
    const tg = t5 + 0.42 * d5;
    const gn = K.kunci(t, [[tg, 0], [tg + 0.8, 1], [t6 - 0.1, 1], [t6 + 0.6, 0]]);
    gunung.visible = gn > 0.01; gunung.scale.setScalar(Math.max(0.001, gn));

    // label
    K.muncul(lKlik, t, 1.3, 0.4); if (t > t1 - 0.5) K.hilang(lKlik, t, t1 - 0.5);
    K.muncul(lSedikit, t, t1 + 0.25 * d1, 0.4); if (t > t1 + 0.62 * d1) K.hilang(lSedikit, t, t1 + 0.62 * d1);
    K.muncul(lBanyak, t, t1 + 0.72 * d1, 0.4); if (t > t2) K.hilang(lBanyak, t, t2);
    K.muncul(lPipa, t, t2 + 0.7, 0.4); if (t > t3 - 0.1) K.hilang(lPipa, t, t3 - 0.1, 0.3);
    K.muncul(lSaklar, t, t2 + 2.2, 0.4); if (t > t3 - 0.1) K.hilang(lSaklar, t, t3 - 0.1, 0.3);
    K.muncul(lUap, t, t3 + 0.7, 0.4); if (t > t3 + 0.5 * d3) K.hilang(lUap, t, t3 + 0.5 * d3);
    K.muncul(lDua, t, t3 + 0.25 * d3, 0.4); if (t > t3 + 0.6 * d3) K.hilang(lDua, t, t3 + 0.6 * d3);
    K.muncul(lLengkung, t, t3 + 0.75 * d3, 0.4); if (t > tPutus) K.hilang(lLengkung, t, tPutus);
    K.muncul(lPutus, t, tPutus + 0.4, 0.4); if (t > t5 - 0.3) K.hilang(lPutus, t, t5 - 0.3, 0.2);
    K.muncul(lTahun, t, t5 + 0.22 * d5, 0.45); if (t > tg) K.hilang(lTahun, t, tg);
    K.muncul(lGunung, t, tg + 0.7, 0.45); if (t > t6) K.hilang(lGunung, t, t6);

    K.kamera(t, [
      { t: 0, pos: [2.2, 1.6, 11.0], lihat: [0.1, 0.35, 0] },
      { t: t1 - 0.3, pos: [-1.2, 1.2, 10.4], lihat: [0.1, 0.35, 0] },
      { t: t1 + 1.0, pos: [-2.4, 2.2, 10.6], lihat: [-0.2, 0.8, 0] },
      { t: t2 - 0.2, pos: [-2.0, 2.4, 10.8], lihat: [-0.2, 0.8, 0] },
      { t: t2 + 1.0, pos: [1.6, 0.6, 10.6], lihat: [0.3, 0.1, 0] },
      { t: t3 - 0.2, pos: [1.8, 0.2, 10.0], lihat: [0.3, 0.0, 0] },
      { t: t3 + 0.48, pos: [1.0, -1.0, 4.2], lihat: [0.5, -1.5, 0] },
      { t: t3 + 0.5, pos: [0.9, 0.3, 11.2], lihat: [0.1, -0.15, 0] },
      { t: t4, pos: [0.3, 0.2, 10.6], lihat: [0.1, -0.15, 0] },
      { t: t5 - 0.02, pos: [-0.5, 0.1, 10.8], lihat: [0.1, -0.15, 0] },
      { t: t5, pos: [1.4, 1.2, 10.8], lihat: [0.1, 0.4, 0] },
      { t: tg, pos: [1.0, 1.0, 11.4], lihat: [-0.2, 0.5, 0] },
      { t: tg + 1.0, pos: [0.8, 1.0, 12.8], lihat: [-0.1, 0.6, 0] },
      { t: t6, pos: [0.8, 1.2, 12.6], lihat: [-0.1, 0.5, 0] },
      { t: t6 + 1.5, pos: [2.2, 1.6, 11.0], lihat: [0.1, 0.35, 0] },
    ]);
  };
}

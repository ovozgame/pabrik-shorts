// Simulasi 3D: 21 gigi pada tutup botol (crown cap).
// Segmen: 0 hook (hitung gigi), 1 Painter 1892: 24 gigi vs 21 sekarang, 2 mesin menekuk gigi di bawah bibir botol,
// 3 penampang: liner yang menyegel (gelembung CO2 tertahan), 4 tarik-ulur cengkeraman vs logam, 5 standar 26 mm (beberapa botol), 6 penutup.
export default function (T, K, dunia, waktu) {
  const S = waktu.segmen, s = i => S[Math.min(i, S.length - 1)];
  K.lantai(-2.3);
  const R = 0.4, PANJANG = 0.22;          // jari-jari tutup & panjang gigi (diperbesar dari ukuran nyata)

  // ---- tutup mahkota: piringan + n gigi yang bisa mekar/menekuk ----
  function buatTutup(n, warna) {
    const g = new T.Group(); dunia.add(g);
    const atas = K.silinder(R, R, 0.06, K.bahan(warna, { logam: 0.55, kasar: 0.3 }), { seg: 64 }); g.add(atas);
    const rim = K.torus(R - 0.01, 0.03, K.bahan(warna, { logam: 0.55, kasar: 0.3 })); rim.rotation.x = Math.PI / 2; rim.position.y = -0.02; g.add(rim);
    const liner = K.silinder(0.32, 0.32, 0.03, K.bahan('#e9e4d6', { kasar: 0.8 }), { seg: 48 }); liner.position.y = -0.045; g.add(liner);
    const lebar = 2 * Math.PI * R / n * 0.86;
    const gigi = [], engsel = [];
    for (let i = 0; i < n; i++) {
      const th = i / n * Math.PI * 2;
      const lengan = new T.Group(); lengan.rotation.y = -th; g.add(lengan);
      const e = new T.Group(); e.position.set(R, -0.02, 0); lengan.add(e); engsel.push(e);
      const m = K.kotak(0.03, PANJANG, lebar, K.bahan(warna, { logam: 0.55, kasar: 0.3 }), { r: 0.012 });
      m.position.y = -PANJANG / 2; e.add(m); gigi.push(m);
    }
    g.userData = { atas, rim, liner, gigi, engsel };
    g.tekuk = a => engsel.forEach(e => { e.rotation.z = a; });
    g.mesh = [atas, rim, liner, ...gigi];
    return g;
  }

  // ---- botol kaca coklat + isi ----
  const profil = [[0.0001, -2.3], [0.78, -2.3], [0.86, -2.18], [0.86, -0.2], [0.8, 0.3], [0.5, 0.85], [0.31, 1.15], [0.29, 1.35], [0.29, 1.43],
    [0.37, 1.46], [0.37, 1.56], [0.33, 1.6], [0.24, 1.6], [0.22, 1.55], [0.22, 1.3]];
  const kaca = K.bahan('#5a2e0c', { kaca: true, opacity: 0.78 });
  const botol = K.lathe(profil, kaca, { seg: 72 }); dunia.add(botol); K.tepi(botol, '#ffd9a8', { opacity: 0.35 });
  const isi = K.lathe([[0.0001, -2.24], [0.8, -2.24], [0.8, -0.2], [0.74, 0.3], [0.45, 0.82], [0.0001, 0.82]], K.bahan('#a85c10', { opacity: 0.9, kasar: 0.2, duaSisi: true }));
  dunia.add(isi);
  const botolSamping = [-1.75, 1.75].map(x => { const b = new T.Group(); const bb = botol.clone(); const ii = isi.clone(); b.add(bb, ii); b.position.set(x, 0, -1.2); dunia.add(b); return b; });

  const tutup = buatTutup(21, '#c8262e');
  const tutupLama = buatTutup(24, '#9aa3ad');
  const tutupSamping = [buatTutup(21, '#1f6fd1'), buatTutup(21, '#1f9d6a')];

  // ---- kepala mesin penutup ----
  const kepala = new T.Group(); dunia.add(kepala);
  const badanKepala = K.silinder(0.56, 0.56, 0.7, K.bahan('#5b6573', { logam: 0.8, kasar: 0.3 })); badanKepala.position.y = 0.45; kepala.add(badanKepala);
  const corong = K.silinder(0.56, 0.47, 0.12, K.bahan('#3b434e', { logam: 0.8, kasar: 0.35 }), { terbuka: true }); corong.position.y = 0.04; kepala.add(corong);
  const batang = K.silinder(0.12, 0.12, 1.4, K.bahan('#8b95a3', { logam: 0.85, kasar: 0.25 })); batang.position.y = 1.5; kepala.add(batang);

  // ---- penampang (seg 3): satu bidang potong untuk botol, isi, tutup ----
  const bidang = K.potong(botol, [0, 0, -1], 100);
  [isi, ...tutup.mesh].forEach(m => { m.material.clippingPlanes = [bidang]; m.material.clipShadows = true; });

  // ---- penanda ----
  const panahTekuk = [0, 1, 2, 3].map(() => { const p = K.panah(K.warna.mint, { tebal: 0.035 }); dunia.add(p); return p; });
  const arahTekuk = [0, 1, 2, 3].map(i => { const a = i / 4 * Math.PI * 2 + Math.PI / 4; return [Math.cos(a), Math.sin(a)]; });
  const gelembung = K.aliran([[0, 0.7, -0.05], [0.05, 1.1, -0.05], [-0.03, 1.5, -0.05]], { jumlah: 22, warna: '#f4f8ff', ukuran: 0.025, kecepatan: 0.45, sebar: 0.22, seed: 7 });
  dunia.add(gelembung);
  const panahGas = [-0.12, 0.12].map(() => { const p = K.panah(K.warna.biru, { tebal: 0.03 }); dunia.add(p); return p; });
  const ukurA = K.panah(K.warna.kuning, { tebal: 0.025 }), ukurB = K.panah(K.warna.kuning, { tebal: 0.025 }); dunia.add(ukurA, ukurB);

  const l21 = K.label('21 teeth', { pos: [-0.85, 2.15, 0.3], ke: [-0.38, 1.55, 0.1] }); dunia.add(l21);
  const l1892 = K.label('1892: 24 teeth', { pos: [0.55, 2.85, 0], warna: '#ffffff' }); dunia.add(l1892);
  const lKini = K.label('today: 21', { pos: [-0.55, 1.45, 0.2], warna: K.warna.kuning }); dunia.add(lKini);
  const lBibir = K.label('locks under lip', { pos: [-0.95, 1.05, 0.5], ke: [-0.37, 1.44, 0.1], warna: K.warna.mint }); dunia.add(lBibir);
  const lLiner = K.label('liner seals', { pos: [0.85, 2.05, 0.2], ke: [0.15, 1.6, 0], warna: K.warna.biru }); dunia.add(lLiner);
  const lGrip = K.label('grip', { pos: [-0.95, 1.8, 0.3], ke: [-0.4, 1.5, 0.1], warna: K.warna.mint }); dunia.add(lGrip);
  const lBend = K.label('metal bends', { pos: [0.75, 2.05, 0.4], ke: [0.3, 1.62, 0.25], warna: K.warna.koral }); dunia.add(lBend);
  const l26 = K.label('26 mm', { pos: [0, 2.45, 0.3], warna: K.warna.kuning, tinggi: 0.4 }); dunia.add(l26);

  return (t) => {
    const t1 = s(1).mulai, t2 = s(2).mulai, t3 = s(3).mulai, t4 = s(4).mulai, t5 = s(5).mulai, t6 = s(6).mulai;
    const Y0 = 1.64;
    // ---- tutup utama ----
    let x = 0, y = Y0, rx = 0, tekuk = -0.12;
    if (t >= t1 - 0.3 && t < t2) {                       // diangkat untuk dibandingkan
      const p = K.kunci(t, [[t1 - 0.3, 0], [t1 + 0.6, 1]]);
      x = -0.55 * p; y = Y0 + 0.5 * p; rx = 0.55 * p; tekuk = -0.12 + 0.2 * p;
    } else if (t >= t2 && t < t3) {                       // turun mekar, lalu ditekuk mesin
      y = K.kunci(t, [[t2, 2.15], [t2 + 1.0, Y0]]);
      tekuk = K.kunci(t, [[t2, 0.38], [t2 + 1.7, 0.38], [t2 + 2.7, -0.12]]);
    }
    tutup.position.set(x, y, 0); tutup.rotation.x = rx; tutup.tekuk(tekuk);
    tutup.rotation.y = t >= t6 ? (t - t6) * 0.5 : 0;
    // remasan kecil pada segmen 4 (cengkeraman vs logam)
    if (t >= t4 && t < t5) tutup.tekuk(-0.12 - 0.07 * (0.5 + 0.5 * Math.sin((t - t4) * 3.5)));

    // gigi dihitung satu per satu saat hook; menyala koral di segmen 4
    tutup.userData.gigi.forEach((m, i) => {
      const mt = m.material;
      if (t < t1) { const nyala = t > 0.7 + i * 0.09 ? 1 : 0; mt.emissive.set(K.warna.kuning); mt.emissiveIntensity = nyala * (t > t1 - 0.6 ? 0.3 : 0.6); }
      else if (t >= t4 && t < t5) K.denyut(m, t + i * 0.05, K.warna.koral, 0.7);
      else mt.emissiveIntensity = 0;
    });

    // ---- tutup lama 24 gigi ----
    tutupLama.visible = t >= t1 && t < t2 + 0.2;
    if (tutupLama.visible) { K.muncul(tutupLama, t, t1 + 0.2, 0.5); if (t > t2 - 0.3) K.hilang(tutupLama, t, t2 - 0.3); }
    tutupLama.position.set(0.55, Y0 + 0.5, 0); tutupLama.rotation.x = 0.55; tutupLama.rotation.y = (t - t1) * 0.25; tutupLama.tekuk(0.08);

    // ---- kepala mesin ----
    kepala.visible = t >= t2 + 0.6 && t < t3;
    kepala.position.y = K.kunci(t, [[t2 + 0.6, 3.6], [t2 + 1.6, Y0 + 0.02], [t2 + 2.9, Y0 + 0.02], [t3 - 0.1, 3.6]]);
    const pt = t >= t2 + 1.7 && t < t2 + 3.0 ? K.kunci(t, [[t2 + 1.7, 0], [t2 + 2.3, 1]]) : 0;
    panahTekuk.forEach((p, i) => { const [cx, cz] = arahTekuk[i];
      p.atur([cx * 0.85, 1.48, cz * 0.85], [cx * 0.47, 1.48, cz * 0.47], pt); });

    // ---- penampang + gas ----
    bidang.constant = t >= t3 + 0.3 && t < t4 ? 0 : 100;
    const gas = t >= t3 + 0.8 && t < t4 ? 1 : 0;
    gelembung.perbarui(t, gas);
    panahGas.forEach((p, i) => p.atur([[-0.12, 0.12][i], 1.05, 0], [[-0.12, 0.12][i], 1.52, 0], gas ? K.kunci(t, [[t3 + 1.0, 0], [t3 + 1.6, 1]]) : 0));
    if (t >= t3 + 0.6 && t < t4) K.denyut(tutup.userData.liner, t, K.warna.biru, 0.9); else tutup.userData.liner.material.emissiveIntensity = 0;

    // ---- botol & tutup samping (standar) ----
    botolSamping.forEach((b, i) => {
      b.visible = t >= t5 + 0.3; if (b.visible) K.muncul(b, t, t5 + 0.3 + i * 0.25, 0.5, 'naik');
      const c = tutupSamping[i]; c.visible = b.visible; c.position.set(b.position.x, Y0 * b.scale.y, -1.2); c.scale.setScalar(Math.max(0.001, b.scale.y)); c.tekuk(-0.12);
    });
    const u = t >= t5 + 1.2 && t < t6 ? K.kunci(t, [[t5 + 1.2, 0], [t5 + 1.8, 1]]) : 0;
    ukurA.atur([0, 1.95, 0.25], [-R - 0.03, 1.95, 0.25], u); ukurB.atur([0, 1.95, 0.25], [R + 0.03, 1.95, 0.25], u);

    // ---- label ----
    K.muncul(l21, t, 1.0, 0.45); if (t > t1 - 0.3) K.hilang(l21, t, t1 - 0.3);
    K.muncul(l1892, t, t1 + 0.6, 0.45); if (t > t2 - 0.3) K.hilang(l1892, t, t2 - 0.3);
    K.muncul(lKini, t, t1 + 1.2, 0.45); if (t > t2 - 0.3) K.hilang(lKini, t, t2 - 0.3);
    K.muncul(lBibir, t, t2 + 2.4, 0.45); if (t > t3) K.hilang(lBibir, t, t3);
    K.muncul(lLiner, t, t3 + 0.9, 0.45); if (t > t4) K.hilang(lLiner, t, t4);
    K.muncul(lGrip, t, t4 + 0.5, 0.45); if (t > t5) K.hilang(lGrip, t, t5);
    K.muncul(lBend, t, t4 + 1.3, 0.45); if (t > t5) K.hilang(lBend, t, t5);
    K.muncul(l26, t, t5 + 1.6, 0.5); if (t > t6) K.hilang(l26, t, t6);

    // ---- kamera ----
    K.kamera(t, [
      { t: 0, pos: [0, 4.4, 5.4], lihat: [0, 1.35, 0] },
      { t: t1 - 0.5, pos: [0.6, 3.9, 4.8], lihat: [0, 1.4, 0] },
      { t: t1 + 0.6, pos: [0, 3.0, 8.2], lihat: [0, 1.9, 0] },
      { t: t2 - 0.2, pos: [0, 3.0, 8.0], lihat: [0, 1.9, 0] },
      { t: t2 + 0.8, pos: [0.9, 2.6, 6.8], lihat: [0, 1.85, 0] },
      { t: t3 - 0.2, pos: [0.8, 2.3, 6.0], lihat: [0, 1.6, 0] },
      { t: t3 + 0.8, pos: [0.2, 1.7, 5.6], lihat: [0, 1.25, 0] },
      { t: t4 - 0.2, pos: [0.2, 1.7, 5.4], lihat: [0, 1.25, 0] },
      { t: t4 + 0.8, pos: [-1.6, 3.1, 4.8], lihat: [0, 1.5, 0] },
      { t: t5 - 0.2, pos: [-1.5, 3.0, 4.7], lihat: [0, 1.5, 0] },
      { t: t5 + 1.0, pos: [0, 2.4, 15.5], lihat: [0, 0.7, -0.4] },
      { t: t6, pos: [0, 2.5, 15.5], lihat: [0, 0.7, -0.4] },
      { t: t6 + 2, pos: [2.6, 3.2, 17], lihat: [0, 0.6, -0.4] },
    ]);
  };
}

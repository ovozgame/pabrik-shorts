// Simulasi 3D: dasar kaleng minuman yang cekung (kubah).
// Segmen: 0 hook (kaleng dibalik, lekukan terlihat), 1 tekanan CO2 dari dalam (penampang + panah), 2 dasar datar menggembung & goyang,
// 3 kubah seperti lengkung (beban disalurkan ke tepi), 4 lebih sedikit logam + dinding tipis dikakukan tekanan,
// 5 leher menyempit -> tutup lebih kecil, 6 penutup.
export default function (T, K, dunia, waktu) {
  const S = waktu.segmen, s = i => S[Math.min(i, S.length - 1)];
  K.lantai(-1.52);
  const alu = K.bahan('#cdd3db', { logam: 0.85, kasar: 0.28, duaSisi: true });
  const cetakTex = K.kanvas(1024, 512, (c, w, h) => {
    c.fillStyle = '#d8323c'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(0, h * 0.55);
    for (let x = 0; x <= w; x += 8) c.lineTo(x, h * 0.5 + Math.sin(x / w * Math.PI * 4) * 40);
    for (let x = w; x >= 0; x -= 8) c.lineTo(x, h * 0.62 + Math.sin(x / w * Math.PI * 4) * 40);
    c.fill(); c.fillStyle = '#ffd23c'; c.fillRect(0, h * 0.12, w, 18); c.fillRect(0, h * 0.86, w, 18);
  });
  const cetakMat = new T.MeshStandardMaterial({ map: cetakTex, roughness: 0.35, metalness: 0.35, side: T.DoubleSide });

  // ---- kaleng utama (kubah di dasar, leher di atas) ----
  const profil = [[0.0001, -1.12], [0.25, -1.17], [0.45, -1.28], [0.57, -1.42], [0.62, -1.5], [0.68, -1.49], [0.76, -1.4], [0.8, -1.27],
    [0.8, 1.12], [0.77, 1.27], [0.69, 1.41], [0.68, 1.46], [0.7, 1.5], [0.66, 1.52], [0.62, 1.45], [0.6, 1.43], [0.0001, 1.43]];
  const kaleng = new T.Group(); dunia.add(kaleng);
  const badan = K.lathe(profil, alu, { seg: 96 }); kaleng.add(badan);
  const cetak = new T.Mesh(new T.CylinderGeometry(0.806, 0.806, 2.3, 96, 1, true), cetakMat); cetak.position.y = -0.1; kaleng.add(cetak);
  const tarik = K.kotak(0.34, 0.03, 0.2, K.bahan('#bfc6cf', { logam: 0.9, kasar: 0.25 }), { r: 0.01 }); tarik.position.set(0.12, 1.455, 0.18); kaleng.add(tarik);
  // sorotan kubah & leher (lapisan tipis menyala di atas permukaan)
  const kubah = K.lathe(profil.slice(0, 6).map(([x, y]) => [x, y + 0.012]), K.bahan(K.warna.koral, { pijar: 0.0, duaSisi: true, opacity: 0.85 })); kaleng.add(kubah);
  const leher = K.lathe([[0.81, 1.1], [0.78, 1.27], [0.7, 1.41], [0.69, 1.46]], K.bahan(K.warna.kuning, { duaSisi: true, opacity: 0.8 })); kaleng.add(leher);
  // penampang (separuh depan dibuang saat potongan aktif)
  const bidang = [badan, cetak, kubah, leher, tarik].map(m => K.potong(m, [0, 0, -1], 100));

  // ---- kaleng berdasar datar (pembanding) ----
  const datar = new T.Group(); dunia.add(datar);
  const dinding = K.lathe([[0.8, -1.42], [0.8, 1.12], [0.77, 1.27], [0.69, 1.41], [0.68, 1.46], [0.7, 1.5], [0.66, 1.52], [0.62, 1.45], [0.0001, 1.43]], alu); datar.add(dinding);
  const cetak2 = new T.Mesh(new T.CylinderGeometry(0.806, 0.806, 2.3, 96, 1, true), cetakMat); cetak2.position.y = -0.1; datar.add(cetak2);
  const gembung = K.lathe([[0.0001, -0.38], [0.35, -0.32], [0.62, -0.17], [0.8, 0]], K.bahan('#e4a0a0', { logam: 0.6, kasar: 0.3, duaSisi: true }));
  gembung.position.y = -1.42; datar.add(gembung);

  // ---- tutup "lebar" bayangan (kalau tanpa leher) ----
  const hantu = new T.Mesh(new T.CylinderGeometry(0.8, 0.8, 0.4, 72, 1, true), K.bahan('#ffffff', { opacity: 0.35, duaSisi: true }));
  hantu.position.y = 1.3; dunia.add(hantu); K.tepi(hantu, '#ffffff', { opacity: 0.6 });

  // ---- tekanan: gelembung CO2 + panah ke luar ----
  const gelembung = [-0.45, -0.1, 0.3].map((x, i) => K.aliran([[x, -1.0, -0.15], [x + 0.08, 0, -0.2], [x - 0.05, 1.3, -0.15]],
    { jumlah: 18, warna: '#e8f4ff', ukuran: 0.035, kecepatan: 0.35, sebar: 0.18, seed: 5 + i }));
  gelembung.forEach(g => dunia.add(g));
  const arahTekan = [[[0.35, 0.6, 0], [1.25, 0.6, 0]], [[0.35, -0.5, 0], [1.25, -0.5, 0]], [[-0.35, 0.6, 0], [-1.25, 0.6, 0]], [[-0.35, -0.5, 0], [-1.25, -0.5, 0]],
    [[0, 0.75, 0], [0, 1.95, 0]], [[0, -0.3, 0], [0, -1.08, 0]]];
  const panahTekan = arahTekan.map(() => { const p = K.panah(K.warna.biru, { tebal: 0.05 }); dunia.add(p); return p; });
  const panahGembung = K.panah(K.warna.koral, { tebal: 0.06 }); dunia.add(panahGembung);
  // kubah menyalurkan beban ke tepi
  const jalurLengkung = [[[0.06, -1.08, 0.05], [0.6, -1.42, 0.05]], [[-0.06, -1.08, 0.05], [-0.6, -1.42, 0.05]]];
  const panahLengkung = jalurLengkung.map(() => { const p = K.panah(K.warna.mint, { tebal: 0.045 }); dunia.add(p); return p; });

  const lLekuk = K.label('the dent', { pos: [-1.1, 0.9, 0.6], ke: [0, -0.1, 0.4] }); dunia.add(lLekuk);
  const lCO2 = K.label('CO2 pushes', { pos: [0, 2.15, 0.3], warna: K.warna.biru }); dunia.add(lCO2);
  const lDatar = K.label('flat bottom', { pos: [-1.0, 0.9, 0.4], warna: '#ffffff' }); dunia.add(lDatar);
  const lBulge = K.label('bulges out', { pos: [1.0, -0.6, 0.4], ke: [0.2, -1.6, 0.2], warna: K.warna.koral }); dunia.add(lBulge);
  const lArch = K.label('dome = arch', { pos: [0, -0.35, 0.3], warna: K.warna.mint }); dunia.add(lArch);
  const lLogam = K.label('less metal', { pos: [-1.05, -1.0, 0.4], ke: [-0.35, -1.2, 0.05], warna: K.warna.kuning }); dunia.add(lLogam);
  const lKaku = K.label('stiff walls', { pos: [0, 0.05, 0.3], warna: K.warna.biru }); dunia.add(lKaku);
  const lLeher = K.label('narrow neck', { pos: [-1.0, 0.6, 0.6], ke: [-0.72, 1.33, 0.2], warna: K.warna.kuning }); dunia.add(lLeher);
  const lTutup = K.label('smaller lid', { pos: [0.9, 2.05, 0.4], ke: [0.2, 1.45, 0.1], warna: K.warna.mint }); dunia.add(lTutup);

  return (t) => {
    const t1 = s(1).mulai, t2 = s(2).mulai, t3 = s(3).mulai, t4 = s(4).mulai, t5 = s(5).mulai, t6 = s(6).mulai;
    // kaleng utama: hook dibalik memperlihatkan dasar, segmen 2 disembunyikan (diganti kaleng datar)
    kaleng.rotation.x = K.kunci(t, [[0.3, 0], [1.6, -1.95], [t1 - 0.6, -1.95], [t1 + 0.2, 0]]);
    kaleng.rotation.y = t < t1 ? t * 0.6 : (t > t6 ? (t - t6) * 0.8 : 0);
    kaleng.position.y = K.kunci(t, [[0.3, 0], [1.6, 0.35], [t1 - 0.6, 0.35], [t1 + 0.2, 0]]);
    kaleng.visible = !(t >= t2 + 0.2 && t < t3 - 0.1);
    datar.visible = t >= t2 && t < t3; if (datar.visible) K.muncul(datar, t, t2, 0.5);
    // potongan aktif segmen 1, 3, 4
    const cut = (t >= t1 + 0.3 && t < t2) || (t >= t3 && t < t5) ? 0 : 100;
    bidang.forEach(b => { b.constant = cut; });
    // kaleng datar menggembung lalu goyang
    const b = K.kunci(t, [[t2 + 0.8, 0.03], [t2 + 2.2, 1]]);
    gembung.scale.y = b; datar.position.y = 0.38 * b - 0.02;
    datar.rotation.z = t > t2 + 2.2 ? Math.sin((t - t2) * 4.5) * 0.12 : 0;
    panahGembung.atur([0, -0.4, 0.9], [0, -1.3, 0.9], t >= t2 + 0.5 && t < t3 ? K.kunci(t, [[t2 + 0.5, 0], [t2 + 1.2, 1]]) : 0);
    // tekanan dari dalam
    const tekan = t >= t1 + 0.5 && t < t2 ? K.kunci(t, [[t1 + 0.5, 0], [t1 + 1.3, 1]]) : (t >= t4 && t < t5 ? K.kunci(t, [[t4 + 0.6, 0], [t4 + 1.3, 1]]) : 0);
    gelembung.forEach(g => g.perbarui(t, (t >= t1 + 0.4 && t < t2) || (t >= t4 && t < t5) ? 1 : 0));
    panahTekan.forEach((p, i) => {
      const dinding2 = i < 4; const aktif = (t < t2) || dinding2;
      p.atur(arahTekan[i][0], arahTekan[i][1], aktif ? tekan : 0);
    });
    // kubah sebagai lengkung
    const lk = t >= t3 + 0.6 && t < t4 ? K.kunci(t, [[t3 + 0.6, 0], [t3 + 1.4, 1]]) : 0;
    panahLengkung.forEach((p, i) => p.atur(jalurLengkung[i][0], jalurLengkung[i][1], lk));
    kubah.visible = (t < t1) || (t >= t3 && t < t5);
    if (kubah.visible) K.denyut(kubah, t, K.warna.koral, 1.0);
    leher.visible = t >= t5 && t < t6 + 0.3; if (leher.visible) K.denyut(leher, t, K.warna.kuning, 1.0);
    // bayangan tutup lebar menyusut ke ukuran leher
    hantu.visible = t >= t5 + 0.3 && t < t6;
    const sh = K.kunci(t, [[t5 + 1.2, 1], [t5 + 2.4, 0.86]]); hantu.scale.set(sh, 1, sh);
    hantu.material.opacity = K.kunci(t, [[t5 + 0.3, 0], [t5 + 0.7, 0.35], [t6 - 0.8, 0.35], [t6, 0]]);
    if (t >= t5 && t < t6) K.denyut(tarik, t, K.warna.mint, 0.6); else tarik.material.emissiveIntensity = 0;

    // label
    const tampil = (l, a, z) => { K.muncul(l, t, a, 0.45); if (t > z) K.hilang(l, t, z); };
    tampil(lLekuk, 1.7, t1 - 0.4);
    tampil(lCO2, t1 + 1.2, t2);
    tampil(lDatar, t2 + 0.4, t3); tampil(lBulge, t2 + 1.6, t3);
    tampil(lArch, t3 + 1.2, t4);
    tampil(lLogam, t4 + 0.4, t5); tampil(lKaku, t4 + 1.6, t5);
    tampil(lLeher, t5 + 0.4, t6); tampil(lTutup, t5 + 2.4, t6);

    // kamera
    K.kamera(t, [
      { t: 0, pos: [0, 2.2, 9.2], lihat: [0, 0, 0] },
      { t: 1.6, pos: [0, 1.4, 7.0], lihat: [0, 0.2, 0] },
      { t: t1 - 0.5, pos: [0.4, 1.2, 6.4], lihat: [0, 0.2, 0] },
      { t: t1 + 0.6, pos: [0, 0.8, 8.8], lihat: [0, -0.2, 0] },
      { t: t2 - 0.2, pos: [0.4, 0.9, 9.0], lihat: [0, -0.2, 0] },
      { t: t2 + 0.5, pos: [2.8, 0.6, 11.0], lihat: [0, -0.5, 0] },
      { t: t3 - 0.2, pos: [2.6, 0.4, 11.0], lihat: [0, -0.6, 0] },
      { t: t3 + 0.7, pos: [0, -0.3, 5.2], lihat: [0, -1.45, 0] },
      { t: t4 - 0.2, pos: [0.2, -0.3, 5.0], lihat: [0, -1.45, 0] },
      { t: t4 + 0.7, pos: [0.6, 0.4, 8.4], lihat: [0, -0.5, 0] },
      { t: t5 - 0.2, pos: [0.8, 0.5, 8.4], lihat: [0, -0.5, 0] },
      { t: t5 + 0.8, pos: [1.6, 3.3, 6.0], lihat: [0, 0.8, 0] },
      { t: t6 - 0.2, pos: [1.4, 3.3, 5.8], lihat: [0, 0.8, 0] },
      { t: t6 + 1.5, pos: [0, 2.2, 9.6], lihat: [0, 0, 0] },
    ]);
  };
}

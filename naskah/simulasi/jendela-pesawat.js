// Simulasi 3D: lubang kecil di jendela pesawat.
// Segmen: 0 hook, 1 kaca berlapis, 2 lubang menyamakan tekanan, 3 kaca luar menahan beban, 4 embun keluar, 5 penutup.
export default function (T, K, dunia, waktu) {
  const S = waktu.segmen, s = i => S[Math.min(i, S.length - 1)];
  K.lantai(-4.4);

  // ---- langit di luar jendela ----
  const langitTex = K.kanvas(512, 768, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2f6fc0'); g.addColorStop(0.6, '#79b4ec'); g.addColorStop(1, '#d7ecff');
    c.fillStyle = g; c.fillRect(0, 0, w, h); c.filter = 'blur(10px)'; c.fillStyle = 'rgba(255,255,255,0.85)';
    [[120, 520, 120, 40], [330, 580, 160, 48], [250, 650, 220, 55], [420, 470, 90, 30], [80, 640, 140, 40]].forEach(([x, y, rx, ry]) => {
      c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); });
  });
  const langit = new T.Mesh(new T.PlaneGeometry(9, 13.5), new T.MeshBasicMaterial({ map: langitTex, toneMapped: false }));
  langit.position.set(0, 0.3, -5.5); dunia.add(langit);

  // ---- dinding kabin dengan lubang jendela ----
  const lubangJendela = () => K.persegiBulat(2.3, 3.3, 1.1, 0, 0.3, true);
  const panel = K.ekstrusi(K.persegiBulat(6.4, 8.4, 0.5), 0.35, K.bahan('#e8edf3', { kasar: 0.65 }), { lubang: [lubangJendela()] });
  panel.position.z = 1.0;
  const bezel = K.ekstrusi(K.persegiBulat(2.9, 3.9, 1.35, 0, 0.3), 0.22, K.bahan('#cdd6e1', { kasar: 0.35 }), { lubang: [lubangJendela()] });
  bezel.position.z = 1.3;
  const dinding = new T.Group(); dinding.add(panel, bezel); dunia.add(dinding);

  // ---- tiga lapis kaca ----
  const bentukKaca = () => K.persegiBulat(2.22, 3.22, 1.07, 0, 0.3);
  const kacaLuar = K.ekstrusi(bentukKaca(), 0.16, K.bahan('#8fc9ff', { kaca: true, opacity: 0.38 }));
  const kacaTengah = K.ekstrusi(bentukKaca(), 0.1, K.bahan('#bde2ff', { kaca: true, opacity: 0.32 }), { lubang: [K.lingkaran(0.07, 0, -1.05)] });
  const kacaDalam = K.ekstrusi(bentukKaca(), 0.05, K.bahan('#eaf6ff', { kaca: true, opacity: 0.2 }));
  K.tepi(kacaLuar, '#cfe8ff'); K.tepi(kacaTengah, '#ffffff'); K.tepi(kacaDalam, '#ffffff', { opacity: 0.6 });
  [kacaLuar, kacaTengah, kacaDalam].forEach(k => { k.castShadow = false; dunia.add(k); });
  // cincin kuning yang menandai lubang kecil
  const cincin = K.torus(0.16, 0.025, K.bahan(K.warna.kuning, { pijar: 0.9 }));
  kacaTengah.add(cincin); cincin.position.set(0, -1.05, 0.08);
  // lapisan beku (frost) di kaca luar untuk segmen embun
  const frostTex = K.kanvas(256, 384, (c, w, h) => {
    const r = K.acak(5); c.fillStyle = 'rgba(255,255,255,0.0)'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.35})`; c.beginPath(); c.arc(r() * w, r() * h, 1 + r() * 4, 0, 7); c.fill(); }
  });
  const frost = new T.Mesh(new T.ShapeGeometry(bentukKaca(), 32), new T.MeshBasicMaterial({ map: frostTex, transparent: true, opacity: 0, depthWrite: false }));
  frost.position.z = 0.09; kacaLuar.add(frost);
  // UV ShapeGeometry memakai koordinat bentuk: skala ke 0..1
  const uv = frost.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + 1.11) / 2.22, (uv.getY(i) + 1.31) / 3.22);

  // ---- label penunjuk ----
  const labelLubang = K.label('tiny hole', { pos: [-0.3, 0.55, 1.7], ke: [0, -1.05, -0.15] }); dunia.add(labelLubang);
  const labelLuar = K.label('outer pane', { tinggi: 0.42, warna: K.warna.biru, pos: [-0.6, 2.75, -2.1] }); dunia.add(labelLuar);
  const labelTengah = K.label('middle pane', { tinggi: 0.42, warna: K.warna.kuning, pos: [-0.4, 2.3, -0.4] }); dunia.add(labelTengah);
  const labelDalam = K.label('inner pane', { tinggi: 0.42, warna: '#ffffff', pos: [-0.2, 1.85, 1.3] }); dunia.add(labelDalam);
  const labelTekanan = K.label('pressure evens out', { tinggi: 0.42, warna: K.warna.mint, pos: [-0.55, 1.0, -0.4] }); dunia.add(labelTekanan);
  const labelBeban = K.label('takes the load', { tinggi: 0.42, warna: K.warna.kuning, pos: [-0.3, 2.2, -2.1] }); dunia.add(labelBeban);
  const labelCadangan = K.label('backup', { tinggi: 0.42, warna: K.warna.mint, pos: [-0.3, 1.95, -0.4] }); dunia.add(labelCadangan);
  const labelEmbun = K.label('moisture escapes', { tinggi: 0.42, warna: '#ffffff', pos: [-0.9, 0.9, -0.3] }); dunia.add(labelEmbun);

  // ---- aliran udara lewat lubang (segmen 2) ----
  const udara = K.aliran([[0.9, -0.2, 0.7], [0.3, -0.9, 0.35], [0, -1.05, -0.4], [0.1, -0.9, -0.85], [0.5, 0.2, -1.05], [0.3, 1.2, -1.0]],
    { jumlah: 70, warna: K.warna.biru, ukuran: 0.05, kecepatan: 0.35, sebar: 0.12 });
  dunia.add(udara);
  // panah tekanan: di kaca tengah (menyusut = seimbang) dan di kaca luar (beban)
  const panahTengah = [0.7, -0.2, -0.9].map(() => [K.panah(K.warna.koral, { tebal: 0.05 }), K.panah(K.warna.koral, { tebal: 0.05 })]);
  panahTengah.flat().forEach(p => dunia.add(p));
  const panahLuar = [[-0.6, 0.9], [0.6, 0.9], [-0.6, -0.4], [0.6, -0.4], [0, 0.25]].map(xy => { const p = K.panah(K.warna.kuning, { tebal: 0.08 }); dunia.add(p); return [xy, p]; });
  // embun: titik putih keluar lewat lubang (segmen 4)
  const embun = K.aliran([[-0.4, 0.8, -0.95], [-0.2, -0.2, -0.75], [0, -1.05, -0.4], [0.2, -1.35, 0.3], [0.6, -1.9, 1.1]],
    { jumlah: 45, warna: '#ffffff', ukuran: 0.06, kecepatan: 0.22, sebar: 0.25, pijar: 0.4 });
  dunia.add(embun);

  // posisi kaca: rakit (bersatu) vs terurai
  const rakit = { luar: -0.45, tengah: -0.15, dalam: 0.6 }, urai = { luar: -2.1, tengah: -0.4, dalam: 1.3 };

  return (t) => {
    const t1 = s(1).mulai, t2 = s(2).mulai, t3 = s(3).mulai, t4 = s(4).mulai, t5 = s(5).mulai;
    // kaca terurai selama segmen 1-4, kembali rapat di penutup
    const u = K.kunci(t, [[t1 - 0.2, 0], [t1 + 1.2, 1], [t5 - 0.6, 1], [t5 + 0.6, 0]]);
    kacaLuar.position.z = rakit.luar + (urai.luar - rakit.luar) * u;
    kacaTengah.position.z = rakit.tengah + (urai.tengah - rakit.tengah) * u;
    kacaDalam.position.z = rakit.dalam + (urai.dalam - rakit.dalam) * u;
    // dinding kabin turun keluar layar saat kaca terurai
    dinding.position.y = -10 * K.ease.inOut(K.clamp(u * 1.3));
    langit.visible = u < 0.98;

    // kamera
    K.kamera(t, [
      { t: 0, pos: [0, 0.6, 11.5], lihat: [0, 0.1, 0] },
      { t: t1 - 0.6, pos: [0.2, -0.25, 7.6], lihat: [0, -0.5, 0] },
      { t: t1 + 1.4, pos: [6.2, 2.4, 11.6], lihat: [0, 0.0, -0.4] },
      { t: t2 - 0.2, pos: [6.6, 2.0, 11.0], lihat: [0, 0.0, -0.4] },
      { t: t2 + 1.0, pos: [3.6, 0.0, 8.4], lihat: [0, -0.4, -0.4] },
      { t: t3 - 0.2, pos: [3.4, 0.2, 8.2], lihat: [0, -0.3, -0.4] },
      { t: t3 + 1.0, pos: [9.0, 1.4, 7.4], lihat: [0, 0.2, -0.8] },
      { t: t4 - 0.2, pos: [9.2, 1.2, 7.0], lihat: [0, 0.2, -0.8] },
      { t: t4 + 1.0, pos: [3.4, 0.0, 9.0], lihat: [0, -0.4, -0.6] },
      { t: t5, pos: [2.0, 0.4, 10.2], lihat: [0, -0.1, -0.4] },
      { t: t5 + 1.5, pos: [0, 0.6, 11.5], lihat: [0, 0.1, 0] },
    ]);

    // hook: tandai lubang
    K.muncul(labelLubang, t, 1.6, 0.5); if (t > t1 + 0.3) K.hilang(labelLubang, t, t1 + 0.3);
    K.denyut(cincin, t, K.warna.kuning, 1.2);
    // segmen 1: nama tiap lapis
    [[labelLuar, 0.6], [labelTengah, 1.1], [labelDalam, 1.6]].forEach(([l, d]) => {
      K.muncul(l, t, t1 + d, 0.45); if (t > t2) K.hilang(l, t, t2);
    });
    // segmen 2: udara mengalir, tekanan di kaca tengah menyamakan diri (panah menyusut)
    udara.perbarui(t, K.kunci(t, [[t2, 0], [t2 + 0.5, 1], [t3 + 0.2, 1], [t3 + 0.7, 0]]));
    const seimbang = K.kunci(t, [[t2 + 0.8, 1], [t3 - 0.6, 0.15]]);
    const tampilPanahTengah = t >= t2 + 0.2 && t < t3 + 0.3;
    panahTengah.forEach(([a, b], i) => {
      const y = [0.9, 0.2, -0.5][i], z = kacaTengah.position.z;
      a.atur([0, y, z + 0.9], [0, y, z + 0.12], tampilPanahTengah ? seimbang : 0);
      b.atur([0, y, z - 0.9], [0, y, z - 0.12], tampilPanahTengah ? seimbang : 0);
    });
    K.muncul(labelTekanan, t, t2 + 1.0, 0.45); if (t > t3) K.hilang(labelTekanan, t, t3);
    // segmen 3: kaca luar menahan beban, kaca tengah cadangan
    const beban = K.kunci(t, [[t3 + 0.2, 0], [t3 + 1.2, 1], [t4 - 0.3, 1], [t4 + 0.2, 0]]);
    panahLuar.forEach(([[x, y], p]) => p.atur([x, y, kacaLuar.position.z + 1.3], [x, y, kacaLuar.position.z + 0.15], beban));
    if (beban > 0.01) { K.denyut(kacaLuar, t, K.warna.kuning, 0.5 * beban); K.denyut(kacaTengah, t, K.warna.mint, 0.35 * beban); }
    else { kacaLuar.material.emissiveIntensity = 0; kacaTengah.material.emissiveIntensity = 0; }
    K.muncul(labelBeban, t, t3 + 0.8, 0.45); if (t > t4) K.hilang(labelBeban, t, t4);
    K.muncul(labelCadangan, t, t3 + 1.6, 0.45); if (t > t4) K.hilang(labelCadangan, t, t4);
    // segmen 4: embun keluar lewat lubang, lapisan beku memudar
    embun.perbarui(t, K.kunci(t, [[t4, 0], [t4 + 0.4, 1], [t5 - 0.2, 1], [t5 + 0.3, 0]]));
    frost.material.opacity = K.kunci(t, [[t4 - 0.4, 0], [t4, 0.95], [t4 + 1.0, 0.95], [t5 - 0.3, 0.05]]);
    K.muncul(labelEmbun, t, t4 + 1.0, 0.45); if (t > t5) K.hilang(labelEmbun, t, t5);
  };
}

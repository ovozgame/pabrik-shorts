// Simulasi 3D: lubang kecil di bawah gembok (lubang pembuangan air).
// Segmen: 0 hook (balik gembok, lihat lubang), 1 hujan masuk lewat lubang kunci, 2 badan tembus pandang: air turun & keluar lewat lubang,
// 3 air terjebak -> karat, 4 pelumas lewat lubang, 5 lubang tersumbat kotoran -> air menggenang, 6 penutup.
export default function (T, K, dunia, waktu) {
  const S = waktu.segmen, s = i => S[Math.min(i, S.length - 1)];
  K.lantai(-3.4);
  const kuningan = K.bahan('#caa24c', { logam: 0.8, kasar: 0.3, opacity: 1 });
  const baja = K.bahan('#cfd5dd', { logam: 0.9, kasar: 0.22 });
  const gelap = K.bahan('#15181d', { kasar: 0.6 });

  const gembok = new T.Group(); dunia.add(gembok);
  // badan (y -0.6 .. 1.6)
  const badan = K.kotak(2.4, 2.2, 1.0, kuningan, { r: 0.22 }); badan.position.set(0, 0.5, 0); gembok.add(badan);
  // garis laminasi tipis di depan supaya terbaca sebagai gembok
  const garis = [];
  // (tanpa garis laminasi: bilah menonjol di sudut membulat)
  // gagang (shackle)
  const gagang = new T.Group(); gembok.add(gagang);
  const lengkung = K.torus(0.72, 0.14, baja, { busur: Math.PI }); lengkung.position.set(0, 2.15, 0); gagang.add(lengkung);
  [-0.72, 0.72].forEach(x => { const k = K.silinder(0.14, 0.14, 1.1, baja); k.position.set(x, 1.6, 0); gagang.add(k); });
  // lubang kunci di depan
  const silinderKunci = K.silinder(0.34, 0.34, 0.06, K.bahan('#b38d3c', { logam: 0.85, kasar: 0.25 })); silinderKunci.rotation.x = Math.PI / 2; silinderKunci.position.set(0, 0.25, 0.51); gembok.add(silinderKunci);
  const celah = K.kotak(0.09, 0.4, 0.04, gelap, { r: 0.02 }); celah.position.set(0, 0.22, 0.55); gembok.add(celah);
  // lubang pembuangan di bawah
  const lubang = K.silinder(0.08, 0.08, 0.03, gelap); lubang.position.set(0.65, -0.61, 0); gembok.add(lubang);

  // bagian dalam (terlihat saat badan tembus pandang)
  const dalam = new T.Group(); gembok.add(dalam);
  const plug = K.silinder(0.3, 0.3, 0.9, K.bahan('#b8964a', { logam: 0.8, kasar: 0.3 })); plug.rotation.x = Math.PI / 2; plug.position.set(0, 0.25, 0); dalam.add(plug);
  const pinWarna = new T.Color('#d9dde3'), karatWarna = new T.Color('#8a4a22');
  const pin = [0.3, 0.1, -0.1, -0.3].map((z, i) => { const p = K.silinder(0.07, 0.07, 0.45 + (i % 2) * 0.12, K.bahan('#d9dde3', { logam: 0.8, kasar: 0.3 })); p.position.set(0, 0.85, z); dalam.add(p); return p; });
  const pegas = [0.3, 0.1, -0.1, -0.3].map(z => { const p = K.silinder(0.05, 0.05, 0.25, K.bahan('#9aa3ad', { logam: 0.8 })); p.position.set(0, 1.25, z); dalam.add(p); return p; });
  const genangan = K.kotak(2.1, 1, 0.8, K.bahan('#3d8fe0', { opacity: 0.75, kasar: 0.1 }), { r: 0.02 }); dunia.add(genangan);
  const kotoran = K.bola(0.13, K.bahan("#5a4128", { kasar: 0.95 })); kotoran.scale.set(1.2, 0.6, 1.2); kotoran.position.set(0.65, -0.66, 0); gembok.add(kotoran);

  // partikel
  const hujan = [-1.6, -0.9, -0.3, 0.4, 1.0, 1.7].map((x, i) => { const a = K.aliran([[x, 5.2, 0.9 - (i % 3) * 0.6], [x, 1.0, 0.9 - (i % 3) * 0.6], [x, -3.35, 0.9 - (i % 3) * 0.6]], { jumlah: 14, warna: '#7fc4ff', ukuran: 0.045, kecepatan: 0.55, sebar: 0.08, seed: 10 + i }); dunia.add(a); return a; });
  const masuk = K.aliran([[0, 2.6, 1.6], [0, 1.2, 1.2], [0, 0.4, 0.7], [0, 0.22, 0.3]], { jumlah: 22, warna: '#4fa8ff', ukuran: 0.06, kecepatan: 0.45, sebar: 0.06, seed: 31 }); dunia.add(masuk);
  const turun = K.aliran([[0, 0.2, 0.2], [0.3, -0.1, 0.1], [0.6, -0.45, 0], [0.65, -0.7, 0], [0.65, -3.35, 0]], { jumlah: 30, warna: '#4fa8ff', ukuran: 0.065, kecepatan: 0.38, sebar: 0.05, seed: 41 }); dunia.add(turun);
  const minyak = K.aliran([[0.65, -1.9, 0], [0.65, -0.7, 0], [0.5, -0.2, 0], [0.1, 0.4, 0], [0, 0.9, 0]], { jumlah: 20, warna: K.warna.kuning, ukuran: 0.055, kecepatan: 0.3, sebar: 0.05, seed: 52 }); dunia.add(minyak);
  const penetes = new T.Group(); dunia.add(penetes);
  const ujungTetes = K.silinder(0.03, 0.12, 0.6, K.bahan('#e8eef5', { kasar: 0.3 })); ujungTetes.position.set(0.65, -1.35, 0); penetes.add(ujungTetes);
  const botol = K.kapsul(0.28, 0.6, K.bahan(K.warna.kuning, { kasar: 0.4 })); botol.position.set(0.65, -2.0, 0); penetes.add(botol);
  const panahGravitasi = K.panah(K.warna.mint, { tebal: 0.06 }); dunia.add(panahGravitasi);

  const lHole = K.label('tiny hole', { pos: [-0.6, -1.5, 0.6], ke: [0.65, -0.62, 0] }); dunia.add(lHole);
  const lMasuk = K.label('water gets in', { pos: [-0.9, 2.9, 0.8], warna: K.warna.biru, warnaTeks: '#ffffff' }); dunia.add(lMasuk);
  const lDrain = K.label('drain', { pos: [-0.5, -1.6, 0.6], ke: [0.65, -0.62, 0], warna: K.warna.mint }); dunia.add(lDrain);
  const lKarat = K.label('rust', { pos: [-0.9, 1.9, 0.6], ke: [0, 1.0, 0], warna: K.warna.koral }); dunia.add(lKarat);
  const lMinyak = K.label('lubricant', { pos: [-0.8, -1.5, 0.6], ke: [0.65, -1.1, 0] }); dunia.add(lMinyak);
  const lSumbat = K.label('clogged', { pos: [-0.7, -1.5, 0.6], ke: [0.65, -0.68, 0], warna: K.warna.koral }); dunia.add(lSumbat);

  const setOpacity = o => { kuningan.opacity = o; kuningan.depthWrite = o > 0.95; garis.forEach(g => { g.material.opacity = o; g.material.depthWrite = o > 0.95; }); };

  return (t) => {
    const t1 = s(1).mulai, t2 = s(2).mulai, t3 = s(3).mulai, t4 = s(4).mulai, t5 = s(5).mulai, t6 = s(6).mulai;
    // gembok sedikit berputar di hook dan penutup
    gembok.rotation.y = t < t1 ? K.kunci(t, [[0, -0.7], [t1 - 0.3, -0.35]]) : t < t6 ? -0.35 : -0.35 + (t - t6) * 0.25;

    // tembus pandang di segmen 2-5
    const op = K.kunci(t, [[t2 + 0.2, 1], [t2 + 1.0, 0.22], [t6 - 0.3, 0.22], [t6 + 0.4, 1]]);
    setOpacity(op); dalam.visible = op < 0.97;

    // hujan & air masuk (segmen 1, sedikit di 2)
    const kHujan = t >= t1 && t < t2 + 0.6 ? Math.min(1, (t - t1) * 2, (t2 + 0.6 - t) * 2) : 0;
    hujan.forEach(h => h.perbarui(t, kHujan));
    masuk.perbarui(t, t >= t1 + 0.8 && t < t3 ? Math.min(1, (t - t1 - 0.8) * 2, (t3 - t) * 2) : 0);
    // air turun lewat lubang (segmen 2)
    turun.perbarui(t, t >= t2 + 0.8 && t < t3 + 0.2 ? Math.min(1, (t - t2 - 0.8) * 2, (t3 + 0.2 - t) * 3) : 0);
    panahGravitasi.atur([1.45, 0.4, 0.3], [1.45, -0.8, 0.3], t >= t2 + 1.2 && t < t3 ? K.kunci(t, [[t2 + 1.2, 0], [t2 + 1.8, 1]]) : 0);

    // genangan: karat (segmen 3) dan tersumbat (segmen 5)
    let tinggi = 0;
    if (t >= t3 && t < t4) tinggi = K.kunci(t, [[t3 + 0.2, 0.01], [t3 + 1.6, 0.45], [t4 - 0.3, 0.45], [t4, 0.01]]);
    else if (t >= t5 && t < t6) tinggi = K.kunci(t, [[t5 + 1.0, 0.01], [t5 + 3.0, 0.75], [t6 - 0.2, 0.75], [t6 + 0.1, 0.01]]);
    genangan.visible = tinggi > 0.015;
    genangan.scale.y = Math.max(0.01, tinggi); genangan.position.set(0, -0.5 + tinggi / 2, 0); genangan.rotation.y = gembok.rotation.y;

    // warna karat pada pin
    const karat = K.kunci(t, [[t3 + 1.2, 0], [t3 + 3.0, 1], [t4 + 1.2, 1], [t4 + 3.0, 0]]);
    pin.forEach(p => { p.material.color.copy(pinWarna).lerp(karatWarna, karat); });
    pegas.forEach(p => { p.material.color.set('#9aa3ad').lerp(karatWarna, karat * 0.8); });
    // gagang macet: hanya bergetar saat berkarat
    gagang.position.y = t >= t3 + 2.2 && t < t4 ? Math.abs(Math.sin((t - t3) * 9)) * 0.04 : 0;
    if (t >= t3 + 1.0 && t < t4) pin.forEach(p => K.denyut(p, t, K.warna.koral, 0.6)); else pin.forEach(p => { p.material.emissiveIntensity = 0; });

    // pelumas (segmen 4)
    penetes.visible = t >= t4 && t < t5; if (penetes.visible) K.muncul(penetes, t, t4, 0.5, 'naik');
    penetes.rotation.y = gembok.rotation.y;
    minyak.perbarui(t, t >= t4 + 0.7 && t < t5 ? Math.min(1, (t - t4 - 0.7) * 2, (t5 - t) * 3) : 0);

    // kotoran menyumbat (segmen 5)
    kotoran.visible = t >= t5 && t < t6 + 0.3; if (kotoran.visible) K.muncul(kotoran, t, t5 + 0.2, 0.5);
    if (t >= t1 && t < t3) K.denyut(lubang, t, K.warna.mint, 0);

    // label
    K.muncul(lHole, t, 1.6, 0.45); if (t > t1 - 0.2) K.hilang(lHole, t, t1 - 0.2);
    K.muncul(lMasuk, t, t1 + 1.0, 0.45); if (t > t2) K.hilang(lMasuk, t, t2);
    K.muncul(lDrain, t, t2 + 1.3, 0.45); if (t > t3) K.hilang(lDrain, t, t3);
    K.muncul(lKarat, t, t3 + 1.8, 0.45); if (t > t4) K.hilang(lKarat, t, t4);
    K.muncul(lMinyak, t, t4 + 0.8, 0.45); if (t > t5) K.hilang(lMinyak, t, t5);
    K.muncul(lSumbat, t, t5 + 0.8, 0.45); if (t > t6) K.hilang(lSumbat, t, t6);

    // kamera
    K.kamera(t, [
      { t: 0, pos: [1.2, 2.6, 11.5], lihat: [0, 0.6, 0] },
      { t: 1.4, pos: [2.2, -2.2, 9.0], lihat: [0.3, 0.2, 0] },
      { t: t1 - 0.3, pos: [2.0, -2.1, 8.4], lihat: [0.35, 0.1, 0] },
      { t: t1 + 0.7, pos: [0.8, 1.6, 10.8], lihat: [0, 0.8, 0] },
      { t: t2 - 0.2, pos: [0.6, 1.4, 10.2], lihat: [0, 0.8, 0] },
      { t: t2 + 0.8, pos: [1.0, 0.0, 9.2], lihat: [0.2, -0.4, 0] },
      { t: t3 - 0.2, pos: [1.0, -0.2, 9.0], lihat: [0.2, -0.4, 0] },
      { t: t3 + 0.8, pos: [-1.6, 1.6, 9.6], lihat: [0, 0.5, 0] },
      { t: t4 - 0.2, pos: [-1.6, 1.5, 9.4], lihat: [0, 0.5, 0] },
      { t: t4 + 0.8, pos: [1.8, -1.2, 8.6], lihat: [0.3, -0.6, 0] },
      { t: t5 - 0.2, pos: [1.8, -1.2, 8.4], lihat: [0.3, -0.6, 0] },
      { t: t5 + 0.8, pos: [1.4, -0.6, 7.6], lihat: [0.2, -0.2, 0] },
      { t: t6, pos: [1.4, -0.4, 7.8], lihat: [0.2, -0.2, 0] },
      { t: t6 + 1.5, pos: [1.2, 3.2, 11.0], lihat: [0, 0.6, 0] },
    ]);
  };
}

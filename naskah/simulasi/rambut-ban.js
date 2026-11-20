// Simulasi 3D: "rambut" karet di ban baru (vent spews).
// Segmen: 0 hook (ban berbulu), 1 green tire masuk cetakan panas, 2 bladder uap mendorong karet -> tapak muncul,
// 3 udara terjebak keluar lewat lubang ventilasi, 4 karet ikut masuk lubang -> rambut, 5 rambut tapak aus, rambut dinding tetap, 6 penutup.
export default function (T, K, dunia, waktu) {
  const S = waktu.segmen, s = i => S[Math.min(i, S.length - 1)];
  K.lantai(-2.75);
  const karet = K.bahan('#2a2d33', { kasar: 0.85 });
  const karetMentah = new T.Color('#4a4740'), karetJadi = new T.Color('#2a2d33');
  const baja = K.bahan('#aeb6c0', { logam: 0.85, kasar: 0.3 });
  const velg = K.bahan('#d7dde5', { logam: 0.9, kasar: 0.2 });

  // ---- ban (sumbu z) ----
  const ban = new T.Group(); dunia.add(ban);
  const roda = new T.Group(); ban.add(roda);              // bagian yang berputar
  const profil = [[1.0, -0.56], [1.55, -0.62], [1.92, -0.56], [2.06, -0.42], [2.1, 0], [2.06, 0.42], [1.92, 0.56], [1.55, 0.62], [1.0, 0.56]];
  const badanBan = K.lathe(profil, karet); badanBan.rotation.x = Math.PI / 2; roda.add(badanBan);
  // tapak (blok) muncul setelah ditekan
  const tapak = new T.Group(); roda.add(tapak);
  const N = 40;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    [-0.24, 0.24].forEach((z, j) => {
      const b = K.kotak(0.2, 0.07, 0.36, karet, { r: 0.02 });
      const aa = a + j * (Math.PI / N);
      b.position.set(Math.cos(aa) * 2.11, Math.sin(aa) * 2.11, z); b.rotation.z = aa - Math.PI / 2; tapak.add(b);
    });
  }
  // rambut: di tapak dan di dinding samping
  const bahanRambut = K.bahan('#3b3f47', { kasar: 0.75 });
  const rambutTapak = [], rambutDinding = [];
  const rnd = K.acak(7);
  for (let i = 0; i < 70; i++) {
    const a = (i / 70) * Math.PI * 2 + rnd() * 0.05, z = (rnd() - 0.5) * 0.8, h = 0.24 + rnd() * 0.1;
    const r = K.silinder(0.018, 0.026, h, bahanRambut, { seg: 6 }); r.geometry.translate(0, h / 2, 0);
    r.position.set(Math.cos(a) * 2.12, Math.sin(a) * 2.12, z); r.rotation.z = a - Math.PI / 2 + (rnd() - 0.5) * 0.4; roda.add(r); rambutTapak.push(r);
  }
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2 + rnd() * 0.08, rr = 1.45 + rnd() * 0.35, h = 0.18 + rnd() * 0.08;
    const r = K.silinder(0.018, 0.026, h, bahanRambut, { seg: 6 }); r.geometry.translate(0, h / 2, 0);
    r.position.set(Math.cos(a) * rr, Math.sin(a) * rr, 0.6); r.rotation.x = Math.PI / 2 + (rnd() - 0.5) * 0.4; roda.add(r); rambutDinding.push(r);
  }
  const semuaRambut = rambutTapak.concat(rambutDinding);
  // velg
  const velgM = K.silinder(1.02, 1.02, 0.9, velg); velgM.rotation.x = Math.PI / 2; ban.add(velgM);
  const hub = K.silinder(0.3, 0.3, 0.95, K.bahan('#7f8893', { logam: 0.9, kasar: 0.3 })); hub.rotation.x = Math.PI / 2; ban.add(hub);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const baut = K.silinder(0.06, 0.06, 0.98, K.bahan('#5a626c', { logam: 0.9 })); baut.rotation.x = Math.PI / 2; baut.position.set(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0); roda.add(baut); }

  // ---- cetakan (dua belahan cincin baja) ----
  const cetak = new T.Group(); dunia.add(cetak);
  const belahan = [1, -1].map(sisi => { const m = K.ekstrusi(K.lingkaran(2.65, 0, 0, false), 0.4, K.bahan('#9aa3ad', { logam: 0.85, kasar: 0.35, opacity: 0.4 }), { lubang: [K.lingkaran(1.08)] }); m.material.depthWrite = false; K.tepi(m, '#dfe7f0', { opacity: 0.7 }); cetak.add(m); m.userData.sisi = sisi; return m; });
  // busur atas cetakan dengan lubang ventilasi (close-up)
  const busur = new T.Group(); dunia.add(busur);
  const cincinAtas = K.torus(2.38, 0.24, baja, { busur: Math.PI * 0.42 }); cincinAtas.rotation.z = Math.PI * 0.29; cincinAtas.scale.z = 2.2; busur.add(cincinAtas);
  const lubangV = [];
  for (let i = 0; i < 7; i++) { const a = Math.PI * 0.33 + i * (Math.PI * 0.34 / 6);
    const v = K.silinder(0.05, 0.05, 0.56, K.bahan('#0d0f12', { kasar: 0.8 })); v.position.set(Math.cos(a) * 2.38, Math.sin(a) * 2.38, (i % 2 ? 0.2 : -0.2)); v.rotation.z = a - Math.PI / 2; busur.add(v); lubangV.push(v); }
  // bladder uap di dalam
  const bladder = K.torus(1.55, 0.3, K.bahan(K.warna.koral, { pijar: 0.4, opacity: 0.85 })); dunia.add(bladder);
  const panahDorong = Array.from({ length: 6 }, () => { const p = K.panah(K.warna.kuning, { tebal: 0.05 }); dunia.add(p); return p; });
  const udara = [0, 1, 2, 3, 4, 5, 6].map(i => { const a = Math.PI * 0.33 + i * (Math.PI * 0.34 / 6), z = i % 2 ? 0.2 : -0.2;
    const al = K.aliran([[Math.cos(a) * 2.12, Math.sin(a) * 2.12, z], [Math.cos(a) * 2.6, Math.sin(a) * 2.6, z], [Math.cos(a) * 3.3, Math.sin(a) * 3.3, z]], { jumlah: 8, warna: '#e8f4ff', ukuran: 0.04, kecepatan: 0.6, sebar: 0.03, seed: 60 + i }); dunia.add(al); return al; });

  const lRambut = K.label('rubber hairs', { pos: [-0.6, 3.0, 0.8], ke: [0.6, 2.2, 0.3] }); dunia.add(lRambut);
  const lGreen = K.label('green tire', { pos: [0, 3.3, 0.6], warna: K.warna.mint }); dunia.add(lGreen);
  const lPanas = K.label('hot mold', { pos: [0, -3.2, 0.6], warna: K.warna.koral }); dunia.add(lPanas);
  const lBladder = K.label('steam bladder', { pos: [0, 0.2, 1.4], warna: K.warna.koral }); dunia.add(lBladder);
  const lVent = K.label('vent holes', { pos: [-0.4, 3.35, 0.6], ke: [0.45, 2.45, 0.2] }); dunia.add(lVent);
  const lUdara = K.label('trapped air', { pos: [0.9, 3.6, 0.4], warna: K.warna.biru, warnaTeks: '#ffffff' }); dunia.add(lUdara);
  const lSpew = K.label('vent spews', { pos: [-0.3, 3.4, 0.6], ke: [0.5, 2.2, 0.2], warna: K.warna.mint }); dunia.add(lSpew);
  const lAus = K.label('wear off', { pos: [-0.9, 2.9, 0.6], ke: [0, 2.2, 0], warna: K.warna.kuning }); dunia.add(lAus);
  const lTetap = K.label('sidewall stays', { pos: [1.0, -0.9, 1.4], ke: [1.0, -1.1, 0.65], warna: K.warna.mint }); dunia.add(lTetap);

  return (t) => {
    const t1 = s(1).mulai, t2 = s(2).mulai, t3 = s(3).mulai, t4 = s(4).mulai, t5 = s(5).mulai, t6 = s(6).mulai;
    // posisi ban: di lantai (hook, segmen 5, penutup), terangkat di cetakan (segmen 1-4)
    ban.position.y = K.kunci(t, [[t1, -0.65], [t1 + 0.8, 0], [t5 - 0.3, 0], [t5 + 0.6, -0.65]]);
    // putaran
    roda.rotation.z = t < t1 ? -t * 0.25 : t < t5 ? -t1 * 0.25 : t < t6 ? -t1 * 0.25 - (t - t5) * 1.6 : -t1 * 0.25 - (t6 - t5) * 1.6 - (t - t6) * 0.25;

    // warna: karet mentah sebelum vulkanisasi
    const mentah = t >= t1 - 0.2 && t < t2 + 2.0 ? 1 - K.kunci(t, [[t2 + 0.6, 0], [t2 + 2.0, 1]]) : 0;
    karet.color.copy(karetJadi).lerp(karetMentah, mentah);
    // tapak: hilang di green tire, ditekan di segmen 2
    const pTapak = t < t1 - 0.2 ? 1 : t < t2 + 0.8 ? 0 : K.kunci(t, [[t2 + 0.8, 0], [t2 + 2.2, 1]]);
    tapak.visible = pTapak > 0.01; tapak.scale.setScalar(0.94 + 0.06 * pTapak); tapak.children.forEach(b => { b.scale.y = Math.max(0.01, pTapak); });
    // rambut: ada di hook, hilang di green tire, tumbuh di segmen 4, tapak aus di segmen 5
    const tumbuh = t < t1 - 0.2 ? 1 : t < t4 + 0.6 ? 0 : K.kunci(t, [[t4 + 0.6, 0], [t4 + 2.4, 1]]);
    const aus = t < t5 + 1.2 ? 1 : t < t6 ? 1 - K.kunci(t, [[t5 + 1.2, 0], [t5 + 3.2, 1]]) : 1;
    rambutTapak.forEach(r => { r.visible = tumbuh * aus > 0.01; r.scale.set(1, Math.max(0.01, tumbuh * aus), 1); });
    rambutDinding.forEach(r => { r.visible = tumbuh > 0.01; r.scale.set(1, Math.max(0.01, tumbuh), 1); });
    if (t >= t5 + 1.2 && t < t6) rambutDinding.forEach(r => K.denyut(r, t, K.warna.mint, 0.9)); else bahanRambut.emissiveIntensity = 0;

    // cetakan: menutup di segmen 1, belahan depan dibuka di segmen 2 (potongan), tertutup di 3-4, terbuka di 5
    const tutup = K.kunci(t, [[t1 + 0.3, 0], [t1 + 1.8, 1], [t5 - 0.6, 1], [t5 + 0.2, 0]]);
    const bukaDepan = K.kunci(t, [[t2, 0], [t2 + 0.6, 1]]);
    cetak.visible = tutup > 0.01; cetak.position.y = ban.position.y;
    belahan.forEach(m => { m.position.z = m.userData.sisi * (0.82 + (1 - tutup) * 3.2 + (m.userData.sisi > 0 ? bukaDepan * 3.0 : 0)); });
    belahan.forEach(m => { if (t >= t1 + 1.6 && t < t2 + 2.5) K.denyut(m, t, K.warna.koral, 0.35); else m.material.emissiveIntensity = 0; });
    // busur ventilasi (segmen 3-4), dipotong supaya terlihat
    const pBusur = t >= t3 && t < t5 ? Math.min(1, (t - t3) * 2.5) : 0;
    busur.visible = pBusur > 0.01 && !(t > t4 + 2.6); busur.position.y = ban.position.y + (1 - pBusur) * 1.2;
    if (t > t4 + 2.6 && t < t5) { busur.visible = true; busur.position.y = K.kunci(t, [[t4 + 2.6, 0], [t5, 1.4]]); }
    // bladder & panah dorong (segmen 2)
    const pB = t >= t2 && t < t3 ? Math.min(1, (t - t2) * 2, (t3 - t) * 3) : 0;
    bladder.visible = pB > 0.01; const kemb = K.kunci(t, [[t2 + 0.3, 0.75], [t2 + 1.6, 1]]); bladder.scale.set(kemb, kemb, 1.0); bladder.position.y = ban.position.y;
    if (bladder.visible) K.denyut(bladder, t, K.warna.koral, 0.8);
    panahDorong.forEach((p, i) => { const a = i / 6 * Math.PI * 2 + 0.3; p.atur([Math.cos(a) * 1.25, ban.position.y + Math.sin(a) * 1.25, 0.75], [Math.cos(a) * 2.0, ban.position.y + Math.sin(a) * 2.0, 0.75], pB * K.kunci(t, [[t2 + 0.4, 0], [t2 + 1.2, 1]])); });
    // udara keluar (segmen 3), sedikit di segmen 4
    udara.forEach(a => a.perbarui(t, t >= t3 + 0.7 && t < t4 + 1.0 ? Math.min(1, (t - t3 - 0.7) * 2, (t4 + 1.0 - t) * 2) : 0));
    lubangV.forEach(v => { if (t >= t3 + 0.4 && t < t4) K.denyut(v, t, K.warna.biru, 0.8); else v.material.emissiveIntensity = 0; });

    // label
    K.muncul(lRambut, t, 1.2, 0.45); if (t > t1 - 0.3) K.hilang(lRambut, t, t1 - 0.3);
    K.muncul(lGreen, t, t1 + 0.4, 0.45); if (t > t1 + 2.4) K.hilang(lGreen, t, t1 + 2.4);
    K.muncul(lPanas, t, t1 + 1.9, 0.45); if (t > t2) K.hilang(lPanas, t, t2);
    K.muncul(lBladder, t, t2 + 0.8, 0.45); if (t > t3) K.hilang(lBladder, t, t3);
    K.muncul(lVent, t, t3 + 0.5, 0.45); if (t > t3 + 2.6) K.hilang(lVent, t, t3 + 2.6);
    K.muncul(lUdara, t, t3 + 1.4, 0.45); if (t > t4) K.hilang(lUdara, t, t4);
    K.muncul(lSpew, t, t4 + 2.0, 0.45); if (t > t5) K.hilang(lSpew, t, t5);
    K.muncul(lAus, t, t5 + 1.4, 0.45); if (t > t5 + 3.4) K.hilang(lAus, t, t5 + 3.4);
    K.muncul(lTetap, t, t5 + 3.0, 0.45); if (t > t6) K.hilang(lTetap, t, t6);
    [lRambut, lAus].forEach(l => { l.position.y = 2.9 + ban.position.y; });

    // kamera
    K.kamera(t, [
      { t: 0, pos: [4.5, 2.6, 12.5], lihat: [0, -0.5, 0] },
      { t: 1.6, pos: [2.6, 3.2, 8.2], lihat: [0.3, 1.0, 0] },
      { t: t1 - 0.3, pos: [2.3, 3.1, 7.6], lihat: [0.3, 1.1, 0] },
      { t: t1 + 0.8, pos: [6.5, 3.4, 15.5], lihat: [0, 0, 0] },
      { t: t2 - 0.2, pos: [6.0, 2.8, 15.5], lihat: [0, 0, 0] },
      { t: t2 + 0.8, pos: [2.2, 1.2, 14.5], lihat: [0, 0, 0] },
      { t: t3 - 0.2, pos: [2.0, 1.0, 14.2], lihat: [0, 0, 0] },
      { t: t3 + 0.8, pos: [2.0, 3.6, 6.4], lihat: [0.5, 2.2, 0] },
      { t: t4 - 0.2, pos: [1.8, 3.5, 6.2], lihat: [0.5, 2.2, 0] },
      { t: t4 + 0.8, pos: [2.6, 3.2, 5.6], lihat: [0.4, 2.0, 0] },
      { t: t5 - 0.2, pos: [2.4, 3.1, 5.6], lihat: [0.4, 2.0, 0] },
      { t: t5 + 1.0, pos: [3.6, 2.4, 8.0], lihat: [0.2, 0.6, 0] },
      { t: t6, pos: [3.8, 1.6, 8.6], lihat: [0.4, -0.2, 0] },
      { t: t6 + 1.5, pos: [4.5, 2.6, 12.5], lihat: [0, -0.5, 0] },
    ]);
  };
}

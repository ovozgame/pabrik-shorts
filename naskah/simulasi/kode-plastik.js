// Simulasi 3D: angka di dalam segitiga daur ulang pada plastik (resin identification code).
// Segmen: 0 hook (botol dibalik, segitiga + angka di dasarnya), 1 namanya resin code (1988) = jenis plastik,
// 2 deretan wadah: 1 PET botol, 2 HDPE galon susu, 5 PP wadah makanan, 7 lainnya (galon air),
// 3 ban berjalan fasilitas daur ulang: angka tidak menentukan, fasilitas yang memilah,
// 4 panah berkejaran berubah jadi segitiga polos (2013), 5 "wishcycling" ke tong daur ulang, 6 penutup.
export default function (T, K, dunia, waktu) {
  const S = waktu.segmen, s = i => S[Math.min(i, S.length - 1)];
  K.lantai(0);

  // ---------- simbol: tiga panah berkejaran membentuk segitiga + angka + singkatan ----------
  function simbol(nomor, singkat, warna = '#eef6ff', o = {}) {
    const g = new T.Group(), bahan = K.bahan(warna, { pijar: o.pijar ?? 0.15, kasar: 0.35 });
    const V = [90, 330, 210].map(a => [Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180)]);   // searah jarum jam
    const rr = 0.24, celah = 0.1, kepala = 0.34, r = 0.075;
    const panah = new T.Group(), kepalaList = []; g.add(panah);
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], kali = (a, k) => [a[0] * k, a[1] * k], tambah = (a, b) => [a[0] + b[0], a[1] + b[1]];
    const satuan = a => { const l = Math.hypot(a[0], a[1]); return [a[0] / l, a[1] / l]; };
    for (let i = 0; i < 3; i++) {
      const A = V[i], B = V[(i + 1) % 3], Z = V[(i + 2) % 3];
      const eP = satuan(sub(A, Z)), eN = satuan(sub(B, A));
      const T1 = sub(A, kali(eP, rr)), T2 = tambah(A, kali(eN, rr));
      const titik = [];
      for (let k = 0; k <= 4; k++) { const u = k / 4; titik.push(tambah(tambah(kali(T1, (1 - u) ** 2), kali(A, 2 * u * (1 - u))), kali(T2, u * u))); }
      const H = sub(B, kali(eN, rr + celah + kepala * 0.75));
      titik.push(tambah(T2, kali(sub(H, T2), 0.5)), H);
      panah.add(K.tabung(titik.map(([x, y]) => [x, y, 0]), r, bahan));
      const kp = K.silinder(0, 0.2, kepala, bahan, { seg: 24 });
      kp.rotation.z = Math.atan2(eN[1], eN[0]) - Math.PI / 2; kp.scale.z = 0.45;
      const pk = tambah(H, kali(eN, kepala / 2)); kp.position.set(pk[0], pk[1], 0);
      panah.add(kp); kepalaList.push(kp);
    }
    // segitiga polos (standar sejak 2013)
    const luar = K.bentuk([0, 1, 2].map(i => kali(V[i], 1.17)));
    const lubang = new T.Path(); [0, 2, 1].forEach((i, j) => { const p = kali(V[i], 0.83); if (j) lubang.lineTo(p[0], p[1]); else lubang.moveTo(p[0], p[1]); }); lubang.closePath();
    const segitiga = K.ekstrusi(luar, 0.13, K.bahan(warna, { pijar: o.pijar ?? 0.15, kasar: 0.35, opacity: 1 }), { lubang: [lubang] });
    segitiga.visible = false; g.add(segitiga);
    if (nomor) { const n = K.teks3D(nomor, 0.78, o.warnaAngka || '#ffffff'); n.position.set(0, -0.4, -0.08); g.add(n); g.userData.angka = n; }
    if (singkat) { const a = K.teks3D(singkat, 0.36, o.warnaAngka || '#ffffff'); a.position.set(0, -1.12, -0.06); g.add(a); }
    g.userData = { ...g.userData, panah, kepalaList, segitiga };
    return g;
  }

  const kaca = (w, op) => K.bahan(w, { kaca: true, opacity: op });
  // ---------- 1: botol PET ----------
  const botol = new T.Group(); dunia.add(botol);
  const botolIsi = new T.Group(); botolIsi.position.y = -1.1; botol.add(botolIsi);
  const badanBotol = K.lathe([[0, 0.03], [0.3, 0], [0.4, 0.05], [0.43, 0.18], [0.43, 1.25], [0.41, 1.38], [0.3, 1.62], [0.19, 1.82], [0.16, 1.9], [0.16, 2.06]], kaca('#cfe9ff', 0.38));
  badanBotol.castShadow = false; K.tepi(badanBotol, '#ffffff', { opacity: 0.25, sudut: 40 }); botolIsi.add(badanBotol);
  const air = K.lathe([[0, 0.05], [0.38, 0.05], [0.4, 0.18], [0.4, 1.2], [0.37, 1.32], [0, 1.32]], kaca('#5bc0eb', 0.32)); air.castShadow = false; botolIsi.add(air);
  const etiket = K.silinder(0.44, 0.44, 0.5, K.bahan('#2f7fd8', { kasar: 0.4, duaSisi: true }), { terbuka: true }); etiket.position.y = 0.78; botolIsi.add(etiket);
  const tutupBotol = K.silinder(0.18, 0.18, 0.22, K.bahan('#1f5fbf', { kasar: 0.35 })); tutupBotol.position.y = 2.15; botolIsi.add(tutupBotol);
  const cincinLeher = K.torus(0.18, 0.025, K.bahan('#cfe9ff', { kasar: 0.3 })); cincinLeher.rotation.x = Math.PI / 2; cincinLeher.position.y = 1.96; botolIsi.add(cincinLeher);
  const simbolDasar = simbol('1', '', '#ffffff', { pijar: 0.35 }); simbolDasar.scale.setScalar(0.28); simbolDasar.rotation.x = Math.PI / 2; simbolDasar.position.set(0, -0.015, 0.03); botolIsi.add(simbolDasar);

  // ---------- 2: galon susu HDPE ----------
  const susu = new T.Group(); dunia.add(susu);
  const putihSusu = K.bahan('#f3f4ef', { kasar: 0.55 });
  const badanSusu = K.kotak(1.1, 1.3, 1.1, putihSusu, { r: 0.2 }); badanSusu.position.y = 0.65; susu.add(badanSusu);
  const bahuSusu = K.silinder(0.24, 0.74, 0.38, putihSusu, { seg: 4 }); bahuSusu.rotation.y = Math.PI / 4; bahuSusu.position.y = 1.47; susu.add(bahuSusu);
  const leherSusu = K.silinder(0.16, 0.16, 0.14, putihSusu); leherSusu.position.y = 1.72; susu.add(leherSusu);
  const tutupSusu = K.silinder(0.19, 0.19, 0.14, K.bahan('#e5211e', { kasar: 0.4 })); tutupSusu.position.y = 1.84; susu.add(tutupSusu);
  const gagang = K.tabung([[0.25, 1.55, 0.0], [0.62, 1.58, 0.0], [0.78, 1.35, 0.0], [0.62, 1.12, 0.0]], 0.075, putihSusu); susu.add(gagang);
  const etiketSusu = K.kotak(0.8, 0.5, 0.02, K.bahan('#5bc0eb', { kasar: 0.5 }), { r: 0.01 }); etiketSusu.position.set(0, 0.7, 0.56); susu.add(etiketSusu);

  // ---------- 5: wadah makanan PP ----------
  const tub = new T.Group(); dunia.add(tub);
  const badanTub = K.lathe([[0, 0.0], [0.48, 0.0], [0.5, 0.04], [0.6, 0.7], [0.64, 0.72], [0.64, 0.76], [0.6, 0.76], [0.5, 0.06], [0, 0.06]], K.bahan('#f1efe6', { kasar: 0.45, duaSisi: true }));
  tub.add(badanTub);
  const tutupTub = K.silinder(0.67, 0.67, 0.07, K.bahan('#ff6b5b', { kasar: 0.4 })); tutupTub.position.y = 0.8; tub.add(tutupTub);
  const tutupTub2 = K.silinder(0.5, 0.55, 0.05, K.bahan('#ff6b5b', { kasar: 0.4 })); tutupTub2.position.y = 0.86; tub.add(tutupTub2);

  // ---------- 7: galon air polikarbonat ----------
  const galon = new T.Group(); dunia.add(galon);
  const badanGalon = K.lathe([[0, 0.02], [0.52, 0], [0.62, 0.08], [0.62, 1.3], [0.58, 1.45], [0.32, 1.68], [0.18, 1.76], [0.18, 1.95]], kaca('#8fcaff', 0.45));
  badanGalon.castShadow = false; K.tepi(badanGalon, '#cfe8ff', { opacity: 0.3, sudut: 40 }); galon.add(badanGalon);
  [0.42, 0.88].forEach(y => { const r = K.torus(0.625, 0.03, kaca('#8fcaff', 0.6)); r.rotation.x = Math.PI / 2; r.position.y = y; galon.add(r); });
  const tutupGalon = K.silinder(0.2, 0.2, 0.16, K.bahan('#2f7fd8', { kasar: 0.4 })); tutupGalon.position.y = 2.0; galon.add(tutupGalon);

  // simbol melayang di atas tiap wadah
  const wadah = [
    { g: botol, x: -3.3, tinggi: 2.25, sim: simbol('1', 'PET'), y0: 1.1, dy: 0.62, dz: 0.95 },
    { g: susu, x: -1.1, tinggi: 1.95, sim: simbol('2', 'HDPE'), y0: 0, dy: 0.62, dz: 1.05 },
    { g: tub, x: 1.1, tinggi: 0.95, sim: simbol('5', 'PP'), y0: 0, dy: 1.55, dz: 0.1 },
    { g: galon, x: 3.3, tinggi: 2.1, sim: simbol('7', 'OTHER'), y0: 0, dy: 0.62, dz: 1.1 },
  ];
  // papan gelap di belakang simbol supaya terbaca di atas wadah putih / bening
  const bahanPapan = K.bahan('#16263f', { kasar: 0.5 });
  wadah.forEach(w => { const pp = K.ekstrusi(K.persegiBulat(2.75, 2.75, 0.35, 0, 0.02), 0.08, bahanPapan); pp.position.z = -0.2; w.sim.add(pp); w.sim.scale.setScalar(0.32); dunia.add(w.sim); });

  // ---------- simbol besar (segmen 1 dan 4) ----------
  const besar = simbol('1', 'PET', '#eef6ff', { pijar: 0.2 }); dunia.add(besar);

  // ---------- fasilitas: ban berjalan, pendorong, dua bak ----------
  const pabrik = new T.Group(); dunia.add(pabrik);
  const baja = K.bahan('#b8c2cf', { logam: 0.7, kasar: 0.35 });
  const XB0 = -4.4, XB1 = 2.9, YB = 0.92;
  const sabukTex = K.kanvas(256, 64, (c, w, h) => { c.fillStyle = '#2a323d'; c.fillRect(0, 0, w, h); c.fillStyle = '#3d4856'; for (let i = 0; i < 8; i++) c.fillRect(i * 32, 0, 12, h); });
  sabukTex.wrapS = sabukTex.wrapT = T.RepeatWrapping; sabukTex.repeat.set(10, 1);
  const sabuk = K.kotak(XB1 - XB0, 0.14, 1.4, K.bahan('#2a323d', { kasar: 0.8 }), { r: 0.06 }); sabuk.position.set((XB0 + XB1) / 2, YB - 0.07, 0); pabrik.add(sabuk);
  const muka = new T.Mesh(new T.PlaneGeometry(XB1 - XB0 - 0.1, 1.3), new T.MeshStandardMaterial({ map: sabukTex, roughness: 0.8 }));
  muka.rotation.x = -Math.PI / 2; muka.position.set((XB0 + XB1) / 2, YB + 0.002, 0); muka.receiveShadow = true; pabrik.add(muka);
  [0.76, -0.76].forEach(z => { const r = K.kotak(XB1 - XB0, 0.12, 0.07, baja, { r: 0.02 }); r.position.set((XB0 + XB1) / 2, YB + 0.02, z); pabrik.add(r); });
  [XB0, XB1].forEach(x => { const r = K.silinder(0.12, 0.12, 1.5, baja); r.rotation.x = Math.PI / 2; r.position.set(x, YB - 0.08, 0); pabrik.add(r); });
  [[XB0 + 0.4, 0.6], [XB0 + 0.4, -0.6], [XB1 - 0.4, 0.6], [XB1 - 0.4, -0.6], [-0.75, 0.6], [-0.75, -0.6]].forEach(([x, z]) => {
    const k = K.kotak(0.12, YB - 0.14, 0.12, baja, { r: 0.02 }); k.position.set(x, (YB - 0.14) / 2, z); pabrik.add(k); });
  function bak(warna) {
    const g = new T.Group();
    const dinding = K.silinder(1.06, 0.98, 1.0, K.bahan(warna, { kasar: 0.5, duaSisi: true }), { seg: 4, terbuka: true });
    dinding.rotation.y = Math.PI / 4; dinding.position.y = 0.5; g.add(dinding);
    const lantaiBak = K.kotak(1.36, 0.05, 1.36, K.bahan(warna, { kasar: 0.6 })); lantaiBak.position.y = 0.03; g.add(lantaiBak);
    return g;
  }
  const XP = 0.6;
  const bakDaur = bak('#2fbf7a'); bakDaur.position.set(3.85, 0, 0); pabrik.add(bakDaur);
  const logoBak = simbol('', '', '#ffffff', { pijar: 0.3 }); logoBak.scale.setScalar(0.3); logoBak.position.set(0, 0.5, 0.78); logoBak.rotation.x = -0.04; bakDaur.add(logoBak);
  const bakBuang = bak('#5c6370'); bakBuang.position.set(XP, 0, -1.85); pabrik.add(bakBuang);
  const rumahDorong = K.kotak(0.5, 0.4, 0.35, K.bahan('#ffc93c', { kasar: 0.4 }), { r: 0.05 }); rumahDorong.position.set(XP, YB + 0.3, 1.25); pabrik.add(rumahDorong);
  const dayung = K.kotak(1.0, 0.6, 0.08, K.bahan('#ffc93c', { kasar: 0.4 }), { r: 0.03 }); pabrik.add(dayung);
  const batang = K.silinder(0.05, 0.05, 1, baja); batang.rotation.x = Math.PI / 2; pabrik.add(batang);

  // ---------- tong daur ulang beroda (segmen 5) ----------
  const tong = new T.Group(); dunia.add(tong);
  const biruTong = K.bahan('#1f6fd1', { kasar: 0.45 });
  const badanTong = K.silinder(1.0, 0.85, 1.9, biruTong, { seg: 4 }); badanTong.rotation.y = Math.PI / 4; badanTong.position.y = 1.05; tong.add(badanTong);
  const bibir = K.kotak(1.5, 0.1, 1.5, biruTong, { r: 0.03 }); bibir.position.y = 2.03; tong.add(bibir);
  const engselTutup = new T.Group(); engselTutup.position.set(0, 2.09, -0.76); tong.add(engselTutup);
  const tutupTong = K.kotak(1.58, 0.1, 1.58, K.bahan('#1a5db3', { kasar: 0.4 }), { r: 0.04 }); tutupTong.position.set(0, 0.05, 0.79); engselTutup.add(tutupTong);
  const pegangan = K.silinder(0.05, 0.05, 1.3, K.bahan('#13447f')); pegangan.rotation.z = Math.PI / 2; pegangan.position.set(0, 2.0, -0.86); tong.add(pegangan);
  [-0.55, 0.55].forEach(x => { const r = K.silinder(0.22, 0.22, 0.14, K.bahan('#222831', { kasar: 0.7 })); r.rotation.z = Math.PI / 2; r.position.set(x, 0.22, -0.62); tong.add(r); });
  const logoTong = simbol('', '', '#ffffff', { pijar: 0.3 }); logoTong.scale.setScalar(0.36); logoTong.position.set(0, 1.15, 0.68); logoTong.rotation.x = -0.056; tong.add(logoTong);
  const tanya = K.ikon('❓', 0.7); tanya.position.set(-1.05, 2.6, 0.4); dunia.add(tanya);

  // ---------- label ----------
  const lDaur = K.label('recyclable?', { pos: [-0.9, 2.15, 1.2], ke: [0, 0.85, 1.05], warna: K.warna.kuning }); dunia.add(lDaur);
  const lResin = K.label('resin code', { pos: [0.55, 2.75, 0.3], warna: K.warna.kuning }); dunia.add(lResin);
  const l1988 = K.label('since 1988', { pos: [-1.05, 2.85, 0.3], warna: K.warna.biru }); dunia.add(l1988);
  const lJenis = K.label('type of plastic', { pos: [-0.5, 0.3, 1.0], ke: [0.4, 0.72, 0.4], warna: K.warna.mint }); dunia.add(lJenis);
  const lNama = K.label('only names the plastic', { pos: [-1.2, 2.6, 1.0], warna: K.warna.kuning }); dunia.add(lNama);
  const lFasil = K.label('your local facility decides', { pos: [0.4, 3.6, 0], warna: K.warna.biru }); dunia.add(lFasil);
  const lDaurUlang = K.label('recycled', { pos: [3.85, 1.6, 0.2], warna: K.warna.mint }); dunia.add(lDaurUlang);
  const lBuang = K.label('landfill', { pos: [XP, 1.5, -1.85], warna: K.warna.koral }); dunia.add(lBuang);
  const l2013 = K.label('2013', { pos: [0, 3.0, 0], warna: K.warna.kuning, tinggi: 0.42 }); dunia.add(l2013);
  const lPanah = K.label('chasing arrows', { pos: [-0.9, 2.7, 0.3], ke: [-0.55, 1.95, 0.05], warna: K.warna.koral }); dunia.add(lPanah);
  const lPolos = K.label('solid triangle', { pos: [0.6, 2.75, 0.3], warna: K.warna.mint }); dunia.add(lPolos);
  const lWish = K.label('wishcycling', { pos: [0.45, 2.85, 0.3], warna: K.warna.koral, tinggi: 0.42 }); dunia.add(lWish);

  const lerp = (a, b, p) => a + (b - a) * p;
  const atur = (g, x, y, z, rx = 0, rz = 0) => { g.position.set(x, y, z); g.rotation.set(rx, 0, rz); };
  const skala = (g, k) => { g.visible = k > 0.002; g.scale.setScalar(Math.max(0.001, k)); };

  return (t) => {
    const t1 = s(1).mulai, t2 = s(2).mulai, t3 = s(3).mulai, t4 = s(4).mulai, t5 = s(5).mulai, t6 = s(6).mulai;
    const V = 1.3, tb = t3 + 1.3;                       // kecepatan ban & waktu ban mulai jalan
    const jalan = Math.max(0, t - tb);
    const keBan = K.kunci(t, [[t3, 0], [t3 + 1.0, 1]]);  // 0 = barisan, 1 = di atas ban
    const loncat = Math.sin(Math.PI * K.clamp((t - t3) / 1.0)) * 1.2;
    const hilangSeg4 = 1 - K.ease.inOut(K.prog(t, t4, 0.45));

    // ---------- botol ----------
    {
      const tegak = K.kunci(t, [[0.7, 0], [2.0, 1], [t1 + 0.1, 1], [t1 + 0.9, 0]]);
      let x = K.kunci(t, [[t1, 0], [t1 + 0.9, -1.05], [t2, -1.05], [t2 + 0.8, -3.3]]), y = 1.1 + 0.55 * tegak, z = 0.5 * tegak, rx = -1.25 * tegak, rz = 0;
      if (t >= t3) {
        const xb = Math.min(2.75, -0.9 + V * jalan);
        const jatuh = K.prog(t, tb + 3.65 / V, 0.55);
        let bx = xb, by = YB + 1.1, brz = 0;
        if (jatuh > 0) { bx = lerp(2.75, 3.75, jatuh); by = lerp(YB + 1.1, 0.75, jatuh * jatuh) + Math.sin(Math.PI * jatuh) * 0.3; brz = -1.0 * jatuh; }
        x = lerp(x, bx, keBan); y = lerp(1.1, by, keBan) + loncat; z = 0; rx = 0; rz = brz;
      }
      atur(botol, x, y, z, rx, rz);
      let k = 1;
      if (t >= t4) k = hilangSeg4;
      if (t >= t6) k = K.ease.out(K.prog(t, t6, 0.5));
      if (t >= t6) atur(botol, 1.35, 1.1, 0.3, 0, 0);
      skala(botol, k);
    }
    // ---------- galon susu, wadah PP, galon air ----------
    const muncul2 = (i) => K.ease.out(K.prog(t, t2 + 0.2 + i * 0.25, 0.5));
    {
      // susu: barisan -> ban -> ujung ban -> bak daur ulang
      const xb = Math.min(2.75, -3.75 + V * jalan), jatuh = K.prog(t, tb + 6.5 / V, 0.55);
      let bx = xb, by = YB, brz = 0;
      if (jatuh > 0) { bx = lerp(2.75, 3.9, jatuh); by = lerp(YB, 0.07, jatuh * jatuh) + Math.sin(Math.PI * jatuh) * 0.3; brz = -0.3 * jatuh; }
      atur(susu, lerp(-1.1, bx, keBan), lerp(0, by, keBan) + loncat, 0, 0, brz);
      skala(susu, t < t3 ? muncul2(0) : (t < t4 ? 1 : hilangSeg4));
      if (t < t2) skala(susu, 0);
    }
    {
      // galon air: barisan -> ban -> didorong ke bak buang
      const xb = Math.min(XP, -2.3 + V * jalan), tDorong = tb + (XP + 2.3) / V;
      const dorong = K.prog(t, tDorong, 0.55), jatuh = K.prog(t, tDorong + 0.4, 0.5);
      const bz = lerp(0, -1.85, K.ease.inOut(dorong)), by = YB - (YB - 0.07) * jatuh * jatuh, brx = -0.45 * jatuh;
      atur(galon, lerp(3.3, xb, keBan), lerp(0, by, keBan) + loncat, lerp(0, bz, keBan), brx, 0);
      skala(galon, t < t3 ? muncul2(2) : (t < t4 ? 1 : hilangSeg4));
      if (t < t2) skala(galon, 0);
      // pendorong
      const pz = K.kunci(t, [[tDorong - 0.05, 1.05], [tDorong + 0.55, -0.55], [tDorong + 0.9, -0.55], [tDorong + 1.5, 1.05]]);
      dayung.position.set(XP, YB + 0.38, pz); batang.position.set(XP, YB + 0.38, (pz + 1.25) / 2); batang.scale.set(1, Math.max(0.01, 1.25 - pz), 1);
    }
    {
      // wadah PP: barisan, pergi saat ban, lalu dilempar ke tong (segmen 5)
      let x = 1.1, y = 0, z = 0, rx = 0, rz = 0, k = muncul2(1);
      if (t < t2) k = 0;
      if (t >= t3) k = 1 - K.ease.inOut(K.prog(t, t3, 0.5));
      if (t >= t5) {
        const p = K.ease.inOut(K.prog(t, t5 + 0.9, 1.3));
        x = lerp(-1.45, 0, p); y = lerp(0.9, 2.05, p) + Math.sin(Math.PI * p) * 0.75; z = lerp(1.0, 0.1, p); rx = -2.4 * p; rz = 1.5 * p;
        k = 0.75 * (p < 1 ? K.ease.out(K.prog(t, t5 + 0.6, 0.3)) : 0);
        if (y < 2.25 && p > 0.85) k = 0;  // masuk ke dalam tong
      }
      atur(tub, x, y, z, rx, rz); skala(tub, k);
    }
    // simbol melayang mengikuti wadahnya
    wadah.forEach((w, i) => {
      const tm = [t2 + 0.5, t2 + 2.7, t2 + 4.7, t2 + 6.5][i];
      const g = w.g;
      w.sim.position.set(g.position.x, g.position.y - w.y0 + w.dy, g.position.z + w.dz);
      let k = 0.32 * (t >= tm ? K.ease.back(K.clamp((t - tm) / 0.5)) : 0);
      if (t >= t3) k = i === 2 ? 0 : 0.32 * (1 - K.ease.inOut(K.prog(t, tb + [3.65 / V, 6.5 / V, 0, (XP + 2.3) / V][i] - 0.2, 0.4)));
      if (t >= t4) k = 0;
      skala(w.sim, k); w.sim.rotation.y = 0.25 * Math.sin(t * 1.2 + i);
      if (t >= tm && t < tm + 1.6 && t < t3) K.denyut(w.sim.userData.angka, t, K.warna.kuning, 0.9); else w.sim.userData.angka.material.emissiveIntensity = 0.18;
    });

    // ---------- simbol besar: keluar dari dasar botol (segmen 1), kembali & berubah (segmen 4) ----------
    {
      const p1 = K.kunci(t, [[t1 + 0.3, 0], [t1 + 1.3, 1]]);
      const keluar = t >= t1 && t < t2 + 0.5, seg4 = t >= t4 - 0.1 && t < t5 + 0.5;
      let k = 0, x = 0.55, y = 1.55, z = 0.3;
      if (keluar) { k = lerp(0.25, 0.85, p1) * (t > t2 ? 1 - K.ease.inOut(K.prog(t, t2, 0.4)) : 1); x = lerp(-1.05, 0.55, p1); y = lerp(0.6, 1.55, p1); z = lerp(1.0, 0.3, p1); }
      if (seg4) { k = 0.8 * K.ease.back(K.clamp((t - t4 - 0.1) / 0.6)) * (t > t5 ? 1 - K.ease.inOut(K.prog(t, t5, 0.4)) : 1); x = 0; y = 1.75; z = 0; }
      besar.position.set(x, y, z); besar.rotation.y = 0.18 * Math.sin(t * 0.9); skala(besar, k);
      // perubahan 2013: kepala panah menyusut, segitiga polos muncul di atas panah
      const ubah = K.kunci(t, [[t4 + 3.3, 0], [t4 + 4.2, 1]]);
      besar.userData.kepalaList.forEach(kp => kp.scale.set(1 - ubah + 0.001, 1 - ubah + 0.001, 0.45 * (1 - ubah) + 0.001));
      const seg = besar.userData.segitiga; seg.visible = ubah > 0.01 && t < t5 + 0.5; seg.material.opacity = ubah;
      besar.userData.panah.visible = ubah < 0.99 || t < t4;
      if (t >= t4 && ubah < 0.01) K.denyut(besar.userData.panah.children[0], t, K.warna.koral, 0.6); else besar.userData.panah.children[0].material.emissiveIntensity = 0.2;
    }

    // ---------- fasilitas ----------
    {
      let k = K.ease.out(K.prog(t, t3, 0.6));
      if (t >= t4) k = hilangSeg4;
      skala(pabrik, t < t3 ? 0 : k);
      sabukTex.offset.x = -((t >= tb && t < t4) ? (t - tb) * V / ((XB1 - XB0) / 10) : 0);
      const tDaur = [tb + 3.65 / V + 0.4, tb + 6.5 / V + 0.4], tBuang = tb + (XP + 2.3) / V + 0.8;
      const dDaur = tDaur.some(x => t >= x && t < x + 0.8), dBuang = t >= tBuang && t < tBuang + 0.8;
      K.denyut(bakDaur.children[0], t, K.warna.mint, dDaur ? 1.2 : 0); K.denyut(bakBuang.children[0], t, K.warna.koral, dBuang ? 1.2 : 0);
    }

    // ---------- tong beroda (segmen 5 & penutup) ----------
    {
      const k = t >= t5 - 0.2 ? K.ease.out(K.prog(t, t5 - 0.2, 0.6)) : 0;
      skala(tong, k); tong.position.set(0, 0, 0); tong.rotation.y = -0.12;
      engselTutup.rotation.x = -0.8 * K.kunci(t, [[t5 + 0.5, 0], [t5 + 1.0, 1], [t5 + 2.3, 1], [t5 + 2.7, 0]]);
      tanya.visible = t >= t5 + 2.5; if (tanya.visible) { K.muncul(tanya, t, t5 + 2.5, 0.5); tanya.position.y = 2.6 + 0.08 * Math.sin(t * 3); }
    }

    // ---------- label ----------
    const tampil = (l, a, b) => { K.muncul(l, t, a, 0.45); if (t > b) K.hilang(l, t, b); };
    tampil(lDaur, 2.3, t1);
    tampil(lResin, t1 + 1.0, t2); tampil(l1988, t1 + 3.3, t2); tampil(lJenis, t1 + 5.0, t2);
    tampil(lNama, t3 + 1.0, t3 + 3.1); tampil(lFasil, t3 + 3.6, t4);
    tampil(lBuang, tb + (XP + 2.3) / V + 0.9, t4); tampil(lDaurUlang, tb + 3.65 / V + 0.5, t4);
    tampil(l2013, t4 + 0.6, t5); tampil(lPanah, t4 + 1.6, t4 + 3.4); tampil(lPolos, t4 + 4.4, t5);
    tampil(lWish, t5 + 3.4, t6);
    lNama.position.set(botol.position.x, YB + 2.55, 1.0);

    // ---------- kamera ----------
    const xFokus = [-3.3, -1.1, 1.1, 3.3];
    K.kamera(t, [
      { t: 0, pos: [0, 1.8, 9.4], lihat: [0, 0.85, 0] },
      { t: 2.2, pos: [0.3, 1.6, 6.6], lihat: [0, 1.2, 0.9] },
      { t: t1 - 0.2, pos: [0.3, 1.6, 6.4], lihat: [0, 1.2, 0.9] },
      { t: t1 + 1.2, pos: [-0.15, 2.4, 10.0], lihat: [-0.2, 1.3, 0] },
      { t: t2 - 0.2, pos: [-0.15, 2.4, 9.8], lihat: [-0.2, 1.3, 0] },
      { t: t2 + 0.8, pos: [xFokus[0] + 0.4, 1.9, 8.7], lihat: [xFokus[0] + 0.2, 0.73, 0.3] },
      { t: t2 + 2.2, pos: [xFokus[0] + 0.6, 1.9, 8.7], lihat: [xFokus[0] + 0.4, 0.73, 0.3] },
      { t: t2 + 3.0, pos: [xFokus[1] + 0.3, 1.9, 8.7], lihat: [xFokus[1] + 0.1, 0.68, 0.3] },
      { t: t2 + 4.3, pos: [xFokus[1] + 0.5, 1.9, 8.7], lihat: [xFokus[1] + 0.3, 0.68, 0.3] },
      { t: t2 + 5.0, pos: [xFokus[2] + 0.2, 1.9, 8.3], lihat: [xFokus[2], 0.58, 0.3] },
      { t: t2 + 6.1, pos: [xFokus[2] + 0.5, 1.9, 8.3], lihat: [xFokus[2] + 0.3, 0.58, 0.3] },
      { t: t2 + 6.9, pos: [xFokus[3] - 0.1, 1.9, 8.7], lihat: [xFokus[3] - 0.2, 0.73, 0.3] },
      { t: t3 - 0.1, pos: [xFokus[3] - 0.3, 2.0, 8.9], lihat: [xFokus[3] - 0.4, 0.75, 0.3] },
      { t: t3 + 1.4, pos: [-3.6, 6.6, 11.6], lihat: [0.0, 1.0, -0.3] },
      { t: t3 + 3.2, pos: [-1.6, 6.6, 11.8], lihat: [1.3, 1.0, -0.4] },
      { t: t4 - 0.4, pos: [-0.8, 6.4, 11.6], lihat: [1.9, 0.9, -0.4] },
      { t: t4 + 0.8, pos: [0.3, 2.3, 7.4], lihat: [0, 1.45, 0] },
      { t: t5 - 0.3, pos: [0.1, 2.3, 7.2], lihat: [0, 1.45, 0] },
      { t: t5 + 0.8, pos: [-0.6, 4.4, 8.8], lihat: [-0.1, 1.2, 0] },
      { t: t6, pos: [-0.5, 4.3, 8.6], lihat: [-0.1, 1.2, 0] },
      { t: t6 + 1.5, pos: [0, 3.2, 11.5], lihat: [0.5, 1.3, 0] },
    ]);
  };
}

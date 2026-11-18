// Simulasi 3D: panah kecil di indikator bensin (Moylan arrow) yang menunjuk sisi tutup tangki.
// Segmen: 0 hook (mobil berhenti di pompa pada sisi yang salah), 1 indikator bensin + ikon pompa + segitiga,
// 2 panah menunjuk sisi tutup tangki (kiri = kiri, kanan = kanan), 3 sisi selang ikon pompa sering tidak cocok,
// 4 ide desainer Ford Jim Moylan ("Moylan arrow"), 5 posisi tutup tangki tidak standar, panahnya umum di mobil baru, 6 penutup.
export default function (T, K, dunia, waktu) {
  const S = waktu.segmen, s = i => S[Math.min(i, S.length - 1)];
  K.lantai(0);
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const rad = d => d * Math.PI / 180;
  const putih = '#f3f5f8';

  // =============== SPBU: aspal, garis, pulau pompa, pompa ===============
  const lokasi = new T.Group(); dunia.add(lokasi);   // aspal + pompa + mobil; disembunyikan saat close-up indikator
  const spbu = new T.Group(); lokasi.add(spbu);
  const aspal = K.kotak(9, 0.04, 12.5, K.bahan('#3a414b', { kasar: 0.92 }), { r: 0.02 }); aspal.position.set(0.6, 0.02, -0.8); lokasi.add(aspal);
  [-1.45, 3.6].forEach(x => { const g = K.kotak(0.09, 0.012, 6.5, K.bahan('#e9edf2', { kasar: 0.7 }), { r: 0.004 }); g.position.set(x, 0.045, 0.2); spbu.add(g); });
  const PX = 2.3;
  const pulau = K.kotak(1.0, 0.22, 2.7, K.bahan('#a9b1bb', { kasar: 0.8 }), { r: 0.05 }); pulau.position.set(PX, 0.11, 0.2); spbu.add(pulau);
  const pompa = K.kotak(0.72, 1.9, 0.62, K.bahan('#eef1f5', { kasar: 0.4 }), { r: 0.08 }); pompa.position.set(PX, 1.17, 0.2); spbu.add(pompa);
  const pitaPompa = K.kotak(0.76, 0.34, 0.66, K.bahan('#e2463a', { kasar: 0.4 }), { r: 0.08 }); pitaPompa.position.set(PX, 1.95, 0.2); spbu.add(pitaPompa);
  const layarPompa = K.kotak(0.03, 0.3, 0.4, K.bahan('#123a3a', { pijar: 0.5, warnaPijar: '#2fbf8f' }), { r: 0.02 }); layarPompa.position.set(PX - 0.365, 1.45, 0.2); spbu.add(layarPompa);
  const sarung = K.kotak(0.08, 0.32, 0.16, K.bahan('#2a2f36'), { r: 0.03 }); sarung.position.set(PX - 0.39, 0.95, 0.36); spbu.add(sarung);
  const nozel = K.kotak(0.12, 0.34, 0.12, K.bahan('#1d2228', { kasar: 0.4 }), { r: 0.03 }); nozel.position.set(PX - 0.45, 1.02, 0.36); nozel.rotation.z = 0.25; spbu.add(nozel);
  spbu.add(K.tabung([[PX - 0.3, 1.78, 0.48], [PX - 0.62, 1.55, 0.6], [PX - 0.7, 0.85, 0.66], [PX - 0.62, 0.42, 0.6], [PX - 0.5, 0.65, 0.46], [PX - 0.46, 0.86, 0.38]], 0.035, K.bahan('#16191d', { kasar: 0.5 })));

  // =============== MOBIL (sedan sederhana; depan menghadap -z) ===============
  const kacaMobil = K.bahan('#1b2533', { logam: 0.6, kasar: 0.12 });
  const ban = K.bahan('#15171a', { kasar: 0.8 }), velg = K.bahan('#c9ced6', { logam: 0.85, kasar: 0.25 }), gelap = K.bahan('#22262c', { kasar: 0.6 });
  function buatMobil(warna, sisi) {   // sisi: -1 = tutup tangki di kiri, +1 = di kanan
    const g = new T.Group();
    const cat = K.bahan(warna, { logam: 0.45, kasar: 0.3 });
    const badan = K.kotak(1.96, 0.62, 4.4, cat, { r: 0.24 }); badan.position.y = 0.64; g.add(badan);
    const kabin = K.ekstrusi(K.bentuk([[-1.3, 0], [0.95, 0], [0.3, 0.56], [-0.8, 0.56]]), 1.66, kacaMobil, { bevelTebal: 0.05, bevelUkuran: 0.05 });
    kabin.rotation.y = Math.PI / 2; kabin.position.y = 0.93; g.add(kabin);
    const atap = K.kotak(1.62, 0.06, 1.05, cat, { r: 0.03 }); atap.position.set(0, 1.55, 0.25); g.add(atap);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => {
      const b = K.silinder(0.36, 0.36, 0.26, ban); b.rotation.z = Math.PI / 2; b.position.set(x * 0.9, 0.36, z * 1.38); g.add(b);
      const v = K.silinder(0.2, 0.2, 0.27, velg); v.rotation.z = Math.PI / 2; v.position.copy(b.position); g.add(v);
    });
    [-1, 1].forEach(x => {
      const lb = K.kotak(0.5, 0.14, 0.06, K.bahan('#e0242a', { pijar: 0.7 }), { r: 0.03 }); lb.position.set(x * 0.62, 0.82, 2.19); g.add(lb);
      const ld = K.kotak(0.45, 0.12, 0.06, K.bahan('#f4f6ff', { pijar: 0.8 }), { r: 0.03 }); ld.position.set(x * 0.62, 0.78, -2.19); g.add(ld);
    });
    const bemper = K.kotak(1.9, 0.16, 0.12, gelap, { r: 0.05 }); bemper.position.set(0, 0.4, 2.18); g.add(bemper);
    const plat = K.kotak(0.5, 0.15, 0.03, K.bahan('#f1f3f5'), { r: 0.02 }); plat.position.set(0, 0.6, 2.215); g.add(plat);
    // tutup tangki: ceruk gelap + tutup ulir + daun pintu berengsel di sisi depan
    const ceruk = K.kotak(0.02, 0.27, 0.29, gelap, { r: 0.04 }); ceruk.position.set(sisi * 0.982, 0.74, 0.96); g.add(ceruk);
    const tutupUlir = K.silinder(0.085, 0.085, 0.04, K.bahan('#2b3036', { kasar: 0.5 })); tutupUlir.rotation.z = Math.PI / 2; tutupUlir.position.set(sisi * 0.99, 0.74, 0.96); g.add(tutupUlir);
    const engsel = new T.Group(); engsel.position.set(sisi * 0.99, 0.74, 0.815); g.add(engsel);
    const bahanPintu = K.bahan(warna, { logam: 0.45, kasar: 0.3 });
    const daun = K.kotak(0.035, 0.27, 0.29, bahanPintu, { r: 0.05 }); daun.position.set(sisi * 0.008, 0, 0.145); engsel.add(daun);
    g.userData = { sisi, engsel, bahanPintu, warna, pintu: V(sisi * 1.0, 0.74, 0.96), sisiLain: V(-sisi * 1.0, 0.74, 0.96) };
    return g;
  }
  const mobilA = buatMobil('#2d6cdf', -1); lokasi.add(mobilA);   // tutup tangki kiri
  const mobilB = buatMobil('#e3e8ee', 1); lokasi.add(mobilB);    // tutup tangki kanan
  const bukaPintu = (m, p) => { m.userData.engsel.rotation.y = m.userData.sisi * 1.75 * p; };

  // =============== INDIKATOR BENSIN (diperbesar, melayang di atas mobil) ===============
  const G = V(0.5, 3.4, -0.9), TILT = -0.3;
  const meter = new T.Group(); meter.position.copy(G); meter.rotation.x = TILT; dunia.add(meter);
  const rumah = K.silinder(1.33, 1.42, 0.36, K.bahan('#101318', { kasar: 0.5 }), { seg: 96 }); rumah.rotation.x = Math.PI / 2; meter.add(rumah);
  const bezel = K.torus(1.28, 0.065, K.bahan('#cfd5dd', { logam: 0.9, kasar: 0.2 })); bezel.position.z = 0.19; meter.add(bezel);
  const PIV = 0.1;   // poros jarum (y lokal)
  const dialTex = K.kanvas(1024, 1024, (c, w, h) => {
    const g = c.createRadialGradient(512, 470, 40, 512, 512, 512); g.addColorStop(0, '#232933'); g.addColorStop(1, '#0a0d11');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const cx = 512, cy = 512 - PIV / 1.22 * 512, R = 380, P = (a, r) => [cx + r * Math.cos(rad(a)), cy - r * Math.sin(rad(a))];
    c.lineCap = 'round';
    c.strokeStyle = '#e9edf2'; c.lineWidth = 7; c.beginPath(); c.arc(cx, cy, R, rad(-150), rad(-30)); c.stroke();
    c.strokeStyle = '#ff5b4a'; c.lineWidth = 16; c.beginPath(); c.arc(cx, cy, R, rad(-150), rad(-130)); c.stroke();
    for (let i = 0; i <= 8; i++) {
      const a = 150 - i * 15, mayor = i % 4 === 0, [x0, y0] = P(a, R - (mayor ? 62 : 36)), [x1, y1] = P(a, R + 4);
      c.strokeStyle = i === 0 ? '#ff5b4a' : '#e9edf2'; c.lineWidth = mayor ? 14 : 8; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    }
    c.fillStyle = '#e9edf2'; c.font = 'bold 110px YSKBold'; c.textAlign = 'center'; c.textBaseline = 'middle';
    let [x, y] = P(150, R - 130); c.fillStyle = '#ff7a6b'; c.fillText('E', x, y);
    [x, y] = P(30, R - 130); c.fillStyle = '#e9edf2'; c.fillText('F', x, y);
    c.font = 'bold 70px YSKBold'; [x, y] = P(90, R - 120); c.fillText('1/2', x, y);
  });
  const dial = new T.Mesh(new T.CircleGeometry(1.22, 96), new T.MeshStandardMaterial({ map: dialTex, roughness: 0.6, emissive: '#ffffff', emissiveMap: dialTex, emissiveIntensity: 0.3 }));
  dial.position.z = 0.185; meter.add(dial);
  const jarum = new T.Group(); jarum.position.set(0, PIV, 0.215); meter.add(jarum);
  const batang = K.kotak(0.86, 0.055, 0.03, K.bahan('#ff5a1f', { pijar: 0.9 }), { r: 0.02 }); batang.geometry.translate(0.36, 0, 0); jarum.add(batang);
  const poros = K.silinder(0.09, 0.09, 0.07, K.bahan('#1a1d22', { kasar: 0.4 })); poros.rotation.x = Math.PI / 2; jarum.add(poros);
  // ikon pompa (3D timbul) dengan selang di sisi kanan
  const ikonBahan = K.bahan(putih, { pijar: 0.55 }), selangBahan = K.bahan(putih, { pijar: 0.55 });
  const ikon = new T.Group(); ikon.position.set(-0.04, -0.5, 0.19); ikon.scale.setScalar(1.35); meter.add(ikon);
  ikon.add(K.ekstrusi(K.bentuk([[-0.17, -0.24], [0.15, -0.24], [0.15, -0.2], [0.11, -0.2], [0.11, 0.2], [-0.13, 0.2], [-0.13, -0.2], [-0.17, -0.2]]), 0.05, ikonBahan,
    { lubang: [K.persegiBulat(0.15, 0.1, 0.02, -0.01, 0.11, true)], bevelTebal: 0.01, bevelUkuran: 0.008 }));
  const selang = K.tabung([[0.1, 0.13, 0], [0.18, 0.12, 0], [0.22, 0.04, 0], [0.22, -0.1, 0], [0.26, -0.15, 0], [0.3, -0.1, 0], [0.3, 0.1, 0], [0.26, 0.17, 0]], 0.027, selangBahan);
  ikon.add(selang);
  // segitiga (panah): kiri untuk mobil A, kanan untuk mobil B
  const bentukSegitiga = () => K.bentuk([[0.075, 0.105], [0.075, -0.105], [-0.105, 0]]);
  const segiBahan = K.bahan(putih, { pijar: 0.55 });
  const segiKiri = K.ekstrusi(bentukSegitiga(), 0.05, segiBahan, { bevelTebal: 0.01, bevelUkuran: 0.008 }); segiKiri.position.set(-0.5, -0.5, 0.2); meter.add(segiKiri);
  const segiKanan = K.ekstrusi(bentukSegitiga(), 0.05, segiBahan, { bevelTebal: 0.01, bevelUkuran: 0.008 }); segiKanan.position.set(0.57, -0.5, 0.2); segiKanan.rotation.z = Math.PI; meter.add(segiKanan);

  // pensil yang menggambar segitiga (segmen 4)
  const JALUR = [[-0.43, -0.39], [-0.43, -0.61], [-0.61, -0.5], [-0.43, -0.39]];
  const titikJalur = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 24; j++) { const a = JALUR[i], b = JALUR[i + 1], p = j / 24; titikJalur.push([a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p, 0.235]); }
  titikJalur.push([JALUR[3][0], JALUR[3][1], 0.235]);
  const coretan = K.tabung(titikJalur, 0.014, K.bahan('#ffffff', { pijar: 1.2 }), { seg: 300 }); meter.add(coretan);
  const nIdx = coretan.geometry.index.count;
  const pensil = new T.Group(); meter.add(pensil);
  const isiPensil = new T.Group(); pensil.add(isiPensil);
  const grafit = K.silinder(0.0, 0.016, 0.05, K.bahan("#2b2b2b")); grafit.position.y = 0.025; isiPensil.add(grafit);
  const kayu = K.silinder(0.016, 0.05, 0.13, K.bahan('#e8c18c', { kasar: 0.7 })); kayu.position.y = 0.115; isiPensil.add(kayu);
  const badanPensil = K.silinder(0.05, 0.05, 0.95, K.bahan('#f5b82e', { kasar: 0.5 }), { seg: 6 }); badanPensil.position.y = 0.655; isiPensil.add(badanPensil);
  const logamPensil = K.silinder(0.052, 0.052, 0.08, K.bahan('#c9ced6', { logam: 0.85, kasar: 0.25 })); logamPensil.position.y = 1.17; isiPensil.add(logamPensil);
  const hapus = K.silinder(0.048, 0.048, 0.1, K.bahan('#f08a8a', { kasar: 0.7 })); hapus.position.y = 1.26; isiPensil.add(hapus);
  isiPensil.quaternion.setFromUnitVectors(V(0, 1, 0), V(0.55, 0.42, 0.72).normalize());
  const posJalur = (p) => {   // titik di sepanjang garis segitiga, p 0..1
    const q = K.clamp(p) * 3, i = Math.min(2, Math.floor(q)), f = q - i, a = JALUR[i], b = JALUR[i + 1];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, 0.24];
  };

  // titik dunia penting pada indikator
  const wSegiKiri = V(), wSegiKanan = V(), wSelang = V();   // diperbarui tiap bingkai (indikator bisa miring)
  const arr = v => [v.x, v.y, v.z];
  const panahPintu = K.panah(K.warna.kuning, { tebal: 0.045 }); dunia.add(panahPintu);
  const panahSelang = K.panah(K.warna.koral, { tebal: 0.045 }); dunia.add(panahSelang);

  // =============== PARKIRAN: 4 mobil, sisi tutup tangki berbeda (segmen 5) ===============
  const parkir = new T.Group(); dunia.add(parkir);
  const KAM5 = V(0.2, 10.5, 13.5);
  function gambarLencana(sisi) {
    return K.kanvas(512, 512, (c, w, h) => {
      c.fillStyle = '#0d1116'; c.beginPath(); c.arc(256, 256, 256, 0, 7); c.fill();
      const cx = 256, cy = 236, R = 175; c.lineCap = 'round';
      c.strokeStyle = '#e9edf2'; c.lineWidth = 10; c.beginPath(); c.arc(cx, cy, R, rad(-150), rad(-30)); c.stroke();
      c.strokeStyle = '#ff5a1f'; c.lineWidth = 14; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + 140 * Math.cos(rad(132)), cy - 140 * Math.sin(rad(132))); c.stroke();
      c.fillStyle = '#e9edf2';
      c.fillRect(214, 300, 70, 110); c.fillRect(204, 400, 90, 18); c.fillStyle = '#0d1116'; c.fillRect(226, 314, 46, 32);
      c.strokeStyle = '#e9edf2'; c.lineWidth = 9; c.beginPath(); c.moveTo(284, 320); c.quadraticCurveTo(312, 320, 312, 360); c.lineTo(312, 392); c.quadraticCurveTo(322, 404, 330, 392); c.lineTo(330, 318); c.stroke();
      c.fillStyle = '#ffc93c'; c.beginPath();
      if (sisi < 0) { c.moveTo(186, 322); c.lineTo(186, 388); c.lineTo(140, 355); } else { c.moveTo(352, 322); c.lineTo(352, 388); c.lineTo(398, 355); }
      c.fill();
    });
  }
  const parkiran = [[-1.25, 1.2, '#e3e8ee', 1], [1.25, 1.2, '#c9413a', -1], [-1.25, -4.0, '#f0b429', -1], [1.25, -4.0, '#3a9d6e', 1]].map(([x, z, w, sisi]) => {
    const m = buatMobil(w, sisi); m.position.set(x, 0, z); parkir.add(m);
    const lencana = new T.Group(); lencana.position.set(x, 2.35, z + 0.4); parkir.add(lencana);
    const cakram = K.silinder(0.62, 0.62, 0.08, K.bahan('#22262d', { logam: 0.6, kasar: 0.3 }), { seg: 64 }); cakram.rotation.x = Math.PI / 2; lencana.add(cakram);
    const muka = new T.Mesh(new T.CircleGeometry(0.56, 64), new T.MeshBasicMaterial({ map: gambarLencana(sisi), toneMapped: false })); muka.position.z = 0.045; lencana.add(muka);
    lencana.lookAt(KAM5);
    return { m, lencana };
  });
  const garisParkir = [-2.5, 0, 2.5].map(x => { const g = K.kotak(0.08, 0.012, 10.5, K.bahan('#e9edf2', { kasar: 0.7 }), { r: 0.004 }); g.position.set(x, 0.045, -1.4); parkir.add(g); return g; });

  // =============== LABEL ===============
  const lSalah = K.label('wrong side!', { pos: [-1.9, 1.9, 1.6], ke: [-1.0, 0.8, 0.96], warna: K.warna.koral }); dunia.add(lSalah);
  const lMeter = K.label('fuel gauge', { pos: [0, 1.85, 0.3], ke: [0, 1.32, 0.2] }); meter.add(lMeter);
  const lIkon = K.label('pump icon', { pos: [0.75, -1.35, 0.4], ke: [0.0, -0.62, 0.24], warna: '#ffffff' }); meter.add(lIkon);
  const lPanah = K.label('arrow', { pos: [-0.95, -1.2, 0.4], ke: [-0.5, -0.5, 0.25], warna: K.warna.kuning }); meter.add(lPanah);
  const lPintu = K.label('fuel door', { pos: [-2.0, 1.75, 1.4], ke: [-1.05, 0.78, 0.96], warna: K.warna.kuning }); dunia.add(lPintu);
  const lKiri = K.label('left = left', { pos: [-2.0, 1.75, 1.4], ke: [-1.05, 0.78, 0.96], warna: K.warna.biru, tinggi: 0.4 }); dunia.add(lKiri);
  const lKanan = K.label('right = right', { pos: [2.0, 2.4, 1.6], ke: [1.05, 0.78, 0.96], warna: K.warna.kuning, tinggi: 0.4 }); dunia.add(lKanan);
  const lSelang = K.label('hose side', { pos: [0.95, -1.3, 0.4], ke: [0.37, -0.55, 0.25], warna: K.warna.koral }); meter.add(lSelang);
  const lTidak = K.label("doesn't match", { pos: [1.3, 2.1, 1.9], ke: [1.05, 0.8, 0.96], warna: K.warna.koral }); dunia.add(lTidak);
  const lMoylan = K.label('Jim Moylan, Ford', { pos: [0.2, 0.55, 0.5], ke: [0.0, 0.3, 0.6], warna: '#ffffff' }); meter.add(lMoylan);
  const lNamaPanah = K.label('Moylan arrow', { pos: [-0.65, -1.15, 0.4], ke: [-0.5, -0.52, 0.25], warna: K.warna.kuning, tinggi: 0.4 }); meter.add(lNamaPanah);
  const lStandar = K.label('not standardized', { pos: [0, 3.2, -1.6], warna: K.warna.koral }); parkir.add(lStandar);
  const lUmum = K.label('common on newer cars', { pos: [0, 4.0, -1.6], warna: K.warna.mint }); parkir.add(lUmum);

  const tampil = (l, t, a, b, d = 0.45) => { K.muncul(l, t, a, d); if (t > b) K.hilang(l, t, b); };
  const Wd = d => [G.x + d[0], G.y + d[1], G.z + d[2]];

  return (t) => {
    const t1 = s(1).mulai, t2 = s(2).mulai, t3 = s(3).mulai, t4 = s(4).mulai, t5 = s(5).mulai, t6 = s(6).mulai;

    // ---- mobil mana yang tampil: A (tutup kiri) atau B (tutup kanan); parkiran di segmen 5 ----
    const tukarB = t2 + 4.55, kembaliA = t3 - 0.05;
    const fase5 = t >= t5 - 0.1 && t < t6 - 0.1;
    mobilA.position.set(0, 0, K.kunci(t, [[0, 8.5], [2.3, 0]], K.ease.out));
    if (t < tukarB) { mobilA.visible = true; mobilA.scale.setScalar(1); }
    else if (t < kembaliA) K.hilang(mobilA, t, tukarB, 0.25);
    else K.muncul(mobilA, t, kembaliA + 0.1, 0.45);
    mobilB.visible = t >= tukarB + 0.15 && t < kembaliA + 0.1;
    if (mobilB.visible) { if (t < kembaliA - 0.2) K.muncul(mobilB, t, tukarB + 0.15, 0.45); else K.hilang(mobilB, t, kembaliA - 0.2, 0.25); }
    // close-up indikator (seg 1, awal seg 3, seg 4) dan parkiran (seg 5): lokasi SPBU mengecil hilang
    const sk = K.kunci(t, [[t1 - 0.2, 1], [t1 + 0.35, 0], [t2 + 0.35, 0], [t2 + 0.9, 1], [t3 - 0.1, 1], [t3 + 0.45, 0], [t3 + 3.45, 0], [t3 + 3.95, 1],
      [t4 - 0.1, 1], [t4 + 0.45, 0], [t6 - 0.2, 0], [t6 + 0.35, 1]]);
    lokasi.scale.setScalar(Math.max(0.001, sk)); lokasi.visible = sk > 0.01;
    meter.visible = !fase5;
    if (!fase5 && t >= 3.6) K.muncul(meter, t, 3.6, 0.6); else if (t < 3.6) meter.visible = false;
    if (t >= t5 - 0.4 && t < t6) { K.muncul(parkir, t, t5 - 0.05, 0.6); if (t > t6 - 0.4) K.hilang(parkir, t, t6 - 0.4); } else parkir.visible = false;

    // ---- tutup tangki ----
    bukaPintu(mobilA, K.kunci(t, [[2.3, 0], [2.9, 1], [t1 - 0.3, 1], [t1 + 0.2, 0], [t2 + 2.1, 0], [t2 + 2.8, 1], [tukarB - 0.1, 1], [tukarB, 0], [t3 + 3.6, 0], [t3 + 4.2, 1], [t4, 1], [t4 + 0.4, 0]]));
    bukaPintu(mobilB, K.kunci(t, [[tukarB + 0.5, 0], [tukarB + 1.1, 1]]));
    const sorotA = (t >= 2.2 && t < t1) || (t >= t2 + 2.1 && t < tukarB) || (t >= t3 + 3.6 && t < t4);
    if (sorotA) K.denyut({ material: mobilA.userData.bahanPintu }, t, t < t1 ? K.warna.koral : (t < t3 ? K.warna.kuning : K.warna.mint), 1.1); else mobilA.userData.bahanPintu.emissiveIntensity = 0;
    if (t >= tukarB + 0.5 && t < kembaliA) K.denyut({ material: mobilB.userData.bahanPintu }, t, K.warna.kuning, 1.1); else mobilB.userData.bahanPintu.emissiveIntensity = 0;
    parkiran.forEach(({ m, lencana }, i) => {
      bukaPintu(m, K.kunci(t, [[t5 + 0.6 + i * 0.2, 0], [t5 + 1.1 + i * 0.2, 1]]));
      if (t >= t5 + 0.6) K.denyut({ material: m.userData.bahanPintu }, t + i * 0.4, K.warna.kuning, 1.0); else m.userData.bahanPintu.emissiveIntensity = 0;
      K.muncul(lencana, t, t5 + 2.9 + i * 0.15, 0.45);
    });

    // ---- indikator miring di bidikan lebar, tegak menghadap kamera di close-up ----
    meter.rotation.x = K.kunci(t, [[t1 - 0.2, TILT], [t1 + 1.0, 0], [t2 - 0.2, 0], [t2 + 1.1, TILT], [t3 - 0.1, TILT], [t3 + 0.9, 0], [t3 + 3.0, 0],
      [t3 + 3.9, TILT], [t4 - 0.1, TILT], [t4 + 0.9, 0], [t5, 0], [t5 + 0.1, TILT]]);
    meter.updateMatrixWorld(true);
    meter.localToWorld(wSegiKiri.set(-0.5, -0.5, 0.25)); meter.localToWorld(wSegiKanan.set(0.57, -0.5, 0.25)); meter.localToWorld(wSelang.set(0.37, -0.55, 0.25));

    // ---- jarum bensin: turun mendekati E (perlu isi bensin) ----
    const isi = K.kunci(t, [[t1 + 0.5, 0.55], [t1 + 1.9, 0.1]]);
    jarum.rotation.z = rad(150 - 120 * isi + 1.2 * Math.sin(t * 2.1));

    // ---- segitiga: kiri (mobil A) / kanan (mobil B); di segmen 4 digambar ulang dengan pensil ----
    const kananAktif = t >= tukarB && t < kembaliA;
    const tGambar0 = t4 + 1.2, tGambar1 = t4 + 3.6;
    segiKanan.visible = kananAktif; if (kananAktif) { if (t < kembaliA - 0.25) K.muncul(segiKanan, t, tukarB + 0.1, 0.4); else K.hilang(segiKanan, t, kembaliA - 0.25, 0.25); }
    if (t < tukarB) { segiKiri.visible = true; segiKiri.scale.setScalar(1); }
    else if (t < kembaliA) K.hilang(segiKiri, t, tukarB, 0.2);
    else if (t < t4 + 0.2) K.muncul(segiKiri, t, kembaliA + 0.05, 0.4);
    else if (t < tGambar1 + 0.2) K.hilang(segiKiri, t, t4 + 0.2, 0.3);
    else K.muncul(segiKiri, t, tGambar1 + 0.2, 0.5);
    // pensil & coretan
    const pGambar = K.kunci(t, [[tGambar0, 0], [tGambar1, 1]], K.ease.linear);
    coretan.visible = t >= tGambar0 && t < tGambar1 + 0.6;
    coretan.geometry.setDrawRange(0, Math.floor(nIdx * pGambar / 3) * 3);
    pensil.visible = t >= t4 + 0.6 && t < tGambar1 + 0.7;
    if (pensil.visible) { if (t < tGambar1 + 0.3) K.muncul(pensil, t, t4 + 0.6, 0.4); else K.hilang(pensil, t, tGambar1 + 0.3, 0.35); }
    const pp = t < tGambar0 ? [-0.43, -0.39, 0.24 + 0.2 * K.clamp((tGambar0 - t) / 0.5)] : posJalur(pGambar);
    pensil.position.set(...pp);

    // ---- sorotan ikon ----
    if (t >= t1 + 2.4 && t < t1 + 3.9) K.denyut({ material: ikonBahan }, t, K.warna.biru, 0.6); else ikonBahan.emissiveIntensity = 0.55, ikonBahan.emissive.set(putih);
    if (t >= t3 + 1.3 && t < t4) K.denyut({ material: selangBahan }, t, K.warna.koral, 1.2); else selangBahan.emissiveIntensity = 0.55, selangBahan.emissive.set(putih);
    if ((t >= 3.9 && t < t1 + 0.3) || (t >= t1 + 4.0 && t < t2 + 1.5) || (t >= tGambar1 + 0.2 && t < t5)) K.denyut({ material: segiBahan }, t, K.warna.kuning, 1.2);
    else segiBahan.emissiveIntensity = 0.55, segiBahan.emissive.set(putih);

    // ---- panah: segitiga -> tutup tangki; selang -> sisi yang salah ----
    const pA = t >= t2 + 0.5 && t < tukarB ? K.kunci(t, [[t2 + 0.5, 0], [t2 + 1.4, 1]]) : 0;
    const pB = t >= tukarB + 0.3 && t < kembaliA ? K.kunci(t, [[tukarB + 0.3, 0], [tukarB + 1.0, 1]]) : 0;
    const pC = t >= t3 + 3.8 && t < t4 ? K.kunci(t, [[t3 + 3.8, 0], [t3 + 4.5, 1]]) : 0;
    const pintuA = mobilA.userData.pintu, pintuB = mobilB.userData.pintu;
    if (pB > 0) panahPintu.atur(arr(wSegiKanan), [pintuB.x + 0.15, pintuB.y + 0.12, pintuB.z], pB);
    else panahPintu.atur(arr(wSegiKiri), [pintuA.x - 0.15, pintuA.y + 0.12, pintuA.z], Math.max(pA, pC));
    panahPintu.children.forEach(c => c.material.color.set(pC > 0 ? K.warna.mint : K.warna.kuning));
    panahSelang.atur(arr(wSelang), [1.05, 0.95, 0.96], pC);

    // ---- label ----
    tampil(lSalah, t, 2.2, t1 - 0.3);
    tampil(lMeter, t, t1 + 0.7, t1 + 2.3);
    tampil(lIkon, t, t1 + 2.6, t2 - 0.2);
    tampil(lPanah, t, t1 + 4.1, t2 - 0.2);
    tampil(lPintu, t, t2 + 2.3, t2 + 3.25, 0.4);
    tampil(lKiri, t, t2 + 3.7, tukarB);
    tampil(lKanan, t, tukarB + 0.6, t3 - 0.1);
    tampil(lSelang, t, t3 + 1.4, t3 + 3.4);
    tampil(lTidak, t, t3 + 4.3, t4);
    tampil(lMoylan, t, t4 + 1.3, t4 + 4.2);
    tampil(lNamaPanah, t, t4 + 4.3, t5 - 0.2);
    tampil(lStandar, t, t5 + 1.2, t5 + 3.0);
    tampil(lUmum, t, t5 + 3.4, t6 - 0.3);
    lMoylan.position.set(pp[0] + 0.45, pp[1] + 0.75, 0.6);

    // ---- kamera (dua kali: panggilan kedua memperbarui matriks kamera untuk penjepit label) ----
    const kunciKamera = [
      { t: 0, pos: [-3.0, 6.8, 13.8], lihat: [0.3, 0.6, 0.5] },
      { t: 2.5, pos: [-2.8, 6.3, 13.0], lihat: [0.3, 0.9, 0] },
      { t: 3.9, pos: [-2.6, 7.3, 14.8], lihat: [0.4, 1.85, -0.6] },
      { t: t1 - 0.2, pos: [-2.5, 7.3, 14.6], lihat: [0.4, 1.90, -0.6] },
      { t: t1 + 1.0, pos: Wd([0, -0.1, 9.6]), lihat: Wd([0, -0.1, 0]) },
      { t: t2 - 0.2, pos: Wd([0, -0.1, 9.4]), lihat: Wd([0, -0.1, 0]) },
      { t: t2 + 1.1, pos: [-3.4, 7.3, 14.8], lihat: [0.2, 1.80, -0.6] },
      { t: tukarB - 0.1, pos: [-3.2, 7.2, 14.6], lihat: [0.2, 1.80, -0.6] },
      { t: tukarB + 0.8, pos: [3.9, 7.3, 14.8], lihat: [0.6, 1.80, -0.6] },
      { t: t3 - 0.1, pos: [3.8, 7.2, 14.6], lihat: [0.6, 1.80, -0.6] },
      { t: t3 + 0.9, pos: Wd([0.6, -0.25, 8.6]), lihat: Wd([0.2, -0.25, 0]) },
      { t: t3 + 3.0, pos: Wd([0.6, -0.25, 8.4]), lihat: Wd([0.2, -0.25, 0]) },
      { t: t3 + 3.9, pos: [0.9, 7.4, 15.0], lihat: [0.5, 1.80, -0.6] },
      { t: t4 - 0.1, pos: [0.9, 7.3, 14.8], lihat: [0.5, 1.80, -0.6] },
      { t: t4 + 0.9, pos: Wd([-0.2, -0.3, 6.4]), lihat: Wd([-0.25, -0.35, 0]) },
      { t: t5 - 0.3, pos: Wd([-0.2, -0.3, 6.2]), lihat: Wd([-0.25, -0.35, 0]) },
      { t: t5 + 0.8, pos: [KAM5.x, KAM5.y, KAM5.z], lihat: [0, 0.8, -1.6] },
      { t: t6 - 0.2, pos: [KAM5.x, KAM5.y - 0.3, KAM5.z - 0.4], lihat: [0, 0.8, -1.6] },
      { t: t6 + 0.8, pos: [-2.6, 7.2, 14.5], lihat: [0.4, 1.50, -0.6] },
    ];
    K.kamera(t, kunciKamera); K.kamera(t, kunciKamera);
  };
}

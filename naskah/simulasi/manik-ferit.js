// Simulasi 3D: ferrite bead (silinder kecil di kabel charger laptop).
// Segmen: 0 hook (laptop + kabel + benjolan dekat colokan), 1 namanya ferrite bead: cincin keramik magnetik di dalam cangkang plastik,
// 2 tugasnya meredam derau frekuensi tinggi (perangkat lain aman), 3 filter: daya & sinyal lambat lewat, derau cepat tertahan,
// 4 energi derau jadi panas kecil / dipantulkan balik, 5 bekerja dua arah, 6 penutup.
// Dua skala: tampilan umum (laptop + kabel) dan rig "detail" (manik + kabel lurus) yang membesar & naik saat close-up.
export default function (T, K, dunia, waktu) {
  const S = waktu.segmen, s = i => S[Math.min(i, S.length - 1)];
  const LANTAI = -1.4; K.lantai(LANTAI);
  const Y0 = LANTAI + 0.2;                 // tinggi sumbu kabel = tinggi port laptop
  const PB = [0.8, Y0, -0.5];              // pusat manik ferit (tampilan umum)
  const KECIL = 0.45, NAIK = 1.5;          // skala rig detail di tampilan umum; tinggi angkat saat close-up
  const CB = [PB[0], Y0 + NAIK, PB[2]];    // pusat manik saat close-up

  const alu = K.bahan('#c3c9d1', { logam: 0.7, kasar: 0.32 });
  const hitam = K.bahan('#16181c', { kasar: 0.5 });
  const plastik = K.bahan('#2a2d33', { kasar: 0.36, duaSisi: true });
  const plastikPotong = K.bahan('#454a53', { kasar: 0.7, duaSisi: true });
  const kabelBahan = K.bahan('#1b1d21', { kasar: 0.48 });
  const ferit = K.bahan('#54575d', { kasar: 0.95, logam: 0.05 });
  ferit.map = K.kanvas(256, 256, (c, w, h) => {   // butiran keramik matte
    const r = K.acak(9); c.fillStyle = '#d8d8d8'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { const v = 150 + Math.floor(r() * 105); c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(r() * w, r() * h, 2, 2); }
  });
  ferit.map.wrapS = ferit.map.wrapT = T.RepeatWrapping; ferit.map.repeat.set(3, 3);

  // =============== TAMPILAN UMUM: laptop, colokan, sisa kabel, adaptor ===============
  const umum = new T.Group(); dunia.add(umum);
  const XL = -3.0, ZL = -0.3;              // pusat laptop; sisi kanan di x = -0.4
  const alas = K.kotak(5.2, 0.34, 3.5, alu, { r: 0.12 }); alas.position.set(XL, Y0, ZL); umum.add(alas);
  const papanKetik = K.kanvas(1024, 690, (c, w, h) => {
    c.fillStyle = '#c9cfd7'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#23262c';
    for (let r = 0; r < 6; r++) for (let k = 0; k < 14; k++) {
      const kw = r === 5 && k > 4 && k < 9 ? 0 : 58; if (!kw) continue;
      c.beginPath(); c.roundRect(70 + k * 64, 50 + r * 62, 56, 52, 8); c.fill();
    }
    c.beginPath(); c.roundRect(70 + 5 * 64, 50 + 5 * 62, 4 * 64 - 8, 52, 8); c.fill();   // spasi
    c.fillStyle = '#b7bec8'; c.beginPath(); c.roundRect(w / 2 - 190, 445, 380, 215, 18); c.fill();
  });
  const dek = new T.Mesh(new T.PlaneGeometry(5.0, 3.36), new T.MeshStandardMaterial({ map: papanKetik, roughness: 0.55, metalness: 0.3 }));
  dek.rotation.x = -Math.PI / 2; dek.position.set(XL, Y0 + 0.172, ZL); umum.add(dek);
  const engsel = new T.Group(); engsel.position.set(XL, Y0 + 0.17, ZL - 1.72); engsel.rotation.x = -0.3; umum.add(engsel);
  const tutup = K.kotak(5.2, 3.4, 0.12, alu, { r: 0.1 }); tutup.position.set(0, 1.7, -0.06); engsel.add(tutup);
  const bezel = new T.Mesh(new T.PlaneGeometry(5.04, 3.26), new T.MeshBasicMaterial({ color: '#0b0d10' })); bezel.position.set(0, 1.71, 0.002); engsel.add(bezel);
  const layarTex = K.kanvas(1024, 640, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#1d5fae'); g.addColorStop(1, '#6b3fa6');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.roundRect(110, 90, 470, 300, 14); c.fill();
    c.fillStyle = '#dfe6f0'; c.fillRect(110, 90, 470, 34);
    c.fillStyle = '#9fb3cc'; for (let i = 0; i < 6; i++) c.fillRect(140, 150 + i * 36, 380 - (i % 3) * 60, 16);
    c.fillStyle = 'rgba(255,255,255,0.75)'; c.beginPath(); c.roundRect(640, 200, 280, 240, 14); c.fill();
    c.fillStyle = 'rgba(10,20,40,0.55)'; c.beginPath(); c.roundRect(300, 570, 424, 50, 16); c.fill();
  });
  const layar = new T.Mesh(new T.PlaneGeometry(4.86, 3.04), new T.MeshBasicMaterial({ map: layarTex })); layar.position.set(0, 1.74, 0.004); engsel.add(layar);
  const port = K.kotak(0.03, 0.15, 0.24, hitam, { r: 0.01 }); port.position.set(XL + 2.6, Y0, PB[2]); umum.add(port);

  // colokan DC (pelindung karet + cincin logam), sumbu sepanjang +x mulai dari sisi laptop
  const colokan = K.lathe([[0.0, 0.0], [0.105, 0.0], [0.115, 0.04], [0.115, 0.24], [0.095, 0.33], [0.07, 0.41], [0.055, 0.46], [0.0, 0.46]], hitam);
  colokan.rotation.z = -Math.PI / 2; colokan.position.set(XL + 2.62, Y0, PB[2]); umum.add(colokan);
  const cincinColokan = K.silinder(0.075, 0.075, 0.04, K.bahan('#d9dde3', { logam: 0.9, kasar: 0.2 }));
  cincinColokan.rotation.z = Math.PI / 2; cincinColokan.position.set(XL + 2.61, Y0, PB[2]); umum.add(cincinColokan);
  const UJUNG_COLOKAN = XL + 2.62 + 0.44;   // = 0.06
  const XKANAN = 2.4;                        // akhir bagian lurus (rig detail) di tampilan umum
  const sisaKabel = K.tabung([[XKANAN - 0.05, Y0, PB[2]], [2.85, Y0 - 0.04, PB[2] - 0.03], [3.3, LANTAI + 0.07, -0.95], [3.45, LANTAI + 0.05, -1.55], [3.38, LANTAI + 0.06, -2.05]], 0.052, kabelBahan);
  umum.add(sisaKabel);
  const adaptor = K.kotak(0.95, 0.42, 1.6, K.bahan('#202329', { kasar: 0.4 }), { r: 0.12 }); adaptor.position.set(3.38, LANTAI + 0.21, -2.85); umum.add(adaptor);
  const led = K.bola(0.03, K.bahan(K.warna.mint, { pijar: 1.5 })); led.position.set(3.38, LANTAI + 0.43, -2.25); umum.add(led);

  // =============== RIG DETAIL: manik + kabel lurus (sumbu x, manik di asal) ===============
  const detail = new T.Group(); dunia.add(detail);
  const kabelKiri = K.silinder(0.12, 0.12, 1, kabelBahan, { seg: 32 }); kabelKiri.geometry.translate(0, 0.5, 0); kabelKiri.rotation.z = Math.PI / 2; detail.add(kabelKiri);
  const kabelKanan = K.silinder(0.12, 0.12, 1, kabelBahan, { seg: 32 }); kabelKanan.geometry.translate(0, 0.5, 0); kabelKanan.rotation.z = -Math.PI / 2; detail.add(kabelKanan);

  // cangkang plastik: dua belahan (atas/bawah), profil diputar mengelilingi sumbu kabel, permukaan potong ditutup
  const PROFIL = [[0.125, -0.95], [0.2, -0.925], [0.33, -0.875], [0.42, -0.8], [0.45, -0.68], [0.45, 0.68], [0.42, 0.8], [0.33, 0.875],
    [0.2, 0.925], [0.125, 0.95], [0.125, 0.79], [0.41, 0.79], [0.41, -0.79], [0.125, -0.79]];
  function belahanCangkang(phi0) {
    const g = new T.Group(); g.rotation.z = -Math.PI / 2;
    const titik = PROFIL.concat([PROFIL[0]]).map(([x, y]) => new T.Vector2(x, y));
    const kulit = new T.Mesh(new T.LatheGeometry(titik, 72, phi0, Math.PI), plastik); kulit.castShadow = kulit.receiveShadow = true; g.add(kulit);
    [-Math.PI / 2, Math.PI / 2].forEach(ry => { const tutupPotong = new T.Mesh(new T.ShapeGeometry(K.bentuk(PROFIL)), plastikPotong); tutupPotong.rotation.y = ry; g.add(tutupPotong); });
    return g;
  }
  const cangkangAtas = belahanCangkang(Math.PI), cangkangBawah = belahanCangkang(0);
  detail.add(cangkangAtas, cangkangBawah);

  // inti ferit: tabung keramik, dua belahan (depan/belakang) supaya bisa dibuka
  function belahanFerit(depan) {
    const pts = [], n = 40, rL = 0.4, rD = 0.13;
    for (let i = 0; i <= n; i++) { const a = Math.PI / 2 + Math.PI * i / n; pts.push([rL * Math.cos(a), rL * Math.sin(a)]); }
    for (let i = n; i >= 0; i--) { const a = Math.PI / 2 + Math.PI * i / n; pts.push([rD * Math.cos(a), rD * Math.sin(a)]); }
    const m = K.ekstrusi(K.bentuk(pts), 1.5, ferit, { bevelTebal: 0.015, bevelUkuran: 0.012 });
    m.rotation.y = depan ? Math.PI / 2 : -Math.PI / 2; return m;
  }
  const feritDepan = belahanFerit(true), feritBelakang = belahanFerit(false);
  detail.add(feritDepan, feritBelakang);

  // gelombang sebagai pita bercahaya (titik diperbarui tiap bingkai, tanpa membuat objek baru)
  function pita(warna, n, lebar) {
    const pos = new Float32Array((n + 1) * 6), idx = [];
    for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setIndex(idx);
    const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: warna, side: T.DoubleSide, toneMapped: false }));
    m.frustumCulled = false; m.renderOrder = 3;
    m.atur = (x0, x1, z, f, wf = () => 1) => {   // f(x) = tinggi gelombang, wf(x) = faktor tebal (0 = hilang)
      m.visible = x1 > x0 + 0.02; if (!m.visible) return;
      for (let i = 0; i <= n; i++) {
        const x = x0 + (x1 - x0) * i / n, y = f(x), d = (f(x + 0.002) - f(x - 0.002)) / 0.004, L = Math.hypot(1, d) * 2 / Math.max(1e-4, lebar * K.clamp(wf(x)));
        const ox = -d / L, oy = 1 / L, j = i * 6;
        pos[j] = x + ox; pos[j + 1] = y + oy; pos[j + 2] = z; pos[j + 3] = x - ox; pos[j + 4] = y - oy; pos[j + 5] = z;
      }
      geo.attributes.position.needsUpdate = true;
    };
    m.visible = false; return m;
  }
  const pitaDaya = pita(K.warna.mint, 260, 0.06), pitaDerau = pita(K.warna.koral, 420, 0.045), pitaBalik = pita('#ff9d8f', 300, 0.045);
  const pitaMasuk = pita(K.warna.koral, 300, 0.05);
  detail.add(pitaDaya, pitaDerau, pitaBalik, pitaMasuk);
  const KD = 2 * Math.PI / 0.3;                            // derau cepat: panjang gelombang 0.3
  const derau = (x, t, arah = 1) => 0.65 * Math.sin(KD * x - arah * 26 * t) + 0.35 * Math.sin(2.3 * KD * x - arah * 41 * t + 1.1);
  const redamFerit = x => (x < -0.75 ? 1 : Math.exp(-(x + 0.75) * 4.5));
  const redamFeritKiri = x => (x > 0.75 ? 1 : Math.exp(-(0.75 - x) * 4.5));
  const tepiDepan = (x, xf) => K.clamp((xf - x) / 0.35);  // muka gelombang yang sedang datang

  // panas & pantulan (segmen 4)
  const panas = [-0.45, 0, 0.45].map((x, i) => {
    const a = K.aliran([[x, 0.3, 0.05], [x + 0.08, 0.8, 0.1], [x - 0.08, 1.35, 0.05], [x + 0.05, 1.9, 0]], { jumlah: 16, warna: '#ff9a40', ukuran: 0.045, kecepatan: 0.45, sebar: 0.22, seed: 11 + i });
    detail.add(a); return a;
  });
  const panahBalik = K.panah(K.warna.koral, { tebal: 0.045 }); detail.add(panahBalik);

  // radio di dekat kabel (segmen 2): tetap jernih karena derau tertahan
  const radio = new T.Group(); radio.position.set(0.95, 1.55, -1.5); radio.rotation.y = -0.22; detail.add(radio);
  radio.add(K.kotak(1.3, 0.8, 0.42, K.bahan('#2e9d97', { kasar: 0.45 }), { r: 0.1 }));
  const mukaRadio = K.kanvas(520, 320, (c, w, h) => {
    c.fillStyle = '#e9e1cf'; c.beginPath(); c.roundRect(0, 0, w, h, 26); c.fill();
    c.fillStyle = '#20343a'; c.beginPath(); c.roundRect(28, 34, 210, 96, 12); c.fill();
    c.strokeStyle = '#ffc93c'; c.lineWidth = 3; for (let i = 0; i < 11; i++) { c.beginPath(); c.moveTo(42 + i * 18, 50); c.lineTo(42 + i * 18, i % 2 ? 66 : 76); c.stroke(); }
    c.fillStyle = '#ff6b5b'; c.fillRect(120, 44, 5, 78);
    c.fillStyle = '#3a3f46'; for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
      const dx = x - 4, dy = y - 4; if (dx * dx + dy * dy > 17) continue; c.beginPath(); c.arc(380 + dx * 24, 160 + dy * 24, 7, 0, 7); c.fill(); }
  });
  const muka = new T.Mesh(new T.PlaneGeometry(1.18, 0.68), new T.MeshStandardMaterial({ map: mukaRadio, roughness: 0.6 })); muka.position.z = 0.215; radio.add(muka);
  [-0.42, -0.2].forEach(x => { const k = K.silinder(0.07, 0.07, 0.07, hitam); k.rotation.x = Math.PI / 2; k.position.set(x, -0.18, 0.24); radio.add(k); });
  const pegangan = K.torus(0.34, 0.035, hitam, { busur: Math.PI }); pegangan.position.set(0, 0.36, 0); radio.add(pegangan);
  const antena = K.silinder(0.014, 0.014, 1.0, K.bahan('#dfe3e8', { logam: 0.9, kasar: 0.2 })); antena.position.set(-0.75, 0.75, -0.05); antena.rotation.z = 0.5; radio.add(antena);
  const bunyi = [0, 1, 2].map(i => { const b = K.torus(0.22, 0.022, K.bahan(K.warna.mint, { pijar: 1.0, opacity: 1 }), { busur: 1.5 });
    b.rotation.z = -0.75; b.position.set(0.31, -0.02, 0.26); radio.add(b); return b; });

  // =============== LABEL ===============
  const lApa = K.label('what is this?', { pos: [0.75, -0.15, -0.3], ke: [PB[0], Y0 + 0.12, PB[2]] }); dunia.add(lApa);
  const lNama = K.label('ferrite bead', { pos: [-0.4, 1.0, 0.3], ke: [-0.1, 0.4, 0.1], tinggi: 0.4 }); detail.add(lNama);
  const lFerit = K.label('magnetic ceramic', { pos: [1.3, 0.95, 0.6], ke: [0.75, 0.28, 0.1], warna: K.warna.biru }); detail.add(lFerit);
  const lKawat = K.label('wire', { pos: [1.55, -0.55, 0.4], ke: [1.3, -0.02, 0.1], warna: '#ffffff' }); detail.add(lKawat);
  const lCangkang = K.label('plastic shell', { pos: [-0.9, 1.45, 0.4], ke: [-0.3, 1.1, 0.25], warna: K.warna.kuning }); detail.add(lCangkang);
  const lDerau = K.label('high-frequency noise', { pos: [-0.9, -0.95, 0.4], ke: [-1.2, -0.1, 0.2], warna: K.warna.koral }); detail.add(lDerau);
  const lRadio = K.label('other devices', { pos: [0.6, 2.55, -1.2], ke: [0.75, 2.0, -1.4], warna: K.warna.mint }); detail.add(lRadio);
  const lDaya = K.label('power & signals', { pos: [1.15, 0.85, 0.4], ke: [1.25, 0.25, 0.24], warna: K.warna.mint }); detail.add(lDaya);
  const lCepat = K.label('fast noise', { pos: [-1.2, -0.85, 0.4], ke: [-1.3, -0.08, 0.2], warna: K.warna.koral }); detail.add(lCepat);
  const lHambat = K.label('resistance', { pos: [0.1, -1.05, 0.5], ke: [0.0, -0.32, 0.05], warna: K.warna.kuning }); detail.add(lHambat);
  const lPanas = K.label('tiny heat', { pos: [0.95, 1.6, 0.2], ke: [0.45, 1.1, 0.05], warna: '#ff9a40' }); detail.add(lPanas);
  const lBalik = K.label('bounced back', { pos: [-1.35, 1.1, 0.3], ke: [-1.5, 0.45, 0.2], warna: K.warna.koral }); detail.add(lBalik);
  const lDua = K.label('both ways', { pos: [PB[0] + 0.1, Y0 + 0.75, PB[2] + 0.3], ke: [PB[0], Y0 + 0.2, PB[2]], warna: K.warna.kuning }); dunia.add(lDua);
  const lKeluar = K.label("can't get out", { pos: [PB[0] - 0.75, Y0 + 0.75, PB[2] + 0.4], ke: [PB[0] - 0.55, Y0 + 0.05, PB[2] + 0.08], warna: K.warna.koral }); dunia.add(lKeluar);
  const lMasuk = K.label("can't get in", { pos: [PB[0] + 1.0, Y0 - 0.55, PB[2] + 0.6], ke: [PB[0] + 1.0, Y0 - 0.02, PB[2] + 0.08], warna: K.warna.koral }); dunia.add(lMasuk);

  const tampil = (l, t, a, b, d = 0.45) => { K.muncul(l, t, a, d); if (t > b) K.hilang(l, t, b); };
  const W = (o, d) => [o[0] + d[0], o[1] + d[1], o[2] + d[2]];

  return (t) => {
    const t1 = s(1).mulai, t2 = s(2).mulai, t3 = s(3).mulai, t4 = s(4).mulai, t5 = s(5).mulai, t6 = s(6).mulai;

    // ---- zoom: 0 = tampilan umum (laptop), 1 = close-up rig detail ----
    const z = K.kunci(t, [[t1 - 0.2, 0], [t1 + 1.2, 1], [t5 - 0.2, 1], [t5 + 1.1, 0]]);
    const sk = KECIL + (1 - KECIL) * z;
    detail.scale.setScalar(sk); detail.position.set(PB[0], Y0 + NAIK * z, PB[2]);
    kabelKiri.scale.y = (PB[0] - UJUNG_COLOKAN) / KECIL + (14 - (PB[0] - UJUNG_COLOKAN) / KECIL) * K.clamp(z * 3);
    kabelKanan.scale.y = (XKANAN - PB[0]) / KECIL + (14 - (XKANAN - PB[0]) / KECIL) * K.clamp(z * 3);
    umum.position.y = -7 * K.ease.inOut(K.clamp(z * 1.6));
    umum.visible = z < 0.62;

    // ---- cangkang terbuka (seg 1-4), ferit depan disingkirkan untuk penampang (seg 3-4) ----
    const buka = K.kunci(t, [[t1 + 1.5, 0], [t1 + 2.5, 1], [t5 - 0.4, 1], [t5 + 0.5, 0]]);
    cangkangAtas.position.y = 0.72 * buka; cangkangBawah.position.y = -0.72 * buka;
    const singkir = K.kunci(t, [[t3 + 0.1, 0], [t3 + 1.1, 1], [t5 - 0.6, 1], [t5 + 0.3, 0]]);
    feritDepan.position.set(0, 0, 0.9 * singkir); feritDepan.scale.setScalar(Math.max(0.001, 1 - singkir)); feritDepan.visible = singkir < 0.98;

    // ---- gelombang ----
    // segmen 2: derau datang dari kiri, padam di dalam ferit
    let ampDerau = 0, xfDerau = -9;
    if (t >= t2 && t < t3 + 0.3) { ampDerau = 0.15 * K.kunci(t, [[t3 - 0.2, 1], [t3 + 0.3, 0]]); xfDerau = -2.6 + 1.7 * (t - t2 - 0.6); }
    // segmen 3: derau masuk lagi saat "fast noise"
    if (t >= t3 + 4.3 && t < t4 + 0.2) { ampDerau = 0.15 * K.kunci(t, [[t4 - 0.1, 1], [t4 + 0.2, 0]]); xfDerau = -2.6 + 1.9 * (t - t3 - 4.3); }
    if (ampDerau > 0.002 && xfDerau > -2.6) {
      const x1 = Math.min(xfDerau, 0.62);
      const env = x => redamFerit(x) * tepiDepan(x, xfDerau);
      pitaDerau.atur(-3.2, x1, 0.2, x => ampDerau * derau(x, t) * env(x), x => env(x) * 4);
    } else pitaDerau.visible = false;
    // segmen 3: daya & sinyal lambat lewat utuh
    const ampDaya = 0.27 * K.kunci(t, [[t3 + 1.6, 0], [t3 + 2.0, 1], [t4 + 0.6, 1], [t4 + 1.4, 0.45], [t5 - 0.3, 0.45], [t5, 0]]);
    if (ampDaya > 0.003) {
      const xf = -2.8 + 2.6 * (t - t3 - 1.6);
      pitaDaya.atur(-3.2, Math.min(xf, 3.6), 0.24, x => ampDaya * Math.sin(2 * Math.PI * x / 2.6 - 2.6 * t) * tepiDepan(x, xf));
    } else pitaDaya.visible = false;
    // segmen 4: satu paket derau masuk -> padam (panas) -> sebagian memantul ke kiri
    const tMasuk = t4 + 0.1, tBalik = t4 + 3.5;
    if (t >= tMasuk && t < tBalik) {
      const xc = -2.9 + 1.6 * (t - tMasuk);
      const env = x => Math.exp(-(((x - xc) / 0.5) ** 2)) * redamFerit(x);
      pitaMasuk.atur(-3.2, 0.62, 0.2, x => 0.16 * env(x) * derau(x, t), x => env(x) * 4);
    } else pitaMasuk.visible = false;
    if (t >= tBalik && t < t5) {
      const xc = -0.85 - 1.5 * (t - tBalik), a = 0.11 * K.kunci(t, [[tBalik, 0], [tBalik + 0.3, 1], [t5 - 0.3, 1], [t5, 0]]);
      const env = x => Math.exp(-(((x - xc) / 0.5) ** 2));
      pitaBalik.atur(-3.4, -0.6, 0.2, x => a * env(x) * derau(x, t, -1), x => env(x) * 4);
    } else pitaBalik.visible = false;
    panahBalik.atur([-0.95, 0.55, 0.2], [-2.0, 0.55, 0.2], t >= tBalik + 0.2 && t < t5 ? K.kunci(t, [[tBalik + 0.2, 0], [tBalik + 0.8, 1]]) : 0);
    const kuatPanas = K.kunci(t, [[t4 + 1.0, 0], [t4 + 1.6, 1], [t5 - 0.6, 1], [t5 - 0.1, 0]]);
    panas.forEach(p => p.perbarui(t, kuatPanas));
    if (kuatPanas > 0.01) K.denyut(feritBelakang, t, '#ff7a2e', 0.9 * kuatPanas); else ferit.emissiveIntensity = 0;
    // segmen 5 (tampilan umum): derau dari laptop ke kanan & dari luar ke kiri, keduanya berhenti di manik
    const ampDua = 0.2 * K.kunci(t, [[t5 + 0.9, 0], [t5 + 1.3, 1], [t6 - 0.2, 1], [t6 + 0.3, 0]]);
    if (ampDua > 0.003) {
      const xfK = -1.75 + 1.4 * (t - t5 - 0.9), xfM = 3.6 - 1.4 * (t - t5 - 0.9);
      const envK = x => redamFerit(x + 0.25) * tepiDepan(x, xfK), envM = x => redamFeritKiri(x - 0.25) * K.clamp((x - xfM) / 0.35);
      pitaDerau.atur(-1.66, Math.min(xfK, -0.5), 0.2, x => ampDua * derau(x, t) * envK(x), x => envK(x) * 4);
      pitaMasuk.atur(Math.max(xfM, 0.5), 3.5, 0.2, x => ampDua * derau(x, t, -1) * envM(x), x => envM(x) * 4);
    }

    // ---- radio (segmen 2) ----
    radio.visible = t >= t2 + 3.2 && t < t3 + 0.3;
    if (radio.visible) { if (t < t3) K.muncul(radio, t, t2 + 3.2, 0.5); else K.hilang(radio, t, t3, 0.3); }
    bunyi.forEach((b, i) => { const f = ((t * 0.9 + i / 3) % 1); b.scale.setScalar(1 + 2.2 * f); b.material.opacity = 1 - f; b.material.transparent = true; });

    // ---- sorotan ----
    if (t < t1 && t > 1.2) K.denyut(cangkangAtas.children[0], t, K.warna.kuning, 0.2); else plastik.emissiveIntensity = 0;
    if (t >= t1 + 4.6 && t < t2) K.denyut(cangkangAtas.children[0], t, K.warna.kuning, 0.35);
    if (t >= t1 + 2.4 && t < t1 + 4.4) K.denyut(feritBelakang, t, K.warna.biru, 0.22);

    // ---- label ----
    tampil(lApa, t, 1.4, t1 - 0.3);
    tampil(lNama, t, t1 + 0.5, t1 + 2.1);
    tampil(lFerit, t, t1 + 2.3, t2);
    tampil(lKawat, t, t1 + 3.2, t1 + 4.6);
    tampil(lCangkang, t, t1 + 4.7, t2);
    tampil(lDerau, t, t2 + 1.2, t3 - 0.2);
    tampil(lRadio, t, t2 + 4.0, t3);
    tampil(lDaya, t, t3 + 2.3, t4);
    tampil(lCepat, t, t3 + 4.9, t4);
    tampil(lHambat, t, t3 + 5.5, t4);
    tampil(lPanas, t, t4 + 1.8, t5 - 0.2);
    tampil(lBalik, t, t4 + 3.9, t5 - 0.2);
    tampil(lDua, t, t5 + 0.9, t5 + 2.3);
    tampil(lKeluar, t, t5 + 2.5, t6 - 0.3);
    tampil(lMasuk, t, t5 + 3.6, t6 - 0.3);

    // ---- kamera (dipanggil dua kali: panggilan kedua memperbarui matriks kamera supaya penjepit label memakai sudut bingkai ini) ----
    const kunciKamera = [
      { t: 0, pos: [4.9, 2.3, 7.8], lihat: [-0.3, -0.9, -0.6] },
      { t: t1 - 0.4, pos: [4.2, 1.6, 6.4], lihat: [0.2, -0.95, -0.5] },
      { t: t1 + 1.2, pos: W(CB, [0.7, 1.6, 9.0]), lihat: W(CB, [0.1, 0.25, 0]) },
      { t: t1 + 2.2, pos: W(CB, [0.9, 1.7, 9.0]), lihat: W(CB, [0.1, 0.25, 0]) },
      { t: t1 + 3.4, pos: W(CB, [5.2, 2.2, 7.0]), lihat: W(CB, [0.3, 0.2, 0]) },
      { t: t2 - 0.3, pos: W(CB, [5.0, 2.1, 7.2]), lihat: W(CB, [0.3, 0.2, 0]) },
      { t: t2 + 0.8, pos: W(CB, [0.9, 1.6, 9.8]), lihat: W(CB, [0.1, 0.55, -0.3]) },
      { t: t3 - 0.3, pos: W(CB, [1.0, 1.7, 9.8]), lihat: W(CB, [0.15, 0.6, -0.3]) },
      { t: t3 + 0.9, pos: W(CB, [2.7, 2.0, 8.4]), lihat: W(CB, [0.05, 0.1, 0]) },
      { t: t4 - 0.3, pos: W(CB, [2.5, 1.9, 8.5]), lihat: W(CB, [0.05, 0.1, 0]) },
      { t: t4 + 0.8, pos: W(CB, [1.6, 2.4, 8.9]), lihat: W(CB, [-0.3, 0.5, 0]) },
      { t: t5 - 0.3, pos: W(CB, [1.5, 2.4, 9.0]), lihat: W(CB, [-0.3, 0.5, 0]) },
      { t: t5 + 1.1, pos: W(PB, [1.0, 2.3, 7.4]), lihat: W(PB, [-0.6, -0.15, 0]) },
      { t: t6, pos: W(PB, [0.9, 2.2, 7.2]), lihat: W(PB, [-0.6, -0.15, 0]) },
      { t: t6 + 1.6, pos: [5.0, 2.8, 8.8], lihat: [-0.6, -0.8, -0.6] },
    ];
    K.kamera(t, kunciKamera); K.kamera(t, kunciKamera);
  };
}

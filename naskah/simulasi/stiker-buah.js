// Simulasi 3D: kode PLU pada stiker buah.
// Segmen: 0 hook (stiker menempel di apel), 1 PLU = price look-up, kasir mengetik kode di timbangan (sejak 1990),
// 2 produk biasa = 4 digit (rentang 3000/4000), 3 angka 9 di depan = organik, 4 mitos: 8 di depan = GMO (dibuka untuk umum),
// 5 dikelola IFPS (2001), buah-buah mengitari bola dunia, 6 penutup.
export default function (T, K, dunia, waktu) {
  const S = waktu.segmen, s = i => S[Math.min(i, S.length - 1)];
  K.lantai(0);
  const KODE = [4, 0, 1, 6];                     // apel merah (Red Delicious besar)

  // ---------- apel ----------
  const apelTex = K.kanvas(512, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#c9b04a'); g.addColorStop(0.1, '#b51a20'); g.addColorStop(0.5, '#c3242a'); g.addColorStop(0.92, '#a8161c'); g.addColorStop(1, '#7a1a14');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const r = K.acak(11);
    for (let i = 0; i < 70; i++) { c.strokeStyle = `rgba(${200 + r() * 40},${40 + r() * 50},${30 + r() * 20},${0.05 + r() * 0.12})`; c.lineWidth = 4 + r() * 14;
      const x = r() * w; c.beginPath(); c.moveTo(x, h * (0.1 + r() * 0.2)); c.lineTo(x + (r() - 0.5) * 20, h * (0.7 + r() * 0.3)); c.stroke(); }
    c.filter = 'blur(18px)'; for (let i = 0; i < 14; i++) { c.fillStyle = `rgba(${150 + r() * 60},20,25,0.35)`; c.beginPath(); c.arc(r() * w, h * (0.25 + r() * 0.6), 40 + r() * 60, 0, 7); c.fill(); } c.filter = 'none';
    for (let i = 0; i < 160; i++) { c.fillStyle = 'rgba(255,230,180,0.45)'; c.beginPath(); c.arc(r() * w, r() * h, 1 + r() * 1.5, 0, 7); c.fill(); }
  });
  function buatApel() {
    const g = new T.Group();
    const m = K.bahan('#ffffff', { kasar: 0.32 }); m.map = apelTex;
    const badan = K.lathe([[0, 0.12], [0.28, 0.03], [0.6, 0.06], [0.88, 0.25], [1.04, 0.55], [1.1, 0.9], [1.1, 1.2], [1.04, 1.5], [0.9, 1.75], [0.68, 1.92], [0.42, 1.95], [0.2, 1.86], [0.05, 1.78], [0, 1.76]], m);
    g.add(badan);
    const tangkai = K.tabung([[0, 1.74, 0], [0.03, 1.98, 0], [0.12, 2.16, 0]], 0.035, K.bahan('#5a3b1e', { kasar: 0.8 })); g.add(tangkai);
    const daun = K.bola(0.24, K.bahan('#3f9a3a', { kasar: 0.5 })); daun.scale.set(1, 0.12, 0.45); daun.position.set(0.3, 2.04, 0.02); daun.rotation.z = 0.4; g.add(daun);
    return g;
  }
  const apel = buatApel(); dunia.add(apel);

  // ---------- stiker: tekstur digambar ulang saat isinya berubah ----------
  const stikerTex = K.kanvas(1024, 640, () => {});
  const cv = stikerTex.image, cx = cv.getContext('2d');
  function gulung(c, v, x, y, w, h, warna) {     // angka gaya odometer: v boleh pecahan (sedang berputar)
    const a = Math.floor(v + 1e-6), f = v - a;
    c.save(); c.beginPath(); c.rect(x - w / 2, y - h / 2, w, h); c.clip(); c.fillStyle = warna;
    c.fillText(String(((a % 10) + 10) % 10), x, y - f * h); if (f > 0.001) c.fillText(String((((a + 1) % 10) + 10) % 10), x, y + (1 - f) * h);
    c.restore();
  }
  let kunciLama = '';
  function gambarStiker(st) {
    const kunci = JSON.stringify(st); if (kunci === kunciLama) return; kunciLama = kunci;
    const c = cx, w = cv.width, h = cv.height; c.clearRect(0, 0, w, h);
    const rx = 322 + (472 - 322) * st.lebar, ry = 266;
    c.fillStyle = '#1f6fd1'; c.beginPath(); c.ellipse(w / 2, h / 2, rx, ry, 0, 0, 7); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(w / 2, h / 2, rx - 26, ry - 26, 0, 0, 7); c.fill();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#1f6fd1'; c.font = 'bold 70px YSKBold'; c.fillText('APPLE', w / 2, h / 2 - 162);
    c.font = 'bold 272px YSKBold';
    const lebarDigit = 138, n = st.angka.length, mulaiX = w / 2 - ((n - 1) * lebarDigit) / 2 - (st.awalanAda ? (1 - st.awalan) * lebarDigit / 2 : 0);
    st.angka.forEach((d, i) => {
      const x = mulaiX + i * lebarDigit;
      if (d.sorot) { c.fillStyle = d.sorot; c.globalAlpha = 0.28; c.beginPath(); c.roundRect(x - 66, h / 2 - 135 + 26, 132, 250, 24); c.fill(); c.globalAlpha = 1; }
      c.globalAlpha = d.alfa ?? 1; gulung(c, d.v, x, h / 2 + 40, lebarDigit, 272, d.warna || '#16263f'); c.globalAlpha = 1;
    });
    if (st.kurung) {   // kurung di bawah empat digit terakhir
      const x0 = mulaiX + (n - 4) * lebarDigit - 60, x1 = mulaiX + (n - 1) * lebarDigit + 60, y = h / 2 + 182;
      c.strokeStyle = '#ffb000'; c.lineWidth = 14; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y - 22); c.lineTo(x0, y); c.lineTo(x1, y); c.lineTo(x1, y - 22); c.stroke();
    }
    stikerTex.needsUpdate = true;
  }
  const RS = 1.14, LEBAR = 1.3, TINGGI = LEBAR * 640 / 1024;
  const stikerMat = new T.MeshStandardMaterial({ map: stikerTex, transparent: true, alphaTest: 0.4, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -2 });
  const stiker = new T.Mesh(new T.SphereGeometry(RS, 48, 24, Math.PI / 2 - LEBAR / RS / 2, LEBAR / RS, Math.PI / 2 - TINGGI / RS / 2, TINGGI / RS), stikerMat);
  const porosStiker = new T.Group(); porosStiker.position.set(0, 1.05, 0); porosStiker.add(stiker); apel.add(porosStiker);

  // ---------- timbangan kasir + papan tombol ----------
  const timbangan = new T.Group(); dunia.add(timbangan);
  const abu = K.bahan('#5b6573', { kasar: 0.55 }), bajaT = K.bahan('#c9d1db', { logam: 0.8, kasar: 0.25 });
  const dasar = K.kotak(3.2, 0.78, 2.6, abu, { r: 0.12 }); dasar.position.y = 0.39; timbangan.add(dasar);
  const pelat = K.kotak(3.0, 0.08, 2.4, bajaT, { r: 0.03 }); pelat.position.y = 0.82; timbangan.add(pelat);
  const tiang = K.kotak(0.22, 1.7, 0.22, abu, { r: 0.04 }); tiang.position.set(2.05, 1.3, -0.95); timbangan.add(tiang);
  const panel = new T.Group(); panel.position.set(2.05, 2.25, -0.75); panel.rotation.set(-0.55, -0.45, 0); timbangan.add(panel);
  const papan = K.kotak(1.5, 1.95, 0.14, K.bahan('#2a323d', { kasar: 0.5 }), { r: 0.08 }); panel.add(papan);
  const layarTex = K.kanvas(512, 220, () => {}); const lc = layarTex.image.getContext('2d');
  let layarLama = '';
  function gambarLayar(b1, b2) {
    const k = b1 + '|' + b2; if (k === layarLama) return; layarLama = k;
    lc.fillStyle = '#0d2a1c'; lc.fillRect(0, 0, 512, 220); lc.fillStyle = '#58ffa8'; lc.textAlign = 'left'; lc.textBaseline = 'middle';
    lc.font = 'bold 92px YSKBold'; lc.fillText(b1, 28, 70); lc.font = 'bold 70px YSKBold'; lc.fillText(b2, 28, 165); layarTex.needsUpdate = true;
  }
  const layar = new T.Mesh(new T.PlaneGeometry(1.25, 0.54), new T.MeshBasicMaterial({ map: layarTex, toneMapped: false }));
  layar.position.set(0, 0.6, 0.075); panel.add(layar);
  const LABEL_TOMBOL = [['7', '8', '9'], ['4', '5', '6'], ['1', '2', '3'], ['C', '0', 'OK']];
  const tombol = {};
  LABEL_TOMBOL.forEach((baris, i) => baris.forEach((lb, j) => {
    const tex = K.kanvas(128, 104, (c, w, h) => { c.fillStyle = '#e9edf2'; c.fillRect(0, 0, w, h); c.fillStyle = lb === 'OK' ? '#1f9d55' : lb === 'C' ? '#d0382b' : '#16263f';
      c.font = `bold ${lb === 'OK' ? 60 : 78}px YSKBold`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(lb, w / 2, h / 2 + 4); });
    const b = new T.Mesh(new T.BoxGeometry(0.34, 0.27, 0.08), [abu, abu, abu, abu, new T.MeshStandardMaterial({ map: tex, roughness: 0.5 }), abu]);
    b.castShadow = true; b.position.set((j - 1) * 0.42, 0.05 - i * 0.33, 0.1); b.userData.z0 = 0.1; panel.add(b); tombol[lb] = b;
  }));

  // ---------- bola dunia + buah lain (segmen 5) ----------
  const duniaTex = K.kanvas(1024, 512, (c, w, h) => {
    c.fillStyle = '#1e6fc0'; c.fillRect(0, 0, w, h);
    const X = lon => (lon + 180) / 360 * w, Y = lat => (90 - lat) / 180 * h;
    c.fillStyle = '#4caf62';
    [[-100, 47, 32, 17, -0.3], [-80, 30, 12, 9, 0.5], [-60, -15, 14, 24, 0.25], [15, 50, 18, 8, 0], [22, 5, 20, 26, 0], [90, 47, 48, 17, 0], [78, 20, 8, 9, 0], [105, 15, 10, 8, 0],
      [134, -25, 17, 10, 0], [-42, 72, 12, 7, 0], [45, 25, 10, 8, 0], [120, 63, 25, 8, 0]].forEach(([lo, la, rx, ry, rot]) => {
      c.beginPath(); c.ellipse(X(lo), Y(la), rx / 360 * w, ry / 180 * h, rot, 0, 7); c.fill(); });
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 2;
    for (let lo = -180; lo <= 180; lo += 30) { c.beginPath(); c.moveTo(X(lo), 0); c.lineTo(X(lo), h); c.stroke(); }
    for (let la = -60; la <= 60; la += 30) { c.beginPath(); c.moveTo(0, Y(la)); c.lineTo(w, Y(la)); c.stroke(); }
  });
  const bumi = new T.Mesh(new T.SphereGeometry(1.0, 64, 32), new T.MeshStandardMaterial({ map: duniaTex, roughness: 0.6 })); bumi.castShadow = true;
  const porosBumi = new T.Group(); porosBumi.add(bumi); porosBumi.rotation.z = 0.41; dunia.add(porosBumi);
  const cincinBumi = K.torus(1.25, 0.025, K.bahan(K.warna.kuning, { pijar: 0.4 })); cincinBumi.rotation.x = Math.PI / 2 - 0.25; dunia.add(cincinBumi);
  function stikerKecil(teks) {
    const tex = K.kanvas(256, 160, (c, w, h) => { c.fillStyle = '#1f6fd1'; c.beginPath(); c.ellipse(w / 2, h / 2, 120, 72, 0, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(w / 2, h / 2, 108, 60, 0, 0, 7); c.fill(); c.fillStyle = '#16263f'; c.font = 'bold 72px YSKBold'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(teks, w / 2, h / 2 + 4); });
    return new T.Mesh(new T.PlaneGeometry(0.42, 0.26), new T.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.4, roughness: 0.5 }));
  }
  const pisang = new T.Group();
  const titikPisang = Array.from({ length: 9 }, (_, i) => { const a = -0.95 + i * 0.2375; return [Math.sin(a) * 1.0, 1.0 - Math.cos(a) * 1.0, 0]; });
  pisang.add(K.tabung(titikPisang, 0.2, K.bahan('#f2d23c', { kasar: 0.5 })));
  [0, 8].forEach(i => { const u = K.bola(0.09, K.bahan('#4a3520', { kasar: 0.8 })); u.position.set(...titikPisang[i]); pisang.add(u); });
  const sp = stikerKecil('4011'); sp.position.set(0, 0.0, 0.21); pisang.add(sp);
  const lemon = new T.Group();
  const lemonBadan = K.bola(0.45, K.bahan('#f5dc3a', { kasar: 0.6 })); lemonBadan.scale.set(1.3, 1, 1); lemon.add(lemonBadan);
  [-1, 1].forEach(sx => { const u = K.bola(0.1, K.bahan('#f5dc3a', { kasar: 0.6 })); u.position.x = sx * 0.6; lemon.add(u); });
  const jeruk = new T.Group(); jeruk.add(K.bola(0.5, K.bahan('#f08a1c', { kasar: 0.75 })));
  const kelopak = K.silinder(0.1, 0.06, 0.06, K.bahan('#3f7d2a')); kelopak.position.y = 0.5; jeruk.add(kelopak);
  const orbit = [pisang, lemon, jeruk]; orbit.forEach(o => dunia.add(o));

  // ---------- label & ikon ----------
  const lLookup = K.label('price look-up', { pos: [1.2, 3.75, -0.4], warna: K.warna.kuning }); dunia.add(lLookup);
  const l1990 = K.label('since 1990', { pos: [-0.9, 3.6, 0.4], warna: K.warna.biru }); dunia.add(l1990);
  const l4 = K.label('4 digits', { pos: [0, 3.2, 0.9], warna: K.warna.kuning }); dunia.add(l4);
  const l3000 = K.label('3xxx or 4xxx', { pos: [-0.35, 3.2, 0.9], ke: [-0.26, 1.88, 1.15], warna: K.warna.biru }); dunia.add(l3000);
  const lOrganik = K.label('9 in front = organic', { pos: [0, 3.2, 0.9], warna: K.warna.mint }); dunia.add(lOrganik);
  const daunIkon = K.ikon('🌱', 0.55); dunia.add(daunIkon);
  const lGMO = K.label('8 = GMO?', { pos: [0, 3.2, 0.9], warna: K.warna.koral }); dunia.add(lGMO);
  const lMitos = K.label('myth', { pos: [-0.5, 3.3, 0.9], warna: K.warna.koral, tinggi: 0.44 }); dunia.add(lMitos);
  const lUmum = K.label('opened for general use', { pos: [0.2, 0.45, 1.6], warna: K.warna.biru }); dunia.add(lUmum);
  const lIFPS = K.label('IFPS', { pos: [0, 3.45, 0], warna: K.warna.kuning, tinggi: 0.42 }); dunia.add(lIFPS);
  const l2001 = K.label('formed in 2001', { pos: [0, 0.35, 1.2], warna: K.warna.mint }); dunia.add(l2001);

  const Y_APEL = 0.88;
  return (t) => {
    const t1 = s(1).mulai, t2 = s(2).mulai, t3 = s(3).mulai, t4 = s(4).mulai, t5 = s(5).mulai, t6 = s(6).mulai;

    // ---------- timbangan naik dari lantai (segmen 1), turun saat segmen 5 ----------
    const naik = K.kunci(t, [[t1, 0], [t1 + 0.9, 1], [t5, 1], [t5 + 0.8, 0]]);
    timbangan.visible = naik > 0.01; timbangan.position.y = -2.6 * (1 - naik);
    // ---------- apel: di lantai -> di atas timbangan -> mengorbit bola dunia ----------
    const gO = [0, 2.1, -0.4], R = 1.6;
    const posOrbit = (i, k) => { const a = t * 0.7 + i * Math.PI / 2; return [gO[0] + R * Math.cos(a), gO[1] + 0.42 * Math.sin(a) + k, gO[2] + R * Math.sin(a)]; };
    const keOrbit = K.kunci(t, [[t5 + 0.2, 0], [t5 + 1.4, 1]]);
    const aBase = [0, Y_APEL * naik + 0.03 * Math.sin(t * 2.0) * (t < t1 ? 1 : 0), 0];
    const pO = posOrbit(0, -0.28);
    apel.position.set(aBase[0] + (pO[0] - aBase[0]) * keOrbit, aBase[1] + (pO[1] - aBase[1]) * keOrbit, aBase[2] + (pO[2] - aBase[2]) * keOrbit);
    apel.scale.setScalar(1 - 0.72 * keOrbit);
    apel.rotation.y = keOrbit > 0 ? t * 0.8 * keOrbit : 0.06 * Math.sin(t * 0.7);

    // ---------- stiker: terbang & menempel (hook) ----------
    const tempel = K.ease.out(K.prog(t, 0.5, 1.0));
    stiker.position.z = 1.6 * (1 - tempel); porosStiker.rotation.z = -2.2 * (1 - tempel); stiker.scale.setScalar(Math.max(0.001, 0.4 + 0.6 * tempel));
    stiker.visible = t >= 0.5;

    // ---------- isi stiker per segmen ----------
    const awalan = K.kunci(t, [[t3 + 0.4, 0], [t3 + 1.2, 1], [t5 - 0.2, 1], [t5 + 0.5, 0]]);   // digit kelima (9 atau 8)
    const vAwal = K.kunci(t, [[t4 + 0.4, 9], [t4 + 1.2, 8], [t5 - 0.2, 8], [t5 + 0.5, 9]]);
    const vSatu = K.kunci(t, [[t2 + 3.0, 4], [t2 + 3.6, 3], [t2 + 4.4, 3], [t2 + 5.0, 4]]);
    const hitung = t >= t2 + 0.5 && t < t2 + 2.9 ? Math.floor((t - t2 - 0.5) / 0.45) : -1;
    const angka = KODE.map((d, i) => ({ v: i === 0 ? vSatu : d, sorot: (hitung >= i && hitung < 5) || (i === 0 && t >= t2 + 2.9 && t < t3) ? '#ffb000' : null }));
    const pakaiAwalan = awalan > 0.001;
    const st = {
      lebar: awalan, awalan, awalanAda: pakaiAwalan, kurung: (t >= t2 + 0.5 && t < t3) || (t >= t3 + 1.2 && t < t4),
      angka: pakaiAwalan ? [{ v: vAwal, alfa: awalan, warna: t < t4 + 0.4 ? '#1f9d55' : '#d0382b', sorot: t >= t4 + 0.4 ? '#ff6b5b' : '#3ddc97' }, ...angka] : angka,
    };
    // bulatkan supaya kanvas hanya digambar ulang saat benar-benar berubah
    st.lebar = +st.lebar.toFixed(3); st.awalan = +st.awalan.toFixed(3); st.angka.forEach(d => { d.v = +d.v.toFixed(3); if (d.alfa !== undefined) d.alfa = +d.alfa.toFixed(3); });
    gambarStiker(st);

    // ---------- papan tombol: kasir mengetik 4 0 1 6 OK ----------
    const ketik = [['4', t1 + 2.0], ['0', t1 + 2.45], ['1', t1 + 2.9], ['6', t1 + 3.35], ['OK', t1 + 3.9]];
    Object.values(tombol).forEach(b => { b.position.z = b.userData.z0; });
    let ditekan = 0;
    ketik.forEach(([lb, tk]) => { const p = K.prog(t, tk, 0.22); if (t >= tk) ditekan++; tombol[lb].position.z = tombol[lb].userData.z0 - 0.05 * Math.sin(Math.PI * p); });
    const digitKetik = ketik.slice(0, Math.min(4, ditekan)).map(x => x[0]).join('');
    gambarLayar('PLU ' + digitKetik + (ditekan < 4 && t >= t1 + 1.2 && Math.floor(t * 3) % 2 ? '_' : ''), ditekan >= 5 ? 'APPLE  ✓' : '');

    // ---------- bola dunia & buah mengorbit (segmen 5, penutup) ----------
    const kb = K.ease.out(K.prog(t, t5 + 0.2, 0.8));
    porosBumi.visible = cincinBumi.visible = kb > 0.01;
    porosBumi.position.set(...gO); porosBumi.scale.setScalar(Math.max(0.001, kb)); bumi.rotation.y = t * 0.35;
    cincinBumi.position.set(gO[0], gO[1], gO[2]); cincinBumi.scale.setScalar(Math.max(0.001, kb));
    orbit.forEach((o, i) => {
      const p = posOrbit(i + 1, 0), k = K.ease.back(K.clamp((t - t5 - 0.6 - i * 0.25) / 0.5));
      o.visible = t >= t5 + 0.6 + i * 0.25; o.position.set(...p); o.scale.setScalar(Math.max(0.001, 0.62 * k)); o.rotation.set(0.3, t * 0.9 + i, 0.2);
    });
    // ikon tunas di samping stiker saat organik
    daunIkon.position.set(apel.position.x + 0.62, apel.position.y + 1.72, 1.2 + 0.05 * Math.sin(t * 3));
    daunIkon.visible = t >= t3 + 1.3 && t < t4; if (daunIkon.visible) K.muncul(daunIkon, t, t3 + 1.3, 0.45);

    // ---------- label ----------
    const tampil = (l, a, b) => { K.muncul(l, t, a, 0.45); if (t > b) K.hilang(l, t, b); };
    tampil(lLookup, t1 + 1.3, t2); tampil(l1990, t1 + 4.2, t2);
    tampil(l4, t2 + 0.6, t2 + 2.8); tampil(l3000, t2 + 3.0, t3);
    tampil(lOrganik, t3 + 1.2, t4);
    tampil(lGMO, t4 + 0.8, t4 + 3.6); tampil(lMitos, t4 + 3.7, t5); tampil(lUmum, t4 + 5.0, t5);
    tampil(lIFPS, t5 + 1.0, t6); tampil(l2001, t5 + 3.0, t6);

    // ---------- kamera ----------
    K.kamera(t, [
      { t: 0, pos: [0, 1.9, 9.6], lihat: [0, 0.95, 0] },
      { t: 1.8, pos: [0.2, 1.65, 6.9], lihat: [0, 1.0, 0.4] },
      { t: t1 - 0.2, pos: [0.3, 1.65, 6.7], lihat: [0, 1.0, 0.4] },
      { t: t1 + 1.0, pos: [-1.0, 4.6, 11.4], lihat: [0.55, 1.7, 0] },
      { t: t1 + 1.8, pos: [0.0, 4.6, 6.6], lihat: [1.6, 2.0, -0.6] },
      { t: t1 + 4.2, pos: [0.2, 4.6, 6.4], lihat: [1.6, 2.0, -0.6] },
      { t: t2 - 0.3, pos: [-0.6, 4.2, 11.0], lihat: [0.5, 1.75, 0] },
      { t: t2 + 0.6, pos: [0.0, 2.35, 7.6], lihat: [0, 1.8, 0.4] },
      { t: t3 - 0.2, pos: [0.2, 2.35, 7.4], lihat: [0, 1.8, 0.4] },
      { t: t3 + 0.6, pos: [-0.1, 2.3, 7.6], lihat: [0, 1.8, 0.4] },
      { t: t4 - 0.2, pos: [-0.2, 2.3, 7.5], lihat: [0, 1.8, 0.4] },
      { t: t4 + 0.6, pos: [0.25, 2.35, 7.6], lihat: [0, 1.8, 0.4] },
      { t: t5 - 0.2, pos: [0.3, 2.35, 7.7], lihat: [0, 1.8, 0.4] },
      { t: t5 + 1.2, pos: [0, 3.1, 12.2], lihat: [0, 1.85, -0.4] },
      { t: t6, pos: [0.4, 3.1, 12.0], lihat: [0, 1.85, -0.4] },
      { t: t6 + 1.5, pos: [0, 3.4, 14.0], lihat: [0, 1.8, -0.4] },
    ]);
  };
}

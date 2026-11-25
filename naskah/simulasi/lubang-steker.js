// Simulasi 3D: lubang kecil di bilah steker Amerika (NEMA).
// Segmen: 0 hook, 1 mitos tonjolan pengunci + lubang itu opsional, 2 alasan pabrik (ukuran & posisi tetap),
// 3 gembok kecil mencegah steker masuk, 4 stopkontak berpengait (sejak 1949), 5 pin ground lebih panjang, 6 penutup.
export default function (T, K, dunia, waktu) {
  const S = waktu.segmen, s = i => S[Math.min(i, S.length - 1)];
  const f = (i, p) => s(i).mulai + p * (s(i).akhir - s(i).mulai);     // titik waktu pecahan p di dalam segmen i
  K.lantai(-2.3);
  const DINDING = -2.13, LEPAS = -0.55, HX = -0.8, HY = 0.15, BZ = 0.4;  // muka stopkontak, posisi steker lepas, lubang bilah

  // ---- dinding + stopkontak ----
  const matDinding = K.bahan('#e9e2d3', { kasar: 0.85, opacity: 1 });
  const dinding = K.kotak(1.4, 4.6, 3.0, matDinding, { r: 0.04 }); dinding.position.set(-2.9, 0, 0); dunia.add(dinding);
  const matPelat = K.bahan('#f8f8f5', { kasar: 0.4, opacity: 1 });
  const pelat = K.kotak(0.08, 2.3, 1.5, matPelat, { r: 0.03 }); pelat.position.set(-2.17, -0.1, 0); dunia.add(pelat);
  const gelap = K.bahan('#14181e', { kasar: 0.6 });
  [BZ, -BZ].forEach(z => { const c = K.kotak(0.03, 0.5, 0.13, gelap, { r: 0.01 }); c.position.set(DINDING, HY, z); dunia.add(c); });
  const lubangG = K.silinder(0.15, 0.15, 0.03, gelap); lubangG.rotation.z = Math.PI / 2; lubangG.position.set(DINDING, -0.6, 0); dunia.add(lubangG);
  [0.85, -1.05].forEach(y => { const sk = K.silinder(0.06, 0.06, 0.03, K.bahan('#b9c0c9', { logam: 0.8, kasar: 0.3 })); sk.rotation.z = Math.PI / 2; sk.position.set(DINDING, y, 0); dunia.add(sk); });

  // ---- steker (titik asal grup = muka depan badan) ----
  const steker = new T.Group(); dunia.add(steker);
  const badan = K.kotak(1.3, 1.7, 1.6, K.bahan('#2a313c', { kasar: 0.5 }), { r: 0.3 }); badan.position.set(0.65, -0.1, 0); steker.add(badan);
  const leher = K.silinder(0.24, 0.34, 0.5, K.bahan('#2a313c', { kasar: 0.5 })); leher.rotation.z = Math.PI / 2; leher.position.set(1.5, -0.1, 0); steker.add(leher);
  const kabel = K.tabung([[1.6, -0.1, 0], [2.3, -0.1, 0], [2.9, -0.6, 0.1], [3.2, -1.6, 0.3], [3.3, -2.25, 0.6], [4.6, -2.25, 1.0]], 0.13, K.bahan('#1d232c', { kasar: 0.6 })); steker.add(kabel);
  const bilah = [BZ, -BZ].map(z => {
    const b = K.ekstrusi(K.persegiBulat(1.0, 0.4, 0.05, -0.5, HY), 0.09, K.bahan('#d9b45a', { logam: 0.85, kasar: 0.28 }), { lubang: [K.lingkaran(0.085, HX, HY)], bevelTebal: 0.012, bevelUkuran: 0.012 });
    b.position.z = z; steker.add(b); return b;
  });
  const matPin = K.bahan('#d9b45a', { logam: 0.85, kasar: 0.28 });
  const pin = K.silinder(0.12, 0.12, 1.18, matPin); pin.rotation.z = Math.PI / 2; pin.position.set(-0.59, -0.6, 0); steker.add(pin);
  const ujungPin = K.bola(0.12, matPin); ujungPin.position.set(-1.18, -0.6, 0); steker.add(ujungPin);
  // sumbat lubang (memperlihatkan bilah tanpa lubang)
  const sumbat = [BZ, -BZ].map(z => { const d = K.silinder(0.09, 0.09, 0.115, K.bahan('#d9b45a', { logam: 0.85, kasar: 0.28 })); d.rotation.x = Math.PI / 2; d.position.set(HX, HY, z); steker.add(d); return d; });
  // cincin penanda lubang
  const cincin = K.torus(0.15, 0.022, K.bahan(K.warna.kuning, { pijar: 1.0 })); cincin.position.set(HX, HY, BZ + 0.06); steker.add(cincin);
  // tonjolan pengunci "mitos" (4 bola yang menjepit lubang)
  const tonjol = [[BZ, 1], [BZ, -1], [-BZ, 1], [-BZ, -1]].map(([z, sisi]) => { const b = K.bola(0.08, K.bahan(K.warna.koral, { pijar: 0.7 })); steker.add(b); return [b, z, sisi]; });
  // gembok kecil lewat lubang bilah depan
  const gembok = new T.Group(); gembok.position.set(HX, -0.05, BZ); steker.add(gembok);
  const sengkang = K.torus(0.2, 0.04, K.bahan('#e8ecf2', { logam: 0.9, kasar: 0.2 })); sengkang.rotation.y = Math.PI / 2; gembok.add(sengkang);
  const badanGembok = K.kotak(0.3, 0.4, 0.56,K.bahan(K.warna.koral, { kasar: 0.35, pijar: 0.25 }), { r: 0.05 }); badanGembok.position.set(0, -0.33, 0); gembok.add(badanGembok);
  const lubangKunci = K.silinder(0.045, 0.045, 0.02, gelap); lubangKunci.rotation.z = Math.PI / 2; lubangKunci.position.set(-0.155, -0.36, 0); gembok.add(lubangKunci);
  // bidang penanda ujung bilah (segmen 5)
  const garis = K.kotak(0.02, 1.25, 1.25, K.bahan(K.warna.koral, { pijar: 1.1, opacity: 0.85 }), { r: 0.005 }); garis.position.set(-1.0, -0.2, 0); steker.add(garis);

  // ---- pengait di dalam stopkontak (segmen 4) ----
  const kait = [1, -1].map(sisi => { const k = K.silinder(0.06, 0.06, 0.5, K.bahan(K.warna.koral, { pijar: 0.9 })); k.rotation.x = Math.PI / 2; dunia.add(k); return [k, sisi]; });
  const panahTarik = K.panah(K.warna.mint, { tebal: 0.06 }); dunia.add(panahTarik);
  const panahMasuk = K.panah(K.warna.biru, { tebal: 0.06 }); dunia.add(panahMasuk);
  const panahPin = K.panah(K.warna.mint, { tebal: 0.035 }); dunia.add(panahPin);

  // ---- label ----
  const L = (teks, pos, warna, o = {}) => { const l = K.label(teks, { pos, warna, ...o }); dunia.add(l); return l; };
  const lLubang = L('tiny hole', [-1.1, 0.95, 0.5], K.warna.kuning, { ke: [LEPAS + HX, HY + 0.12, BZ] });
  const lMitos = L('locking bumps?', [-1.35, 0.95, 0.5], K.warna.koral);
  const lOpsional = L('optional', [-1.35, 0.95, 0.5], K.warna.mint);
  const lPabrik = L('factory convenience', [-1.3, 0.8, 0.5], K.warna.kuning);
  const lUkuran = L('fixed size', [-1.3, -0.35, 0.6], K.warna.mint);
  const lGembok = L('padlock', [-1.9, 1.0, 0.6], K.warna.koral);
  const lBlokir = L("can't plug in", [-1.7, 1.0, 0.6], K.warna.koral);
  const lKait = L('latch', [-2.9, 0.9, 1.3], K.warna.koral);
  const lTahun = L('since 1949', [-2.0, 1.5, -0.6], K.warna.kuning);
  const lGround = L('ground first', [-1.3, -1.35, 0.4], K.warna.mint);
  const lPanjang = L('1/8 in longer', [-1.35, 0.95, 0.4], K.warna.koral);
  const tampil = (l, t, a, b) => { K.muncul(l, t, a, 0.45); if (t > b) K.hilang(l, t, b); };

  return (t) => {
    const t1 = s(1).mulai, t2 = s(2).mulai, t3 = s(3).mulai, t4 = s(4).mulai, t5 = s(5).mulai, t6 = s(6).mulai;
    const BLOK = DINDING + 0.8 + 0.15;                               // gembok menabrak muka stopkontak
    // posisi steker
    let gx = K.kunci(t, [[f(3, 0.38), LEPAS], [f(3, 0.6), BLOK], [t4 - 0.4, BLOK], [t4 + 0.2, LEPAS], [f(4, 0.12), LEPAS], [f(4, 0.4), DINDING],
      [t5 - 0.1, DINDING], [t5 + 0.9, LEPAS]]);
    if (t > f(3, 0.6) && t < t4 - 0.4) gx += 0.035 * Math.max(0, Math.sin((t - f(3, 0.6)) * 7)) * K.clamp(1 - (t - f(3, 0.6)) / 2.5);   // mentok, memantul
    const tarik = t > f(4, 0.62) && t < t5 - 0.3;
    if (tarik) gx += 0.03 * Math.max(0, Math.sin((t - f(4, 0.62)) * 9));
    steker.position.x = gx;

    // hook + segmen 2: cincin penanda lubang
    cincin.visible = t < t1 || (t >= t2 && t < t3); if (cincin.visible) K.denyut(cincin, t, K.warna.kuning, 1.4);
    tampil(lLubang, t, 1.3, t1 - 0.1);
    // segmen 1: tonjolan "mitos" mendekat, lalu lubang tertutup = opsional
    const jepit = K.kunci(t, [[t1 + 0.2, 0.42], [f(1, 0.3), 0.1], [f(1, 0.5), 0.1], [f(1, 0.6), 0.42]]);
    tonjol.forEach(([b, z, sisi]) => { b.visible = t >= t1 + 0.1 && t < f(1, 0.6); b.position.set(HX, HY, z + sisi * jepit); });
    const tutup = K.kunci(t, [[f(1, 0.6), 0], [f(1, 0.75), 1], [t2 - 0.2, 1], [t2 + 0.3, 0]]);
    sumbat.forEach(d => { d.visible = tutup > 0.02; d.scale.set(tutup, 1, tutup); });
    tampil(lMitos, t, t1 + 0.4, f(1, 0.55)); tampil(lOpsional, t, f(1, 0.68), t2 - 0.1);
    // segmen 2: alasan pabrik
    tampil(lPabrik, t, t2 + 0.5, t3 - 0.1); tampil(lUkuran, t, f(2, 0.55), t3 - 0.1);
    // segmen 3: gembok
    gembok.visible = t >= t3 + 0.3 && t < t4 + 0.1;
    if (gembok.visible) { K.muncul(gembok, t, t3 + 0.3, 0.5); if (t > t4 - 0.4) K.hilang(gembok, t, t4 - 0.4); }
    panahMasuk.atur([gx + 1.1, 1.0, 0], [gx + 0.1, 1.0, 0], t >= f(3, 0.36) && t < t4 - 0.4 ? K.kunci(t, [[f(3, 0.36), 0], [f(3, 0.5), 1]]) : 0);
    tampil(lGembok, t, t3 + 0.7, f(3, 0.55)); tampil(lBlokir, t, f(3, 0.65), t4 - 0.3);
    // segmen 4: dinding tembus pandang, pengait masuk ke lubang
    const tembus = K.kunci(t, [[t4 + 0.1, 1], [f(4, 0.15), 0.2], [t5 - 0.2, 0.2], [t5 + 0.6, 1]]);
    [matDinding, matPelat].forEach(m => { m.opacity = m === matPelat ? Math.min(1, tembus + 0.25) : tembus; m.depthWrite = tembus > 0.95; });
    const masuk = K.kunci(t, [[f(4, 0.42), 0.75], [f(4, 0.55), 0.2], [t5 - 0.45, 0.2], [t5 - 0.15, 0.75]]);
    kait.forEach(([k, sisi]) => { k.visible = t >= f(4, 0.2) && t < t5; k.position.set(DINDING + HX, HY, sisi * (BZ + masuk)); if (k.visible) K.denyut(k, t, K.warna.koral, 1.3); });
    panahTarik.atur([-1.6, 1.15, 0], [-0.5, 1.15, 0], tarik ? K.kunci(t, [[f(4, 0.62), 0], [f(4, 0.72), 1]]) : 0);
    tampil(lKait, t, f(4, 0.5), t5 - 0.2); tampil(lTahun, t, t4 + 0.6, t5 - 0.2);
    // segmen 5: pin ground lebih panjang
    const s5 = t >= t5 + 1.0 && t < t6;
    garis.visible = s5; if (s5) K.muncul(garis, t, t5 + 1.0, 0.4);
    if (s5) K.denyut(pin, t, K.warna.mint, 0.9); else matPin.emissiveIntensity = 0;
    panahPin.atur([gx - 1.0, -0.98, 0.25], [gx - 1.3, -0.98, 0.25], s5 ? K.kunci(t, [[t5 + 1.4, 0], [t5 + 1.9, 1]]) : 0);
    tampil(lPanjang, t, t5 + 1.4, t6 - 0.1); tampil(lGround, t, f(5, 0.55), t6 - 0.1);

    // kamera
    K.kamera(t, [
      { t: 0, pos: [1.5, 2.0, 11.5], lihat: [-0.7, -0.3, 0] },
      { t: 1.3, pos: [1.4, 1.9, 11.2], lihat: [-0.7, -0.3, 0] },
      { t: 2.6, pos: [0.3, 1.0, 6.8], lihat: [-1.1, 0.0, 0] },
      { t: t1, pos: [0.1, 1.1, 6.6], lihat: [-1.15, 0.0, 0.1] },
      { t: t2 - 0.2, pos: [-0.2, 1.3, 6.4], lihat: [-1.15, 0.0, 0.1] },
      { t: t2 + 0.9, pos: [-0.8, 0.5, 4.8], lihat: [-1.2, 0.08, 0.4] },
      { t: t3 - 0.2, pos: [-1.0, 0.5, 4.6], lihat: [-1.2, 0.08, 0.4] },
      { t: t3 + 0.8, pos: [-0.2, 1.5, 6.6], lihat: [-1.35, -0.15, 0.3] },
      { t: t4 - 0.3, pos: [-0.4, 1.4, 6.4], lihat: [-1.5, -0.15, 0.3] },
      { t: t4 + 0.9, pos: [-1.2, 4.8, 7.0], lihat: [-2.2, -0.1, 0] },
      { t: t5 - 0.2, pos: [-1.5, 4.5, 6.7], lihat: [-2.2, -0.1, 0] },
      { t: t5 + 1.1, pos: [-0.2, 0.3, 7.2], lihat: [-1.1, -0.3, 0] },
      { t: t6 - 0.2, pos: [-0.3, 0.2, 7.0], lihat: [-1.1, -0.3, 0] },
      { t: t6 + 1.3, pos: [1.5, 2.0, 11.5], lihat: [-0.7, -0.3, 0] },
    ]);
  };
}

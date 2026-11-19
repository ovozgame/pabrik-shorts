// Simulasi 3D: lesung (dimple) bola golf.
// Segmen: 0 hook, 1 bola mulus: aliran lepas lebih awal, jejak lebar, 2 lesung membuat lapisan udara turbulen & menempel lebih lama,
// 3 jejak menyempit, hambatan turun, 4 backspin memberi gaya angkat, 5 300-500 lesung / paten 1905, 6 penutup.
export default function (T, K, dunia, waktu) {
  const S = waktu.segmen, s = i => S[Math.min(i, S.length - 1)];
  K.lantai(-3.4);
  const R = 1.4, PI = Math.PI;

  // ---- bola + lesung ----
  const bola = new T.Group(); dunia.add(bola);
  const kulit = K.bola(R, K.bahan('#f6f7f9', { kasar: 0.3 })); bola.add(kulit);
  const N = 340, lesung = new T.InstancedMesh(new T.CircleGeometry(0.105, 14), new T.MeshStandardMaterial({ color: '#aab1bc', roughness: 0.6 }), N);
  { const M = new T.Matrix4(), P = new T.Vector3(), Q = new T.Quaternion(), Z = new T.Vector3(0, 0, 1), U = new T.Vector3(), satu = new T.Vector3(1, 1, 1);
    for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + 0.5) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996323;
      U.set(Math.cos(a) * r, y, Math.sin(a) * r); P.copy(U).multiplyScalar(R + 0.004); Q.setFromUnitVectors(Z, U); M.compose(P, Q, satu); lesung.setMatrixAt(i, M); } }
  bola.add(lesung);
  // garis merah supaya putaran bola terlihat
  const garis = K.torus(R + 0.003, 0.012, K.bahan(K.warna.merah, { kasar: 0.4 })); garis.rotation.y = PI / 2; bola.add(garis);

  // ---- aliran udara (dari kiri ke kanan) ----
  const atas = (pts) => pts.map(([x, y]) => [x, y, 0]), bawah = (pts) => pts.map(([x, y]) => [x, -y, 0]);
  const opsi = (warna) => ({ jumlah: 34, warna, ukuran: 0.055, kecepatan: 0.3, sebar: 0.1 });
  const jalurMulus = [[-3.6, 0.45], [-2.2, 0.8], [-0.9, 1.5], [0.1, 1.75], [1.4, 1.85], [3.6, 1.9]];
  const jalurLesung = [[-3.6, 0.45], [-2.2, 0.8], [-0.9, 1.5], [0.5, 1.55], [1.35, 0.95], [2.2, 0.6], [3.6, 0.5]];
  const mulus = [K.aliran(atas(jalurMulus), opsi('#bfe3ff')), K.aliran(bawah(jalurMulus), opsi('#bfe3ff'))];
  const nempel = [K.aliran(atas(jalurLesung), opsi(K.warna.mint)), K.aliran(bawah(jalurLesung), opsi(K.warna.mint))];
  const spin = [K.aliran([[-3.6, 0.45, 0], [-2.2, 0.8, 0], [-0.9, 1.5, 0], [0.6, 1.5, 0], [1.5, 0.7, 0], [2.4, -0.2, 0], [3.6, -1.0, 0]], opsi(K.warna.mint)),
    K.aliran([[-3.6, -0.45, 0], [-2.2, -0.8, 0], [-0.9, -1.5, 0], [0.4, -1.65, 0], [1.6, -1.5, 0], [2.6, -1.6, 0], [3.6, -1.9, 0]], opsi(K.warna.mint))];
  const luar = [K.aliran([[-3.6, 2.5, 0], [0, 2.75, 0], [3.6, 2.6, 0]], opsi('#bfe3ff')), K.aliran([[-3.6, -2.5, 0], [0, -2.75, 0], [3.6, -2.6, 0]], opsi('#bfe3ff'))];
  [...mulus, ...nempel, ...spin, ...luar].forEach(a => dunia.add(a));
  // lapisan turbulen tipis yang menempel di permukaan (segmen 2)
  const busur = (a0, a1, r) => Array.from({ length: 7 }, (_, i) => { const a = a0 + (a1 - a0) * i / 6; return [-Math.cos(a) * r, Math.sin(a) * r, 0.25]; });
  const turbulen = K.aliran(busur(0.5, 2.3, R + 0.13), { jumlah: 60, warna: K.warna.kuning, ukuran: 0.04, kecepatan: 0.5, sebar: 0.16 }); dunia.add(turbulen);
  // jejak (wake) bertekanan rendah di belakang bola
  const jejak = K.bola(1, K.bahan(K.warna.koral, { opacity: 0.3, pijar: 0.25 })); jejak.castShadow = false; dunia.add(jejak);
  const pusaran = K.aliran([[1.5, 0.9, 0], [2.4, -0.7, 0], [3.0, 0.8, 0], [3.5, -0.6, 0]], { jumlah: 40, warna: K.warna.koral, ukuran: 0.05, kecepatan: 0.35, sebar: 1.1 }); dunia.add(pusaran);

  const panahHambat = K.panah(K.warna.koral, { tebal: 0.09 }), panahAngkat = K.panah(K.warna.mint, { tebal: 0.1 }); dunia.add(panahHambat, panahAngkat);
  const lLesung = K.label('dimples', { pos: [0.3, 2.3, 0.6], ke: [0.45, 0.85, 1.0] }); dunia.add(lLesung);
  const lMulus = K.label('smooth ball', { pos: [-0.6, 2.9, 0], warna: '#ffffff', tinggi: 0.5 }); dunia.add(lMulus);
  const lLebar = K.label('wide wake', { pos: [2.2, -2.6, 0], warna: K.warna.koral, tinggi: 0.5 }); dunia.add(lLebar);
  const lTurbulen = K.label('turbulent layer', { pos: [-0.2, 2.35, 0.3], warna: K.warna.kuning, tinggi: 0.4 }); dunia.add(lTurbulen);
  const lSempit = K.label('narrow wake', { pos: [2.2, -1.9, 0], warna: K.warna.mint, tinggi: 0.5 }); dunia.add(lSempit);
  const lHambat = K.label('less drag', { pos: [-0.4, 2.9, 0], warna: K.warna.kuning, tinggi: 0.5 }); dunia.add(lHambat);
  const lSpin = K.label('backspin', { pos: [-1.0, -2.3, 0], warna: K.warna.kuning, tinggi: 0.5 }); dunia.add(lSpin);
  const lAngkat = K.label('lift', { pos: [0.9, 3.0, 0], warna: K.warna.mint, tinggi: 0.5 }); dunia.add(lAngkat);
  const lJumlah = K.label('300–500 dimples', { pos: [0, 2.2, 0], warna: K.warna.kuning, tinggi: 0.4 }); dunia.add(lJumlah);
  const lPaten = K.label('patented 1905', { pos: [0, -2.0, 0], warna: '#ffffff', tinggi: 0.4 }); dunia.add(lPaten);

  return (t) => {
    const t1 = s(1).mulai, t2 = s(2).mulai, t3 = s(3).mulai, t4 = s(4).mulai, t5 = s(5).mulai, t6 = s(6).mulai;
    // lesung tenggelam (bola mulus) di segmen 1, muncul lagi di segmen 2
    lesung.scale.setScalar(K.kunci(t, [[t1 - 0.3, 1], [t1 + 0.3, 0.98], [t2 - 0.1, 0.98], [t2 + 0.6, 1]]));
    garis.visible = t >= t4 - 0.3 && t < t5 + 0.3;
    // putaran: pelan saat pamer, backspin cepat di segmen 4 (atas bola bergerak searah udara)
    bola.rotation.z = t >= t4 ? -(Math.min(t, t5) - t4) * 4.5 : 0;
    bola.rotation.y = t < t1 ? t * 0.7 : t >= t5 ? (t - t5) * 0.6 : 0;

    // aliran: mulus (lepas awal) -> menempel -> berbelok ke bawah karena backspin
    const kMulus = K.kunci(t, [[t1 + 0.2, 0], [t1 + 0.8, 1], [t2 + 0.3, 1], [t2 + 0.9, 0]]);
    const kNempel = K.kunci(t, [[t2 + 0.5, 0], [t2 + 1.1, 1], [t4 - 0.1, 1], [t4 + 0.5, 0]]);
    const kSpin = K.kunci(t, [[t4 + 0.2, 0], [t4 + 0.8, 1], [t5 - 0.2, 1], [t5 + 0.3, 0]]);
    const kLuar = K.kunci(t, [[t1 + 0.2, 0], [t1 + 0.8, 1], [t2 + 0.1, 1], [t2 + 0.6, 0], [t3 + 0.2, 0], [t3 + 0.8, 1], [t5 - 0.2, 1], [t5 + 0.3, 0]]);
    mulus.forEach(a => a.perbarui(t, kMulus)); nempel.forEach(a => a.perbarui(t, kNempel)); spin.forEach(a => a.perbarui(t, kSpin)); luar.forEach(a => a.perbarui(t, kLuar));
    turbulen.perbarui(t, K.kunci(t, [[t2 + 0.3, 0], [t2 + 0.9, 1], [t3 - 0.2, 1], [t3 + 0.3, 0]]));
    // jejak: lebar -> sempit -> miring ke bawah
    const tampilJejak = K.kunci(t, [[t1 + 0.6, 0], [t1 + 1.3, 1], [t5 - 0.3, 1], [t5 + 0.2, 0]]);
    const tinggi = K.kunci(t, [[t2 + 0.8, 1.75], [t3 + 0.8, 0.55]]);
    const turun = K.kunci(t, [[t4 + 0.2, 0], [t4 + 1.0, 1]]);
    jejak.visible = tampilJejak > 0.01; jejak.scale.set(1.25 * tampilJejak, tinggi * tampilJejak, 0.8 * tampilJejak);
    jejak.position.set(2.5, -0.75 * turun, 0); jejak.rotation.z = -0.45 * turun;
    pusaran.perbarui(t, tampilJejak * K.kunci(t, [[t2 + 0.8, 1], [t3 + 0.8, 0.0]]));
    // panah hambatan (memendek) dan gaya angkat
    const pjHambat = K.kunci(t, [[t1 + 1.6, 0], [t1 + 2.3, 1], [t3 + 0.6, 1], [t3 + 1.6, 0.45], [t4 - 0.3, 0.45], [t4, 0]]);
    panahHambat.atur([0.2, -2.2, 0.4], [3.0, -2.2, 0.4], t < t3 + 0.2 ? pjHambat * (t < t2 ? 1 : 0) : pjHambat);
    panahAngkat.atur([0, R + 0.15, 0], [0, R + 1.5, 0], K.kunci(t, [[t4 + 1.0, 0], [t4 + 1.7, 1], [t5 - 0.3, 1], [t5, 0]]));

    // label
    K.muncul(lLesung, t, 1.2, 0.45); if (t > t1 - 0.3) K.hilang(lLesung, t, t1 - 0.3);
    K.muncul(lMulus, t, t1 + 0.4, 0.45); if (t > t2 - 0.2) K.hilang(lMulus, t, t2 - 0.2);
    K.muncul(lLebar, t, t1 + 2.4, 0.45); if (t > t2 - 0.2) K.hilang(lLebar, t, t2 - 0.2);
    K.muncul(lTurbulen, t, t2 + 1.2, 0.45); if (t > t3 - 0.2) K.hilang(lTurbulen, t, t3 - 0.2);
    K.muncul(lSempit, t, t3 + 1.0, 0.45); if (t > t4 - 0.2) K.hilang(lSempit, t, t4 - 0.2);
    K.muncul(lHambat, t, t3 + 1.8, 0.45); if (t > t4 - 0.2) K.hilang(lHambat, t, t4 - 0.2);
    K.muncul(lSpin, t, t4 + 0.5, 0.45); if (t > t5 - 0.2) K.hilang(lSpin, t, t5 - 0.2);
    K.muncul(lAngkat, t, t4 + 1.7, 0.45); if (t > t5 - 0.2) K.hilang(lAngkat, t, t5 - 0.2);
    K.muncul(lJumlah, t, t5 + 0.5, 0.45); if (t > t6 - 0.2) K.hilang(lJumlah, t, t6 - 0.2);
    K.muncul(lPaten, t, t5 + (t6 - t5) * 0.5, 0.45); if (t > t6 - 0.2) K.hilang(lPaten, t, t6 - 0.2);

    K.kamera(t, [
      { t: 0, pos: [1.5, 0.6, 12.5], lihat: [0, -0.3, 0] },
      { t: t1 - 0.4, pos: [0.6, 0.3, 11.0], lihat: [0, -0.3, 0] },
      { t: t1 + 0.8, pos: [0.8, 0.2, 21], lihat: [0.8, -0.9, 0] },
      { t: t2 - 0.2, pos: [0.8, 0.2, 21], lihat: [0.8, -0.9, 0] },
      { t: t2 + 0.8, pos: [-0.6, 1.6, 9.0], lihat: [0, 0.2, 0] },
      { t: t3 - 0.3, pos: [-0.3, 1.5, 9.4], lihat: [0, 0.2, 0] },
      { t: t3 + 0.7, pos: [0.8, 0.2, 21], lihat: [0.8, -0.9, 0] },
      { t: t5 - 0.3, pos: [0.8, 0.4, 21.5], lihat: [0.8, -0.9, 0] },
      { t: t5 + 0.7, pos: [1.2, 0.5, 11.5], lihat: [0, -0.3, 0] },
      { t: t6, pos: [0.6, 0.4, 11.8], lihat: [0, -0.3, 0] },
      { t: t6 + 2.0, pos: [0, 0.6, 12.5], lihat: [0, -0.3, 0] },
    ]);
  };
}

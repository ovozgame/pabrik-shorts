// Simulasi 3D: lekukan pipa (trap) di bawah wastafel.
// Segmen: 0 hook, 1 air tertinggal di lekukan, 2 air itu menyekat gas got, 3 air baru mendorong air lama (sekat diperbarui),
// 4 cincin/koin tertangkap di lekukan, 5 trap bentuk S tahun 1775; trap kering = bau masuk, 6 penutup.
export default function (T, K, dunia, waktu) {
  const S = waktu.segmen, s = i => S[Math.min(i, S.length - 1)];
  K.lantai(-4.2);
  const PI = Math.PI;
  const z3 = (pts) => pts.map(([x, y]) => [x, y, 0]);

  // ---- bak wastafel + keran ----
  const bak = K.lathe([[0.2, 1.5], [0.95, 1.68], [1.2, 2.25], [1.28, 2.25], [1.02, 1.6], [0.24, 1.42]], K.bahan('#f3f5f8', { kasar: 0.2, duaSisi: true }));
  bak.position.x = -0.8; dunia.add(bak);
  const krom = K.bahan('#cfd5dd', { logam: 0.9, kasar: 0.18 });
  const keran = K.tabung([[0.15, 2.2, 0], [0.15, 2.85, 0], [-0.15, 3.1, 0], [-0.65, 3.02, 0], [-0.8, 2.8, 0]], 0.085, krom); dunia.add(keran);

  // ---- pipa (kaca supaya isi terlihat) ----
  const jalur = [[-0.8, 1.45], [-0.8, 0.3], [-0.8, -0.7], [-0.63, -1.14], [-0.3, -1.3], [0.03, -1.14], [0.2, -0.7], [0.2, -0.15], [0.38, 0.24], [0.85, 0.36], [1.5, 0.3], [1.92, 0.08], [2.05, -0.5], [2.05, -1.8], [2.05, -4.0]];
  const pipa = K.tabung(z3(jalur), 0.23, K.bahan('#d9ecff', { kaca: true, opacity: 0.26 }), { seg: 160 }); pipa.castShadow = false; dunia.add(pipa);
  // mur sambungan supaya terbaca sebagai pipa ledeng
  [[-0.8, 0.5, 0], [0.2, -0.2, 0], [1.55, 0.29, PI / 2]].forEach(([x, y, rz]) => { const m = K.silinder(0.29, 0.29, 0.16, K.bahan('#e8ecf1', { kasar: 0.35 })); m.position.set(x, y, 0); m.rotation.z = rz; dunia.add(m); });
  // sorotan lekukan (segmen hook)
  const sorot = K.tabung(z3(jalur.slice(2, 7)), 0.26, K.bahan(K.warna.kuning, { opacity: 0.0, pijar: 1 }), { seg: 60 }); sorot.castShadow = false; dunia.add(sorot);

  // ---- air sekat di lekukan (dipotong bidang datar = permukaan air) ----
  const airMat = K.bahan('#2f8fe6', { kasar: 0.15, pijar: 0.35, opacity: 0.92 });
  const air = K.tabung(z3([[-0.8, 0.5], [-0.8, -0.7], [-0.63, -1.14], [-0.3, -1.3], [0.03, -1.14], [0.2, -0.7], [0.2, 0.5]]), 0.185, airMat, { seg: 90 }); air.castShadow = false; dunia.add(air);
  const permukaan = K.potong(air, [0, -1, 0], 0.1);

  // ---- aliran ----
  const kucur = K.aliran(z3([[-0.8, 2.75], [-0.8, 2.0], [-0.8, 1.45]]), { jumlah: 22, warna: '#7cc4ff', ukuran: 0.06, kecepatan: 1.1, sebar: 0.06 }); dunia.add(kucur);
  const arus = K.aliran(z3(jalur), { jumlah: 90, warna: '#7cc4ff', ukuran: 0.065, kecepatan: 0.3, sebar: 0.12 }); dunia.add(arus);
  const jalurGas = [[2.05, -4.0], [2.05, -1.8], [2.05, -0.5], [1.92, 0.08], [1.5, 0.3], [0.85, 0.36], [0.42, 0.3], [0.24, 0.2]];
  const gas = K.aliran(z3(jalurGas), { jumlah: 50, warna: '#b9d63c', ukuran: 0.06, kecepatan: 0.22, sebar: 0.13 }); dunia.add(gas);
  const gasLolos = K.aliran(z3(jalur.slice().reverse().concat([[-0.8, 2.3], [-0.6, 3.2]])), { jumlah: 80, warna: '#b9d63c', ukuran: 0.06, kecepatan: 0.16, sebar: 0.13 }); dunia.add(gasLolos);
  const sekat = K.silinder(0.3, 0.3, 0.04, K.bahan(K.warna.koral, { pijar: 1.2 })); sekat.position.set(0.2, 0.13, 0); dunia.add(sekat);

  // ---- cincin yang jatuh ----
  const cincin = K.torus(0.15, 0.045, K.bahan('#ffc93c', { logam: 0.6, kasar: 0.25, pijar: 0.6 })); cincin.material.depthTest = false; cincin.material.transparent = true; cincin.renderOrder = 8; cincin.castShadow = false; dunia.add(cincin);

  const lLekuk = K.label('the bend', { pos: [-1.6, -0.3, 0.4], ke: [-0.5, -1.2, 0.2] }); dunia.add(lLekuk);
  const lTrap = K.label('trap', { pos: [-1.5, -0.6, 0.4], warna: K.warna.kuning }); dunia.add(lTrap);
  const lSisa = K.label('water stays', { pos: [0.9, -1.2, 0.4], ke: [-0.1, -1.2, 0.2], warna: K.warna.biru }); dunia.add(lSisa);
  const lGas = K.label('sewer gas', { pos: [1.1, -1.5, 0.4], ke: [2.0, -1.2, 0.2], warna: '#b9d63c' }); dunia.add(lGas);
  const lSekat = K.label('water seal', { pos: [-0.6, 0.75, 0.4], ke: [0.2, 0.13, 0.2], warna: K.warna.koral }); dunia.add(lSekat);
  const lBaru = K.label('seal renewed', { pos: [0.9, -1.3, 0.4], warna: K.warna.mint }); dunia.add(lBaru);
  const lTangkap = K.label('caught here', { pos: [0.9, -1.0, 0.4], ke: [-0.3, -1.4, 0.2], warna: K.warna.kuning }); dunia.add(lTangkap);
  const lTahun = K.label('S-trap, 1775', { pos: [-1.3, -0.4, 0.4], warna: '#ffffff' }); dunia.add(lTahun);
  const lKering = K.label('dry trap', { pos: [0.9, -1.4, 0.4], ke: [-0.1, -1.2, 0.2], warna: K.warna.koral }); dunia.add(lKering);
  const lBau = K.label('smell gets in', { pos: [0.6, 1.2, 0.4], warna: '#b9d63c' }); dunia.add(lBau);

  return (t) => {
    const t1 = s(1).mulai, t2 = s(2).mulai, t3 = s(3).mulai, t4 = s(4).mulai, t5 = s(5).mulai, t6 = s(6).mulai;
    const d5 = t6 - t5;
    // hook: sorot lekukan
    sorot.material.opacity = t < t1 ? 0.14 + 0.12 * Math.sin(t * 6) : 0; sorot.visible = t < t1;
    // air mengalir: sebentar di awal segmen 1, lalu penuh di segmen 3
    const alir = Math.max(K.kunci(t, [[t1, 0], [t1 + 0.4, 1], [t1 + 2.0, 1], [t1 + 2.8, 0]]), K.kunci(t, [[t3, 0], [t3 + 0.5, 1], [t4 - 0.8, 1], [t4 - 0.1, 0]]),
      K.kunci(t, [[t6, 0], [t6 + 0.4, 1], [t6 + 1.6, 1], [t6 + 2.2, 0]]));
    kucur.perbarui(t, alir); arus.perbarui(t, alir);
    // permukaan air sekat: turun (mengering) di paruh kedua segmen 5, terisi lagi di penutup
    permukaan.constant = K.kunci(t, [[t5 + d5 * 0.45, 0.1], [t5 + d5 * 0.7, -1.6], [t6 + 0.2, -1.6], [t6 + 0.9, 0.1]]);
    air.visible = permukaan.constant > -1.5;
    airMat.emissiveIntensity = t >= t1 + 2.6 && t < t2 ? 0.5 + 0.4 * Math.sin(t * 6) : t >= t3 && t < t4 ? 0.5 + 0.3 * Math.sin(t * 8) : 0.35;
    // gas got: tertahan di sekat (segmen 2), lolos kalau trap kering (akhir segmen 5)
    gas.perbarui(t, Math.max(K.kunci(t, [[t2 + 0.2, 0], [t2 + 0.8, 1], [t3 - 0.4, 1], [t3, 0]]), K.kunci(t, [[t5 + d5 * 0.3, 0], [t5 + d5 * 0.45, 1], [t5 + d5 * 0.7, 1], [t5 + d5 * 0.78, 0]])));
    gasLolos.perbarui(t, K.kunci(t, [[t5 + d5 * 0.68, 0], [t5 + d5 * 0.8, 1], [t6 - 0.1, 1], [t6 + 0.4, 0]]));
    sekat.visible = t >= t2 + 1.4 && t < t3 - 0.2; if (sekat.visible) { K.muncul(sekat, t, t2 + 1.4, 0.4); K.denyut(sekat, t, K.warna.koral, 1.4); }
    // cincin jatuh dari bak dan berhenti di dasar lekukan
    const c = K.kunci(t, [[t4 + 0.5, [-0.8, 2.6, 6.0]], [t4 + 1.3, [-0.8, 0.0, 3.5]], [t4 + 1.9, [-0.8, -0.75, 1.5]], [t4 + 2.4, [-0.42, -1.28, 0.4]], [t4 + 2.7, [-0.32, -1.32, 0.15]]]);
    cincin.visible = t >= t4 + 0.5 && t < t5 + 0.3; cincin.position.set(c[0], c[1], 0); cincin.rotation.set(c[2] * 1.3, c[2], 0);
    if (t > t5 - 0.2) K.hilang(cincin, t, t5 - 0.2); else if (cincin.userData.skalaAsal) cincin.scale.copy(cincin.userData.skalaAsal);

    // label
    K.muncul(lLekuk, t, 1.3, 0.45); if (t > t1 - 0.2) K.hilang(lLekuk, t, t1 - 0.2);
    K.muncul(lTrap, t, t1 + 0.6, 0.45); if (t > t2 - 0.2) K.hilang(lTrap, t, t2 - 0.2);
    K.muncul(lSisa, t, t1 + 2.8, 0.45); if (t > t2 - 0.2) K.hilang(lSisa, t, t2 - 0.2);
    K.muncul(lGas, t, t2 + 0.7, 0.45); if (t > t3 - 0.3) K.hilang(lGas, t, t3 - 0.3);
    K.muncul(lSekat, t, t2 + 1.6, 0.45); if (t > t3 - 0.3) K.hilang(lSekat, t, t3 - 0.3);
    K.muncul(lBaru, t, t3 + 1.6, 0.45); if (t > t4 - 0.3) K.hilang(lBaru, t, t4 - 0.3);
    K.muncul(lTangkap, t, t4 + 2.6, 0.45); if (t > t5 - 0.3) K.hilang(lTangkap, t, t5 - 0.3);
    K.muncul(lTahun, t, t5 + 0.5, 0.45); if (t > t5 + d5 * 0.45) K.hilang(lTahun, t, t5 + d5 * 0.45);
    K.muncul(lKering, t, t5 + d5 * 0.66, 0.45); if (t > t6 - 0.2) K.hilang(lKering, t, t6 - 0.2);
    K.muncul(lBau, t, t5 + d5 * 0.82, 0.45); if (t > t6 - 0.2) K.hilang(lBau, t, t6 - 0.2);

    K.kamera(t, [
      { t: 0, pos: [1.5, 0.6, 14.5], lihat: [0.3, 0.1, 0] },
      { t: t1 - 0.4, pos: [0.6, -0.2, 9.0], lihat: [0, -0.5, 0] },
      { t: t1 + 0.5, pos: [0.3, 0.6, 14.0], lihat: [0.3, 0.2, 0] },
      { t: t1 + 2.2, pos: [0.3, 0.4, 13.5], lihat: [0.3, 0.1, 0] },
      { t: t2 - 0.3, pos: [0.2, -0.3, 8.6], lihat: [0, -0.6, 0] },
      { t: t2 + 0.8, pos: [1.8, -0.2, 11.5], lihat: [0.7, -0.6, 0] },
      { t: t3 - 0.3, pos: [1.6, -0.2, 11.0], lihat: [0.6, -0.5, 0] },
      { t: t3 + 0.7, pos: [-0.6, 0.8, 14.0], lihat: [0.3, 0.2, 0] },
      { t: t4 - 0.3, pos: [-0.4, 0.6, 13.6], lihat: [0.3, 0.1, 0] },
      { t: t4 + 0.6, pos: [0.2, 0.8, 13.0], lihat: [0, 0.3, 0] },
      { t: t4 + 2.4, pos: [0.4, -0.5, 8.0], lihat: [-0.2, -0.8, 0] },
      { t: t5 - 0.2, pos: [0.4, -0.5, 7.8], lihat: [-0.2, -0.8, 0] },
      { t: t5 + 0.8, pos: [0.8, 0.2, 11.0], lihat: [0.3, -0.3, 0] },
      { t: t5 + d5 * 0.6, pos: [1.2, 0.6, 14.0], lihat: [0.3, 0.2, 0] },
      { t: t6 + 0.4, pos: [1.0, 0.6, 14.2], lihat: [0.3, 0.1, 0] },
      { t: t6 + 2.0, pos: [1.5, 0.6, 14.5], lihat: [0.3, 0.1, 0] },
    ]);
  };
}

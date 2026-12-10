/* ============================================================
   WEBSITE MIXMAX SOUVENIR — Latar bunga halaman Produk, Testimonial, dan Tentang Kami
   Bunga berada di belakang foto, kotak, dan tulisan. Letaknya dihitung dari
   susunan halaman yang sebenarnya, jadi tetap pas saat isi halaman berubah
   (ganti kategori, pindah halaman katalog, muat testimoni berikutnya).
   Bunganya hidup seperti di Beranda: tumbuh sekali, lalu bergoyang terus (mesinnya di js/bunga.js).
   Gambar: bunga/produk/, bunga/testimonial/, bunga/tentang/
   ============================================================ */
(function () {
  'use strict';
  var mesin = window.MMX_BUNGA;
  if (!window.ResizeObserver || !mesin) return;
  var hp = window.matchMedia('(max-width: 720px)');

  // induk = bagian halaman yang dihias; G = daftar bunga (f = berkas, w & h = ukuran asli; pilihan geraknya dijelaskan di js/bunga.js); susunan = fungsi penata letak
  function pasang(induk, kelas, folder, G, daftar, susunan) {
    if (!induk || !daftar) return;
    var wadah = document.createElement('div'), simpan = {}, urut = {}, tunda = 0;
    wadah.className = 'bunga-halaman ' + kelas; wadah.setAttribute('aria-hidden', 'true');
    induk.insertBefore(wadah, induk.firstChild);

    // x, y = titik tengah bunga; balik = dicerminkan kiri-kanan
    function taruh(nama, lebar, x, y, putar, balik) {
      var k = G[nama], t = lebar * k.h / k.w, kunci = kelas + nama + (urut[nama] = (urut[nama] || 0) + 1), m = simpan[kunci];
      var gaya = 'left:' + (x - lebar / 2).toFixed(1) + 'px;top:' + (y - t / 2).toFixed(1) + 'px;width:' + lebar.toFixed(1) + 'px;height:' + t.toFixed(1) + 'px;' +
        (putar || balik ? 'transform:rotate(' + (putar || 0) + 'deg)' + (balik ? ' scaleX(-1)' : '') : '');
      if (!m) { m = simpan[kunci] = { el: document.createElement('div') }; m.el.className = 'bunga'; wadah.appendChild(m.el); }   // bunga dipakai ulang: hanya dipindah, tidak tumbuh lagi
      m.pakai = true;
      if (m.gaya === gaya) return;
      m.gaya = gaya; m.el.style.cssText = gaya;
      if (!m.b) { k.folder = folder; m.b = mesin.tambah(m.el, nama, k, kunci); }
      mesin.pindah(m.b, putar, balik);
    }
    // bunga yang terpotong rata: menempel di tepi layar dan di garis dasar
    function sudut(nama, lebar, sisi, dasar, balik) {
      var k = G[nama], W = induk.clientWidth;
      taruh(nama, lebar, sisi === 'kanan' ? W - lebar / 2 : sisi === 'kiri' ? lebar / 2 : W / 2, dasar - lebar * k.h / k.w / 2, 0, balik);
    }
    function susun() {
      if (!induk.offsetWidth) return;
      var o = induk.getBoundingClientRect();
      function kotak(el) { var r = el.getBoundingClientRect(); return { l: r.left - o.left, t: r.top - o.top, r: r.right - o.left, b: r.bottom - o.top }; }
      function cari(s) { var el = induk.querySelector(s); return el && el.offsetWidth ? kotak(el) : null; }
      // kelompokkan kotak yang tampak menjadi baris-baris
      function baris(s) {
        var h = [];
        [].slice.call(daftar.querySelectorAll(s)).filter(function (p) { return p.offsetWidth; }).map(kotak).forEach(function (f) {
          var r = h[h.length - 1]; if (r && Math.abs(r[0].t - f.t) < 40) r.push(f); else h.push([f]);
        });
        return h;
      }
      urut = {};
      for (var n in simpan) simpan[n].pakai = false;
      susunan({ W: induk.clientWidth, H: induk.offsetHeight, hp: hp.matches, taruh: taruh, sudut: sudut, cari: cari, baris: baris, akhir: kotak(daftar).b });
      for (n in simpan) if (!simpan[n].pakai && simpan[n].gaya) { simpan[n].gaya = ''; simpan[n].el.style.cssText = 'display:none'; }
    }
    function nanti() { cancelAnimationFrame(tunda); tunda = requestAnimationFrame(susun); }
    new ResizeObserver(nanti).observe(induk);
    new MutationObserver(nanti).observe(daftar, { childList: true });
    window.addEventListener('mmx-rute', nanti);
    hp.addEventListener('change', nanti);
    nanti();
  }

  /* ---------- Produk: katalog saja, keranjang dan nota tetap polos ---------- */
  pasang(document.getElementById('sub-katalog'), 'bunga-produk', 'bunga/produk/', {
    sudutBiru: { f: '5-sudut-biru.webp', w: 1400, h: 1033, akar: [1400, 1200], ayun: 0.017, lama: 7.6, jepit: [0, 0, 0.12, 0.4], penuh: true, kelopak: ['#f9c08a', '#a8602e'] },
    lotus: { f: '8-lotus-biru.webp', w: 760, h: 744, akar: [330, 820], ayun: 0.03, lama: 6.6, jepit: [0, 0, 0, 0], kelopak: ['#9cc6c6', '#2f5f6b'] },
    dahlia: { f: '2-dahlia-coral.webp', w: 640, h: 658, akar: [340, 740], ayun: 0.032, lama: 6.4, jepit: [0, 0, 0, 0], kelopak: ['#f8bfa4', '#b5524a'] },
    kosmos: { f: '10-kosmos-merah.webp', w: 640, h: 641, akar: [320, 740], ayun: 0.03, lama: 6.9, jepit: [0, 0, 0, 0], kelopak: ['#f0a9b0', '#a63a42'] },
    mawar: { f: '11-mawar-liar.webp', w: 560, h: 539, akar: [280, 640], ayun: 0.032, lama: 6.5, jepit: [0, 0, 0, 0], kelopak: ['#f6c3a6', '#b0584a'] },
    sudutKiri: { f: '6-sudut-kiri.webp', w: 1200, h: 1128, akar: [80, 1300], ayun: 0.017, lama: 7.8, jepit: [0.12, 0, 0, 0.4], penuh: true, kelopak: false },
    sudutTaman: { f: '4-sudut-taman.webp', w: 1200, h: 931, akar: [1120, 1100], ayun: 0.017, lama: 7.4, jepit: [0, 0, 0.12, 0.4], penuh: true, kelopak: false }
  }, document.getElementById('gridProduk'), function (a) {
    var W = a.W, H = a.H, foto = a.baris('.pimg'), ruang = H - a.akhir, g = a.cari('.garis-gradasi'), garis = g ? g.t : 317;
    if (a.hp) {
      a.taruh('lotus', 172, W + 4, 146, 12);                                 // di samping judul
      ['dahlia', 'kosmos', 'mawar', 'lotus'].forEach(function (n, i) {       // mengintip di atas foto ke-2, 4, 6, 8
        var r = foto[i * 2 + 1]; if (r) a.taruh(n, n === 'mawar' ? 132 : 146, i % 2 ? r[0].r - 108 : r[0].r - 44, r[0].t - 2, i * 35);
      });
      a.sudut('sudutKiri', Math.min(W * 0.92, ruang * 1.06), 'kiri', H);
      a.sudut('sudutTaman', Math.min(W * 0.86, ruang * 1.28), 'kanan', H);
      return;
    }
    a.sudut('sudutBiru', Math.min(W < 1180 ? 290 : 430, garis * 1.36), 'kanan', garis);   // berdiri di garis bawah judul
    if (foto[1]) { var ka = foto[1][foto[1].length - 1]; a.taruh('lotus', 270, ka.r + 22, ka.t + 26, 10); }   // terselip di belakang foto
    if (foto[2]) { var ki = foto[2][0]; a.taruh('dahlia', 240, ki.l - 22, ki.t + 30, -12); }
    a.sudut('sudutKiri', Math.min(820, W * 0.53, ruang * 1.06), 'kiri', H);
    a.sudut('sudutTaman', Math.min(900, W * 0.58, ruang * 1.28), 'kanan', H);
  });

  /* ---------- Testimonial ---------- */
  pasang(document.getElementById('pg-testimonial'), 'bunga-testi', 'bunga/testimonial/', {
    ungu: { f: '2-rangkaian-ungu.webp', w: 900, h: 917, akar: [-60, 760], ayun: 0.022, lama: 7.2, jepit: [0.14, 0, 0, 0], kelopak: ['#dcaabd', '#7d4562'] },
    peoni: { f: '1-peoni-kuning.webp', w: 640, h: 725, akar: [420, 820], ayun: 0.03, lama: 6.5, jepit: [0, 0, 0, 0], kelopak: ['#fbe3ad', '#a9823e'] },
    peach: { f: '4-bunga-peach.webp', w: 600, h: 670, akar: [222, 720], ayun: 0.032, lama: 6.8, jepit: [0, 0, 0, 0], kelopak: ['#f9c8a0', '#8a5a3c'] },
    // gambar selebar layar: poros ayunnya jauh di bawah supaya semua bunganya condong bersama seperti ditiup angin
    taman: { f: '5-taman-tropis.webp', fHp: '5-taman-tropis-hp.webp', w: 2400, h: 1480, akar: [1200, 4200], ayun: 0.0048, lama: 7.8, jepit: [0.05, 0, 0.05, 0.45], jaring: 80, angin: 0.14, penuh: true, kelopak: false }
  }, document.getElementById('gridTesti'), function (a) {
    var W = a.W, H = a.H, ulasan = a.cari('.ulasan-google'), form = a.cari('#formTesti'), kartu = a.baris('.tcard'), ruang = H - a.akhir, judul = a.cari('.h1'), k;
    if (!ulasan || !form) return;
    if (a.hp) {
      a.sudut('ungu', 126, 'kanan', judul ? judul.t + 34 : 150, true);       // di atas baris kedua judul
      a.taruh('peoni', 128, 22, form.b + 6, -10);                            // mengintip di bawah formulir
      ['peach', 'peoni', 'peach'].forEach(function (n, i) {                  // di sela testimoni ke-2, 5, 8
        if ((k = kartu[i * 3 + 1])) a.taruh(n, 112, k[0].r - 18, k[0].t - 12, i * 30 + 6);
      });
      a.sudut('taman', W * 1.75, 'kiri', H + Math.max(0, W * 1.08 - ruang - 20));
      return;
    }
    a.sudut('ungu', W < 1180 ? 230 : 300, 'kanan', ulasan.t + 70, true);     // muncul dari balik kotak ulasan Google
    a.taruh('peoni', 230, form.l - 24, form.b - 72, -10);                    // terselip di belakang formulir
    if ((k = kartu[1])) a.taruh('peach', 210, k[k.length - 1].r + 76, k[0].t - 42, 8);
    // taman selebar layar; bagian bawahnya masuk ke balik kaki halaman supaya pucuknya tidak menutupi testimoni
    a.sudut('taman', W, 'kiri', H + Math.max(0, W * 0.617 - ruang - 24));
  });

  /* ---------- Tentang Kami ---------- */
  pasang(document.getElementById('pg-tentang'), 'bunga-tentang', 'bunga/tentang/', {
    tiang: { f: '4-tiang-merah.webp', w: 760, h: 1520, akar: [800, -300], ayun: 0.013, lama: 7.4, jepit: [0, 0.12, 0.14, 0], pudarBawah: [0.78, 1], kelopak: ['#e8909a', '#8a1f33'] },
    untaian: { f: '3-untaian-perunggu.webp', fHp: '3-untaian-perunggu-hp.webp', w: 2400, h: 772, akar: [1200, 3000], ayun: 0.0055, lama: 7.8, jepit: [0.04, 0, 0.04, 0.5], jaring: 80, angin: 0.14, penuh: true, kelopak: false }
  }, document.getElementById('tentangPilar'), function (a) {
    var W = a.W, t = a.hp ? 112 : W < 1180 ? 150 : 330;
    a.taruh('tiang', t, W - t / 2, t);                   // menggantung dari menu atas, di belakang foto
    a.sudut('untaian', a.hp ? W * 1.75 : W, 'kanan', a.H);                   // berdiri di kaki halaman
  });
})();

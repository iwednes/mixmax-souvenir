/* ============================================================
   WEBSITE MIXMAX SOUVENIR — Latar bunga halaman Produk, Testimonial, dan Tentang Kami
   Bunga berada di belakang foto, kotak, dan tulisan. Letaknya dihitung dari
   susunan halaman yang sebenarnya, jadi tetap pas saat isi halaman berubah
   (ganti kategori, pindah halaman katalog, muat testimoni berikutnya).
   Gambar: bunga/produk/, bunga/testimonial/, bunga/tentang/
   ============================================================ */
(function () {
  'use strict';
  if (!window.ResizeObserver) return;
  var hp = window.matchMedia('(max-width: 720px)');

  // induk = bagian halaman yang dihias; G = daftar gambar [berkas, lebar asli, tinggi asli]; susunan = fungsi penata letak
  function pasang(induk, kelas, folder, G, daftar, susunan) {
    if (!induk || !daftar) return;
    var wadah = document.createElement('div'), simpan = [], ke = 0, tunda = 0;
    wadah.className = 'bunga-halaman ' + kelas; wadah.setAttribute('aria-hidden', 'true');
    induk.insertBefore(wadah, induk.firstChild);

    // x, y = titik tengah bunga; balik = dicerminkan kiri-kanan; pudar = 'bottom' atau 'top', tepi gambar yang memudar ke latar
    function taruh(nama, lebar, x, y, putar, balik, pudar) {
      var g = G[nama], t = lebar * g[2] / g[1], m = simpan[ke], src = folder + g[0];
      if (!m) { m = simpan[ke] = new Image(); m.alt = ''; wadah.appendChild(m); }   // gambar dipakai ulang supaya tidak berkedip
      ke++;
      if (m.getAttribute('src') !== src) m.src = src;
      m.style.cssText = 'left:' + (x - lebar / 2).toFixed(1) + 'px;top:' + (y - t / 2).toFixed(1) + 'px;width:' + lebar.toFixed(1) + 'px;' +
        (putar || balik ? 'transform:rotate(' + (putar || 0) + 'deg)' + (balik ? ' scaleX(-1)' : '') + ';' : '') +
        (pudar ? '-webkit-mask-image:linear-gradient(to ' + pudar + ',#000 78%,transparent);mask-image:linear-gradient(to ' + pudar + ',#000 78%,transparent)' : '');
    }
    // bunga yang terpotong rata: menempel di tepi layar dan di garis dasar
    function sudut(nama, lebar, sisi, dasar, balik, pudar) {
      var g = G[nama], W = induk.clientWidth;
      taruh(nama, lebar, sisi === 'kanan' ? W - lebar / 2 : sisi === 'kiri' ? lebar / 2 : W / 2, dasar - lebar * g[2] / g[1] / 2, 0, balik, pudar);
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
      ke = 0;
      susunan({ W: induk.clientWidth, H: induk.offsetHeight, hp: hp.matches, taruh: taruh, sudut: sudut, cari: cari, baris: baris, akhir: kotak(daftar).b });
      while (simpan.length > ke) simpan.pop().remove();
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
    sudutBiru: ['5-sudut-biru.webp', 1400, 1033], lotus: ['8-lotus-biru.webp', 760, 744], dahlia: ['2-dahlia-coral.webp', 640, 658],
    kosmos: ['10-kosmos-merah.webp', 640, 641], mawar: ['11-mawar-liar.webp', 560, 539],
    sudutKiri: ['6-sudut-kiri.webp', 1200, 1128], sudutTaman: ['4-sudut-taman.webp', 1200, 931]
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
    ungu: ['2-rangkaian-ungu.webp', 900, 917], peoni: ['1-peoni-kuning.webp', 640, 725],
    peach: ['4-bunga-peach.webp', 600, 670], taman: ['5-taman-tropis.webp', 2400, 1480]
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
    tiang: ['4-tiang-merah.webp', 760, 1520], untaian: ['3-untaian-perunggu.webp', 2400, 772]
  }, document.getElementById('tentangPilar'), function (a) {
    var W = a.W, t = a.hp ? 112 : W < 1180 ? 150 : 330;
    a.taruh('tiang', t, W - t / 2, t, 0, false, 'bottom');                   // menggantung dari menu atas, di belakang foto
    a.sudut('untaian', a.hp ? W * 1.75 : W, 'kanan', a.H);                   // berdiri di kaki halaman
  });
})();

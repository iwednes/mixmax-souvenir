/* ============================================================
   WEBSITE MIXMAX SOUVENIR — Persiapan selagi cover tampil
   Berkas website, data publik, semua testimoni, dan foto pertama diambil di belakang
   layar, supaya saat pengunjung masuk website langsung tampil tanpa menunggu.
   Hanya membaca. Bila gagal, website memuat sendiri seperti biasa.
   Supaya ringan: semua diambil satu per satu (paling banyak 2 sekaligus) dan hanya yang
   tampil lebih dulu. Foto produk lainnya dimuat sendiri oleh halaman Produk saat digulir.
   ============================================================ */
(function () {
  var API = (window.MMX_CONFIG && window.MMX_CONFIG.GAS_URL) || '';
  var IKON = 'https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css';
  var CDN = 'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.13.0/';
  var MAKS_TESTI = 120, MAKS_FOTO_PRODUK = 8;
  var sambungan = navigator.connection || {};

  function simpan(kunci, nilai) {
    try { localStorage.setItem(kunci, nilai); } catch (e) { /* abaikan */ }
  }
  function ambilApi(tanya) {
    return fetch(API + '?' + tanya).then(function (r) { return r.json(); });
  }

  /* ---------- antrean: paling banyak 2 unduhan berjalan bersamaan ---------- */
  var antre = [], jalan = 0;
  function maju() {
    while (jalan < 2 && antre.length) {
      jalan++;
      antre.shift()(function () { jalan--; maju(); });
    }
  }
  function tambah(kerja) {
    antre.push(function (selesai) {
      var sudah = false, beres = function () { if (!sudah) { sudah = true; selesai(); } };
      setTimeout(beres, 8000);                       // satu berkas macet tidak menahan yang lain
      try { kerja(beres); } catch (e) { beres(); }
    });
    maju();
  }
  function foto(id, lebar) {
    if (!id) return;
    tambah(function (beres) {
      var g = new Image();
      g.onload = g.onerror = beres;
      g.decoding = 'async';
      g.fetchPriority = 'low';
      g.src = 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w' + lebar;
    });
  }
  function ambil(u) {                                // berkas situs sendiri
    tambah(function (beres) { fetch(u, { priority: 'low' }).then(function (r) { return r.blob(); }).then(beres, beres); });
  }
  function tautan(u, jenis, silang) {                // berkas dari CDN
    tambah(function (beres) {
      var l = document.createElement('link');
      l.rel = 'prefetch';
      l.as = jenis;
      if (silang) l.crossOrigin = 'anonymous';
      l.href = u;
      l.onload = l.onerror = beres;
      document.head.appendChild(l);
    });
  }

  function berkas() {
    ['./', 'css/style.css', 'css/gerak-situs.css', 'css/gerak-produk.css', 'css/bunga.css', 'css/bunga-halaman.css',
      'js/app.js', 'js/gerak-situs.js', 'js/gerak-produk.js', 'js/bunga-data.js', 'js/bunga.js', 'js/bunga-halaman.js'].forEach(ambil);
    tautan(IKON, 'style');
    tautan(IKON.replace('bootstrap-icons.min.css', 'fonts/bootstrap-icons.woff2?dd67030699838ea613ee6dbda90effa6'), 'font', true);
    [CDN + 'gsap.min.js', CDN + 'ScrollTrigger.min.js', CDN + 'SplitText.min.js', 'https://cdn.jsdelivr.net/npm/lenis@1.3.4/dist/lenis.min.js'].forEach(function (u) { tautan(u, 'script'); });
    // bunga Beranda yang tampil lebih dulu (di HP bunga krem tidak dipakai)
    ['1-ranting-atas', '6-rangkaian'].concat(window.innerWidth >= 760 ? ['2-bunga-krem'] : []).forEach(function (n) { ambil('bunga/' + n + '.webp'); });
  }

  function dataPublik() {
    return ambilApi('action=getDataPublik').then(function (res) {
      if (!res.success) return;
      simpan('mmx_publik_v12', JSON.stringify(res.data));
      (res.data.banner || []).forEach(function (b) { foto(b.idGambar, 1920); });
      (res.data.produk || []).slice(0, MAKS_FOTO_PRODUK).forEach(function (p) { foto(p.idFoto, 600); });
    });
  }

  function semuaTestimoni(items) {
    return ambilApi('action=getTestimoniPublik&offset=' + items.length).then(function (res) {
      if (!res.success) return;
      var baru = res.data.items || [], gabung = items.concat(baru);
      if (baru.length && gabung.length < Math.min(res.data.total || 0, MAKS_TESTI)) return semuaTestimoni(gabung);
      if (gabung.length) simpan('mmx_testi_semua_v1', JSON.stringify(gabung));
    });
  }

  function mulai() {
    if (sambungan.saveData) return;                  // mode hemat data: website memuat sendiri seperlunya
    berkas();
    if (!/^https:\/\//.test(API) || API.indexOf('ISI_') >= 0) return;
    dataPublik().then(function () { return semuaTestimoni([]); }).catch(function () { /* abaikan */ });
  }

  /* Video cover didahulukan: berkas website dan foto (±1 MB) baru diambil setelah video aman di depan cerita,
     paling lama 12 detik. Di internet cepat: sekitar 1-4 detik setelah cover tampil. */
  var sejak = Date.now();
  setTimeout(function tunggu() {
    if (!window.mmxVideoAman || window.mmxVideoAman() || Date.now() - sejak > 12000) mulai();
    else setTimeout(tunggu, 300);
  }, 1000);
})();

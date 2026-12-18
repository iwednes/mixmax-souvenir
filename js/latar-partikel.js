/* ============================================================
   Video partikel Google Flow (23,8 detik: lampu, kotak hadiah, handuk, mug, tumbler, hati,
   tulisan MIXMAX SOUVENIR) yang sudah disatukan dengan bunga (tumbuh, angin, kilau emas) di belakang cover. Video mengikuti jam cerita yang sama dengan partikel 3D
   dan suara: detik video = detik cerita.
   Supaya selalu mulus:
   - Bingkai pertama (poster) tampil sejak awal, jadi tidak pernah ada layar kosong.
   - Cerita menunggu sampai video benar-benar berjalan (paling lama 3 detik), lalu mulai bersamaan.
   - Selisih kecil dikejar dengan mempercepat/memperlambat video sedikit (tidak terlihat), bukan dengan
     melompat, karena lompatan membuat video macet sejenak.
   - Bila harus pindah jauh (cerita diulang saat suara mulai, ekor tulisan, putaran ulang), video kedua
     disiapkan di belakang layar pada detik tujuan, lalu dileburkan di atas video pertama.
   - Video dipilih menurut bentuk layar (window.mmxVideo di halaman). Bila jendela diubah atau HP diputar, video ukuran baru
     disiapkan di belakang layar pada detik yang sama, lalu dileburkan di atas yang lama.
   - Internet lambat: kecepatan unduhan diukur, lalu dipilih video yang lebih ringan. Bila di tengah cerita video tetap tertinggal,
     latar diam (bunga tanpa benda) menutup video dan benda digambar partikel saja, jadi gambar selalu cocok dengan kartunya.
     Video kembali sendiri bila sudah terkejar (paling banyak dua kali).
   ============================================================ */
(function () {
  var A = document.getElementById('latarA');
  if (!A) return;
  var SRC;
  var durasi = 23.79;
  var EKOR = 20.8;               // tulisan diam, garis cahaya emas di bunga sudah lewat
  var SILANG = 1.2;              // lama lebur antar-putaran ekor
  var BATAS_LOMPAT = 0.6;        // selisih (detik) yang tidak lagi dikejar dengan laju, tetapi dengan lompat-lebur
  var LEBUR_LOMPAT = 0.4;        // lama lebur saat melompat
  var TUNGGU_MAKS = 3000;        // ms paling lama cerita menunggu video
  var mulai = performance.now();

  var B = A.cloneNode(false);    // video kedua, untuk lompat-lebur
  B.id = 'latarB';
  B.removeAttribute('poster');
  B.removeAttribute('src');
  B.preload = 'none';
  A.parentNode.appendChild(B);
  var V = [A, B], d = 0, pindah = null, lepas = false, bolehMulai = false, duluan = 0;
  V.forEach(function (v) { v.muted = true; v.defaultMuted = true; v.playsInline = true; v.style.opacity = 0; v.style.zIndex = 1; });
  A.style.opacity = 1;           // poster = bingkai pertama video, tampil sejak awal

  /* ---------- kecepatan internet ---------- */
  function terisi(v, t) {        // berapa detik video sudah terunduh di depan detik t
    for (var i = 0, b = v.buffered; i < b.length; i++) if (b.start(i) <= t + 0.1 && b.end(i) > t) return b.end(i) - t;
    return 0;
  }
  function lajuHalaman() {       // kbps dari berkas halaman yang baru saja diunduh; 0 = tidak tahu (berkas dari simpanan browser)
    var bit = 0, rentang = [], lama = 0, akhir = 0;
    try {
      performance.getEntriesByType('navigation').concat(performance.getEntriesByType('resource')).forEach(function (r) {
        if (r.transferSize > 3000 && r.responseStart > 0 && r.responseEnd > r.responseStart) { bit += r.encodedBodySize * 8; rentang.push([r.responseStart, r.responseEnd]); }
      });
    } catch (e) {}
    rentang.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (r) { var m = Math.max(r[0], akhir); if (r[1] > m) { lama += r[1] - m; akhir = r[1]; } });
    return bit > 400000 && lama > 0 ? bit / lama : 0;
  }
  var sambungan = navigator.connection || {};
  var tanpaVideo = !!sambungan.saveData || /2g/.test(sambungan.effectiveType || '');   // hemat data / 2G: latar diam saja
  var batas = TUNGGU_MAKS, t0 = 0, s0 = 0, diputus = tanpaVideo;
  var dariHalaman = lajuHalaman();
  if (dariHalaman) window.mmxLaju = dariHalaman * 1.4;         // unduhan lain bisa sedang berbagi jalur, jadi dianggap sedikit lebih cepat; dipastikan lagi oleh periksaLaju()
  SRC = window.mmxVideo().src;
  if (window.mmxLaju && window.mmxVideo().tingkat === 0 && window.mmxLaju < window.mmxVideo().butuh * 0.8) tanpaVideo = diputus = true;   // video paling ringan pun tidak akan terkejar
  function suaraKbit() { return window.mmxSuaraKbit ? window.mmxSuaraKbit() : 0; }
  function catatAwal() { if (!t0) { t0 = performance.now(); s0 = suaraKbit(); } }
  if (window.mmxMeta && A.getAttribute('src') === SRC) t0 = window.mmxMeta; else A.addEventListener('loadedmetadata', catatAwal);   // mmxMeta: video sudah diunduh lebih awal oleh cover.html
  function periksaLaju() {       // sekali, sebelum cerita mulai: apakah video ini terunduh lebih cepat daripada diputar?
    if (diputus) return true;
    if (!t0) return false;
    var M = window.mmxVideo(), ada = terisi(A, 0), dtk = (performance.now() - t0) / 1000;
    if (ada < 2 && dtk < 1.2) return false;
    diputus = true;
    var laju = (M.kbit2 * Math.min(ada, 2) / 2 + Math.max(0, ada - 2) * M.butuh * 0.8 + suaraKbit() - s0) / Math.max(0.05, dtk);
    if (laju >= M.butuh || ada > durasi - 1) return true;
    window.mmxLaju = laju * 1.1;
    muatDiam();
    if (window.mmxVideo().src === SRC) return true;
    SRC = window.mmxVideo().src; A.src = SRC;                  // ganti ke yang lebih ringan; poster tetap tampil
    batas = performance.now() - mulai + 2500;
    return false;
  }

  /* ---------- latar diam ---------- */
  var W = document.createElement('div'), G = new Image(), diam = false, kd = 0, kali = 0, tuju = -1, jarak = 2, cocok = 0;
  W.style.cssText = 'position:absolute;inset:0;z-index:3;opacity:0;background:#EAE0CF';
  G.className = 'latar-flow'; G.alt = ''; G.style.transition = 'opacity .5s ease';
  G.onload = function () { G.style.opacity = 1; };
  W.appendChild(G); A.parentNode.appendChild(W);
  function muatDiam() { var f = window.mmxVideo().diam; if (G.getAttribute('src') !== f) { G.fetchPriority = 'high'; G.src = f; } }
  if (tanpaVideo || (window.mmxLaju && window.mmxLaju < 2300)) muatDiam();
  if (tanpaVideo) { if (A.getAttribute('src')) { A.removeAttribute('src'); A.load(); } }
  else if (A.getAttribute('src') !== SRC) A.src = SRC;

  function masukDiam() {         // video tertinggal dari cerita: latar diam menutupnya, partikel menggambar bendanya
    diam = true; kali++; tuju = -1; jarak = 2; cocok = 0;
    muatDiam();
    if (pindah) { pindah.v.pause(); pindah.v.style.opacity = 0; pindah = null; }
    window.mmxLaju = window.mmxVideo().mutu[0][1];              // langsung ke video yang paling ringan
    SRC = window.mmxVideo().src;
    var s = V[1 - d];
    if (s.getAttribute('src')) { s.pause(); s.removeAttribute('src'); s.load(); }       // hentikan unduhan video kedua, supaya jalurnya dipakai satu video saja
  }
  function selamaDiam(t) {       // di balik latar diam: siapkan video beberapa detik di depan cerita, jalankan tepat waktunya, lalu buka lagi
    var v = V[d], now = performance.now();
    if (kali > 2 || kd < 1) return;
    if (v.getAttribute('src') !== SRC) { v.src = SRC; tuju = -1; }
    if (v.readyState < 1) return;
    var ujung = t + jarak > durasi - SILANG - 1;               // sudah di tulisan: masuk lewat ekor
    if (tuju < 0 || t < tuju - 10 || (v.paused && tuju !== EKOR && t > tuju + 0.2)) {
      if (tuju >= 0) jarak = Math.min(6, jarak + 1.5);
      tuju = ujung ? EKOR : t + jarak;
      v.pause(); v.playbackRate = 1; ke(v, tuju);
      return;
    }
    if (v.paused) {
      if (!v.seeking && v.readyState >= 3 && terisi(v, tuju) >= Math.min(3, durasi - tuju - 0.2) && t >= (tuju === EKOR ? durasi - SILANG : tuju - 0.03)) { putar(v); cocok = now; }
      return;
    }
    if (tuju !== EKOR && Math.abs(v.currentTime - t) > 0.4) { v.pause(); tuju = -1; return; }
    if (now - cocok > 250 && v.readyState >= 3) diam = false;
  }

  function putar(v) { var p = v.play(); if (p && p.catch) p.catch(function (e) { if (e && e.name === 'NotAllowedError') videoDitolak(); }); }
  function videoDitolak() {      // browser melarang video berjalan sendiri (mis. iPhone mode hemat baterai): latar diam saja
    if (tanpaVideo) return;
    tanpaVideo = diputus = true; pindah = null; muatDiam();
    V.forEach(function (v) { v.pause(); v.removeAttribute('src'); v.load(); });
  }
  function ke(v, t) { try { v.currentTime = t; } catch (e) {} }
  function isi(v) { if (v.getAttribute('src') !== SRC) { v.preload = 'auto'; v.src = SRC; } }
  function cadangDimuat() { if (!pindah && !tanpaVideo) isi(V[1 - d]); }      // video yang sedang di belakang
  A.addEventListener('canplaythrough', function () { setTimeout(cadangDimuat, 1500); });   // video kedua dimuat setelah yang pertama lancar

  function siapPutar(v) {        // cukup data untuk berjalan tanpa tersendat
    if (v.readyState >= 4) return true;
    if (v.readyState < 3) return false;
    var b = v.buffered;
    for (var i = 0; i < b.length; i++) if (b.start(i) <= v.currentTime + 0.1 && b.end(i) >= Math.min(durasi, v.currentTime + 2)) return true;
    return false;
  }
  function cekLepas() {          // cerita dilepas begitu video berjalan (atau waktu tunggu habis)
    if (!lepas && (performance.now() - mulai > batas + 1500 || tanpaVideo && performance.now() - mulai > 800 || (!A.paused && A.currentTime > 0.04))) lepas = true;
    return lepas;
  }
  /* halaman: tunggu mmxVideoBisa(), coba nyalakan suara, lalu mmxVideoMulai() */
  window.mmxVideoBisa = function () { return tanpaVideo || periksaLaju() && siapPutar(A) || performance.now() - mulai > batas; };
  window.mmxVideoMulai = function () { bolehMulai = true; };
  setTimeout(function () { bolehMulai = true; }, TUNGGU_MAKS + 1500);   // halaman tidak memberi aba-aba: mulai sendiri
  /* dibaca halaman tiap bingkai: angka >= 0 = tahan cerita di detik itu; -1 = cerita berjalan bebas */
  window.mmxVideoTunggu = function () {
    if (lepas) return -1;
    return cekLepas() ? (A.paused ? -1 : A.currentTime) : 0;
  };
  window.mmxVideoSiap = function () { return lepas; };
  /* dibaca pramuat.js: video sudah jauh di depan cerita (atau tidak dipakai), jadi unduhan lain boleh mulai */
  window.mmxVideoAman = function () {
    if (tanpaVideo || kali > 2) return true;
    var v = V[d], ada = lepas && !diam && v.getAttribute('src') === SRC ? terisi(v, v.currentTime) : 0;
    return ada > 8 || ada > 0 && v.currentTime + ada > durasi - 0.5;
  };

  // lompat-lebur: video cadang dibawa ke detik t di belakang layar, lalu dileburkan di atas video depan
  function lompat(t, lama, main) {
    if (pindah) return true;
    var s = V[1 - d];
    cadangDimuat();
    if (s.readyState < 1) return false;
    s.pause();
    s.playbackRate = 1;
    s.style.opacity = 0; s.style.zIndex = 2; V[d].style.zIndex = 1;
    var p = pindah = { v: s, lama: lama, siap: 0, sejak: performance.now() };
    function selesaiCari() {
      s.removeEventListener('seeked', selesaiCari);
      if (pindah !== p) return;
      if (main) { putar(s); s.addEventListener('playing', function jalan() { s.removeEventListener('playing', jalan); p.siap = performance.now(); }); }
      else p.siap = performance.now();
    }
    s.addEventListener('seeked', selesaiCari);
    if (!s.seeking && Math.abs(s.currentTime - t) < 0.01) selesaiCari(); else ke(s, t);
    return true;
  }
  function majukanPindah() {
    if (!pindah || !pindah.siap) return;
    var p = pindah, k = Math.min(1, (performance.now() - p.siap) / 1000 / p.lama);
    p.v.style.opacity = (k * k * (3 - 2 * k)).toFixed(3);
    if (k >= 1) {              // video cadang sekarang di depan
      var lama = V[d];
      lama.pause(); lama.style.opacity = 0; lama.style.zIndex = 1; lama.playbackRate = 1;
      d = 1 - d; pindah = null;
    }
  }

  function selaras(dt) {
    if (!window.mmxJamVideo) return;
    if (document.hidden) { A.pause(); B.pause(); return; }
    majukanPindah();                     // lebih dulu: setelah bertukar, video depan sudah yang baru
    var t = window.mmxJamVideo(), v = V[d];
    if (tanpaVideo && (t > 2.2 || G.complete && G.naturalWidth)) diam = true;      // poster (lampu) tetap tampil sampai latar diam siap
    kd = Math.max(0, Math.min(1, kd + (diam ? dt : -dt) / 0.45));
    window.mmxDiam = kd * kd * (3 - 2 * kd);
    W.style.opacity = window.mmxDiam.toFixed(3);
    if (tanpaVideo) return;
    if (diam && !window.mmxJamBeku) { selamaDiam(t); return; }
    if (v.getAttribute('src') !== SRC) {  // bentuk layar berubah: ganti ke video ukuran baru
      if (!lepas) { isi(v); return; }
      if (!pindah) lompat(Math.min(durasi - 0.1, window.mmxJamBeku ? t : t + 0.15), 0.25, !window.mmxJamBeku);
      if (!window.mmxJamBeku && v.paused && !v.ended) putar(v);
      return;
    }
    var C = window.mmxCerita || { HOLD: 23.2, CYCLE: 25 };
    var ulang = window.mmxUlang && window.mmxUlang();

    if (window.mmxJamBeku) {             // pemeriksaan: ?jam= membekukan video pada detik itu
      if (!v.paused) v.pause();
      var tb = Math.min(t, durasi - 0.05);
      if (v.readyState >= 1 && !v.seeking && Math.abs(v.currentTime - tb) > 0.02) ke(v, tb);
      return;
    }
    duluan = t > 0.5 ? duluan + 1 : 0;
    if (duluan > 4) lepas = true;        // cerita sudah jalan duluan (pengunjung mengetuk layar, suara mulai): video harus mengejar atau ditutup latar diam
    if (!cekLepas()) {                   // cerita masih menunggu: diam di bingkai pertama sampai cukup data
      if (bolehMulai && siapPutar(A)) { if (A.paused) putar(A); } else if (!A.paused) A.pause();
      return;
    }
    if (ulang && t >= C.HOLD) {          // putaran ulang (pratinjau): tulisan melebur ke bingkai lampu bersama partikelnya
      if (!pindah && v.currentTime > 1) lompat(0, Math.max(0.3, C.CYCLE - t - 0.1), false);
      if (v.paused && !v.ended && v.currentTime > 1) putar(v);
      return;
    }
    if (!ulang && t >= durasi - SILANG - 0.05) {   // cerita berhenti di tulisan: ekor diputar ulang terus, saling melebur
      if (v.paused && !v.ended) putar(v);
      if (v.playbackRate !== 1) v.playbackRate = 1;
      if (!pindah && v.currentTime >= durasi - SILANG - 0.05) lompat(EKOR, SILANG, true);
      return;
    }
    if (pindah) {                        // sedang melebur: biarkan selesai dulu, kecuali video menolak berjalan (mis. mode hemat baterai HP)
      if (!pindah.siap && performance.now() - pindah.sejak > 1500 && Math.abs(v.currentTime - t) > BATAS_LOMPAT) masukDiam();
      return;
    }
    var selisih = v.currentTime - t;
    if (Math.abs(selisih) > BATAS_LOMPAT) {
      if (terisi(v, t + 0.15) < Math.min(1, durasi - t - 0.2)) { masukDiam(); return; }   // detik itu belum terunduh: melompat hanya membuang unduhan
      if (!lompat(Math.min(durasi - 0.1, t + 0.15), LEBUR_LOMPAT, true)) ke(v, t);   // cadang belum ada: kejar langsung
      return;
    }
    var laju = Math.max(0.9, Math.min(1.1, 1 - selisih * 1.5));   // kejar pelan; mata tidak melihat 10% perubahan laju
    if (Math.abs(laju - v.playbackRate) > 0.01) v.playbackRate = laju;
    if (v.paused && !v.ended && v.readyState >= 2) putar(v);
  }

  window.addEventListener('resize', function () {
    SRC = window.mmxVideo().src;
    if (G.getAttribute('src')) muatDiam();
    if (pindah && pindah.v.getAttribute('src') !== SRC) { pindah.v.pause(); pindah.v.style.opacity = 0; pindah = null; }   // yang sedang disiapkan sudah tidak cocok
  });
  A.addEventListener('loadeddata', function () { selaras(0); });
  A.addEventListener('seeked', function () { if (window.mmxJamBeku) selaras(0); });
  var lalu = performance.now();
  (function langkah(now) {
    now = now || performance.now();
    var dt = Math.min(0.1, (now - lalu) / 1000); lalu = now;
    selaras(dt);
    requestAnimationFrame(langkah);
  })();
})();

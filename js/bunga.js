/* ============================================================
   WEBSITE MIXMAX SOUVENIR — Latar bunga hidup
   Mesin bunga untuk semua halaman. Letak bunga Beranda diatur di sini; letak bunga Produk,
   Testimonial, dan Tentang Kami diatur di js/bunga-halaman.js, yang memakai mesin ini lewat window.MMX_BUNGA.
   Saat bagiannya muncul di layar, tiap kelopak, daun, dan sulur tumbuh dari pangkalnya (sekali saja),
   lalu bergoyang pelan seperti angin tanpa henti. Kursor yang lewat meniup bunga di dekatnya.
   Gambar aslinya utuh: WebGL hanya melengkungkan, dan berhenti sendiri saat bunga tidak terlihat.
   Perangkat tanpa WebGL2, hemat data, atau gerak minimal: bunga tampil diam.
   Data gerak: js/bunga-data.js dan gerak-*.png di folder bunga/. Untuk mencabutnya: hapus berkas ini,
   js/bunga-data.js, js/bunga-halaman.js, css/bunga.css, css/bunga-halaman.css, dan baris-barisnya di index.html.
   ============================================================ */
(function () {
  var TUMBUH = 3;              // detik: lama tumbuh, sekali saja
  var JEDA_KELOPAK = 10;       // detik: jarak antar kelopak jatuh
  var PAD = 0.08;              // ruang di sekeliling gambar (bagian dari lebarnya) supaya ayunan tidak terpotong
  var K = 'bunga/', GERAK = window.MMX_BUNGA_GERAK;
  // peramban membatasi jumlah kanvas WebGL (sekitar 16 di komputer, 8 di HP Android): bunga yang jauh dari layar dilepas dulu
  var BATAS = window.matchMedia && matchMedia('(pointer: coarse)').matches ? 6 : 12;

  // akar: titik diam ayunan; ayun: sudut ayunan (radian); lama: detik sekali ayun;
  // jepit: [kiri, atas, kanan, bawah] = tepi yang ikut diam karena gambarnya menempel di tepi (bagian dari ukuran);
  // pudar / pudarBawah: [awal, akhir] = memudar ke kanan / ke bawah. Pilihan lain (bunga halaman): folder, jaring = kerapatan
  // jaring, angin = lebar tiupan kursor, fHp = berkas lebih kecil untuk HP, kelopak = [warna, garis] atau false, penuh = ketajaman dibatasi gambarnya
  var B = {
    ranting: { f: '1-ranting-atas.webp', w: 1300, h: 520, akar: [1120, -120], ayun: 0.019, lama: 7.3, jepit: [0, 0.5, 0.2, 0] },
    krem: { f: '2-bunga-krem.webp', w: 900, h: 799, akar: [-60, 760], ayun: 0.032, lama: 6.4, jepit: [0, 0, 0, 0] },
    sudut: { f: '5-sudut-kiri-bawah.webp', w: 1500, h: 844, akar: [100, 1000], ayun: 0.017, lama: 7.8, jepit: [0.14, 0, 0, 0.5], pudar: [0.78, 0.97] },
    rangkaian: { f: '6-rangkaian.webp', w: 1300, h: 1006, akar: [1020, 600], ayun: 0.02, lama: 6.9, jepit: [0, 0, 0, 0] }
  };
  // [bagian, bunga, gaya layar lebar, gaya HP (null = tidak ditampilkan)]
  var LETAK = [
    ['#pg-beranda > .sec:nth-of-type(2)', 'ranting', 'top:0;right:0;width:clamp(420px,43vw,760px)', 'top:0;right:0;width:62vw'],
    ['#secPilarBeranda', 'krem', 'top:-150px;left:clamp(-150px,-7vw,-70px);width:clamp(230px,21vw,360px);transform:rotate(-14deg)', null],
    ['#pg-beranda > .sec-green', 'rangkaian', 'bottom:-60px;right:clamp(-190px,-8vw,-80px);width:clamp(460px,47vw,800px)', 'bottom:-30px;right:-26vw;width:88vw'],
    ['#pg-beranda > .sec:last-of-type', 'sudut', 'bottom:0;left:0;width:clamp(500px,50vw,900px)', 'bottom:0;left:0;width:112vw']
  ];

  var diam = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) ||
    !!(navigator.connection && navigator.connection.saveData) || !GERAK || !window.WebGL2RenderingContext || !window.IntersectionObserver;
  var hp = window.matchMedia('(max-width: 720px)');
  var sudahTumbuh = {};        // bunga yang sudah mekar tidak mengulang tumbuhnya
  var daftar = [], jalan = false, kelopakPada = 0;

  /* ---------- Gambar diam: dipakai bila bunga tidak bisa digerakkan ---------- */
  function pasangDiam(b) {
    var m = new Image(), k = b.k;
    m.alt = ''; m.decoding = 'async'; m.loading = 'lazy'; m.width = k.w; m.height = k.h; m.src = (k.folder || K) + (hp.matches && k.fHp || k.f);
    if (k.pudar || k.pudarBawah) {
      var u = k.pudar || k.pudarBawah, p = 'linear-gradient(to ' + (k.pudar ? 'right' : 'bottom') + ',#000 ' + u[0] * 100 + '%,transparent ' + u[1] * 100 + '%)';
      m.style.webkitMaskImage = p; m.style.maskImage = p;
    }
    b.el.textContent = '';
    b.el.appendChild(m);
    b.gl = null; b.mati = true;
  }

  /* ---------- WebGL ---------- */
  var VS = '#version 300 es\nprecision highp float;\n' +
    'in vec2 q;uniform vec2 uUkuran,uPad,uAkar;uniform float uAyun;uniform vec4 uJepit,uAngin;' +
    'uniform vec4 uBagian;uniform vec4 uUjung[N];uniform vec4 uLebar[M];uniform int uJumlah;uniform float uTiup;out vec2 vUv;' +
    'void main(){vUv=q/uUkuran;' +
    // bagian membesar dan membuka dari pangkalnya: uBagian = pangkal x, y, besar, sudut
    'vec2 d=(q-uBagian.xy)*uBagian.z;float c=cos(uBagian.w),s=sin(uBagian.w);vec2 p=uBagian.xy+vec2(c*d.x-s*d.y,s*d.x+c*d.y);' +
    'vec2 n=p/uUkuran,m=1.-n;vec4 j=smoothstep(vec4(0.),max(uJepit,vec4(1e-4)),vec4(n.x,n.y,m.x,m.y));' +
    'j=mix(vec4(1.),j,step(vec4(1e-3),uJepit));float t=j.x*j.y*j.z*j.w;' +
    'vec2 r=p-uAkar;vec2 g=vec2(-r.y,r.x)*uAyun*smoothstep(0.,.5*uUkuran.x,length(r));' +
    'for(int i=0;i<uJumlah;i++){vec2 e=p-uUjung[i].xy;g+=uUjung[i].zw*exp(-dot(e,e)*dot(uLebar[i>>2],vec4(equal(ivec4(i&3),ivec4(0,1,2,3)))));}' +
    'vec2 a=(p-uAngin.xy)/uTiup;g+=uAngin.zw*exp(-dot(a,a));' +
    'p+=g*t;vec2 v=(p+uPad)/(uUkuran+2.*uPad);gl_Position=vec4(v.x*2.-1.,1.-v.y*2.,0.,1.);}';
  var FS = '#version 300 es\nprecision highp float;\n' +
    'in vec2 vUv;uniform sampler2D uGambar,uPeta;uniform float uNomor,uMaju,uSulur;uniform vec2 uPudar,uTurun,uKode;uniform vec4 uMekar;uniform float uPanjang;out vec4 o;' +
    'float cocok(vec4 e){vec2 d=abs(e.rb*255.-uKode);return step(max(d.x,d.y),1.5);}' +
    'void main(){if(uNomor<-1.5){o=vec4(1.-smoothstep(uTurun.x,uTurun.y,1.-gl_FragCoord.y/uKode.y));return;}vec4 w=texture(uGambar,vUv,-.6);' +
    'if(uNomor>=0.){' +
    // peta: merah dan biru = nomor bagian, hijau = jarak sepanjang sulur. Tepi bagian dilebihkan setengah piksel supaya tidak ada celah
    'ivec2 z=textureSize(uPeta,0);vec2 p=vUv*vec2(z)-.5;ivec2 i=ivec2(floor(p));vec2 f=fract(p);float k=0.,s=0.;' +
    'for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec4 e=texelFetch(uPeta,clamp(i+ivec2(x,y),ivec2(0),z-1),0);' +
    'float b=(x==0?1.-f.x:f.x)*(y==0?1.-f.y:f.y);float c=cocok(e);k+=b*c;s+=b*c*e.g*1.02;}' +
    'float dk=smoothstep(.8,.93,uMaju);if((uSulur<.5||uSulur>1.5)&&dk>0.&&texelFetch(uPeta,clamp(ivec2(p+.5),ivec2(0),z-1),0).g<.004){' +
    // menjelang mekar penuh, sedikit gambar tetangganya ikut dibawa supaya tidak ada retakan di antara kelopak
    'for(int n=0;n<8;n++){float a=float(n)*.7854;vec2 h=vec2(cos(a),sin(a));for(int m=1;m<3;m++){' +
    'vec4 e=texelFetch(uPeta,clamp(ivec2(p+.5+h*float(m)*3.5),ivec2(0),z-1),0);k=max(k,dk*cocok(e));}}}' +
    'if(k<.02)discard;s/=k;w*=min(1.,k*2.);float g=1.-uMaju;' +
    'if(uSulur>.5&&uSulur<1.5){float u=uMaju*1.12;w*=1.-smoothstep(u-.05,u,s);g=max(g*.5,smoothstep(u-.22,u,s));}' +
    'else{w*=smoothstep(0.,.1,uMaju);if(uSulur>1.5){float u=uMaju*1.5;w*=1.-smoothstep(u-.5,u,length(vUv*uMekar.zw-uMekar.xy)*uPanjang);}}' +
    // muncul berwarna emas, lalu berubah ke warna aslinya
    'float l=w.a>0.?dot(w.rgb,vec3(.3,.59,.11))/w.a:0.;vec3 e=mix(vec3(.6,.4,.12),vec3(1.,.86,.52),l)*w.a;w.rgb=mix(w.rgb,e,clamp(g*1.1,0.,.85));}' +
    'if(uPudar.y>0.)w*=1.-smoothstep(uPudar.x,uPudar.y,vUv.x);o=w;}';

  // pekerjaan berat dikerjakan bergiliran, satu per bingkai, supaya halaman tidak tersendat saat beberapa bunga disiapkan
  var antre = [], melayani = false;
  function giliran(f) {
    return new Promise(function (ya, tidak) {
      antre.push(function () { try { ya(f()); } catch (e) { tidak(e); } });
      if (!melayani) { melayani = true; requestAnimationFrame(layani); }
    });
  }
  function layani() { antre.shift()(); if (antre.length) requestAnimationFrame(layani); else melayani = false; }

  function siapkan(b) {
    var k = b.k, c = document.createElement('canvas'), kecil = hp.matches && k.fHp, gl, P, U = {}, paralel, bagian = GERAK[b.nama], folder = k.folder || K, nL = Math.ceil(bagian.length / 4);
    b.siap = true; longgar();
    var bahan = Promise.all([ambil(folder + (kecil || k.f), true), ambil(folder + 'gerak-' + b.nama + '.png', false)]);
    bahan.catch(function () { });
    function mulai() {
      gl = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
      if (!gl) throw 0;
      function naskah(jenis, isi) { var s = gl.createShader(jenis); gl.shaderSource(s, isi); gl.compileShader(s); gl.attachShader(P, s); }
      P = gl.createProgram(); paralel = gl.getExtension('KHR_parallel_shader_compile');
      naskah(gl.VERTEX_SHADER, VS.replace('[N]', '[' + bagian.length + ']').replace('[M]', '[' + nL + ']')); naskah(gl.FRAGMENT_SHADER, FS);
      gl.bindAttribLocation(P, 0, 'q'); gl.linkProgram(P);
    }
    function rampung() {                     // menunggu kartu grafis selesai menyusun program tanpa menahan halaman
      return new Promise(function (r) {
        (function cek() { if (b.mati || !paralel || gl.isContextLost() || gl.getProgramParameter(P, paralel.COMPLETION_STATUS_KHR)) r(); else setTimeout(cek, 25); })();
      });
    }
    function susun() {
      if (!gl.getProgramParameter(P, gl.LINK_STATUS)) { console.warn('bunga:', gl.getProgramInfoLog(P)); throw 0; }
      gl.useProgram(P);
      ['uUkuran', 'uPad', 'uAkar', 'uAyun', 'uJepit', 'uAngin', 'uBagian', 'uUjung', 'uLebar', 'uJumlah', 'uGambar', 'uPeta', 'uNomor', 'uMaju', 'uSulur', 'uPudar', 'uTurun', 'uKode', 'uTiup', 'uMekar', 'uPanjang']
        .forEach(function (n) { U[n] = gl.getUniformLocation(P, n); });

      // jaring titik yang dilengkungkan; tiap bagian memakai kotaknya sendiri dari jaring yang sama, jadi sambungannya pas
      var NX = k.jaring || 48, NY = Math.round(NX * k.h / k.w), titik = new Float32Array((NX + 1) * (NY + 1) * 2), n = 0, x, y, urut = [];
      for (y = 0; y <= NY; y++) for (x = 0; x <= NX; x++) { titik[n++] = x / NX * k.w; titik[n++] = y / NY * k.h; }
      function kotak(x0, y0, x1, y1) {
        var awal = urut.length;
        for (var j = y0; j < y1; j++) for (var i = x0; i < x1; i++) { var a = j * (NX + 1) + i, d = a + NX + 1; urut.push(a, a + 1, d, a + 1, d + 1, d); }
        return [awal * 2, urut.length - awal];
      }
      b.utuh = kotak(0, 0, NX, NY);
      b.bagian = bagian.map(function (d, i) {
        var pj = Math.hypot(d[2] - d[0], d[3] - d[1]) || 1;
        return {
          p: [d[0], d[1]], u: [d[2], d[3]], mulai: d[4], lama: d[5], sulur: d[6],
          // daun dan kelopak bergetar sendiri di ujungnya, tegak lurus terhadap tangkainya
          arah: [-(d[3] - d[1]) / pj, (d[2] - d[0]) / pj], getar: Math.min(11, Math.max(2, pj * 0.03)), lebar: 1 / Math.pow(Math.max(40, pj * 0.45), 2),
          laju: 6.283 / (3.9 + (i * 0.618 % 1) * 2.4), fase: i * 2.4, panjang: 1 / pj,
          // kelopak sebunga (pangkalnya berdekatan) membuka searah; daun lepas berselang-seling
          buka: (bagian.filter(function (o) { return Math.hypot(o[0] - d[0], o[1] - d[1]) < 70; }).length > 2 ? 1 : i % 2 ? 1 : -1) * 0.3,
          isi: kotak(Math.max(0, Math.floor(d[7] / k.w * NX)), Math.max(0, Math.floor(d[8] / k.h * NY)), Math.min(NX, Math.ceil(d[9] / k.w * NX)), Math.min(NY, Math.ceil(d[10] / k.h * NY)))
        };
      });
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, titik, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(urut), gl.STATIC_DRAW);

      var L = new Float32Array(nL * 4);
      b.bagian.forEach(function (g, i) { L[i] = g.lebar; });
      b.ujung = new Float32Array(bagian.length * 4);
      gl.uniform2f(U.uUkuran, k.w, k.h); gl.uniform2f(U.uPad, k.w * PAD, k.w * PAD); gl.uniform2f(U.uAkar, k.akar[0], k.akar[1]);
      gl.uniform4f(U.uJepit, k.jepit[0], k.jepit[1], k.jepit[2], k.jepit[3]); gl.uniform4fv(U.uLebar, L); gl.uniform1i(U.uJumlah, bagian.length);
      gl.uniform1i(U.uGambar, 0); gl.uniform1i(U.uPeta, 1);
      gl.uniform2f(U.uPudar, k.pudar ? k.pudar[0] : 0, k.pudar ? k.pudar[1] : 0);
      gl.uniform1f(U.uTiup, (k.angin || 0.26) * k.w);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
    }

    // gambar diolah di luar jalur utama (createImageBitmap) supaya gulirannya tidak tersendat; cara biasa sebagai cadangan
    function ambil(src, halus) {
      function biasa() { var m = new Image(); m.src = src; return m.decode().then(function () { return m; }); }
      if (!window.createImageBitmap || !window.fetch) return biasa();
      var o = halus ? { premultiplyAlpha: 'premultiply' } : { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
      // gambar besar dikecilkan di HP, kecuali yang sudah punya berkas HP sendiri atau hanya sedikit lebih besar
      if (halus && hp.matches && !kecil && k.w > 1200) { o.resizeWidth = 1000; o.resizeHeight = Math.round(1000 * k.h / k.w); o.resizeQuality = 'high'; }
      return fetch(src).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { return createImageBitmap(b, o); }).catch(biasa);
    }
    function tekstur(unit, m, halus) {
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, halus); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, halus ? gl.BROWSER_DEFAULT_WEBGL : gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, m);
      if (halus) gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, halus ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, halus ? gl.LINEAR : gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    function kerja(f) { return function (x) { return giliran(function () { return b.mati ? x : (f(x), x); }); }; }
    kerja(mulai)().then(rampung).then(kerja(susun)).then(function () { return bahan; })
      .then(kerja(function (m) { tekstur(0, m[0], true); })).then(kerja(function (m) { tekstur(1, m[1], false); })).then(function () {
        if (b.mati) { var x = gl && gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); return; }
        if (gl.isContextLost()) throw 0;
        c.style.cssText = 'left:' + -PAD * 100 + '%;top:' + -PAD * k.w / k.h * 100 + '%;width:' + (1 + 2 * PAD) * 100 + '%;height:' + (1 + 2 * PAD * k.w / k.h) * 100 + '%';
        c.addEventListener('webglcontextlost', function () { if (!b.mati && b.kanvas === c) pasangDiam(b); });
        b.el.appendChild(c);
        b.kanvas = c; b.gl = gl; b.U = U; ukur(b); nyalakan();
      }).catch(function () { if (!b.mati) pasangDiam(b); });
  }

  function lepas(b) {
    var x = b.gl && b.gl.getExtension('WEBGL_lose_context'), c = b.kanvas;
    b.gl = null; b.kanvas = null; b.siap = false;
    if (c) c.remove();
    if (x) x.loseContext();
  }
  function longgar() {                       // dipanggil sebelum membuat kanvas baru: yang paling lama tidak didekati dilepas, lalu disiapkan lagi saat didekati
    var siap = daftar.filter(function (b) { return b.siap && !b.mati; });
    siap.filter(function (b) { return b.gl && !b.dekat; }).sort(function (a, b) { return a.terakhir - b.terakhir; }).slice(0, Math.max(0, siap.length - BATAS)).forEach(lepas);
  }

  function ukur(b) {
    if (!b.gl || !b.el.offsetWidth) return;
    var skala = Math.min(window.devicePixelRatio || 1, halus, b.k.penuh ? b.k.w / b.el.offsetWidth : 9), w = Math.round(b.el.offsetWidth * (1 + 2 * PAD) * skala), h = Math.round(b.el.offsetWidth * (b.k.h / b.k.w + 2 * PAD) * skala);
    if (b.kanvas.width !== w || b.kanvas.height !== h) { b.kanvas.width = w; b.kanvas.height = h; b.gl.viewport(0, 0, w, h); }
  }

  function pudarkan(b) {                     // tepi bawah memudar: satu usapan di atas gambar yang sudah jadi
    var gl = b.gl, U = b.U, k = b.k, p = PAD * k.w, tinggi = k.h + 2 * p;
    if (!k.pudarBawah) return;
    gl.blendFunc(gl.ZERO, gl.SRC_ALPHA);
    gl.uniform2f(U.uTurun, (p + k.pudarBawah[0] * k.h) / tinggi, (p + k.pudarBawah[1] * k.h) / tinggi); gl.uniform2f(U.uKode, 0, b.kanvas.height);
    gl.uniform4f(U.uBagian, k.w / 2, k.h / 2, 1.6, 0); gl.uniform1f(U.uNomor, -2);
    gl.drawElements(gl.TRIANGLES, b.utuh[1], gl.UNSIGNED_SHORT, b.utuh[0]);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  function keluar(t) { return 1 - Math.pow(1 - t, 3); }
  function mekar(t) { var c = 1.1, u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; }   // sedikit melewati ukuran akhir lalu tenang

  function gambar(b, t) {
    var gl = b.gl, U = b.U, k = b.k, maju = b.mulai < 0 ? 0 : Math.min(1, (t - b.mulai) / TUMBUH), i, g;
    if (sudahTumbuh[b.kunci]) maju = 1;
    if (maju >= 1) sudahTumbuh[b.kunci] = true;
    var s = 6.283 * t / k.lama + b.fase;
    // dua ayunan dengan tempo berbeda: tidak pernah terlihat mengulang dari awal
    gl.uniform1f(U.uAyun, k.ayun * (hp.matches ? 1.35 : 1) * (Math.sin(s) * 0.78 + Math.sin(s * 0.437 + 1.3) * 0.34));
    for (i = 0; i < b.bagian.length; i++) {
      g = b.bagian[i];
      var a = g.getar * (Math.sin(t * g.laju + g.fase) * 0.75 + Math.sin(t * g.laju * 0.61 + g.fase * 1.7) * 0.35);
      b.ujung[i * 4] = g.u[0]; b.ujung[i * 4 + 1] = g.u[1]; b.ujung[i * 4 + 2] = g.arah[0] * a; b.ujung[i * 4 + 3] = g.arah[1] * a;
    }
    gl.uniform4fv(U.uUjung, b.ujung);
    gl.uniform4f(U.uAngin, b.ax, b.ay, b.gx, b.gy);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (maju >= 1) {                         // sudah mekar: satu kali gambar saja
      gl.uniform4f(U.uBagian, 0, 0, 1, 0); gl.uniform1f(U.uNomor, -1);
      gl.drawElements(gl.TRIANGLES, b.utuh[1], gl.UNSIGNED_SHORT, b.utuh[0]);
      pudarkan(b);
      return;
    }
    for (i = 0; i < b.bagian.length; i++) {  // sedang tumbuh: digambar per bagian, dari belakang ke depan
      g = b.bagian[i];
      var m = Math.min(1, Math.max(0, (maju - g.mulai) / g.lama));
      if (m <= 0) continue;
      gl.uniform4f(U.uBagian, g.p[0], g.p[1], g.sulur === 1 || g.sulur === 3 ? 1 : g.sulur ? 0.55 + 0.45 * keluar(m) : Math.max(0.02, mekar(m)), g.sulur ? 0 : (1 - keluar(m)) * g.buka);
      gl.uniform1f(U.uNomor, i); gl.uniform2f(U.uKode, i % 50 * 5 + 2, Math.floor(i / 50) * 5); gl.uniform1f(U.uMaju, g.sulur === 1 ? 1 - Math.pow(1 - m, 1.6) : keluar(m)); gl.uniform1f(U.uSulur, g.sulur);
      gl.uniform4f(U.uMekar, g.p[0], g.p[1], k.w, k.h); gl.uniform1f(U.uPanjang, g.panjang);
      gl.drawElements(gl.TRIANGLES, g.isi[1], gl.UNSIGNED_SHORT, g.isi[0]);
    }
    pudarkan(b);
  }

  /* ---------- Putaran gambar: hanya berjalan selama ada bunga yang terlihat ---------- */
  var lalu = 0, lambat = 0, halus = 2;
  function nyalakan() {
    if (jalan || !daftar.some(function (b) { return b.tampak && b.gl; })) return;
    jalan = true; lalu = 0; requestAnimationFrame(bingkai);
  }
  function bingkai(now) {
    var ada = false, dt = lalu ? Math.min(0.05, (now - lalu) / 1000) : 0.016, t = now / 1000;
    // perangkat kewalahan: ketajaman diturunkan sekali, geraknya tetap mulus
    if (lalu && now - lalu < 200) { lambat = lambat * 0.95 + (now - lalu) * 0.05; if (lambat > 24 && halus > 1) { halus = 1; daftar.forEach(ukur); } }
    lalu = now;
    var tertutup = document.body.classList.contains('modal-terbuka');
    daftar.forEach(function (b) {
      if (!b.gl || !b.tampak) return;
      ada = true;
      if (tertutup && sudahTumbuh[b.kunci]) return;
      // tumbuh setelah pengunjung menggulir dan bunganya terlihat terus 0,25 detik (bukan saat halaman masih memuat)
      if (!b.boleh || !b.langsung && window.scrollY < 4) b.sejak = 0; else if (!b.sejak) b.sejak = t; else if (b.mulai < 0 && t - b.sejak > 0.25) b.mulai = t;
      // tiupan kursor: pegas teredam penuh, tenang kembali dalam sekitar 1,5 detik tanpa memantul
      ['x', 'y'].forEach(function (s) { b['v' + s] += (-14 * b['g' + s] - 7.5 * b['v' + s]) * dt; b['g' + s] += b['v' + s] * dt; });
      gambar(b, t);
    });
    if (ada && !tertutup) kelopak(t);
    if (ada && !document.hidden) requestAnimationFrame(bingkai); else jalan = false;
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) nyalakan(); });

  /* ---------- Tiupan kursor: bunga di dekat kursor terdorong searah gerakannya ---------- */
  var kx = null, ky = 0, kt = 0;
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    var dt = e.timeStamp - kt, vx = (e.clientX - kx) / dt, vy = (e.clientY - ky) / dt, awal = kx === null || dt > 120;
    if (!awal && dt < 8) return;
    kx = e.clientX; ky = e.clientY; kt = e.timeStamp;
    if (awal) return;
    daftar.forEach(function (b) {
      if (!b.gl || !b.tampak || b.mulai < 0 && !sudahTumbuh[b.kunci]) return;
      var r = b.el.getBoundingClientRect(), s = b.k.w / b.el.offsetWidth, dx = kx - (r.left + r.right) / 2, dy = ky - (r.top + r.bottom) / 2, c = Math.cos(b.miring), n = Math.sin(b.miring);
      var x = (c * dx + n * dy) * b.cermin * s + b.k.w / 2, y = (-n * dx + c * dy) * s + b.k.h / 2, tepi = 0.2 * b.k.w;
      if (x < -tepi || y < -tepi || x > b.k.w + tepi || y > b.k.h + tepi) return;
      var ikut = Math.hypot(b.gx, b.gy) < 2 ? 1 : 0.12;      // pusat tiupan bergeser halus, tidak meloncat
      b.ax += (x - b.ax) * ikut; b.ay += (y - b.ay) * ikut;
      var kuat = Math.min(1, 2.2 / (Math.hypot(vx, vy) || 1)) * 17;
      b.vx = Math.max(-125, Math.min(125, b.vx + (c * vx + n * vy) * b.cermin * kuat)); b.vy = Math.max(-125, Math.min(125, b.vy + (-n * vx + c * vy) * kuat));
    });
  }, { passive: true });

  /* ---------- Kelopak jatuh: satu kelopak tiap 10 detik ---------- */
  var RUPA = [['#f9c8a0', '#8a5a3c'], ['#f7b7a6', '#b03a52'], ['#fbdc98', '#94703a']];
  function kelopak(t) {
    if (!kelopakPada) { kelopakPada = t + 6; return; }
    if (t < kelopakPada) return;
    var calon = daftar.filter(function (b) {
      if (!b.tampak || b.nama === 'sudut' || b.k.kelopak === false || !sudahTumbuh[b.kunci]) return false;
      var r = b.el.getBoundingClientRect(); return r.top < innerHeight * 0.55 && r.bottom > innerHeight * 0.1;
    });
    if (!calon.length) { kelopakPada = t + 1; return; }
    kelopakPada = t + JEDA_KELOPAK;
    var b = calon[Math.floor(Math.random() * calon.length)], w = b.el.parentNode, rw = w.getBoundingClientRect(), r = b.el.getBoundingClientRect();
    var kiri = Math.max(16, r.left + r.width * 0.2), kanan = Math.min(innerWidth - 40, r.right - r.width * 0.15);
    var x = kiri + Math.random() * Math.max(0, kanan - kiri) - rw.left, y = r.top + r.height * (0.45 + Math.random() * 0.2) - rw.top;
    var jauh = Math.min(innerHeight * 0.6, 520), c = b.k.kelopak || RUPA[b.nama === 'rangkaian' ? 1 : b.nama === 'krem' ? 2 : 0], e = document.createElement('div'), a = Math.random() < 0.5 ? -1 : 1, u = 19 + Math.random() * 8;
    e.className = 'bunga-kelopak';
    e.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + u + 'px';
    e.innerHTML = '<svg viewBox="0 0 30 40"><path d="M15 39C5 33 1 22 4 12 6 5 11 2 15 1c5 2 10 6 11 13 2 10-3 19-11 25Z" fill="' + c[0] + '" stroke="' + c[1] + '" stroke-width="1.2" stroke-linejoin="round"/><path d="M15 37C13 27 13 16 15 7M14 33C10 26 9 19 10 13M16 33c4-7 5-13 4-19" fill="none" stroke="' + c[1] + '" stroke-width=".7" opacity=".7" stroke-linecap="round"/></svg>';
    w.appendChild(e);
    var f = [], N = 12;
    for (var i = 0; i <= N; i++) {
      var p = i / N;
      f.push({ opacity: p === 0 ? 0 : p < 0.8 ? 0.95 : 0.95 * (1 - p) / 0.2, transform: 'translate3d(' + (a * Math.sin(p * 9) * 34 * Math.min(1, p * 3) + a * p * 46).toFixed(1) + 'px,' + (p * jauh).toFixed(1) + 'px,0) rotate(' + (a * (20 + Math.sin(p * 9 + 0.8) * 46 + p * 80)).toFixed(1) + 'deg) rotateX(' + (Math.sin(p * 11) * 52).toFixed(1) + 'deg)' });
    }
    e.animate(f, { duration: 8500, easing: 'linear' }).onfinish = function () { e.remove(); };
  }

  /* ---------- Pemasangan ---------- */
  var dekat, lihat;
  if (!diam) {
    dekat = new IntersectionObserver(function (es) {        // gambar dan WebGL baru disiapkan saat bagiannya mendekat
      es.forEach(function (e) { var b = e.target.mmxBunga; b.dekat = e.isIntersecting; b.terakhir = e.time; });
      es.forEach(function (e) { var b = e.target.mmxBunga; if (b.dekat && !b.siap && !b.mati) siapkan(b); });
    }, { rootMargin: '900px 0px' });
    lihat = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var b = e.target.mmxBunga;
        b.tampak = e.isIntersecting;
        // tumbuh setelah sepertiganya masuk layar; bunga halaman sebagian tersembunyi di balik kaki halaman, jadi dihitung dari tingginya
        b.boleh = e.intersectionRatio >= 0.3 || !!b.langsung && e.intersectionRect.height >= 0.3 * Math.min(e.boundingClientRect.height, innerHeight);
      });
      nyalakan();
    }, { threshold: [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4] });
  }
  // dicari sekali di awal: susunan bagian berubah setelah kartu ajakan disematkan oleh gerak-situs.js
  var INDUK = LETAK.map(function (l) { return document.querySelector(l[0]); });
  function daftarkan(b) {
    b.mulai = -1; b.sejak = b.terakhir = b.ax = b.ay = b.gx = b.gy = b.vx = b.vy = 0;
    b.boleh = b.tampak = b.mati = b.dekat = b.siap = false;
    b.el.mmxBunga = b; daftar.push(b);
    if (diam) pasangDiam(b); else { dekat.observe(b.el); lihat.observe(b.el); }
    return b;
  }
  function pasang() {
    daftar = daftar.filter(function (b) {
      if (b.langsung) return true;           // bunga halaman lain diatur js/bunga-halaman.js
      b.mati = true;
      if (dekat) { dekat.unobserve(b.el); lihat.unobserve(b.el); }
      lepas(b);
    });
    document.querySelectorAll('.bunga-wadah').forEach(function (w) { w.remove(); });
    LETAK.forEach(function (l, i) {
      var induk = INDUK[i], gaya = hp.matches ? l[3] : l[2], k = B[l[1]];
      if (!induk || !gaya) { if (!induk) console.warn('bunga: bagian tidak ada', l[0]); return; }
      var w = document.createElement('div'), el = document.createElement('div'), putar = /rotate\((-?[\d.]+)deg/.exec(gaya);
      w.className = 'bunga-wadah'; w.setAttribute('aria-hidden', 'true'); induk.classList.add('punya-bunga'); induk.appendChild(w);
      el.className = 'bunga'; el.style.cssText = gaya + ';aspect-ratio:' + k.w + '/' + k.h; w.appendChild(el);
      daftarkan({ nama: l[1], kunci: l[1], k: k, el: el, fase: i * 1.9, cermin: 1, miring: putar ? putar[1] * Math.PI / 180 : 0 });
    });
  }
  pasang();
  hp.addEventListener('change', pasang);
  window.addEventListener('resize', function () { daftar.forEach(ukur); });
  // dipakai js/bunga-halaman.js: el = wadah bunga yang sudah diberi ukuran, kunci = nama tetap supaya bunga hanya tumbuh sekali
  window.MMX_BUNGA = {
    tambah: function (el, nama, k, kunci) { return daftarkan({ nama: nama, kunci: kunci, k: k, el: el, fase: daftar.length * 1.9, cermin: 1, miring: 0, langsung: true }); },
    pindah: function (b, putar, balik) {
      b.miring = (putar || 0) * Math.PI / 180; b.cermin = balik ? -1 : 1;
      var w = b.kanvas && b.kanvas.width; ukur(b);
      if (b.gl && w !== b.kanvas.width && b.tampak) gambar(b, performance.now() / 1000);      // langsung digambar lagi supaya tidak berkedip
    }
  };
  window.addEventListener('mmx-rute', function () { requestAnimationFrame(function () { daftar.forEach(ukur); }); });
})();

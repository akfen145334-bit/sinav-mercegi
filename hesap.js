/* Sınav Merceği — puan, sıralama ve analiz. Saf işlevler; ekrana ve kayda dokunmaz.
   sinav: {sik, hane, kit(1-4), ceza(0|3|4), dersler:[{ad,n,kat}], say(sayısal soru), sayKat, anahtar:{A:'ABC-X'}, sayAnahtar:{A:['12']}, konu:{A:['','…']}, kagit:[…]}
   acik (yazılı sınav): [{max, konu}] — öğretmen her sorunun puanını forma kodlar; puanlar kagit.say içindedir, cevap anahtarı yoktur.
   anahtar işaretleri: '-' henüz girilmedi (soru puana katılmaz), 'X' iptal (herkese doğru).
   kagit: {id, no, ogr, sinif, tip, c:'AB-*', say:['12'], silik:[], elle} */
(function (kok) {
  'use strict';
  function topla(l, f) { return l.reduce(function (a, x) { return a + (f ? f(x) : x); }, 0); }
  function yuv(x) { return Math.round((x + Number.EPSILON) * 100) / 100; }
  function soruSay(s) { return topla(s.dersler, function (d) { return d.n; }); }
  function tipler(s) { return 'ABCD'.slice(0, s.kit).split(''); }
  function harf(s, tip, i) { return ((s.anahtar[tip] || '')[i]) || '-'; }
  function anahtarTamam(s, tip) {
    if (s.acik) return true;
    var n = soruSay(s), i; for (i = 0; i < n; i++) if (harf(s, tip, i) === '-') return false;
    for (i = 0; i < (s.say || 0); i++) if (!((s.sayAnahtar[tip] || [])[i])) return false; return true;
  }
  function esitSayi(a, b) { return a !== '' && b !== '' && a != null && b != null && +a === +b; }
  // bir kâğıt: ders ders doğru/yanlış/boş/net ve 100 üzerinden ağırlıklı puan
  function acikPuan(s, k, i) { var v = (k.say || [])[i]; return v == null || v === '' ? null : +v > s.acik[i].max ? NaN : +v; } // null: kodlanmamış, NaN: en çok puandan büyük
  function acikSonuc(s, k) {
    var r = { d: 0, y: 0, b: 0, net: 0, puan: 0, ders: [], gecersiz: false, tam: topla(s.acik, function (q) { return q.max; }) };
    s.acik.forEach(function (q, i) { var p = acikPuan(s, k, i); if (p === null) r.b++; else if (p === q.max) r.d++; else r.y++; r.net += p || 0; });
    r.net = yuv(r.net); r.puan = r.tam ? yuv(100 * r.net / r.tam) : 0; return r;
  }
  function kagitSonuc(s, k) {
    if (s.acik) return acikSonuc(s, k);
    var tip = tipler(s).indexOf(k.tip) >= 0 ? k.tip : null, i0 = 0, al = 0, tam = 0, r = { d: 0, y: 0, b: 0, net: 0, puan: 0, ders: [], gecersiz: !tip };
    function ekle(ad, n, kat, f, ceza) {
      var x = { ad: ad, d: 0, y: 0, b: 0, n: 0, net: 0 };
      for (var i = 0; i < n; i++) { var z = tip ? f(i) : null; if (z == null) continue; x.n++; x[z]++; }
      x.net = yuv(x.d - (ceza ? x.y / ceza : 0)); al += x.net * kat; tam += x.n * kat; r.ders.push(x); r.d += x.d; r.y += x.y; r.b += x.b; r.net += x.net;
    }
    s.dersler.forEach(function (d) {
      var bas = i0; i0 += d.n;
      ekle(d.ad, d.n, d.kat, function (i) { var a = harf(s, tip, bas + i), c = k.c[bas + i] || '-'; return a === '-' ? null : a === 'X' ? 'd' : c === '-' ? 'b' : c === a ? 'd' : 'y'; }, s.ceza);
    });
    // sayısal sorularda yanlış, doğruyu götürmez
    if (s.say) ekle('Sayısal', s.say, s.sayKat || 1, function (i) { var a = (s.sayAnahtar[tip] || [])[i], c = (k.say || [])[i]; return a == null || a === '' ? null : c == null || c === '' ? 'b' : esitSayi(a, c) ? 'd' : 'y'; }, 0);
    r.net = yuv(r.net); r.puan = tam ? Math.max(0, yuv(100 * al / tam)) : 0; return r;
  }
  // bütün kâğıtlar, puana göre; eşit puan aynı sırayı alır
  function siralama(s) {
    var l = s.kagit.map(function (k) { return { k: k, r: kagitSonuc(s, k) }; }).sort(function (a, b) { return b.r.puan - a.r.puan || b.r.net - a.r.net || (+a.k.no || 0) - (+b.k.no || 0); });
    l.forEach(function (x, i) { x.sira = i && l[i - 1].r.puan === x.r.puan ? l[i - 1].sira : i + 1; });
    return l;
  }
  function ortalama(l) { return l.length ? yuv(topla(l) / l.length) : 0; }
  // ayırt edicilik: en başarılı ve en başarısız %27'nin farkı (-1…1). 10 kâğıttan azında anlamsız olduğu için null.
  function ayirt(s, kg, f) {
    if (kg.length < 10) return null; var l = kg.map(function (k) { return { k: k, p: kagitSonuc(s, k).puan }; }).sort(function (a, b) { return b.p - a.p; }), g = Math.round(kg.length * 0.27);
    return yuv((topla(l.slice(0, g), function (x) { return f(x.k); }) - topla(l.slice(-g), function (x) { return f(x.k); })) / g);
  }
  function soruAnaliz(s, tip) {
    var kg = s.kagit.filter(function (k) { return k.tip === tip; }), n = soruSay(s), l = [];
    if (s.acik) return s.acik.map(function (q, i) {
      var t = 0, b = 0; kg.forEach(function (k) { var p = acikPuan(s, k, i); if (p === null) b++; t += p || 0; });
      return { no: i + 1, a: '', say: {}, bos: b, t: kg.length, max: q.max, ort: kg.length ? yuv(t / kg.length) : 0, konu: q.konu, yuzde: kg.length ? Math.round(100 * t / kg.length / q.max) : null, ayirt: ayirt(s, kg, function (k) { return (acikPuan(s, k, i) || 0) / q.max; }) };
    });
    for (var i = 0; i < n; i++) {
      var a = harf(s, tip, i), say = {}, b = 0; kg.forEach(function (k) { var c = k.c[i] || '-'; if (c === '-') b++; else say[c] = (say[c] || 0) + 1; });
      l.push({ no: i + 1, a: a, ayirt: a === '-' || a === 'X' ? null : ayirt(s, kg, (function (i, a) { return function (k) { return k.c[i] === a ? 1 : 0; }; })(i, a)), say: say, bos: b, t: kg.length, yuzde: a === '-' || !kg.length ? null : Math.round(100 * (a === 'X' ? kg.length : say[a] || 0) / kg.length) });
    }
    for (i = 0; i < (s.say || 0); i++) {
      var sa = (s.sayAnahtar[tip] || [])[i], d = 0, bb = 0; kg.forEach(function (k) { var c = (k.say || [])[i]; if (!c) bb++; else if (esitSayi(sa, c)) d++; });
      l.push({ no: 'S' + (i + 1), a: sa || '-', say: {}, bos: bb, t: kg.length, yuzde: !sa || !kg.length ? null : Math.round(100 * d / kg.length) });
    }
    return l;
  }
  // konu başarısı bütün kitapçıklardan toplanır; kagit verilirse yalnız o kâğıt
  function konuAnaliz(s, kagit) {
    var m = {}; (kagit ? [kagit] : s.kagit).forEach(function (k) {
      if (s.acik) return s.acik.forEach(function (q, i) { if (!q.konu) return; var x = m[q.konu] || (m[q.konu] = { ad: q.konu, d: 0, t: 0 }); x.t += q.max; x.d += acikPuan(s, k, i) || 0; });
      ((s.konu || {})[k.tip] || []).forEach(function (ad, i) { var a = harf(s, k.tip, i); if (!ad || a === '-') return; var x = m[ad] || (m[ad] = { ad: ad, d: 0, t: 0 }); x.t++; if (a === 'X' || k.c[i] === a) x.d++; });
    });
    return Object.keys(m).map(function (k) { var x = m[k]; x.yuzde = Math.round(100 * x.d / x.t); return x; }).sort(function (a, b) { return a.yuzde - b.yuzde; });
  }
  // "1-5 Hücre" satırları <-> soru başına konu
  function konuCoz(metin, n) {
    var l = [], hata = []; for (var i = 0; i < n; i++) l.push('');
    metin.split('\n').forEach(function (s) { s = s.trim(); if (!s) return; var m = s.match(/^(\d+)(?:\s*[-–]\s*(\d+))?[\s.:)]+(.+)$/), a = m && +m[1], b = m && +(m[2] || m[1]); if (!m || a < 1 || b > n || a > b) { hata.push(s); return; } for (var i = a; i <= b; i++) l[i - 1] = m[3].trim(); });
    return { konu: l, hata: hata };
  }
  function konuYaz(l) { var o = [], i = 0; l = l || []; while (i < l.length) { var j = i; while (j + 1 < l.length && l[j + 1] === l[i]) j++; if (l[i]) o.push((i + 1) + (j > i ? '-' + (j + 1) : '') + ' ' + l[i]); i = j + 1; } return o.join('\n'); }
  // aynı kâğıdın yeniden okunması mı, aynı numarayı kodlamış başka öğrenci mi? Yalnız cevaplar da çok benziyorsa aynı kâğıt sayılır.
  function ayniKagit(a, b) {
    if (a.no !== b.no || a.tip !== b.tip) return false; var n = Math.max(a.c.length, b.c.length) + Math.max((a.say || []).length, (b.say || []).length), f = 0, i;
    for (i = 0; i < Math.max(a.c.length, b.c.length); i++) if ((a.c[i] || '-') !== (b.c[i] || '-')) f++;
    for (i = 0; i < Math.max((a.say || []).length, (b.say || []).length); i++) if (((a.say || [])[i] || '') !== ((b.say || [])[i] || '')) f++;
    return f <= Math.max(1, Math.floor(n * 0.08));
  }
  // yapıştırılan liste: "12 Ayşe Yılmaz", "12;Ayşe Yılmaz;0555…;0544…" ya da Excel'den sekmeli
  function listeCoz(metin) {
    var l = [], hata = []; metin.split('\n').forEach(function (s) {
      s = s.trim(); if (!s) return; var p = s.split(/[\t;]/).map(function (x) { return x.trim(); }), m = p.length < 2 ? s.match(/^(\d{1,6})[\s.,)-]+(.+)$/) : null; if (m) p = [m[1], m[2]];
      if (!/^\d{1,6}$/.test(p[0]) || !p[1]) { hata.push(s); return; } l.push({ no: String(+p[0]), ad: p[1], tel1: (p[2] || '').replace(/[^\d+]/g, ''), tel2: (p[3] || '').replace(/[^\d+]/g, '') });
    }); return { liste: l, hata: hata };
  }
  // ileti kalıbı: değeri boş olan alanı taşıyan satır bütünüyle atılır (konu girilmemişse "Geliştirilecek konular:" boş kalmasın)
  function mesajYap(kalip, d) {
    return String(kalip).split('\n').filter(function (s) { return !(s.match(/\{([^}]+)\}/g) || []).some(function (a) { return d[a.slice(1, -1)] === ''; }); }).map(function (s) { return s.replace(/\{([^}]+)\}/g, function (t, a) { return d[a] != null ? d[a] : t; }); }).join('\n').trim();
  }
  function telUlus(t) { t = String(t || '').replace(/\D/g, '').replace(/^00/, ''); if (/^0\d{10}$/.test(t)) t = '9' + t; else if (/^5\d{9}$/.test(t)) t = '90' + t; return t.length >= 11 ? t : ''; }
  kok.HESAP = { soruSay: soruSay, tipler: tipler, harf: harf, anahtarTamam: anahtarTamam, kagitSonuc: kagitSonuc, acikPuan: acikPuan, mesajYap: mesajYap, siralama: siralama, ortalama: ortalama, soruAnaliz: soruAnaliz, konuAnaliz: konuAnaliz, konuCoz: konuCoz, konuYaz: konuYaz, ayniKagit: ayniKagit, listeCoz: listeCoz, telUlus: telUlus, yuv: yuv };
})(typeof window !== 'undefined' ? window : module.exports);

/* Sınav Merceği — telefon ekranları. Kayıt yalnız bu cihazda (localStorage); sunucu yok. */
(function () {
  'use strict';
  var M = window.MOTOR, H = window.HESAP, ANAHTAR = 'sinavMercegi1', $ = function (s) { return document.querySelector(s); };
  var KALIPLAR = {
    kisa: 'Sayın velimiz, {ad} adlı öğrencimizin {sınav} sonucu: {sonuç}. Puanı: {puan}.',
    uzun: 'Sayın velimiz,\n{ad} – {sınav} ({tarih})\nPuan: {puan}\n{dersler}\nGüçlü konular: {güçlü}\nGeliştirilecek konular: {zayıf}\nÖnceki sınava göre: {değişim}\n{okul}',
    yok: 'Sayın velimiz, {ad} adlı öğrencimizin {tarih} tarihli {sınav} için okunmuş kâğıdı bulunmuyor. Sınava katılmadıysa bilgi vermenizi rica ederiz.',
    grup: '{sınav} ({tarih}) değerlendirildi.\nOkunan kâğıt: {kâğıt}\nOrtalama puan: {ortalama}\nEvde tekrar edilebilecek konular: {zayıf}\nBireysel sonuçlar her veliye ayrıca iletilecektir.'
  };
  var DB = { v: 1, siniflar: [], sinavlar: [], okul: '', sira: false, ses: true, kalip: {} };
  try { var ham = localStorage.getItem(ANAHTAR); if (ham) DB = Object.assign(DB, JSON.parse(ham)); } catch (x) { setTimeout(function () { bildir('Kayıtlar okunamadı.'); }, 0); }
  DB.kalip = Object.assign({}, KALIPLAR, DB.kalip);
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); // tarayıcı yer açarken kayıtları silmesin
  function kaydet() { try { localStorage.setItem(ANAHTAR, JSON.stringify(DB)); return true; } catch (x) { bildir('Kaydedilemedi: telefonun ayırdığı alan dolu. Ayarlar’dan yedek alıp eski sınavları silin.'); return false; } }
  function e(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function kimlik() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function sy(x) { return String(H.yuv(x)).replace('.', ','); }
  function gun(t) { var p = String(t || '').split('-'); return p.length === 3 ? p[2] + '.' + p[1] + '.' + p[0] : ''; }
  function bugun() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function renk(y) { return y >= 70 ? 'iyi' : y >= 45 ? 'orta' : 'kotu'; }
  function cubuk(y) { return '<div class="cubuk ' + renk(y) + '"><i style="width:' + y + '%"></i></div>'; }
  function bul(l, id) { return l.filter(function (x) { return x.id === id; })[0]; }
  function sinavBul(id) { return bul(DB.sinavlar, id); }
  function ogrenciBul(id) { for (var i = 0; i < DB.siniflar.length; i++) { var o = bul(DB.siniflar[i].ogr, id); if (o) return { o: o, s: DB.siniflar[i] }; } return null; }
  function adi(k) { var x = k.ogr && ogrenciBul(k.ogr); return x ? x.o.ad : k.ad || (k.no ? 'No ' + k.no : 'Numarasız kâğıt'); }
  function sinifAdi(k) { var x = k.ogr && ogrenciBul(k.ogr); return x ? x.s.ad : ''; }
  // numara yalnız sınava seçilen sınıflarda aranır; iki sınıfta aynı numara varsa tahmin edilmez
  function eslestir(s, k) { var l = []; DB.siniflar.forEach(function (c) { if (s.sinif.indexOf(c.id) < 0) return; c.ogr.forEach(function (o) { if (k.no && o.no === k.no) l.push(o.id); }); }); k.ogr = l.length === 1 ? l[0] : ''; }
  var bzm; function bildir(m) { var b = $('#bildirim'); b.textContent = m; b.className = 'ac'; clearTimeout(bzm); bzm = setTimeout(function () { b.className = ''; }, 3600); }
  var YEREL = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  function git(h) { location.hash = h; }

  /* ---------- dosya, paylaşma, yazdırma ---------- */
  function paylasMetin(ad, metin) {
    if (YEREL) return window.Capacitor.nativePromise('Share', 'share', { title: ad, text: metin }).catch(function (x) { if (!/cancel/i.test(String(x && x.message))) bildir('Paylaşılamadı.'); });
    if (navigator.share) return navigator.share({ title: ad, text: metin }).catch(function () {});
    return navigator.clipboard.writeText(metin).then(function () { bildir('Metin kopyalandı.'); }, function () { bildir('Kopyalanamadı.'); });
  }
  function kopyala(metin, ileti) {
    var is = YEREL ? window.Capacitor.nativePromise('Clipboard', 'write', { string: metin }) : navigator.clipboard.writeText(metin);
    return is.then(function () { bildir(ileti); }, function () { bildir('Kopyalanamadı.'); });
  }
  function dosyaVer(ad, metin, tur) {
    if (YEREL) return paylasMetin(ad, metin); // APK kabuğu dosya indiremez; metin olarak paylaşılır
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([metin], { type: tur })); a.download = ad; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function yazdir(html) { if (YEREL) return bildir('Yazdırma telefondaki uygulamada yok; web sürümünden yazdırın.'); $('#baski').innerHTML = html; setTimeout(function () { window.print(); }, 150); }

  /* ---------- ortak parçalar ---------- */
  function simge(y) { return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + y + '</svg>'; }
  var MENU = [
    ['', 'Sınavlar', simge('<rect x="4" y="3" width="16" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.4"/><circle cx="8.5" cy="15.5" r="1.4" fill="currentColor"/><path d="M12.5 8.5h4M12.5 15.5h4"/>')],
    ['siniflar', 'Sınıflar', simge('<circle cx="9" cy="8" r="3.4"/><path d="M3 20c.4-4 2.700-6 6-6s5.600 2 6 6M16 5.200a3.200 3.200 0 0 1 0 5.800M17.500 14.400c2 .8 3.200 2.700 3.500 5.600"/>')],
    ['gelisim', 'Gelişim', simge('<path d="M4 19h16M5 14l4.500-4.500 3.500 3L19 6M14.500 6H19v4.500"/>')],
    ['ayar', 'Ayarlar', simge('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.200"/><circle cx="9" cy="17" r="2.200"/>')]
  ];
  function ciz(h, sekme) {
    kameraKapat(); $('#ekran').innerHTML = h;
    $('#alt').innerHTML = MENU.map(function (x) { return '<a href="#/' + x[0] + '"' + (x[0] === (sekme || '') ? ' aria-current="page"' : '') + '>' + x[2] + '<span>' + x[1] + '</span></a>'; }).join('');
    window.scrollTo(0, 0);
  }
  function geri(h, ad) { return '<a class="geri" href="#/' + h + '">‹ ' + e(ad) + '</a>'; }
  function sec(v, secili, ad) { return '<option value="' + e(v) + '"' + (String(v) === String(secili) ? ' selected' : '') + '>' + e(ad) + '</option>'; }

  /* ---------- sınavlar ---------- */
  function sinavlar() {
    var h = '<div class="marka"><img src="icon-192.png" alt="" width="44" height="44"><div><h1>Sınav Merceği</h1><p class="s">Kâğıdı gösterin, sonucu görün.</p></div></div>', son = DB.sinavlar[DB.sinavlar.length - 1];
    if (son) {
      var pn = H.siralama(son).map(function (x) { return x.r.puan; });
      h += '<section class="one"><span class="s">Son sınav</span><a class="ad" href="#/sinav/' + son.id + '">' + e(son.ad) + '</a><span class="s">' + (pn.length ? pn.length + ' kâğıt okundu · ortalama ' + sy(H.ortalama(pn)) : 'Henüz kâğıt okutulmadı') + '</span><a class="d tara tam" href="#/oku/' + son.id + '">Kâğıt okut</a></section>';
    } else h += '<section class="one"><ol class="adim"><li><b>Sınıfı ekleyin</b><span class="s">Listeyi Excel’den yapıştırmanız yeter.</span></li><li><b>Sınavı açıp formu yazdırın</b><span class="s">Adlar ve numaralar basılı gelebilir.</span></li><li><b>Kâğıtları okutun</b><span class="s">Sonucu veliye WhatsApp’tan iletin.</span></li></ol><button class="tam" data-is="ornek">Önce örnek sınavla dene</button></section>';
    h += '<a class="d ana tam" href="#/yeni">Yeni sınav</a>';
    if (DB.sinavlar.length) h += '<h2>Bütün sınavlar</h2><div class="liste">' + DB.sinavlar.slice().reverse().map(function (s) { return '<a href="#/sinav/' + s.id + '"><span class="g"><b>' + e(s.ad) + '</b><span class="s">' + gun(s.tarih) + ' · ' + (H.soruSay(s) + s.say) + ' soru' + (s.acik ? ' · yazılı' : '') + '</span></span><span class="sayi">' + s.kagit.length + ' kâğıt</span></a>'; }).join('') + '</div>';
    ciz(h, '');
  }
  // uydurma adlarla küçük bir sınıf ve sınav; ekranları kâğıt basmadan görmek için
  function ornek() {
    var ad = ['Ada Örnek', 'Bora Örnek', 'Cemre Örnek', 'Deniz Örnek', 'Ege Örnek', 'Fidan Örnek', 'Güneş Örnek', 'Ilgaz Örnek', 'İpek Örnek', 'Kuzey Örnek', 'Lale Örnek', 'Mert Örnek'], a = 'BDACABDCCABDACBDBCAD', t = 7;
    function r() { t = (t * 16807) % 2147483647; return t / 2147483647; }
    var c = { id: kimlik(), ad: 'Örnek sınıf', ogr: ad.map(function (x, i) { return { id: kimlik() + i, no: String(i + 1), ad: x, tel1: '', tel2: '' }; }) }, konu = a.split('').map(function (_, i) { return i < 7 ? 'Hücre' : i < 14 ? 'Kuvvet ve hareket' : 'Madde ve ısı'; });
    var s = { id: kimlik(), ad: 'Örnek sınav', tarih: bugun(), sinif: [c.id], sik: 4, hane: 4, kit: 1, ceza: 0, say: 0, sayKat: 1, dersler: [{ ad: 'Fen', n: 20, kat: 1 }], anahtar: { A: a }, sayAnahtar: { A: [] }, konu: { A: konu }, kagit: [] };
    s.kagit = c.ogr.slice(0, 11).map(function (o, i) { return { id: kimlik() + i, z: Date.now(), no: o.no, ogr: o.id, tip: 'A', say: [], silik: [], saySorun: [], c: a.split('').map(function (x, j) { return r() < 0.93 - i * 0.05 - (j >= 7 && j < 14 ? 0.18 : 0) ? x : r() < 0.2 ? '-' : 'ABCD'[Math.floor(r() * 4)]; }).join('') }; });
    DB.siniflar.push(c); DB.sinavlar.push(s); kaydet(); git('#/sinav/' + s.id);
  }
  // hazır ayarlar: soru sayıları ve ders ağırlıkları; puan 100'e çevrilir, resmî yerleştirme puanı değildir
  var KALIP = {
    tek: { ad: 'Tek ders', sik: 4, ceza: 0, d: [['Ders', 20, 1]] },
    lgs: { ad: 'LGS denemesi (90 soru)', sik: 4, ceza: 3, d: [['Türkçe', 20, 4], ['İnkılap', 10, 1], ['Din Kültürü', 10, 1], ['İngilizce', 10, 1], ['Matematik', 20, 4], ['Fen', 20, 4]] },
    tyt: { ad: 'TYT denemesi (120 soru)', sik: 5, ceza: 4, d: [['Türkçe', 40, 1], ['Sosyal', 20, 1], ['Matematik', 40, 1], ['Fen', 20, 1]] },
    yazili: { ad: 'Açık uçlu yazılı (puan kodlama)', sik: 4, ceza: 0, d: [], acik: 10 }
  };
  var T = null; // düzenlenen taslak
  function taslak(kalip) { var k = KALIP[kalip]; return { kalip: kalip, ad: T ? T.ad : '', tarih: T ? T.tarih : bugun(), sinif: T ? T.sinif : [], sik: k.sik, hane: 4, kit: 1, ceza: k.ceza, say: 0, sayKat: 1, dersler: k.d.map(function (d) { return { ad: d[0], n: d[1], kat: d[2] }; }), acik: k.acik ? Array.apply(null, Array(k.acik)).map(function () { return { max: 100 / k.acik, konu: '' }; }) : undefined }; }
  function sinavFormu(id) {
    var s = id && sinavBul(id), kilit = s && s.kagit.length > 0;
    if (s && (!T || T.id !== id)) T = JSON.parse(JSON.stringify(s)); else if (!s && (!T || T.id)) { T = null; T = taslak('tek'); }
    var kl = kilit ? ' disabled' : '';
    var h = geri(s ? 'sinav/' + id : '', s ? s.ad : 'Sınavlar') + '<h1>' + (s ? 'Sınavı düzenle' : 'Yeni sınav') + '</h1>';
    if (!s) h += '<label>Sınav türü<select data-t="kalip">' + Object.keys(KALIP).map(function (k) { return sec(k, T.kalip, KALIP[k].ad); }).join('') + '</select></label>';
    if (kilit) h += '<p class="uyar">Kâğıt okutulduğu için soru düzeni kilitli. Ad, tarih, sınıf, ağırlık ve yanlış kuralı değişebilir.</p>';
    h += '<label>Sınavın adı<input data-t="ad" maxlength="60" value="' + e(T.ad) + '" placeholder="6-A Fen 1. yazılı"></label><div class="iki"><label>Tarih<input type="date" data-t="tarih" value="' + e(T.tarih) + '"></label>' +
      (T.acik ? '' : '<label>Yanlış kuralı<select data-t="ceza">' + sec(0, T.ceza, 'Götürmez') + sec(3, T.ceza, '3 yanlış 1 doğru') + sec(4, T.ceza, '4 yanlış 1 doğru') + '</select></label>' +
      '<label>Şık sayısı<select data-t="sik"' + kl + '>' + [3, 4, 5].map(function (x) { return sec(x, T.sik, x + ' şık (A–' + 'ABCDE'[x - 1] + ')'); }).join('') + '</select></label>' +
      '<label>Kitapçık<select data-t="kit"' + kl + '>' + sec(1, T.kit, 'Tek kitapçık') + sec(2, T.kit, 'A, B') + sec(3, T.kit, 'A, B, C') + sec(4, T.kit, 'A, B, C, D') + '</select></label>') +
      '<label>Numara hanesi<select data-t="hane"' + kl + '>' + [3, 4, 5, 6].map(function (x) { return sec(x, T.hane, x + ' hane'); }).join('') + '</select></label>' +
      (T.acik ? '' : '<label>Sayısal cevaplı soru<select data-t="say"' + kl + '>' + Array.apply(null, Array(15)).map(function (_, i) { return sec(i, T.say, i ? i + ' soru' : 'Yok'); }).join('') + '</select></label>') + '</div>';
    if (T.acik) h += '<p class="s">Yazılıyı siz puanlarsınız; her sorunun puanını forma kodlayıp okutursunuz. Toplam, kazanım analizi ve soru soru puan tablosu hazır gelir.</p><h2>Sorular (toplam ' + sy(T.acik.reduce(function (a, q) { return a + q.max; }, 0)) + ' puan)</h2>' + T.acik.map(function (q, i) { return '<div class="ders acik"><b>' + (i + 1) + '</b><label>Kazanım<input data-q="konu" data-i="' + i + '" maxlength="90" value="' + e(q.konu) + '" placeholder="İsteğe bağlı"></label><label>Puan<input type="number" inputmode="numeric" min="1" max="100" data-q="max" data-i="' + i + '" value="' + q.max + '"></label><button data-is="acikSil" data-i="' + i + '" aria-label="' + (i + 1) + '. soruyu çıkar"' + (T.acik.length < 2 ? ' disabled' : kl) + '>×</button></div>'; }).join('') + '<button data-is="acikEkle"' + (T.acik.length >= 14 ? ' disabled' : kl) + '>Soru ekle</button>';
    else { if (T.say) h += '<label>Sayısal sorunun ağırlığı<input type="number" inputmode="decimal" min="0.1" step="any" data-t="sayKat" value="' + T.sayKat + '"></label><p class="s">Cevabı 0–9999 arası tam sayı olan açık uçlu sorular.</p>';
    h += '<h2>Dersler</h2>' + T.dersler.map(function (d, i) { return '<div class="ders"><label>Ad<input data-d="ad" data-i="' + i + '" maxlength="24" value="' + e(d.ad) + '"></label><label>Soru<input type="number" inputmode="numeric" min="1" max="200" data-d="n" data-i="' + i + '" value="' + d.n + '"' + kl + '></label><label>Ağırlık<input type="number" inputmode="decimal" min="0.1" step="any" data-d="kat" data-i="' + i + '" value="' + d.kat + '"></label><button data-is="dersSil" data-i="' + i + '" aria-label="' + e(d.ad) + ' dersini çıkar"' + (T.dersler.length < 2 ? ' disabled' : kl) + '>×</button></div>'; }).join('') +
      '<button data-is="dersEkle"' + kl + '>Ders ekle</button>'; }
    h += '<h2>Sınıflar</h2>' + (DB.siniflar.length ? DB.siniflar.map(function (c) { return '<label class="kutucuk"><input type="checkbox" data-c="' + c.id + '"' + (T.sinif.indexOf(c.id) >= 0 ? ' checked' : '') + '>' + e(c.ad) + ' (' + c.ogr.length + ')</label>'; }).join('') : '<p class="s">Sınıf eklemeden de okutabilirsiniz; o zaman adlar yerine numara görünür.</p>');
    ciz(h + '<button class="ana tam" data-is="sinavKaydet" style="margin-top:18px">' + (s ? 'Kaydet' : T.acik ? 'Kaydet ve formu göster' : 'Kaydet ve cevap anahtarına geç') + '</button>', '');
  }
  function sinavKaydet() {
    T.ad = T.ad.trim(); var n = H.soruSay(T); if (!T.ad) return bildir('Sınava bir ad verin.');
    if (T.acik) { if (T.acik.some(function (q) { return !(q.max >= 1 && q.max <= 100); })) return bildir('Her sorunun puanı 1 ile 100 arasında olmalı.'); T.say = T.acik.length; T.kit = 1; }
    if (T.dersler.some(function (d) { return !(d.n >= 1) || !(d.kat > 0) || !d.ad.trim(); })) return bildir('Her dersin adı, soru sayısı ve ağırlığı olmalı.');
    if (!M.yerlesim(formAyari(T))) return bildir('Bu kadar soru tek sayfaya sığmıyor (' + n + ' test' + (T.say ? ' + ' + T.say + ' sayısal' : '') + '). Soru sayısını azaltın.');
    var yeni = !T.id, s; if (yeni) { s = Object.assign(T, { id: kimlik(), anahtar: {}, sayAnahtar: {}, konu: {}, kagit: [] }); DB.sinavlar.push(s); } else { s = sinavBul(T.id); var kg = s.kagit; Object.assign(s, T, { kagit: kg }); }
    H.tipler(s).forEach(function (t) { s.anahtar[t] = ((s.anahtar[t] || '') + '-'.repeat(n)).slice(0, n); s.sayAnahtar[t] = s.sayAnahtar[t] || []; });
    s.kagit.forEach(function (k) { if (!k.elleOgr) eslestir(s, k); }); T = null; if (kaydet()) git('#/' + (yeni ? s.acik ? 'form/' : 'anahtar/' : 'sinav/') + s.id);
  }
  function formAyari(s) { return M.formAyari(s.sik, H.soruSay(s), s.hane, s.kit > 1, s.say); }

  var SEKME = 'sonuc', TIP = 'A', TIPS = ''; // TIPS: kitapçık seçimi hangi sınava ait
  function sinav(id) {
    var s = sinavBul(id); if (!s) return git('#/'); var eksik = H.tipler(s).filter(function (t) { return !H.anahtarTamam(s, t); });
    var h = geri('', 'Sınavlar') + '<h1>' + e(s.ad) + '</h1><p class="s">' + gun(s.tarih) + ' · ' + (H.soruSay(s) + s.say) + ' soru · ' + s.kagit.length + ' kâğıt okundu</p>';
    if (eksik.length) h += '<p class="uyar">Cevap anahtarı eksik' + (s.kit > 1 ? ' (kitapçık ' + eksik.join(', ') + ')' : '') + '. Boş bırakılan sorular puana katılmaz.</p>';
    h += '<a class="d tara tam" href="#/oku/' + id + '">Kâğıt okut</a><div class="sira">' + (s.acik ? '' : '<a class="d" href="#/anahtar/' + id + '">Cevap anahtarı</a>') + '<a class="d" href="#/form/' + id + '">Optik form</a><a class="d" href="#/yeni/' + id + '">Düzenle</a></div>';
    h += '<div class="sekme" role="tablist">' + [['sonuc', 'Sonuçlar'], ['soru', 'Sorular'], ['konu', 'Konular'], ['tablo', s.acik ? 'Puan tablosu' : 'Cevap tablosu'], ['sinif', 'Sınıflar'], ['grafik', 'Grafik']].map(function (x) { return '<button role="tab" data-is="sekme" data-v="' + x[0] + '" aria-selected="' + (SEKME === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>';
    h += s.kagit.length ? { sonuc: sSonuc, tablo: sTablo, soru: sSoru, konu: sKonu, sinif: sSinif, grafik: sGrafik }[SEKME](s) : '<p class="bos">Kâğıt okutulunca sonuçlar burada görünür.</p>';
    ciz(h + '<button class="tam" data-is="kopya" data-id="' + id + '" style="margin-top:28px">Aynı ayarla yeni sınav aç</button><button class="sil tam" data-is="sinavSil" data-id="' + id + '" style="margin-top:8px">Sınavı sil</button>', '');
  }
  function ozet(s, r) { return s.acik ? sy(r.net) + ' / ' + sy(r.tam) + ' puan' + (r.b ? ' · ' + r.b + ' soru kodlanmamış' : '') : r.d + ' D, ' + r.y + ' Y, ' + r.b + ' B · ' + sy(r.net) + ' net'; }
  function kagitUyari(s, k) {
    var u = []; if (s.acik) s.acik.forEach(function (q, i) { var p = H.acikPuan(s, k, i); if (p === null) u.push((i + 1) + '. sorunun puanı yok'); else if (isNaN(p)) u.push((i + 1) + '. soru en çok ' + q.max + ' puan, ' + k.say[i] + ' okundu'); }); if (!k.no) u.push('numara okunamadı'); else if (k.noSorun) u.push('numarayı kontrol edin'); else if (s.sinif.length && !k.ogr) u.push('numara listede bulunamadı');
    if (k.no && s.kagit.filter(function (x) { return x.no === k.no; }).length > 1) u.push('aynı numara iki kâğıtta'); if (H.tipler(s).indexOf(k.tip) < 0) u.push('kitapçık işaretlenmemiş, puan hesaplanmadı'); else if (!H.anahtarTamam(s, k.tip)) u.push((s.kit > 1 ? 'kitapçık ' + k.tip + ' ' : '') + 'cevap anahtarı eksik');
    var c = (k.c.match(/\*/g) || []).length; if (c) u.push(c + ' çift işaret'); if ((k.silik || []).length) u.push('silik: ' + k.silik.join(', ')); if ((k.saySorun || []).length) u.push('sayısal: S' + k.saySorun.join(', S')); return u;
  }
  function girmeyen(s) { var var_ = {}; s.kagit.forEach(function (k) { var_[k.ogr] = 1; }); return sinavOgrencileri(s).filter(function (x) { return !var_[x.o.id]; }); }
  // satırlar sınıf ve numara sırasında: e-Okul ve OYSS ekranındaki sırayla aynı, yan yana girilebilir
  function tabloSatir(s) {
    var n = H.soruSay(s), l = H.siralama(s).slice().sort(function (a, b) { var x = sinifAdi(a.k), y = sinifAdi(b.k); return x < y ? -1 : x > y ? 1 : (+a.k.no || 0) - (+b.k.no || 0); });
    return l.map(function (x) { var h = []; for (var i = 0; i < n; i++) { var c = x.k.c[i] || '-', a = H.harf(s, x.k.tip, i); h.push({ v: c === '-' ? '·' : c, s: a === '-' ? '' : a === 'X' || c === a ? 'iyi' : c === '-' ? '' : 'kotu' }); } x.k.say.forEach(function (v, i) { var p = s.acik && H.acikPuan(s, x.k, i), a = !s.acik && (s.sayAnahtar[x.k.tip] || [])[i]; h.push({ v: v === '' ? '·' : v, s: s.acik ? (p == null ? '' : isNaN(p) ? 'kotu' : renk(100 * p / s.acik[i].max)) : v === '' || !a ? '' : +a === +v ? 'iyi' : 'kotu' }); }); return { x: x, h: h }; });
  }
  function tabloBas(s) { var h = [], n = H.soruSay(s), i; for (i = 0; i < n; i++) h.push(String(i + 1)); for (i = 0; i < s.say; i++) h.push(s.acik ? String(i + 1) : 'S' + (i + 1)); return h; }
  function sTablo(s) {
    var h = tabloSatir(s); return '<p class="s">' + (s.acik ? 'Sınıf ve numara sırasında; OYSS ya da e-Okul’a girerken yanınızda açık tutun veya Excel’e yapıştırın.' : 'Yeşil doğru, kırmızı yanlış, nokta boş, yıldız çift işaret.') + '</p><button class="tam" data-is="tabloKopyala" data-id="' + s.id + '">Tabloyu kopyala (Excel’e yapıştırılır)</button><div class="tasi matris"><table><tr><th>Öğrenci</th>' + tabloBas(s).map(function (b) { return '<th>' + b + '</th>'; }).join('') + '<th>Puan</th></tr>' + h.map(function (r) { return '<tr><td>' + e(r.x.k.no) + ' ' + e(adi(r.x.k)) + '</td>' + r.h.map(function (c) { return '<td class="' + c.s + '">' + e(c.v) + '</td>'; }).join('') + '<td><b>' + sy(r.x.r.puan) + '</b></td></tr>'; }).join('') + '</table></div>';
  }
  function sSonuc(s) {
    var l = H.siralama(s), p = l.map(function (x) { return x.r.puan; });
    var h = '<p>Ortalama <b>' + sy(H.ortalama(p)) + '</b> · en yüksek ' + sy(Math.max.apply(null, p)) + ' · en düşük ' + sy(Math.min.apply(null, p)) + '</p><div class="liste">' + l.map(function (x) {
      var u = kagitUyari(s, x.k); return '<a href="#/kagit/' + s.id + '/' + x.k.id + '"><span class="sayi s">' + x.sira + '</span><span class="g"><b>' + e(adi(x.k)) + '</b><span class="s">' + (sinifAdi(x.k) ? e(sinifAdi(x.k)) + ' · ' : '') + ozet(s, x.r) + '</span>' + (u.length ? '<span class="s orta" style="display:block">' + e(u.join('; ')) + '</span>' : '') + '</span><span class="sayi b ' + renk(x.r.puan) + '">' + sy(x.r.puan) + '</span></a>'; }).join('') + '</div>';
    var ek = girmeyen(s); if (ek.length) h += '<details><summary>Kâğıdı okunmayan ' + ek.length + ' öğrenci</summary><p>' + e(ek.map(function (x) { return x.o.ad; }).join(', ')) + '</p></details>';
    return h + '<div class="sira"><a class="d ana" href="#/mesaj/' + s.id + '">Velilere mesaj</a><button data-is="csv" data-id="' + s.id + '">' + (YEREL ? 'Tabloyu paylaş' : 'Excel (CSV)') + '</button>' + (YEREL ? '' : '<button data-is="karneler" data-id="' + s.id + '">Karneleri yazdır</button>') + '</div>';
  }
  function tipSec(s) { if (TIPS !== s.id || H.tipler(s).indexOf(TIP) < 0) TIP = 'A'; TIPS = s.id; return s.kit > 1 ? '<div class="sekme">' + H.tipler(s).map(function (t) { return '<button data-is="tip" data-v="' + t + '" aria-selected="' + (t === TIP) + '">Kitapçık ' + t + '</button>'; }).join('') + '</div>' : ''; }
  function ayirtYaz(v) { return v == null ? '<td>–</td>' : '<td class="' + (v >= 0.3 ? 'iyi' : v >= 0.2 ? 'orta' : 'kotu') + '">' + sy(v) + '</td>'; }
  var AYIRT = ' “Ayırt” sütunu, sorunun başarılı ve başarısız öğrenciyi ayırma gücüdür: 0,30 ve üstü iyi, 0,20 altı gözden geçirilmeli. En az 10 kâğıtla hesaplanır.</p>';
  function sSoru(s) {
    if (s.acik) return '<div class="tasi"><table><tr><th>Soru</th><th>Başarı</th><th>Ortalama</th><th>Ayırt</th><th>Kodsuz</th></tr>' + H.soruAnaliz(s, 'A').map(function (q) { return '<tr><td><b>' + q.no + '</b> <span class="s">' + e(q.konu) + '</span></td><td class="' + renk(q.yuzde) + '"><b>%' + q.yuzde + '</b></td><td>' + sy(q.ort) + ' / ' + q.max + '</td>' + ayirtYaz(q.ayirt) + '<td>' + (q.bos || '·') + '</td></tr>'; }).join('') + '</table></div><p class="s">' + AYIRT;
    return tipSec(s) + '<div class="tasi"><table><tr><th>Soru</th><th>Doğru</th>' + 'ABCDE'.slice(0, s.sik).split('').map(function (c) { return '<th>' + c + '</th>'; }).join('') + '<th>Çift</th><th>Boş</th><th>Ayırt</th></tr>' + H.soruAnaliz(s, TIP).map(function (q) {
      return '<tr><td><b>' + q.no + '</b> <span class="s">' + (q.a === 'X' ? 'iptal' : e(q.a)) + '</span></td><td class="' + (q.yuzde == null ? '' : renk(q.yuzde)) + '"><b>' + (q.yuzde == null ? '–' : '%' + q.yuzde) + '</b></td>' + ('ABCDE'.slice(0, s.sik) + '*').split('').map(function (c) { var v = q.say[c] || 0; return '<td>' + (c === q.a ? '<b class="iyi">' + v + '</b>' : v || '·') + '</td>'; }).join('') + '<td>' + (q.bos || '·') + '</td>' + ayirtYaz(q.ayirt) + '</tr>'; }).join('') + '</table></div><p class="s">Yüzdesi düşük soru, sınıfın zorlandığı sorudur. Bir yanlış şık çok seçildiyse orada ortak bir yanılgı olabilir.' + AYIRT;
  }
  function konuListe(l, birim) { return l.map(function (x) { return '<div style="margin:12px 0"><div style="display:flex;gap:10px"><span style="flex:1">' + e(x.ad) + '</span><b class="sayi ' + renk(x.yuzde) + '">%' + x.yuzde + '</b></div>' + cubuk(x.yuzde) + '<span class="s">' + sy(x.d) + '/' + sy(x.t) + ' ' + (birim || 'doğru') + '</span></div>'; }).join(''); }
  function sKonu(s) { var l = H.konuAnaliz(s); return l.length ? '<p class="s">En çok zorlanılan konu en üstte.</p>' + konuListe(l, s.acik && 'puan') : '<p class="bos">Konu analizi için ' + (s.acik ? '“Düzenle” ekranında soruların kazanımlarını' : 'cevap anahtarı ekranında soruların konularını') + ' yazın.</p>'; }
  function sinifOzet(s) { var m = {}; H.siralama(s).forEach(function (x) { var a = sinifAdi(x.k) || 'Eşleşmeyen'; (m[a] = m[a] || []).push(x.r); }); return m; }
  function sSinif(s) {
    var m = sinifOzet(s); return '<div class="tasi"><table><tr><th>Sınıf</th><th>Kâğıt</th><th>Puan</th><th>' + (s.acik ? 'Toplam' : 'Net') + '</th>' + (s.dersler.length > 1 ? s.dersler.map(function (d) { return '<th>' + e(d.ad) + '</th>'; }).join('') : '') + '</tr>' + Object.keys(m).sort().map(function (a) { var l = m[a]; return '<tr><td><b>' + e(a) + '</b></td><td>' + l.length + '</td><td><b>' + sy(H.ortalama(l.map(function (r) { return r.puan; }))) + '</b></td><td>' + sy(H.ortalama(l.map(function (r) { return r.net; }))) + '</td>' + (s.dersler.length > 1 ? s.dersler.map(function (_, i) { return '<td>' + sy(H.ortalama(l.map(function (r) { return r.ders[i].net; }))) + '</td>'; }).join('') : '') + '</tr>'; }).join('') + '</table></div>' + (s.dersler.length > 1 ? '<p class="s">Ders sütunları ortalama nettir.</p>' : '');
  }
  function sGrafik(s) {
    var l = H.siralama(s), kv = Array(10).fill(0); l.forEach(function (x) { kv[Math.min(9, Math.floor(x.r.puan / 10))]++; }); var en = Math.max.apply(null, kv);
    var g = '<svg class="gr" viewBox="0 0 340 170" role="img" aria-label="Puan dağılımı">' + kv.map(function (v, i) { var b = v / en * 120, x = 10 + i * 32; return (v ? '<rect x="' + (x + 3) + '" y="' + (140 - b) + '" width="26" height="' + b + '" rx="3" fill="var(--ana)"/><text x="' + (x + 16) + '" y="' + (134 - b) + '" text-anchor="middle" font-size="11" fill="var(--yazi)">' + v + '</text>' : '') + '<text x="' + x + '" y="156" text-anchor="middle" font-size="10" fill="var(--soluk)">' + i * 10 + '</text>'; }).join('') + '<text x="330" y="156" text-anchor="middle" font-size="10" fill="var(--soluk)">100</text><line x1="10" y1="140.5" x2="330" y2="140.5" stroke="var(--cizgi)"/></svg>';
    if (s.acik) return '<h2>Puan dağılımı (öğrenci sayısı)</h2>' + g + '<h2>Sorulara göre başarı</h2>' + konuListe(H.soruAnaliz(s, 'A').map(function (q) { return { ad: q.no + '. soru', d: q.ort, t: q.max, yuzde: q.yuzde }; }), 'puan ortalaması');
    var d = l[0].r.ders.map(function (_, i) { var t = 0, n = 0; l.forEach(function (x) { t += x.r.ders[i].d; n += x.r.ders[i].n; }); return { ad: l[0].r.ders[i].ad, d: t, t: n, yuzde: n ? Math.round(100 * t / n) : 0 }; });
    return '<h2>Puan dağılımı (öğrenci sayısı)</h2>' + g + '<h2>Derslere göre doğru oranı</h2>' + konuListe(d);
  }

  /* ---------- cevap anahtarı ---------- */
  function soruSatiri(i, secili, sik, ek, sinif, dogru) { return '<div class="soru ' + (sinif || '') + '"><b>' + (i + 1) + '</b>' + 'ABCDE'.slice(0, sik).split('').map(function (c) { return '<button data-is="' + ek + '" data-i="' + i + '" data-v="' + c + '" aria-label="' + (i + 1) + '. soru ' + c + '" aria-pressed="' + (secili === c) + '"' + (dogru === c ? ' class="dog"' : '') + '>' + c + '</button>'; }).join('') + (ek === 'ah' ? '<button class="ip" data-is="ah" data-i="' + i + '" data-v="X" aria-label="' + (i + 1) + '. soru iptal" aria-pressed="' + (secili === 'X') + '">İptal</button>' : secili === '*' ? '<span class="s orta">çift</span>' : '') + '</div>'; }
  function dersli(s, f) { var i = 0; return s.dersler.map(function (d) { var h = s.dersler.length > 1 ? '<h2>' + e(d.ad) + '</h2>' : ''; for (var k = 0; k < d.n; k++, i++) h += f(i); return h; }).join(''); }
  function anahtar(id) {
    var s = sinavBul(id); if (!s) return git('#/'); var ts = tipSec(s), n = H.soruSay(s);
    var h = geri('sinav/' + id, s.ad) + '<h1>Cevap anahtarı</h1>' + ts + '<a class="d tam" href="#/oku/' + id + '/anahtar">Anahtarı kâğıttan okut</a><p class="s">Boş bir formu doğru cevaplarla doldurup gösterin; elle girmeniz gerekmez.</p>';
    if (n) h += '<label>Hızlı giriş<input id="hizli" autocapitalize="characters" autocomplete="off" spellcheck="false" class="cev" value="' + e(s.anahtar[TIP].replace(/-+$/, '')) + '" placeholder="ABCDA…"></label><p class="s">Harfleri sırayla yazın ya da aşağıdan dokunun. İptal soru için X, atlamak için - yazın. İptal soru herkese doğru sayılır.</p><div id="ahl">' + dersli(s, function (i) { return soruSatiri(i, H.harf(s, TIP, i), s.sik, 'ah'); }) + '</div>';
    if (s.say) { h += '<h2>Sayısal cevaplar</h2><div class="iki">'; for (var i = 0; i < s.say; i++) h += '<label>S' + (i + 1) + '<input inputmode="numeric" maxlength="4" data-sa="' + i + '" value="' + e((s.sayAnahtar[TIP] || [])[i] || '') + '"></label>'; h += '</div>'; }
    if (n) h += '<h2>Konular (isteğe bağlı)</h2><textarea id="konu" placeholder="1-5 Hücre&#10;6-10 Kuvvet">' + e(H.konuYaz(s.konu[TIP])) + '</textarea><p class="s">Her satıra soru aralığı ve konu. Her kitapçığın konusu ayrı yazılır.</p>';
    ciz(h + '<a class="d ana tam" href="#/sinav/' + id + '" style="margin-top:14px">Bitti</a>', '');
  }

  /* ---------- optik form ---------- */
  function form(id) {
    var s = sinavBul(id), og = sinavOgrencileri(s), svg = M.formSvg(formAyari(s), bilgi(s));
    ciz(geri('sinav/' + id, s.ad) + '<h1>Optik form</h1>' + (YEREL ? '<p class="uyar">Telefondaki uygulama yazdıramaz. Uygulamanın web sürümünde aynı soru, şık, hane ve kitapçık ayarıyla basılan form burada da okunur.</p>' :
      '<label>Kaç boş form<input type="number" inputmode="numeric" id="adet" min="1" max="300" value="' + Math.max(1, og.length || 30) + '"></label><button class="ana tam" data-is="formBos" data-id="' + id + '">Boş form yazdır</button>' + (og.length ? '<button class="tam" data-is="formAdli" data-id="' + id + '" style="margin-top:8px">Adı ve numarası dolu yazdır (' + og.length + ' öğrenci)</button>' : '')) +
      '<p class="s">A4, ölçek %100, kenar boşluğu yok. Köşelerdeki siyah kareler kesilmemeli.' + (s.acik ? ' Bu formu öğrenci değil siz doldurursunuz; yazılı kâğıdının arkasına da basılabilir.' : '') + (H.soruSay(s) % 5 ? ' Formdaki fazla satırlar boş bırakılır; okunmaz.' : '') + '</p>' + svg.replace('<svg ', '<svg class="kagit" ').replace('width="210mm" height="297mm"', ''), '');
  }
  function bilgi(s, x) { return { sinav: s.ad, okul: DB.okul, dersler: s.dersler, yazili: !!s.acik, sayAd: s.acik && s.acik.map(function (q, i) { return (i + 1) + '. (' + q.max + 'p)'; }), ad: x && x.o.ad, sinif: x && x.s.ad, no: x && x.o.no }; }
  function sinavOgrencileri(s) { var l = []; DB.siniflar.forEach(function (c) { if (s.sinif.indexOf(c.id) >= 0) c.ogr.forEach(function (o) { l.push({ o: o, s: c }); }); }); return l; }

  /* ---------- okuma ---------- */
  var KAM = null, RESIM = {}; // kâğıt resimleri yalnız açık oturumda durur, kaydedilmez
  function kameraKapat() { if (KAM) { KAM.dur = true; if (KAM.akis) KAM.akis.getTracks().forEach(function (t) { t.stop(); }); KAM = null; } }
  var OKUMA = isle; // okunan formla ne yapılacağı: öğrenci kâğıdı ya da cevap anahtarı
  function okuEkrani(id, mod) {
    var s = sinavBul(id); if (!s) return git('#/'); var an = mod === 'anahtar' && !s.acik; OKUMA = an ? anahtarAl : isle;
    ciz(geri('sinav/' + id, s.ad) + '<h1>' + (an ? 'Anahtarı okut' : 'Kâğıt okut') + '</h1><div id="kamera"><video playsinline muted></video><button id="isik" data-is="isik" hidden aria-pressed="false">Işık</button><div class="durum" id="kd" role="status">Kamera açılıyor…</div></div><p class="s">Dört köşedeki siyah karelerin hepsi görünsün. ' + (an ? 'Numara kısmı boş kalabilir' + (s.kit > 1 ? '; kitapçık harfini işaretleyin.' : '.') : 'Okununca telefon titrer ve öter; sıradaki kâğıdı gösterin.') + '</p><div id="son"></div>' +
      '<div class="sira"><button data-is="cek">Fotoğraf çek</button><button data-is="sec">Galeriden seç</button></div><input type="file" id="fc" accept="image/*" capture="environment" hidden><input type="file" id="fs" accept="image/*" multiple hidden><div id="toplu" class="s" role="status"></div>', '');
    $('#fc').onchange = $('#fs').onchange = function () { var l = [].slice.call(this.files); this.value = ''; dosyalar(s, l); };
    kameraAc(s);
  }
  function kameraAc(s) {
    var k = KAM = { dur: false, imza: '', son: '' }, v = $('#kamera video');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { $('#kd').textContent = 'Canlı kamera açılamıyor. “Fotoğraf çek”i kullanın.'; return; }
    navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 2560 }, height: { ideal: 1440 } } }).then(function (a) {
      if (k.dur) { a.getTracks().forEach(function (t) { t.stop(); }); return; }
      k.akis = a; v.srcObject = a; v.play(); var iz = a.getVideoTracks()[0]; if (iz.getCapabilities && iz.getCapabilities().torch) $('#isik').hidden = false; $('#kd').textContent = 'Kâğıdı gösterin'; dongu();
    }).catch(function () { if (!k.dur) $('#kd').textContent = 'Kamera izni yok ya da kamera bulunamadı. “Fotoğraf çek”i kullanın.'; });
    function dongu() {
      if (k.dur) return; if (v.videoWidth) try { kare(); } catch (x) { $('#kd').textContent = 'Okuma hatası: ' + x.message; }
      setTimeout(dongu, 160);
    }
    // aynı sonuç art arda iki karede çıkmadan kabul edilmez: bulanık tek kare yanlış not yazmasın
    function kare() {
      var o = M.oku(kucult(v, v.videoWidth, v.videoHeight)); if (!o) { k.imza = ''; $('#kamera').className = ''; $('#kd').textContent = 'Dört köşe karesini gösterin'; return; }
      var im = [o.no, o.tip, o.c, o.say.join()].join('|'); if (im === k.son) return; if (im !== k.imza) { k.imza = im; $('#kd').textContent = 'Sabit tutun…'; return; }
      var r = OKUMA(s, o); if (r.bitti) return; if (r.hata) { $('#kd').textContent = r.hata; return; }
      k.son = im; $('#kamera').className = 'ok'; $('#kd').textContent = (r.yeni ? 'Okundu: ' : 'Zaten okunmuş: ') + adi(r.k); if (navigator.vibrate) navigator.vibrate(r.yeni ? 90 : [40, 60, 40]); if (r.yeni) otsun(); sonKart(s, r.k);
    }
  }
  function kucult(kaynak, w, h) { var o = Math.min(1, 1800 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * o); c.height = Math.round(h * o); c.getContext('2d', { willReadFrequently: true }).drawImage(kaynak, 0, 0, c.width, c.height); return c; }
  var SES = null; function otsun() {
    if (!DB.ses) return; try { SES = SES || new (window.AudioContext || window.webkitAudioContext)(); var o = SES.createOscillator(), g = SES.createGain(), t = SES.currentTime; o.frequency.value = 880; g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.14); o.connect(g); g.connect(SES.destination); o.start(t); o.stop(t + 0.15); } catch (x) { /* ses yoksa titreşim yeter */ }
  }
  function duzenFarki(s, o) { var f = formAyari(s); return ['sik', 'n', 'hane', 'kit', 'say'].some(function (a) { return o.s[a] !== f[a]; }) ? 'Bu form başka bir sınav düzenine ait (' + o.s.n + ' test, ' + o.s.say + ' sayısal, ' + o.s.sik + ' şık).' : ''; }
  function anahtarAl(s, o) {
    var h = duzenFarki(s, o), n = H.soruSay(s), c = o.c.slice(0, n); if (h) return { hata: h };
    if (H.tipler(s).indexOf(o.tip) < 0) return { hata: 'Kitapçık harfini de işaretleyin.' };
    var cift = c.split('').map(function (x, i) { return x === '*' ? i + 1 : 0; }).filter(Boolean); if (cift.length) return { hata: 'Çift işaretli soru: ' + cift.join(', ') };
    if (!/[A-E]/.test(c) && !o.say.some(Boolean)) return { hata: 'Formda işaret yok.' };
    var eski = s.anahtar[o.tip] || '', bos = c.split('-').length - 1;
    if (!/[A-EX]/.test(eski) || eski === c || confirm((s.kit > 1 ? 'Kitapçık ' + o.tip + ' için ' : '') + 'kayıtlı cevap anahtarının yerine okunan anahtar yazılsın mı?')) { s.anahtar[o.tip] = c; s.sayAnahtar[o.tip] = o.say.slice(); kaydet(); setTimeout(function () { bildir('Anahtar okundu' + (bos ? '; ' + bos + ' soru boş, tamamlayın.' : '. Bir kez gözden geçirin.')); }, 0); }
    TIP = o.tip; TIPS = s.id; git('#/anahtar/' + s.id); return { bitti: true };
  }
  function isle(s, o) {
    var h = duzenFarki(s, o), n = H.soruSay(s); if (h) return { hata: h };
    var k = { id: kimlik(), z: Date.now(), no: o.no, noSorun: o.noSorun, tip: o.tip, c: o.c.slice(0, n), silik: o.silik.filter(function (x) { return x <= n; }), say: o.say, saySorun: o.saySorun };
    var es = s.kagit.filter(function (x) { return H.ayniKagit(x.ham || x, k); })[0]; if (es) { resimYap(s, es, o); return { k: es, yeni: false }; }
    k.ham = { no: k.no, tip: k.tip, c: k.c, say: k.say.slice() }; // elle düzeltilse de yeniden okutulan kâğıt tanınsın
    eslestir(s, k); s.kagit.push(k); if (!kaydet()) { s.kagit.pop(); return { hata: 'Kaydedilemedi: alan dolu.' }; } resimYap(s, k, o); return { k: k, yeni: true };
  }
  function resimYap(s, k, o) {
    var c = o.duz(3), g = c.getContext('2d'); g.lineWidth = 3;
    k.c.split('').forEach(function (x, i) { var a = H.harf(s, k.tip, i); o.L.sorular[i].b.forEach(function (p, j) { var h = M.HARF[j], isr = x === h, dog = a === h; if (!isr && !dog) return; g.strokeStyle = dog && isr ? '#1c8c4c' : isr ? '#d0301f' : '#e39a1c'; if (isr && a === '-') g.strokeStyle = '#555'; g.beginPath(); g.arc(p[0] * 3, p[1] * 3, (o.L.r + 0.8) * 3, 0, 7); g.stroke(); }); });
    var l = Object.keys(RESIM); if (l.length > 40) delete RESIM[l[0]]; RESIM[k.id] = c.toDataURL('image/jpeg', 0.72); c.width = 0;
  }
  function sonKart(s, k) {
    var r = H.kagitSonuc(s, k), u = kagitUyari(s, k); $('#son').innerHTML = '<div class="liste"><a href="#/kagit/' + s.id + '/' + k.id + '"><span class="g"><b>' + e(adi(k)) + '</b><span class="s">' + ozet(s, r) + '</span>' + (u.length ? '<span class="s orta" style="display:block">' + e(u.join('; ')) + '</span>' : '') + '</span><span class="sayi b ' + renk(r.puan) + '">' + sy(r.puan) + '</span></a></div><p class="s">Bu sınavda ' + s.kagit.length + ' kâğıt var. Düzeltmek için sonuca dokunun.</p>';
  }
  async function dosyalar(s, l) {
    var yeni = 0, eski = 0, hata = []; for (var i = 0; i < l.length; i++) {
      var d = $('#toplu'); if (d) d.textContent = 'Okunuyor: ' + (i + 1) + ' / ' + l.length; await new Promise(function (ok) { setTimeout(ok, 20); });
      try { var im = await new Promise(function (ok, red) { var m = new Image(); m.onload = function () { ok(m); }; m.onerror = function () { red(new Error('Resim açılamadı')); }; m.src = URL.createObjectURL(l[i]); }), o = M.oku(kucult(im, im.naturalWidth, im.naturalHeight)); URL.revokeObjectURL(im.src);
        var r = o ? OKUMA(s, o) : { hata: 'Köşe kareleri ya da form kodu görünmüyor.' }; if (r.bitti) return; if (r.hata) hata.push(l[i].name + ': ' + r.hata); else { r.yeni ? yeni++ : eski++; if ($('#son')) sonKart(s, r.k); }
      } catch (x) { hata.push(l[i].name + ': ' + x.message); }
    }
    if ($('#toplu')) $('#toplu').innerHTML = (yeni ? yeni + ' kâğıt okundu. ' : '') + (eski ? eski + ' kâğıt zaten vardı. ' : '') + (hata.length ? '<span class="kotu">' + hata.length + ' resim okunamadı:</span><br>' + hata.map(e).join('<br>') : '');
  }

  /* ---------- tek kâğıt: karne ve düzeltme ---------- */
  function karneIci(s, k) {
    var l = H.siralama(s), x = l.filter(function (y) { return y.k === k; })[0], r = x.r, ko = H.konuAnaliz(s, k);
    var h = '<p><span class="sayi ' + renk(r.puan) + '" style="font-size:2.4rem">' + sy(r.puan) + '</span> <span class="s">puan · ' + (s.acik ? sy(r.net) + ' / ' + sy(r.tam) : sy(r.net) + ' net') + (DB.sira ? ' · ' + x.sira + '. sıra (' + l.length + ' kâğıt)' : '') + '</span></p>';
    if (s.acik) h += '<div class="tasi"><table><tr><th>Soru</th><th>Puan</th><th>Sınıf ort.</th></tr>' + H.soruAnaliz(s, 'A').map(function (q, i) { var p = H.acikPuan(s, k, i); return '<tr><td><b>' + q.no + '</b> <span class="s">' + e(q.konu) + '</span></td><td><b>' + (p == null || isNaN(p) ? '–' : p) + '</b> / ' + q.max + '</td><td>' + sy(q.ort) + '</td></tr>'; }).join('') + '</table></div>';
    else h += '<div class="tasi"><table><tr><th>Ders</th><th>Doğru</th><th>Yanlış</th><th>Boş</th><th>Net</th><th>Ort. net</th></tr>' +
      r.ders.map(function (d, i) { return '<tr><td>' + e(d.ad) + '</td><td>' + d.d + '</td><td>' + d.y + '</td><td>' + d.b + '</td><td><b>' + sy(d.net) + '</b></td><td>' + sy(H.ortalama(l.map(function (y) { return y.r.ders[i].net; }))) + '</td></tr>'; }).join('') + '</table></div>';
    return h + (ko.length ? '<h2>Konu başarısı</h2>' + konuListe(ko, s.acik && 'puan') : '');
  }
  function kagit(sid, kid) {
    var s = sinavBul(sid), k = s && bul(s.kagit, kid); if (!k) return git('#/'); var u = kagitUyari(s, k), og = sinavOgrencileri(s);
    var h = geri('sinav/' + sid, s.ad) + '<h1>' + e(adi(k)) + '</h1><p class="s">' + [sinifAdi(k), k.no && 'No ' + k.no, s.kit > 1 && 'Kitapçık ' + k.tip].filter(Boolean).map(e).join(' · ') + '</p>' + (u.length ? '<p class="uyar">Kontrol edin: ' + e(u.join('; ')) + '</p>' : '') + karneIci(s, k);
    h += '<div class="sira"><button data-is="karnePaylas" data-id="' + sid + '" data-k="' + kid + '">Karneyi yazı olarak paylaş</button>' + (YEREL ? '' : '<button class="ana" data-is="karneResim" data-id="' + sid + '" data-k="' + kid + '">Karne resmini paylaş</button>') + (YEREL ? '' : '<button data-is="karneYaz" data-id="' + sid + '" data-k="' + kid + '">Yazdır</button>') + '</div>' + (RESIM[kid] ? '<h2>Okunan kâğıt</h2><img class="kagit" src="' + RESIM[kid] + '" alt="Okunan kâğıt; yeşil doğru, kırmızı yanlış, sarı doğru şık">' : '');
    h += '<h2>Düzelt</h2><div class="iki"><label>Numara<input inputmode="numeric" maxlength="6" data-k="no" value="' + e(k.no) + '"></label>' + (s.kit > 1 ? '<label>Kitapçık<select data-k="tip">' + sec('?', k.tip, 'Seçin') + H.tipler(s).map(function (t) { return sec(t, k.tip, t); }).join('') + '</select></label>' : '') + '</div>' + (og.length ? '<label>Öğrenci<select data-k="ogr">' + sec('', k.ogr, 'Eşleşmedi') + og.map(function (x) { return sec(x.o.id, k.ogr, x.o.ad + ' (' + x.s.ad + ' ' + x.o.no + ')'); }).join('') + '</select></label>' : '<label>Ad<input maxlength="60" data-k="ad" value="' + e(k.ad || '') + '"></label>');
    h += dersli(s, function (i) { var a = H.harf(s, k.tip, i), c = k.c[i] || '-'; return soruSatiri(i, c, s.sik, 'kc', c !== '-' && a !== '-' && a !== 'X' && c !== a ? 'yan' : '', a); });
    if (s.say) h += '<h2>' + (s.acik ? 'Soru puanları' : 'Sayısal cevaplar') + '</h2><div class="iki">' + k.say.map(function (v, i) { return '<label>' + (s.acik ? (i + 1) + '. soru (en çok ' + s.acik[i].max + ')' : 'S' + (i + 1) + ' (doğrusu ' + e((s.sayAnahtar[k.tip] || [])[i] || '–') + ')') + '<input inputmode="numeric" maxlength="4" data-ks="' + i + '" value="' + e(v) + '"></label>'; }).join('') + '</div>';
    ciz(h + '<button class="sil tam" data-is="kagitSil" data-id="' + sid + '" data-k="' + kid + '" style="margin-top:24px">Bu kâğıdı sil</button>', '');
  }
  function yerinde(f) { var y = window.scrollY; f(); window.scrollTo(0, y); }
  function dersSatir(s, k, r) { return s.acik ? s.acik.map(function (q, i) { var p = H.acikPuan(s, k, i); return (i + 1) + '. soru' + (q.konu ? ' (' + q.konu + ')' : '') + ': ' + (p == null || isNaN(p) ? '–' : p) + '/' + q.max; }) : r.ders.map(function (d) { return d.ad + ': ' + d.d + ' doğru, ' + d.y + ' yanlış, ' + d.b + ' boş, ' + sy(d.net) + ' net'; }); }
  // veli iletisinde kullanılabilen bütün alanlar; değeri olmayan alan '' olur ve satırı düşer
  function alanlar(s, k, l) {
    var x = l.filter(function (y) { return y.k === k; })[0], r = x.r, ko = H.konuAnaliz(s, k), g = k.ogr ? gecmis(k.ogr) : [], i = g.map(function (y) { return y.k; }).indexOf(k), f = i > 0 ? H.yuv(r.puan - g[i - 1].r.puan) : null;
    return { ad: adi(k), 'sınıf': sinifAdi(k), 'sınav': s.ad, tarih: gun(s.tarih), okul: DB.okul, puan: sy(r.puan), net: sy(r.net), 'doğru': r.d, 'yanlış': r.y, 'boş': r.b, 'sıra': x.sira + '/' + l.length,
      'sonuç': s.acik ? sy(r.net) + '/' + sy(r.tam) + ' puan' : r.d + ' doğru, ' + r.y + ' yanlış, ' + r.b + ' boş (' + sy(r.net) + ' net)', dersler: dersSatir(s, k, r).join('\n'),
      'zayıf': ko.filter(function (y) { return y.yuzde < 60; }).slice(0, 3).map(function (y) { return y.ad; }).join(', '), 'güçlü': ko.filter(function (y) { return y.yuzde >= 80; }).slice(-3).reverse().map(function (y) { return y.ad; }).join(', '),
      'değişim': f == null ? '' : f > 0 ? sy(f) + ' puan yükseldi' : f < 0 ? sy(-f) + ' puan düştü' : 'aynı puan' };
  }
  function karneMetni(s, k) { var a = alanlar(s, k, H.siralama(s)); return H.mesajYap('{ad}\n{sınav} ({tarih})\nPuan: {puan}' + (DB.sira ? ' · Sıra: {sıra}' : '') + '\n{dersler}\nGüçlü konular: {güçlü}\nGeliştirilecek konular: {zayıf}\n{okul}', a); }
  // yalnız bu öğrencinin bilgisi çizilir; başka öğrencinin adı ya da puanı karneye girmez
  function karneCiz(s, k) {
    var a = alanlar(s, k, H.siralama(s)), r = H.kagitSonuc(s, k), ko = H.konuAnaliz(s, k), W = 1080, sat;
    sat = (s.acik ? s.acik.map(function (q, i) { var p = H.acikPuan(s, k, i) || 0; return { ad: (i + 1) + '. soru' + (q.konu ? ' · ' + q.konu : ''), sag: p + ' / ' + q.max, y: 100 * p / q.max }; }) : r.ders.map(function (d) { return { ad: d.ad, sag: d.d + ' D  ' + d.y + ' Y  ' + d.b + ' B', y: d.n ? 100 * d.d / d.n : 0 }; }));
    var bl = [[s.acik ? 'Sorular' : 'Dersler', sat]]; if (ko.length && !s.acik) bl.push(['Konular', ko.slice().reverse().slice(0, 12).map(function (x) { return { ad: x.ad, sag: '%' + x.yuzde, y: x.yuzde }; })]);
    var yuk = 640 + bl.reduce(function (t, b) { return t + 90 + b[1].length * 84; }, 0) + 90, c = document.createElement('canvas'); c.width = W; c.height = yuk; var g = c.getContext('2d'), y;
    function yazi(t, x, yy, b, renk_, hiza, enfazla) { g.fillStyle = renk_; g.textAlign = hiza || 'left'; t = String(t); do { g.font = (b >= 34 ? '700 ' : '500 ') + b + 'px system-ui,Roboto,"Segoe UI",sans-serif'; } while (enfazla && g.measureText(t).width > enfazla && (b -= 2) > 22); while (enfazla && t.length > 4 && g.measureText(t).width > enfazla) t = t.replace(/.…?$/, '…'); g.fillText(t, x, yy); }
    function kutu(x, yy, w, h, rr, dolgu) { g.fillStyle = dolgu; g.beginPath(); g.roundRect(x, yy, w, h, rr); g.fill(); }
    g.fillStyle = '#f7f4f8'; g.fillRect(0, 0, W, yuk); g.fillStyle = '#5a2a62'; g.fillRect(0, 0, W, 300);
    yazi(a.ad, 70, 130, 64, '#fff', 'left', 940); yazi([a['sınıf'], s.ad, a.tarih].filter(Boolean).join(' · '), 70, 196, 34, '#ead9ee', 'left', 940);
    kutu(60, 246, 960, 270, 36, '#fff'); yazi(a.puan, 110, 420, 130, '#5a2a62'); yazi('puan / 100', 112, 474, 32, '#6b5f70');
    yazi(s.acik ? sy(r.net) + ' / ' + sy(r.tam) : sy(r.net) + ' net', 970, 372, 54, '#261b2b', 'right'); yazi(s.acik ? 'toplam yazılı puanı' : r.d + ' doğru · ' + r.y + ' yanlış · ' + r.b + ' boş', 970, 426, 32, '#6b5f70', 'right'); if (DB.sira) yazi('Sıra ' + a['sıra'], 970, 474, 32, '#6b5f70', 'right');
    y = 600; bl.forEach(function (b) { yazi(b[0], 70, y, 38, '#261b2b'); y += 56; b[1].forEach(function (x) { yazi(x.ad, 70, y + 4, 32, '#261b2b', 'left', 680); yazi(x.sag, 1010, y + 4, 32, '#6b5f70', 'right'); kutu(70, y + 20, 940, 16, 8, '#e4dce7'); if (x.y > 0) kutu(70, y + 20, Math.max(16, 9.4 * x.y), 16, 8, x.y >= 70 ? '#1f7a4d' : x.y >= 45 ? '#d99413' : '#b93a32'); y += 84; }); y += 34; });
    yazi([DB.okul, 'Sınav Merceği'].filter(Boolean).join(' · '), W / 2, yuk - 44, 28, '#6b5f70', 'center', 940); return c;
  }
  function karneResim(s, k) {
    karneCiz(s, k).toBlob(function (b) {
      var ad = adi(k).replace(/[^\wçğıöşüÇĞİÖŞÜ -]/g, '') + '-karne.png', f = new File([b], ad, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f], text: s.ad + ' – ' + adi(k) }).catch(function (x) { if (x.name !== 'AbortError') bildir('Paylaşılamadı.'); });
      var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = ad; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); bildir('Karne resmi indirildi; WhatsApp’ta ekleyebilirsiniz.');
    }, 'image/png');
  }
  function karneHtml(s, k) { return '<div class="krn"><h1>' + e(adi(k)) + '</h1><p>' + e([DB.okul, sinifAdi(k), s.ad, gun(s.tarih)].filter(Boolean).join(' · ')) + '</p>' + karneIci(s, k) + '</div>'; }

  /* ---------- veli mesajı ---------- */
  var MT = 'kisa', MTAD = { kisa: 'Kısa', uzun: 'Ayrıntılı', yok: 'Girmeyenler', grup: 'Sınıf grubu' };
  function mesaj(id) {
    var s = sinavBul(id); ciz(geri('sinav/' + id, s.ad) + '<h1>Velilere ilet</h1><div class="sekme" role="tablist">' + Object.keys(MTAD).map(function (t) { return '<button role="tab" data-is="mtur" data-v="' + t + '" aria-selected="' + (MT === t) + '">' + MTAD[t] + '</button>'; }).join('') + '</div><div id="ml">' + mesajListe(s) + '</div><details><summary>İleti metnini değiştir</summary><textarea id="kalip" aria-label="İleti kalıbı">' + e(DB.kalip[MT]) + '</textarea><p class="s">Alanlar: ' + (MT === 'grup' ? '{sınav} {tarih} {kâğıt} {ortalama} {zayıf} {okul}' : MT === 'yok' ? '{ad} {sınıf} {sınav} {tarih} {okul}' : '{ad} {sınıf} {sınav} {tarih} {puan} {sonuç} {dersler} {zayıf} {güçlü} {değişim} {net} {doğru} {yanlış} {boş} {sıra} {okul}') + '. Bilgisi olmayan alanın satırı iletiden çıkar.</p><button data-is="kalipSifir">İlk metne dön</button></details>', '');
    $('#kalip').onchange = function () { DB.kalip[MT] = this.value; kaydet(); mesajYenile(s); };
  }
  function mesajYenile(s) { $('#ml').innerHTML = mesajListe(s); }
  // alıcı listesi: {ad, m, tel:[…], a: işaret anahtarı, k: kâğıt}
  function alicilar(s) {
    var l = H.siralama(s); if (MT === 'yok') return girmeyen(s).map(function (x) { return { ad: x.o.ad, a: 'yok' + x.o.id, tel: [x.o.tel1, x.o.tel2], m: H.mesajYap(DB.kalip.yok, { ad: x.o.ad, 'sınıf': x.s.ad, 'sınav': s.ad, tarih: gun(s.tarih), okul: DB.okul }) }; });
    return l.map(function (x) { var g = x.k.ogr && ogrenciBul(x.k.ogr); return { ad: adi(x.k), a: 'k' + x.k.id, k: x.k, tel: g ? [g.o.tel1, g.o.tel2] : [], m: H.mesajYap(DB.kalip[MT], alanlar(s, x.k, l)) }; });
  }
  function waAdres(tel, m) { return 'https://wa.me/' + tel + '?text=' + encodeURIComponent(m); }
  function mesajListe(s) {
    if (MT === 'grup') { var l0 = H.siralama(s); if (!l0.length) return '<p class="bos">Önce kâğıt okutun.</p>'; var gm = H.mesajYap(DB.kalip.grup, { 'sınav': s.ad, tarih: gun(s.tarih), 'kâğıt': l0.length, ortalama: sy(H.ortalama(l0.map(function (x) { return x.r.puan; }))), okul: DB.okul, 'zayıf': H.konuAnaliz(s).filter(function (x) { return x.yuzde < 60; }).slice(0, 3).map(function (x) { return x.ad; }).join(', ') }); return '<p class="s">Öğrenci adı ve puanı içermez; veli grubuna yazılabilir.</p><div class="balon">' + e(gm) + '</div><a class="d wa tam" target="_blank" rel="noopener" href="' + waAdres('', gm) + '">WhatsApp’ta grup seç</a>'; }
    var l = alicilar(s), acildi = s.acildi || {}, tl = l.filter(function (x) { return x.tel.some(H.telUlus); }), kalan = tl.filter(function (x) { return !acildi[x.a]; }), ilk = kalan[0];
    if (!l.length) return '<p class="bos">' + (MT === 'yok' ? 'Listedeki herkesin kâğıdı okundu.' : 'Önce kâğıt okutun.') + '</p>';
    function wa(x, t, ad, sinif) { return '<a class="d wa ' + (sinif || '') + '" target="_blank" rel="noopener" data-is="acildi" data-a="' + x.a + '" href="' + waAdres(H.telUlus(t), x.m) + '">' + ad + '</a>'; }
    var h = ''; if (ilk) h += '<section class="one"><span class="s">Sıradaki veli · ' + (tl.length - kalan.length) + ' / ' + tl.length + ' işlendi</span><b class="ad">' + e(ilk.ad) + '</b><div class="balon">' + e(ilk.m) + '</div>' + wa(ilk, ilk.tel.filter(H.telUlus)[0], 'WhatsApp’ta aç', 'tam') + '<button class="tam" data-is="acildi" data-a="' + ilk.a + '">Bunu geç</button><p class="s">İleti yazılmış açılır, gönderme tuşuna siz basarsınız. Dönünce sıradaki veli hazır olur.</p></section>';
    else if (tl.length) h += '<section class="one"><b class="ad">Sıra bitti</b><span class="s">Telefonu kayıtlı ' + tl.length + ' öğrencinin velisi için ileti açıldı ya da geçildi.</span><button class="tam" data-is="sifirla">Baştan başla</button></section>';
    else h += '<p class="uyar">Kayıtlı veli telefonu yok. Sınıf listesine telefon ekleyin ya da aşağıdan “Paylaş” ile kişiyi kendiniz seçin.</p>';
    return h + '<h2>Bütün liste</h2><div class="liste">' + l.map(function (x) {
      return '<div><span class="g"><b>' + e(x.ad) + (acildi[x.a] ? ' <span class="s iyi">✓ işlendi</span>' : '') + '</b><span class="sira">' + x.tel.map(function (t, i) { var u = H.telUlus(t); return u ? wa(x, t, 'WhatsApp ' + (i + 1) + '. veli') + '<a class="d" href="sms:+' + u + '?body=' + encodeURIComponent(x.m) + '">SMS ' + (i + 1) + '. veli</a>' : ''; }).join('') + (x.k && !YEREL ? '<button data-is="karneResim" data-id="' + s.id + '" data-k="' + x.k.id + '">Karne resmi</button>' : '') + '<button data-is="iletiPaylas" data-a="' + x.a + '">Paylaş</button></span></span></div>'; }).join('') + '</div>';
  }

  /* ---------- sınıflar ---------- */
  function siniflar() { ciz('<h1>Sınıflar</h1><div class="liste">' + DB.siniflar.map(function (c) { return '<a href="#/sinif/' + c.id + '"><span class="g"><b>' + e(c.ad) + '</b></span><span class="sayi">' + c.ogr.length + ' öğrenci</span></a>'; }).join('') + '</div>' + (DB.siniflar.length ? '' : '<p class="bos">Henüz sınıf yok.</p>') + '<label>Yeni sınıfın adı<input id="sad" maxlength="20" placeholder="6-A"></label><button class="ana tam" data-is="sinifEkle">Sınıf ekle</button>', 'siniflar'); }
  function sinif(id) {
    var c = bul(DB.siniflar, id); if (!c) return git('#/siniflar'); c.ogr.sort(function (a, b) { return a.no - b.no; });
    ciz(geri('siniflar', 'Sınıflar') + '<h1>' + e(c.ad) + '</h1><p class="s">' + c.ogr.length + ' öğrenci</p><div class="liste">' + c.ogr.map(function (o) { return '<a href="#/ogrenci/' + o.id + '"><span class="sayi s" style="min-width:44px">' + e(o.no) + '</span><span class="g"><b>' + e(o.ad) + '</b></span><span class="s">' + (o.tel1 || o.tel2 ? '' : 'telefon yok') + '</span></a>'; }).join('') + '</div><h2>Öğrenci ekle</h2><textarea id="ol" placeholder="12 Ayşe Yılmaz&#10;15; Can Demir; 05xx…; 05xx…"></textarea><p class="s">Her satıra bir öğrenci: numara ve ad. Telefonları eklemek için noktalı virgül kullanın ya da Excel’den dört sütunu kopyalayıp yapıştırın. Aynı numara varsa bilgisi güncellenir.</p><button class="ana tam" data-is="ogrEkle" data-id="' + id + '">Listeyi ekle</button><button class="sil tam" data-is="sinifSil" data-id="' + id + '" style="margin-top:28px">Sınıfı sil</button>', 'siniflar');
  }
  function gecmis(oid) { var l = []; DB.sinavlar.forEach(function (s) { var k = s.kagit.filter(function (x) { return x.ogr === oid; })[0]; if (k) l.push({ s: s, k: k, r: H.kagitSonuc(s, k) }); }); return l.sort(function (a, b) { return a.s.tarih < b.s.tarih ? -1 : a.s.tarih > b.s.tarih ? 1 : 0; }); }
  function cizgi(l) { if (l.length < 2) return ''; var X = function (i) { return 24 + i * 292 / (l.length - 1); }, Y = function (p) { return 130 - p * 1.1; }; return '<svg class="gr" viewBox="0 0 340 150" role="img" aria-label="Puanların değişimi">' + [0, 50, 100].map(function (v) { return '<line x1="24" x2="330" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="var(--cizgi)"/><text x="18" y="' + (Y(v) + 4) + '" text-anchor="end" font-size="10" fill="var(--soluk)">' + v + '</text>'; }).join('') + '<polyline fill="none" stroke="var(--ana)" stroke-width="2.5" points="' + l.map(function (x, i) { return X(i) + ',' + Y(x.r.puan); }).join(' ') + '"/>' + l.map(function (x, i) { return '<circle cx="' + X(i) + '" cy="' + Y(x.r.puan) + '" r="4" fill="var(--ana)"/>'; }).join('') + '</svg>'; }
  function ogrenci(id) {
    var g = ogrenciBul(id); if (!g) return git('#/siniflar'); var l = gecmis(id), o = g.o;
    ciz(geri('sinif/' + g.s.id, g.s.ad) + '<h1>' + e(o.ad) + '</h1>' + cizgi(l) + (l.length ? '<div class="liste">' + l.slice().reverse().map(function (x) { return '<a href="#/kagit/' + x.s.id + '/' + x.k.id + '"><span class="g"><b>' + e(x.s.ad) + '</b><span class="s">' + gun(x.s.tarih) + ' · ' + ozet(x.s, x.r) + '</span></span><span class="sayi b ' + renk(x.r.puan) + '">' + sy(x.r.puan) + '</span></a>'; }).join('') + '</div>' : '<p class="bos">Bu öğrencinin okunmuş kâğıdı yok.</p>') +
      '<h2>Bilgiler</h2><label>Ad soyad<input data-o="ad" maxlength="60" value="' + e(o.ad) + '"></label><label>Numara<input data-o="no" inputmode="numeric" maxlength="6" value="' + e(o.no) + '"></label><div class="iki"><label>1. veli telefonu<input data-o="tel1" type="tel" value="' + e(o.tel1) + '"></label><label>2. veli telefonu<input data-o="tel2" type="tel" value="' + e(o.tel2) + '"></label></div><button class="sil tam" data-is="ogrSil" data-id="' + id + '" style="margin-top:20px">Öğrenciyi sil</button>', 'siniflar');
  }

  /* ---------- gelişim: sınavdan sınava ---------- */
  var GS = '';
  function gelisim() {
    if (!bul(DB.siniflar, GS)) GS = DB.siniflar[0] ? DB.siniflar[0].id : ''; var c = bul(DB.siniflar, GS), h = '<h1>Gelişim</h1>';
    if (!c) return ciz(h + '<p class="bos">Karşılaştırma için önce sınıf listesi ekleyin.</p>', 'gelisim');
    h += '<label>Sınıf<select id="gs">' + DB.siniflar.map(function (x) { return sec(x.id, GS, x.ad); }).join('') + '</select></label>';
    var g = {}, sl = []; c.ogr.forEach(function (o) { g[o.id] = {}; gecmis(o.id).forEach(function (x) { g[o.id][x.s.id] = x.r.puan; if (sl.indexOf(x.s) < 0) sl.push(x.s); }); }); sl.sort(function (a, b) { return a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : 0; }); sl = sl.slice(-6);
    if (!sl.length) h += '<p class="bos">Bu sınıfın okunmuş sınavı yok.</p>'; else h += '<div class="tasi"><table><tr><th>Öğrenci</th>' + sl.map(function (s) { return '<th>' + e(s.ad.slice(0, 14)) + '<br>' + gun(s.tarih).slice(0, 5) + '</th>'; }).join('') + '</tr>' + c.ogr.map(function (o) { var on = null; return '<tr><td><a href="#/ogrenci/' + o.id + '">' + e(o.ad) + '</a></td>' + sl.map(function (s) { var p = g[o.id][s.id]; if (p == null) return '<td>–</td>'; var f = on == null ? 0 : p - on; on = p; return '<td>' + sy(p) + (f ? ' <span class="' + (f > 0 ? 'iyi">▲' : 'kotu">▼') + '</span>' : '') + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></div><p class="s">Son ' + sl.length + ' sınavın puanı. Ok, öğrencinin bir önceki sınavına göredir.</p>';
    ciz(h, 'gelisim'); $('#gs').onchange = function () { GS = this.value; gelisim(); };
  }

  /* ---------- ayarlar ---------- */
  function ayar() {
    ciz('<h1>Ayarlar</h1><label>Okul adı (formda ve karnede görünür)<input id="okul" maxlength="60" value="' + e(DB.okul) + '"></label><label class="kutucuk"><input type="checkbox" id="asira"' + (DB.sira ? ' checked' : '') + '>Karnede sınıf sırası görünsün</label><label class="kutucuk"><input type="checkbox" id="ases"' + (DB.ses ? ' checked' : '') + '>Kâğıt okununca ses çıksın</label><h2>Yedek</h2><p class="s">Bütün kayıtlar yalnız bu cihazdadır. Uygulama silinirse kayıtlar da silinir; düzenli yedek alın. Yedekte öğrenci adları ve telefonları bulunur.</p><button class="tam" data-is="yedekAl">' + (YEREL ? 'Yedeği metin olarak paylaş' : 'Yedek dosyası indir') + '</button><label>Yedekten dön<input type="file" id="yd" accept=".json,.txt,application/json,text/plain"></label><label>ya da yedek metnini yapıştırın<textarea id="ym"></textarea></label><button class="tam" data-is="yedekMetin">Yapıştırılan yedeği yükle</button><p class="s" style="margin-top:28px">Sınav Merceği 2.0.0 · Reklam yok, hesap yok, internet gerekmez.</p>', 'ayar');
    $('#okul').onchange = function () { DB.okul = this.value.trim(); kaydet(); }; $('#asira').onchange = function () { DB.sira = this.checked; kaydet(); }; $('#ases').onchange = function () { DB.ses = this.checked; kaydet(); }; $('#yd').onchange = function () { if (this.files[0]) this.files[0].text().then(yedekYukle); };
  }
  function yedekYukle(t) {
    var d; try { d = JSON.parse(t); if (d.v !== 1 || !Array.isArray(d.siniflar) || !Array.isArray(d.sinavlar) || d.sinavlar.some(function (s) { return !Array.isArray(s.kagit) || !Array.isArray(s.dersler) || !s.anahtar; }) || d.siniflar.some(function (c) { return !Array.isArray(c.ogr); })) throw 0; } catch (x) { return bildir('Bu bir Sınav Merceği yedeği değil.'); }
    if (!confirm('Cihazdaki ' + DB.sinavlar.length + ' sınav ve ' + DB.siniflar.length + ' sınıfın yerine yedekteki ' + d.sinavlar.length + ' sınav ve ' + d.siniflar.length + ' sınıf gelecek. Devam edilsin mi?')) return;
    var eski = DB; DB = Object.assign({}, eski, d); DB.kalip = Object.assign({}, KALIPLAR, d.kalip); if (kaydet()) { bildir('Yedek yüklendi.'); git('#/'); } else DB = eski;
  }
  function csv(s) {
    var l = H.siralama(s), t = [['Sıra', 'No', 'Ad', 'Sınıf', 'Kitapçık'].concat(s.acik ? ['Tam puan', 'Eksik puan', 'Kodsuz', 'Toplam', 'Puan'] : ['Doğru', 'Yanlış', 'Boş', 'Net', 'Puan']).concat(l[0].r.ders.map(function (d) { return d.ad + ' net'; }), s.acik ? tabloBas(s).map(function (b) { return b + '. soru'; }) : [])].concat(l.map(function (x) { return [x.sira, x.k.no, adi(x.k), sinifAdi(x.k), x.k.tip, x.r.d, x.r.y, x.r.b, sy(x.r.net), sy(x.r.puan)].concat(x.r.ders.map(function (d) { return sy(d.net); }), s.acik ? x.k.say : []); }));
    return '\ufeff' + t.map(function (r) { return r.map(function (c) { c = String(c); if (/^[=+@]/.test(c) || /^-\D/.test(c)) c = "'" + c; return /[;"\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(';'); }).join('\r\n');
  }

  /* ---------- olaylar ---------- */
  function yol() { return location.hash.replace(/^#\/?/, '').split('/'); }
  function degis(m, i, c) { return (m + '-'.repeat(Math.max(0, i + 1 - m.length))).slice(0, i) + c + m.slice(i + 1); }
  var IS = {
    ornek: ornek, mtur: function (b) { MT = b.dataset.v; mesaj(yol()[1]); }, kalipSifir: function () { DB.kalip[MT] = KALIPLAR[MT]; kaydet(); mesaj(yol()[1]); },
    acildi: function (b) { var s = sinavBul(yol()[1]); s.acildi = s.acildi || {}; s.acildi[b.dataset.a] = Date.now(); kaydet(); setTimeout(function () { if ($('#ml')) mesajYenile(s); }, 400); }, // bağlantı açılsın diye liste sonra yenilenir
    sifirla: function () { var s = sinavBul(yol()[1]); alicilar(s).forEach(function (x) { if (s.acildi) delete s.acildi[x.a]; }); kaydet(); mesajYenile(s); },
    iletiPaylas: function (b) { var s = sinavBul(yol()[1]), x = alicilar(s).filter(function (y) { return y.a === b.dataset.a; })[0]; paylasMetin(s.ad, x.m); },
    karneResim: function (b) { var s = sinavBul(b.dataset.id); karneResim(s, bul(s.kagit, b.dataset.k)); },
    tabloKopyala: function (b) { var s = sinavBul(b.dataset.id); kopyala([['No', 'Ad', 'Sınıf'].concat(tabloBas(s), 'Puan')].concat(tabloSatir(s).map(function (r) { return [r.x.k.no, adi(r.x.k), sinifAdi(r.x.k)].concat(r.h.map(function (c) { return c.v === '·' ? '' : c.v; }), sy(r.x.r.puan)); })).map(function (r) { return r.join('\t'); }).join('\n'), 'Tablo kopyalandı; Excel’e yapıştırın.'); },
    kopya: function (b) { var s = JSON.parse(JSON.stringify(sinavBul(b.dataset.id))); delete s.acildi; s.id = kimlik(); s.ad = (s.ad + ' (yeni)').slice(0, 60); s.tarih = bugun(); s.kagit = []; DB.sinavlar.push(s); kaydet(); git('#/yeni/' + s.id); bildir('Ayarlar ve cevap anahtarı kopyalandı. Adını değiştirin.'); },
    acikEkle: function () { T.acik.push({ max: 10, konu: '' }); yerinde(yonlendir); }, acikSil: function (b) { T.acik.splice(+b.dataset.i, 1); yerinde(yonlendir); },
    isik: function (b) { var iz = KAM && KAM.akis && KAM.akis.getVideoTracks()[0], ac = b.getAttribute('aria-pressed') !== 'true'; if (iz) iz.applyConstraints({ advanced: [{ torch: ac }] }).then(function () { b.setAttribute('aria-pressed', ac); }, function () { bildir('Işık açılamadı.'); }); },
    sekme: function (b) { SEKME = b.dataset.v; yerinde(yonlendir); }, tip: function (b) { TIP = b.dataset.v; yerinde(yonlendir); },
    dersEkle: function () { T.dersler.push({ ad: 'Ders ' + (T.dersler.length + 1), n: 10, kat: 1 }); yerinde(yonlendir); }, dersSil: function (b) { T.dersler.splice(+b.dataset.i, 1); yerinde(yonlendir); },
    sinavKaydet: sinavKaydet,
    sinavSil: function (b) { var s = sinavBul(b.dataset.id); if (confirm('“' + s.ad + '” ve ' + s.kagit.length + ' kâğıdın sonucu silinsin mi? Geri alınamaz.')) { DB.sinavlar.splice(DB.sinavlar.indexOf(s), 1); kaydet(); git('#/'); } },
    ah: function (b) { var s = sinavBul(yol()[1]), i = +b.dataset.i, v = b.dataset.v; s.anahtar[TIP] = degis(s.anahtar[TIP], i, H.harf(s, TIP, i) === v ? '-' : v); kaydet(); var q = document.createElement('div'); q.innerHTML = soruSatiri(i, H.harf(s, TIP, i), s.sik, 'ah'); b.closest('.soru').replaceWith(q.firstChild); $('#hizli').value = s.anahtar[TIP].replace(/-+$/, ''); },
    kc: function (b) { var y = yol(), s = sinavBul(y[1]), k = bul(s.kagit, y[2]), i = +b.dataset.i, v = b.dataset.v; k.c = degis(k.c, i, k.c[i] === v ? '-' : v); k.silik = (k.silik || []).filter(function (x) { return x !== i + 1; }); kaydet(); yerinde(yonlendir); },
    kagitSil: function (b) { var s = sinavBul(b.dataset.id); if (confirm('Bu kâğıdın sonucu silinsin mi?')) { s.kagit = s.kagit.filter(function (k) { return k.id !== b.dataset.k; }); kaydet(); git('#/sinav/' + s.id); } },
    cek: function () { $('#fc').click(); }, sec: function () { $('#fs').click(); },
    formBos: function (b) { var s = sinavBul(b.dataset.id), n = Math.max(1, Math.min(300, +$('#adet').value || 1)); yazdir(M.formSvg(formAyari(s), bilgi(s)).repeat(n)); },
    formAdli: function (b) { var s = sinavBul(b.dataset.id); yazdir(sinavOgrencileri(s).map(function (x) { return M.formSvg(formAyari(s), bilgi(s, x), x.o.no.length <= s.hane ? { no: x.o.no } : {}); }).join('')); },
    csv: function (b) { var s = sinavBul(b.dataset.id); dosyaVer(s.ad.replace(/[^\wçğıöşüÇĞİÖŞÜ -]/g, '') + '.csv', csv(s), 'text/csv;charset=utf-8'); },
    karneler: function (b) { var s = sinavBul(b.dataset.id); yazdir(H.siralama(s).map(function (x) { return karneHtml(s, x.k); }).join('')); },
    karneYaz: function (b) { var s = sinavBul(b.dataset.id); yazdir(karneHtml(s, bul(s.kagit, b.dataset.k))); }, karnePaylas: function (b) { var s = sinavBul(b.dataset.id); paylasMetin(s.ad, karneMetni(s, bul(s.kagit, b.dataset.k))); },
    sinifEkle: function () { var a = $('#sad').value.trim(); if (!a) return bildir('Sınıf adını yazın.'); if (DB.siniflar.some(function (c) { return c.ad === a; })) return bildir('Bu adda bir sınıf var.'); var c = { id: kimlik(), ad: a, ogr: [] }; DB.siniflar.push(c); kaydet(); git('#/sinif/' + c.id); },
    sinifSil: function (b) { var c = bul(DB.siniflar, b.dataset.id); if (confirm(c.ad + ' ve ' + c.ogr.length + ' öğrencisi silinsin mi? Okunmuş kâğıtlar kalır ama adsız görünür.')) { DB.siniflar.splice(DB.siniflar.indexOf(c), 1); DB.sinavlar.forEach(function (s) { s.sinif = s.sinif.filter(function (x) { return x !== c.id; }); }); kaydet(); git('#/siniflar'); } },
    ogrEkle: function (b) { var c = bul(DB.siniflar, b.dataset.id), r = H.listeCoz($('#ol').value); if (!r.liste.length) return bildir('Okunabilen satır yok. Örnek: 12 Ayşe Yılmaz'); r.liste.forEach(function (o) { var v = c.ogr.filter(function (x) { return x.no === o.no; })[0]; if (v) { v.ad = o.ad; if (o.tel1) v.tel1 = o.tel1; if (o.tel2) v.tel2 = o.tel2; } else c.ogr.push(Object.assign({ id: kimlik() }, o)); }); yenidenEsle(c.id); kaydet(); sinif(c.id); bildir(r.liste.length + ' öğrenci işlendi.' + (r.hata.length ? ' Atlanan satır: ' + r.hata.slice(0, 3).join(' | ') : '')); },
    ogrSil: function (b) { var g = ogrenciBul(b.dataset.id); if (confirm(g.o.ad + ' listeden silinsin mi?')) { g.s.ogr.splice(g.s.ogr.indexOf(g.o), 1); kaydet(); git('#/sinif/' + g.s.id); } },
    yedekAl: function () { dosyaVer('sinav-mercegi-yedek-' + bugun() + '.json', JSON.stringify(DB), 'application/json'); }, yedekMetin: function () { yedekYukle($('#ym').value.trim()); }
  };
  function yenidenEsle(cid) { DB.sinavlar.forEach(function (s) { if (s.sinif.indexOf(cid) >= 0) s.kagit.forEach(function (k) { if (!k.elleOgr) eslestir(s, k); }); }); }
  document.addEventListener('click', function (ev) { var b = ev.target.closest('[data-is]'); if (b && !b.disabled) IS[b.dataset.is](b); });
  document.addEventListener('input', function (ev) {
    var t = ev.target; if (t.id === 'hizli') { var s = sinavBul(yol()[1]), n = H.soruSay(s), izin = 'ABCDE'.slice(0, s.sik) + 'X-', m = t.value.toLocaleUpperCase('tr').split('').filter(function (c) { return izin.indexOf(c) >= 0; }).join('').slice(0, n); if (t.value !== m) t.value = m; s.anahtar[TIP] = (m + '-'.repeat(n)).slice(0, n); kaydet(); $('#ahl').innerHTML = dersli(s, function (i) { return soruSatiri(i, H.harf(s, TIP, i), s.sik, 'ah'); }); }
    else if (T && t.dataset.t === 'ad') T.ad = t.value; else if (T && t.dataset.q) { T.acik[+t.dataset.i][t.dataset.q] = t.dataset.q === 'max' ? Math.floor(+t.value) || 0 : t.value; } else if (T && t.dataset.d) { var d = T.dersler[+t.dataset.i]; d[t.dataset.d] = t.dataset.d === 'ad' ? t.value : t.dataset.d === 'n' ? Math.floor(+t.value) || 0 : +t.value || 0; }
  });
  document.addEventListener('change', function (ev) {
    var t = ev.target, d = t.dataset, y = yol(), s;
    if (T && d.t && d.t !== 'ad') { if (d.t === 'kalip') T = taslak(t.value); else T[d.t] = d.t === 'tarih' ? t.value : +t.value || 0; if (d.t === 'kalip' || d.t === 'say') yerinde(yonlendir); }
    else if (T && d.c) T.sinif = t.checked ? T.sinif.concat(d.c) : T.sinif.filter(function (x) { return x !== d.c; });
    else if (d.sa != null) { s = sinavBul(y[1]); t.value = t.value.replace(/\D/g, ''); s.sayAnahtar[TIP] = s.sayAnahtar[TIP] || []; for (var i = 0; i < s.say; i++) s.sayAnahtar[TIP][i] = s.sayAnahtar[TIP][i] || ''; s.sayAnahtar[TIP][+d.sa] = t.value; kaydet(); }
    else if (t.id === 'konu') { s = sinavBul(y[1]); var r = H.konuCoz(t.value, H.soruSay(s)); s.konu[TIP] = r.konu; kaydet(); if (r.hata.length) bildir('Anlaşılmayan satır: ' + r.hata[0]); }
    else if (y[0] === 'kagit' && (d.k || d.ks != null)) {
      s = sinavBul(y[1]); var k = bul(s.kagit, y[2]);
      if (d.ks != null) { k.say[+d.ks] = t.value.replace(/\D/g, ''); k.saySorun = (k.saySorun || []).filter(function (x) { return x !== +d.ks + 1; }); }
      else if (d.k === 'no') { k.no = t.value.replace(/\D/g, ''); if (k.no) k.no = String(+k.no); k.noSorun = false; k.elleOgr = false; eslestir(s, k); }
      else if (d.k === 'ogr') { k.ogr = t.value; k.elleOgr = !!t.value; var g = t.value && ogrenciBul(t.value); if (g) { k.no = g.o.no; k.noSorun = false; } } else k[d.k] = t.value.trim();
      kaydet(); yerinde(yonlendir);
    }
    else if (y[0] === 'ogrenci' && d.o) { var o = ogrenciBul(y[1]), v = t.value.trim(); if (d.o === 'no') { v = v.replace(/\D/g, ''); if (v) v = String(+v); if (!v || o.s.ogr.some(function (x) { return x !== o.o && x.no === v; })) { t.value = o.o.no; return bildir('Numara boş ya da sınıfta kullanılıyor.'); } } if (d.o === 'ad' && !v) { t.value = o.o.ad; return bildir('Ad boş olamaz.'); } o.o[d.o] = v; yenidenEsle(o.s.id); kaydet(); bildir('Kaydedildi.'); }
  });
  function yonlendir() {
    var y = yol(), f = { '': sinavlar, yeni: sinavFormu, sinav: sinav, anahtar: anahtar, form: form, oku: okuEkrani, kagit: kagit, mesaj: mesaj, siniflar: siniflar, sinif: sinif, ogrenci: ogrenci, gelisim: gelisim, ayar: ayar }[y[0]];
    if (y[0] !== 'yeni') T = null; if (!f || (/^(anahtar|form|mesaj)$/.test(y[0]) && !sinavBul(y[1]))) return git('#/'); f(y[1], y[2]);
  }
  window.addEventListener('hashchange', yonlendir); yonlendir();
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !YEREL) navigator.serviceWorker.register('sw.js').catch(function () {});
  window.UYG = { db: function () { return DB; }, isle: isle, sinavBul: sinavBul, dosyalar: dosyalar, anahtarAl: anahtarAl, karneCiz: karneCiz }; // sınama için
})();

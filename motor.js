/* Sınav Merceği — optik form çizimi ve okuma motoru. Ağ ve yapay zekâ yok; her şey cihazda.
   Form kendini tanıtır: üstteki küçük kareler soru sayısını, şık sayısını, numara hanesini, kitapçık ve sayısal soru bilgisini taşır. Ölçüler mm, A4. */
(function (kok) {
  'use strict';
  var ISARET = [[14, 14], [196, 14], [14, 283], [196, 283]], KARE = 7, BIT = { x: 57, y: 14, adim: 4, say: 25, kare: 2.6 };
  var HARF = 'ABCDE', KIT = 'ABCD', SAY_HANE = 4;

  /* ---------- formun kimliği (17 bit + CRC8) ---------- */
  function crc(b) { var c = 0x5A; for (var i = 0; i < b.length; i++) { c ^= b[i] << 7; c = c & 0x80 ? ((c << 1) ^ 7) & 255 : (c << 1) & 255; } return c; }
  function bitYaz(v, n) { var l = []; for (var i = n - 1; i >= 0; i--) l.push(v >> i & 1); return l; }
  function bitAl(b, i, n) { var v = 0; for (var k = 0; k < n; k++) v = v << 1 | b[i + k]; return v; }
  function kodla(s) { var b = [].concat(bitYaz(1, 2), bitYaz(s.sik - 2, 2), bitYaz(s.n / 5, 6), bitYaz(s.hane - 3, 2), bitYaz(s.kit ? 1 : 0, 1), bitYaz(s.say, 4)); return b.concat(bitYaz(crc(b), 8)); }
  function coz(b) {
    if (crc(b.slice(0, 17)) !== bitAl(b, 17, 8) || bitAl(b, 0, 2) !== 1) return null;
    var s = { sik: bitAl(b, 2, 2) + 2, n: bitAl(b, 4, 6) * 5, hane: bitAl(b, 10, 2) + 3, kit: !!b[12], say: bitAl(b, 13, 4) };
    return s.sik < 3 || !yerlesim(s) ? null : s;
  }
  // sınav ayarından form ayarı: soru sayısı 5'in katına tamamlanır
  function formAyari(sik, n, hane, kit, say) { return { sik: sik, n: Math.ceil(n / 5) * 5, hane: hane, kit: !!kit, say: say || 0 }; }

  /* ---------- yerleşim ---------- */
  function yerlesim(s) {
    if (s.n > 200 || s.say > 14 || (!s.n && !s.say)) return null;
    var sr = Math.ceil(s.say / 7), alt = 274 - sr * 57, H = alt - 90, en = null, i, j, d;
    if (s.n) {
      for (var c = 2; c <= 6; c++) {
        var sat = Math.ceil(s.n / c), py = Math.min(8, H / sat), px = Math.min(8, (182 / c - 8) / s.sik), p = Math.min(py, px);
        if (py >= 5.3 && px >= 4.4 && (!en || p > en.p + 0.01)) en = { c: c, sat: sat, py: py, px: px, p: p };
      }
      if (!en) return null;
    }
    var L = { sorular: [], no: [], kit: [], say: [], r: en ? Math.min(2.5, en.p * 0.42) : 2, px: en && en.px, py: en && en.py, rNo: 2, noPx: 6.2, noPy: 4.9, saySira: sr, sayUst: alt, sutun: en && en.c, sat: en && en.sat };
    for (i = 0; i < s.n; i++) {
      var k = Math.floor(i / en.sat), x0 = 14 + k * 182 / en.c, y = 90 + (i % en.sat) * en.py + en.py / 2, l = [];
      for (j = 0; j < s.sik; j++) l.push([x0 + 8 + en.px / 2 + j * en.px, y]);
      L.sorular.push({ x: x0, y: y, b: l });
    }
    for (d = 0; d < 10; d++) { var r = []; for (i = 0; i < s.hane; i++) r.push([190 - (s.hane - 1 - i) * L.noPx, 36 + d * L.noPy]); L.no.push(r); }
    if (s.kit) for (d = 0; d < 4; d++) L.kit.push([190 - s.hane * L.noPx - 6, 36 + d * L.noPy]);
    for (i = 0; i < s.say; i++) {
      var bx = 14 + (i % 7) * 26, by = alt + Math.floor(i / 7) * 57 + 4, g = [];
      for (d = 0; d < 10; d++) { var z = []; for (j = 0; j < SAY_HANE; j++) z.push([bx + 5 + j * 5, by + 8 + d * 4.7]); g.push(z); }
      L.say.push({ x: bx, y: by, g: g });
    }
    return L;
  }

  /* ---------- form çizimi (SVG) ---------- */
  function e(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function yuv(x) { return Math.round(x * 100) / 100; }
  // bilgi: {sinav, okul, ad, sinif, no, dersler:[{ad,n}]}; dolu: {no, tip, c, say} verilirse o yuvarlaklar basılı dolu gelir
  function formSvg(s, bilgi, dolu) {
    bilgi = bilgi || {}; dolu = dolu || {};
    var L = yerlesim(s), o = [], bit = kodla(s), i, j;
    function kare(x, y, a) { o.push('<rect x="' + (x - a / 2) + '" y="' + (y - a / 2) + '" width="' + a + '" height="' + a + '" fill="#000"/>'); }
    function yazi(x, y, t, b, ek) { o.push('<text x="' + yuv(x) + '" y="' + yuv(y) + '" font-size="' + yuv(b) + '" ' + (ek || '') + '>' + e(t) + '</text>'); }
    function yuvar(p, r, t, isaretli) {
      o.push('<circle cx="' + yuv(p[0]) + '" cy="' + yuv(p[1]) + '" r="' + yuv(r) + '" stroke="#444" stroke-width=".25" fill="' + (isaretli ? '#222' : 'none') + '"/>');
      if (!isaretli) yazi(p[0], p[1] + r * 0.42, t, r * 1.2, 'text-anchor="middle" fill="#a8a8a8"');
    }
    function kutu(x, y, w, h, ad, deger) { o.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="1.2" fill="none" stroke="#777" stroke-width=".25"/>'); yazi(x + 1.6, y + 3.2, ad, 2.5, 'fill="#555"'); if (deger) yazi(x + 1.8, y + h - 2.2, deger, 4.2, 'font-weight="700"'); }
    ISARET.forEach(function (p) { kare(p[0], p[1], KARE); });
    bit.forEach(function (b, i) { if (b) kare(BIT.x + i * BIT.adim, BIT.y, BIT.kare); });
    yazi(14, 27, String(bilgi.sinav || 'Cevap kâğıdı').slice(0, 46), 5, 'font-weight="700"');
    if (bilgi.okul) yazi(14, 32, String(bilgi.okul).slice(0, 60), 3.2, 'fill="#444"');
    kutu(14, 35, 120, 12, 'Adı soyadı', bilgi.ad); kutu(14, 49, 58, 12, 'Sınıfı', bilgi.sinif); kutu(76, 49, 58, 12, 'Numarası', bilgi.no);
    yazi(14, 67, bilgi.yazili ? 'Öğretmen: her sorunun puanını altındaki sütunlara sağa yaslı kodlayın (7 puan → yalnız son sütunda 7).' : 'Yuvarlağın içini koyu kurşun kalemle tamamen doldurun. Yanlışı iyice silin.', 2.9, 'fill="#333"');
    yazi(14, 71.5, 'Numaranızı sağa yaslı kodlayın (örnek: 47 → 0047). Köşedeki kareleri çizmeyin.', 2.9, 'fill="#333"');
    if (bilgi.dersler && bilgi.dersler.length > 1) {
      var t = 1, sat = ['', '']; bilgi.dersler.forEach(function (d) { var p = d.ad + ' ' + t + '–' + (t + d.n - 1); t += d.n; var k = sat[0].length + p.length > 72 ? 1 : 0; if (sat[1]) k = 1; sat[k] += (sat[k] ? '  ·  ' : '') + p; });
      yazi(14, 78, sat[0], 3, 'font-weight="700"'); yazi(14, 82, sat[1], 3, 'font-weight="700"');
    }
    yazi((L.no[0][0][0] + 190) / 2, 32, 'NUMARA', 2.7, 'text-anchor="middle" font-weight="700"');
    L.no.forEach(function (r, d) { r.forEach(function (p, i) { yuvar(p, L.rNo, d, dolu.no && String(dolu.no).padStart(s.hane, '0')[i] === String(d)); }); });
    if (s.kit) yazi(L.kit[0][0], 32, 'KİTAP.', 2.7, 'text-anchor="middle" font-weight="700"');
    L.kit.forEach(function (p, d) { yuvar(p, L.rNo, KIT[d], dolu.tip === KIT[d]); });
    o.push('<line x1="14" y1="86.5" x2="196" y2="86.5" stroke="#999" stroke-width=".25"/>');
    L.sorular.forEach(function (q, i) {
      yazi(q.x + 6.6, q.y + 1.1, i + 1, Math.min(3.4, L.py * 0.55), 'text-anchor="end" font-weight="700"');
      q.b.forEach(function (p, j) { yuvar(p, L.r, HARF[j], dolu.c && (dolu.c[i] === HARF[j] || (dolu.c[i] === '*' && j < 2))); });
    });
    L.say.forEach(function (q, i) {
      yazi(q.x + 12.5, q.y + 3.4, (bilgi.sayAd && bilgi.sayAd[i]) || 'S' + (i + 1), 3.2, 'text-anchor="middle" font-weight="700"');
      var v = dolu.say && dolu.say[i] ? String(dolu.say[i]).padStart(SAY_HANE, ' ') : '';
      q.g.forEach(function (r, d) { r.forEach(function (p, j) { yuvar(p, 1.9, d, v[j] === String(d)); }); });
    });
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 297" width="210mm" height="297mm" font-family="Arial,sans-serif" fill="#000"><rect width="210" height="297" fill="#fff"/>' + o.join('') + '</svg>';
  }

  /* ---------- görüntü hazırlama: gölge eşitleme, netleştirme, eşik ---------- */
  function hazirla(c) {
    var w = c.width, h = c.height, d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, N = w * h, g = new Uint8Array(N), i, j, x, y;
    for (i = 0, j = 0; i < N; i++, j += 4) g[i] = (d[j] * 299 + d[j + 1] * 587 + d[j + 2] * 114) / 1000 | 0;
    var B = Math.max(12, Math.round(Math.min(w, h) / 55)), bw = Math.ceil(w / B), bh = Math.ceil(h / B), p = new Uint8Array(bw * bh), his = new Uint32Array(256), bx, by;
    for (by = 0; by < bh; by++) for (bx = 0; bx < bw; bx++) {
      his.fill(0); var n = 0;
      for (y = by * B; y < Math.min(h, (by + 1) * B); y += 2) for (x = bx * B; x < Math.min(w, (bx + 1) * B); x += 2) { his[g[y * w + x]]++; n++; }
      var hedef = n * 0.15, t = 0, v = 255; for (; v > 0; v--) { t += his[v]; if (t >= hedef) break; } p[by * bw + bx] = v;
    }
    function komsu(k, buyuk) { var out = new Uint8Array(bw * bh); for (var a = 0; a < bh; a++) for (var b = 0; b < bw; b++) { var m = buyuk ? 0 : 255; for (var yy = Math.max(0, a - 1); yy <= Math.min(bh - 1, a + 1); yy++) for (var xx = Math.max(0, b - 1); xx <= Math.min(bw - 1, b + 1); xx++) { var u = k[yy * bw + xx]; if (buyuk ? u > m : u < m) m = u; } out[a * bw + b] = m; } return out; }
    var q = komsu(komsu(p, true), false), n2 = new Uint8Array(N);
    for (y = 0; y < h; y++) {
      var fy = Math.max(0, Math.min(bh - 1, y / B - 0.5)), y0 = fy | 0, ay = fy - y0, y1 = Math.min(bh - 1, y0 + 1);
      for (x = 0; x < w; x++) {
        var fx = Math.max(0, Math.min(bw - 1, x / B - 0.5)), x0 = fx | 0, ax = fx - x0, x1 = Math.min(bw - 1, x0 + 1);
        var bg = (q[y0 * bw + x0] * (1 - ax) + q[y0 * bw + x1] * ax) * (1 - ay) + (q[y1 * bw + x0] * (1 - ax) + q[y1 * bw + x1] * ax) * ay;
        var nv = g[y * w + x] * 255 / Math.max(bg, 60); n2[y * w + x] = nv > 255 ? 255 : nv;
      }
    }
    var s = new Uint8Array(n2), hs = new Array(256).fill(0);
    for (y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) { i = y * w + x; var bl = (n2[i - 1] + n2[i + 1] + n2[i - w] + n2[i + w] + n2[i] * 4) / 8, sv = n2[i] + 0.6 * (n2[i] - bl); s[i] = sv < 0 ? 0 : sv > 255 ? 255 : sv; }
    for (i = 0; i < N; i++) hs[s[i]]++;
    var sum = 0, sB = 0, wB = 0, en = 0, esik = 160; for (i = 0; i < 256; i++) sum += i * hs[i];
    for (i = 0; i < 256; i++) { wB += hs[i]; if (!wB) continue; var wF = N - wB; if (!wF) break; sB += i * hs[i]; var mB = sB / wB, mF = (sum - sB) / wF, ar = wB * wF * (mB - mF) * (mB - mF); if (ar > en) { en = ar; esik = i; } }
    esik = Math.min(172, Math.max(140, esik));
    var k = new Uint8Array(N); for (i = 0; i < N; i++) k[i] = s[i] < esik ? 1 : 0;
    return { w: w, h: h, k: k, n: n2, d: d };
  }
  function kareler(G) {
    var w = G.w, h = G.h, k = G.k, gor = new Uint8Array(w * h), yigin = new Int32Array(w * h), olcek = Math.min(w, h) / 210, bek = 49 * olcek * olcek, l = [];
    for (var s = 0; s < w * h; s++) {
      if (!k[s] || gor[s]) continue;
      var tepe = 0, n = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, kenar = false; yigin[tepe++] = s; gor[s] = 1;
      while (tepe) {
        var p = yigin[--tepe], x = p % w, y = (p - x) / w; n++; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y;
        if (x === 0 || y === 0 || x === w - 1 || y === h - 1) kenar = true;
        if (x > 0 && k[p - 1] && !gor[p - 1]) { gor[p - 1] = 1; yigin[tepe++] = p - 1; }
        if (x < w - 1 && k[p + 1] && !gor[p + 1]) { gor[p + 1] = 1; yigin[tepe++] = p + 1; }
        if (y > 0 && k[p - w] && !gor[p - w]) { gor[p - w] = 1; yigin[tepe++] = p - w; }
        if (y < h - 1 && k[p + w] && !gor[p + w]) { gor[p + w] = 1; yigin[tepe++] = p + w; }
      }
      if (kenar || n < bek * 0.1 || n > bek * 3) continue;
      var mx = sx / n, my = sy / n, vx = sxx / n - mx * mx, vy = syy / n - my * my, vxy = sxy / n - mx * my, iz = (vx + vy) / 2, fark = Math.sqrt(Math.max(0, (vx - vy) * (vx - vy) / 4 + vxy * vxy)), l1 = iz + fark, l2 = iz - fark;
      if (l2 <= 0 || l1 / l2 > 2.3) continue;
      var kr = n / (12 * Math.sqrt(l1 * l2)); if (kr < 0.85 || kr > 1.11) continue;
      l.push({ x: mx, y: my, n: n });
    }
    return l;
  }
  function homografi(kay, hed) {
    var A = [], B = [], i, r, k;
    for (i = 0; i < 4; i++) { var x = kay[i][0], y = kay[i][1], u = hed[i][0], v = hed[i][1]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); B.push(u); A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); B.push(v); }
    for (var c = 0; c < 8; c++) {
      var p = c; for (r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      var t = A[c]; A[c] = A[p]; A[p] = t; t = B[c]; B[c] = B[p]; B[p] = t;
      for (r = 0; r < 8; r++) { if (r === c) continue; var f = A[r][c] / A[c][c]; for (k = c; k < 8; k++) A[r][k] -= f * A[c][k]; B[r] -= f * B[c]; }
    }
    var h = B.map(function (b, i) { return b / A[i][i]; });
    return function (x, y) { var d = h[6] * x + h[7] * y + 1; return [(h[0] * x + h[1] * y + h[2]) / d, (h[3] * x + h[4] * y + h[5]) / d]; };
  }
  function koyuOran(G, H, cx, cy, r) { var n = 0, k = 0; for (var a = -3; a <= 3; a++) for (var b = -3; b <= 3; b++) { var p = H(cx + a * r / 3, cy + b * r / 3), x = Math.round(p[0]), y = Math.round(p[1]); if (x < 0 || y < 0 || x >= G.w || y >= G.h) continue; n++; k += G.k[y * G.w + x]; } return n ? k / n : 0; }
  // köşe adaylarını dener; doğru köşeler ve yön, formdaki kodun sağlamasıyla kesinleşir
  function sayfaBul(G) {
    var l = kareler(G); if (l.length < 4) return null;
    var uc = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(function (d) { return l.slice().sort(function (a, b) { return (d[0] * b.x + d[1] * b.y) - (d[0] * a.x + d[1] * a.y); }).slice(0, 4); }), komb = [], a, b, c, d;
    for (a = 0; a < uc[0].length; a++) for (b = 0; b < uc[1].length; b++) for (c = 0; c < uc[2].length; c++) for (d = 0; d < uc[3].length; d++) {
      var q = [uc[0][a], uc[1][b], uc[2][c], uc[3][d]]; if (new Set(q).size === 4) komb.push({ q: q, s: a + b + c + d });
    }
    komb.sort(function (x, y) { return x.s - y.s; });
    var DON = [[0, 1, 2, 3], [3, 2, 1, 0], [1, 3, 0, 2], [2, 0, 3, 1]], uzak = function (p, q) { return Math.hypot(p.x - q.x, p.y - q.y); };
    for (var i = 0; i < komb.length; i++) for (var di = 0; di < 4; di++) {
      var z = DON[di].map(function (j) { return komb[i].q[j]; }), oran = (uzak(z[0], z[1]) + uzak(z[2], z[3])) / (uzak(z[0], z[2]) + uzak(z[1], z[3]) || 1);
      if (oran < 0.45 || oran > 1.05) continue;
      var H = homografi(ISARET, z.map(function (p) { return [p.x, p.y]; })), bit = [];
      for (var m = 0; m < BIT.say; m++) bit.push(koyuOran(G, H, BIT.x + m * BIT.adim, BIT.y, BIT.kare * 0.3) > 0.5 ? 1 : 0);
      var s = coz(bit); if (s) return { H: H, s: s };
    }
    return null;
  }
  function gri(G, H, x, y) { var p = H(x, y), a = Math.round(p[0]), b = Math.round(p[1]); return a < 0 || b < 0 || a >= G.w || b >= G.h ? 255 : G.n[b * G.w + a]; }
  var COS = [], SIN = []; for (var t0 = 0; t0 < 12; t0++) { COS.push(Math.cos(t0 * Math.PI / 6)); SIN.push(Math.sin(t0 * Math.PI / 6)); }
  function halka(G, H, nok, r, dx, dy) {
    var t = 0; for (var m = 0; m < nok.length; m++) for (var a = 0; a < 12; a++) { var x = nok[m][0] + dx, y = nok[m][1] + dy; t += (255 - gri(G, H, x + r * COS[a], y + r * SIN[a])) - 0.5 * (510 - gri(G, H, x + (r - 0.8) * COS[a], y + (r - 0.8) * SIN[a]) - gri(G, H, x + (r + 0.6) * COS[a], y + (r + 0.6) * SIN[a])); }
    return t;
  }
  function ara(G, H, nok, r, mx, my, gx, gy, adim) {
    var en = null, ceza = 25 * nok.length;
    for (var dy = my - gy; dy <= my + gy + 0.001; dy += adim) for (var dx = mx - gx; dx <= mx + gx + 0.001; dx += adim) { var p = halka(G, H, nok, r, dx, dy) - ceza * (Math.abs(dx - mx) + Math.abs(dy - my)); if (!en || p > en.p) en = { dx: dx, dy: dy, p: p }; }
    return en;
  }
  function orta(l) { l = l.slice().sort(function (a, b) { return a - b; }); return l[l.length >> 1]; }
  // kıvrık kâğıt: satır satır küçük kayma aranır. Aralık yarım adımı aşmaz; aşarsa yan yuvarlağa oturup yanlış şık okurdu.
  function kaymalar(G, H, sat, r, px, py) {
    var gx = Math.min(2.4, px * 0.38), gy = Math.min(2.4, py * 0.38);
    var ilk = sat.map(function (n) { var k = ara(G, H, n, r, 0, 0, gx, gy, 0.6); return ara(G, H, n, r, k.dx, k.dy, 0.3, 0.3, 0.3); });
    return ilk.map(function (k, i) {
      var y = ilk.slice(Math.max(0, i - 3), i + 4), mx = orta(y.map(function (a) { return a.dx; })), my = orta(y.map(function (a) { return a.dy; }));
      return Math.abs(k.dx - mx) <= 0.6 && Math.abs(k.dy - my) <= 0.6 ? k : { dx: mx, dy: my };
    });
  }
  function dolu(G, H, x, y, r) {
    var l = [], a; for (a = 0; a < 12; a++) l.push(gri(G, H, x + (r + 0.7) * COS[a], y + (r + 0.7) * SIN[a])); l.sort(function (p, q) { return p - q; });
    var es = Math.max(60, l[8]) * 0.72, n = 0, k = 0, ic = r * 0.68, ad = ic / 5;
    for (var dy = -ic; dy <= ic; dy += ad) for (var dx = -ic; dx <= ic; dx += ad) { if (dx * dx + dy * dy > ic * ic) continue; n++; if (gri(G, H, x + dx, y + dy) < es) k++; }
    return k / n;
  }
  function olcSatir(G, H, sat, r, px, py) { var k = kaymalar(G, H, sat, r, px, py); return sat.map(function (n, i) { return n.map(function (p) { return dolu(G, H, p[0] + k[i].dx, p[1] + k[i].dy, r); }); }); }

  /* ---------- tek kâğıt okuma ----------
     null: kâğıt görünmüyor. Yoksa {s, c:'ABC-*', silik:[soru], no, noSorun, tip, say:['12',''], saySorun:[]}, duz(): düzeltilmiş resim */
  function oku(tuval) {
    var G = hazirla(tuval), S = sayfaBul(G); if (!S) return null;
    var H = S.H, s = S.s, L = yerlesim(s), v = [], i;
    for (i = 0; i < (L.sutun || 0); i++) v = v.concat(olcSatir(G, H, L.sorular.slice(i * L.sat, (i + 1) * L.sat).map(function (q) { return q.b; }), L.r, L.px, L.py));
    var vn = olcSatir(G, H, L.no, L.rNo, L.noPx, L.noPy), vk = L.kit.length ? L.kit.map(function (p) { return dolu(G, H, p[0], p[1], L.rNo); }) : [];
    var vs = L.say.map(function (q) { return olcSatir(G, H, q.g, 1.9, 5, 4.7); });
    var tum = [].concat.apply([], v.length ? v : vn).sort(function (a, b) { return a - b; }), taban = tum[Math.floor(tum.length * 0.3)] || 0, esik = Math.max(0.42, taban + 0.25);
    // en koyu işaretin yarısını ancak bulan ikinci leke (silgi izi, gölge) çift işaret sayılmaz
    function secili(x) { var en = Math.max.apply(null, x), d = []; x.forEach(function (y, j) { if (y >= esik && y >= en * 0.62) d.push(j); }); return d; }
    var silik = [], c = v.map(function (x, i) {
      var d = secili(x);
      if (d.length === 1) return HARF[d[0]];
      if (d.length > 1) return '*';
      if (Math.max.apply(null, x) > taban + 0.14) silik.push(i + 1);
      return '-';
    }).join('');
    // rakam ızgarası: sütun başına tek işaret beklenir; baştaki boş sütunlar serbest
    function rakam(M, hane) {
      var t = '', sorun = false; for (var a = 0; a < hane; a++) { var x = M.map(function (r) { return r[a]; }), d = secili(x); if (d.length === 1) t += d[0]; else if (d.length > 1 || t || Math.max.apply(null, x) > taban + 0.14) sorun = true; }
      return { t: t, sorun: sorun };
    }
    var no = rakam(vn, s.hane), tl = []; vk.forEach(function (x, i) { if (x >= esik) tl.push(KIT[i]); });
    var sy = vs.map(function (M) { return rakam(M, SAY_HANE); });
    return { s: s, L: L, c: c, silik: silik, no: no.t ? String(+no.t) : '', noSorun: no.sorun || !no.t, tip: s.kit ? (tl.length === 1 ? tl[0] : '?') : 'A',
      say: sy.map(function (x) { return x.t ? String(+x.t) : ''; }), saySorun: sy.map(function (x, i) { return x.sorun ? i + 1 : 0; }).filter(Boolean),
      duz: function (olcek) {
        olcek = olcek || 3; var t = document.createElement('canvas'), gw = t.width = 210 * olcek, gh = t.height = 297 * olcek, g = t.getContext('2d'), o = g.createImageData(gw, gh);
        for (var y = 0; y < gh; y++) for (var x = 0; x < gw; x++) { var p = H(x / olcek, y / olcek), a = Math.round(p[0]), b = Math.round(p[1]), k = (y * gw + x) * 4, z = (b * G.w + a) * 4, ic = a >= 0 && b >= 0 && a < G.w && b < G.h; o.data[k] = ic ? G.d[z] : 255; o.data[k + 1] = ic ? G.d[z + 1] : 255; o.data[k + 2] = ic ? G.d[z + 2] : 255; o.data[k + 3] = 255; }
        g.putImageData(o, 0, 0); return t;
      } };
  }

  kok.MOTOR = { HARF: HARF, KIT: KIT, formAyari: formAyari, yerlesim: yerlesim, formSvg: formSvg, oku: oku, kodla: kodla, coz: coz, homografi: homografi };
})(typeof window !== 'undefined' ? window : module.exports);

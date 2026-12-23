// Basıma hazır boş formların HTML'ini üretir. Kullanım: node formlar.js <klasör>
const fs = require('fs'), path = require('path'), { MOTOR: M } = require('../motor.js');
const D = (l) => l.map(([ad, n]) => ({ ad, n }));
const L = [
  ['20-soru-4-sik', [4, 20, 4, false, 0], []], ['20-soru-4-sik-kitapcikli', [4, 20, 4, true, 0], []], ['40-soru-4-sik-kitapcikli', [4, 40, 4, true, 0], []],
  ['LGS-90-soru-kitapcikli', [4, 90, 4, true, 0], D([['Türkçe', 20], ['İnkılap', 10], ['Din Kültürü', 10], ['İngilizce', 10], ['Matematik', 20], ['Fen', 20]])],
  ['TYT-120-soru-kitapcikli', [5, 120, 4, true, 0], D([['Türkçe', 40], ['Sosyal', 20], ['Matematik', 40], ['Fen', 20]])],
  ['yazili-10-soru-puan-formu', [4, 0, 4, false, 10], [], true]
];
for (const [ad, a, dersler, yazili] of L) fs.writeFileSync(path.join(process.argv[2], ad + '.html'), `<!doctype html><meta charset="utf-8"><title>${ad}</title><style>@page{size:A4;margin:0}body{margin:0}svg{display:block;width:210mm;height:296.8mm}</style>` + M.formSvg(M.formAyari(...a), { sinav: '', dersler, yazili, sayAd: yazili && Array.from({ length: a[4] }, (_, i) => (i + 1) + '. soru') }));

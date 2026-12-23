# Sınav Merceği

Optik formu ve yazılı puanlarını telefon kamerasıyla okuyan, sonucu veliye WhatsApp'tan iletmeye hazırlayan öğretmen uygulaması. Ücretsiz, reklamsız, hesapsız. Okuma internetsiz çalışır.

**Aç:** https://akfen145334-bit.github.io/sinav-mercegi/ (telefonda tarayıcı menüsünden "Ana ekrana ekle")
**Android paketi:** [Son sürüm](https://github.com/akfen145334-bit/sinav-mercegi/releases/latest)

## Neler yapar

- **Test okuma:** 3, 4 veya 5 şık, 200 soruya kadar, A-D kitapçık, çok dersli sınav (LGS ve TYT düzenleri), 3/4 yanlış kuralı, soru iptali, sayısal cevaplı soru.
- **Yazılı puan formu:** Açık uçlu yazılıda her sorunun puanını forma kodlayıp okutursunuz. Toplam puan, kazanım analizi ve soru soru puan tablosu hazır gelir.
- **Cevap anahtarını kâğıttan okutma:** Doğru cevaplarla doldurulmuş bir form yeter.
- **Analiz:** soru başarısı, ayırt edicilik, konu başarısı, cevap tablosu, sınıf karşılaştırma, öğrenci gelişimi.
- **Veliye iletme:** kısa ya da ayrıntılı ileti, sıradaki veliyi hazırlayan WhatsApp listesi, karne resmi, sınava girmeyenler, ad içermeyen sınıf grubu özeti. İletiyi her zaman siz gönderirsiniz.
- **Çıktı:** optik form (adlar ve numaralar basılı olabilir), karne, Excel'e yapıştırılan tablo, CSV, yedek dosyası.

## Kullanım

1. *Sınıflar* bölümüne listeyi Excel'den yapıştırın: numara, ad, 1. veli telefonu, 2. veli telefonu.
2. *Yeni sınav* açın, cevap anahtarını girin, formu A4 ve %100 ölçekle yazdırın.
3. *Kâğıt okut* deyip kâğıtları sırayla gösterin.

Hazır boş formlar: [formlar](formlar). Uygulama yalnız kendi formlarını okur.

## Gizlilik

Öğrenci adları, telefonlar ve sonuçlar yalnız sizin cihazınızda durur; uygulamanın sunucusu yoktur. Kâğıt resimleri kaydedilmez. Tarayıcı verisi ya da uygulama silinirse kayıtlar da silinir; *Ayarlar* bölümünden yedek alın.

## Bilinen sınırlar

- Okuma motoru yapay olarak eğilmiş, gölgelenmiş ve kıvrılmış form görüntüleriyle sınandı. Gerçek kâğıtla ilk kullanımda birkaç kâğıdı elle karşılaştırın.
- LGS ve TYT düzenindeki puan 100 üzerinden ağırlıklı puandır, resmî yerleştirme puanı değildir.
- Android paketinde yazdırma, dosya indirme ve karne resmi yoktur; bunlar web sürümünde çalışır.

## Geliştirme

Derleme adımı ve bağımlılık yok: `index.html` herhangi bir yerel sunucuyla açılır.

- `motor.js` form çizimi ve okuma, `hesap.js` puanlama ve analiz, `uygulama.js` ekranlar
- `node --test sinama/hesap.test.js` hesap sınamaları
- `sinama/sinama.html` sayfasında konsoldan `SINA(3)` okuma sınaması
- `node paket/formlar.js <klasör>` boş form HTML'leri

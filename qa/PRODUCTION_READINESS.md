# Production readiness

Karar: hazır değil.

Karşılananlar:

- Production build tamamlandı.
- TypeScript hatasız.
- 14 birim ve bütünlük testi geçti.
- Fiyatlandırma testleri brief’teki tabloyu tutuyor.
- Referans verilen asset dosyaları duruyor ve manifest ile birebir.
- Production bağımlılıklarında bilinen açık yok (`npm audit`).
- Geri dönüş noktası var: `qa/production-stabilization` üzerindeki `2f66016`. `main` hâlâ `4e95f43`.

Karşılanmayanlar, bu yüzden hazır denmiyor:

- Visual regression çalışmadı.
- Firefox, WebKit ve gerçek cihaz çalışmadı.
- ESLint tamamlanmadı.
- CI dosyası GitHub’da hiç koşmadı. Uzak depo yok.
- Lighthouse ölçülmedi.
- Teklif ve randevu formu bu oturumda gerçek bir istek olarak gönderilmedi.
- Bilinmeyen URL’nin HTTP durumu 200 (arayüz 404 ve `noindex`). Production’da ayrıca doğrulanmadı.

Deploy ve `main` ile birleştirme yapılmadı.

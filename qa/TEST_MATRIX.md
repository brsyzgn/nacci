# Test matrisi

| Alan | Nasıl doğrulandı | Sonuç |
|---|---|---|
| Birim kalıp bedeli, 4.000 € / adet | `scripts/test-coin-pricing.mjs` | Geçti. 1→4.000 €, 10→400, 25→160, 50→80, 100→40, 250→16, 500→8, 1.000→4, 2.000→2, 5.000→0,80, 10.000→0,40 |
| 3 / 4 / 7 cm fiyat eşlemesi | aynı dosya | Geçti. Kalıp EUR, ürün TRY. Çap değişince rakam değişiyor |
| Kalıbın adetle tekrar çarpılmaması | aynı dosya | Geçti |
| 0, negatif, ondalık, metin, NaN, Infinity, üst sınır | aynı dosya | Geçti, teklif `null` |
| Para birimlerinin toplanmaması | aynı dosya | Geçti |
| Dosya türü (JPEG, PNG, WebP, HTML, kısa tampon) | `scripts/test-bespoke-rules.mjs` | Geçti |
| Fikir veya görsel kuralı | aynı dosya | Geçti |
| Referans verilen asset dosyaları | `scripts/test-assets.mjs` | Geçti, 0 eksik |
| Manifest ile disk karşılaştırması | aynı dosya | Geçti |
| Sayfa derlemesi | `npm run build` | Geçti |
| Rota duman testi | `curl` dev sunucu | Yukarıdaki adresler 200 |
| Hatıra para arayüzü, yükleme, randevu gönderimi | — | Bu oturumda çalıştırılmadı |
| 11 genişlik görsel regresyon | — | Çalıştırılmadı |
| Firefox / WebKit / gerçek cihaz | — | Çalıştırılmadı |
| Lighthouse | — | Çalıştırılmadı |

# QA raporu

Tarih: 12 Aralık 2026. Dal: `qa/production-stabilization`. `main` bu çalışmada ilerletilmedi ve uzak depoya bir şey gönderilmedi.

Bu rapor yalnızca bu oturumda çalıştırılan kontrollerin sonucudur. Çalıştırılmayan bir kontrol başarılı sayılmamıştır.

## Sayılar

| | |
|---|---|
| Sayfa dosyası (`page.tsx`) | 9 |
| Bileşen (`components/**/*.tsx`) | 74 |
| `public/` altındaki medya dosyası | 91 |
| Test | 14 geçti, 0 kaldı, 0 atlandı |
| TypeScript | hatasız (`tsc --noEmit`) |
| Production build | başarılı (Next.js 16.4.6, 55 statik sayfa) |
| `npm audit` (production bağımlılıkları) | 0 açık |

## Bu oturumda giderilen kod hatası

Yeni bir ürün hatası bulunup düzeltilmedi. Elmas görselinin eksik dosyası bir önceki çalışmada geri konmuştu; asset testi o dosyanın (`public/images/gems/round-brilliant-master.webp`) durduğunu doğruladı.

Eklenenler test, asset manifesti ve CI iş akışıdır. Tasarım, metin, renk, görsel ve animasyon değiştirilmedi.

## Çalıştırılanlar

- `npm test` — fiyatlandırma (10), asset bütünlüğü (2), dosya doğrulama ve fikir kuralı (2). Hepsi geçti.
- `npx tsc --noEmit` — geçti.
- `npm run build` — geçti.
- Dev sunucuda (`http://localhost:3001`) şu adresler 200 döndü: `/tr`, `/en`, `/tr/bespoke`, `/en/bespoke`, `/tr/leonardo-da-vinci-cut`, `/en/leonardo-da-vinci-cut`, `/tr/references`, `/tr/references/celeste`, `/tr/contact`, `/tr/collections`, `/tr/legal/privacy-policy`, `/tr/legal/cookie-policy`, `/tr/legal/kvkk`.

## Çalıştırılmayanlar

- 11 ekran genişliğinde Playwright visual regression. Baseline klasörü bu yüzden oluşturulmadı.
- Firefox, WebKit, Safari, Edge ve gerçek iOS/Android cihaz.
- Lighthouse ve saha performans ölçümü.
- ESLint. Bu makinede `node_modules` iCloud üzerinde seyrek dosya olduğu için ESLint tamamlanmadan takıldı. Kapıyı görmeden kırmızıya bağlamak yerine CI işine konmadı.
- GitHub Actions. Depoda uzak dal yok; iş akışı dosyası yazıldı, çalıştırılmadı.
- Uçtan uca form gönderimi. Gerçek kayıt ve e-posta oluşturulmadı.
- Bu oturumda tarayıcıda hatıra para akışının yeniden tıklanması. Fiyat hesabı birim testle doğrulandı.

## Bilinen, değiştirilmeyen konular

- Bilinmeyen bir adres (`/tr/does-not-exist`) 404 arayüzünü ve `noindex` etiketini basıyor, HTTP durumu ise 200. Next.js dokümanı, akış başladıktan sonra `notFound()` çağrısının durumu 200 bıraktığını yazıyor. Yerleşimi değiştirmeden durum kodunu zorlamak için bir düzenleme yapılmadı. Önem: P3.
- `public/images/leonardo/portrait.jpg` kasıtlı olarak yok. Slot, lisanslı tarama gelene kadar kapalı. Asset testi yorum satırlarını zorunlu dosya saymıyor.
- `.gem-backup/` eski görsel kopyaları. Site bunları kullanmıyor. Commit edilmedi.

## Production kararı

Hazır değil. Gerekçe `qa/PRODUCTION_READINESS.md` içindedir.

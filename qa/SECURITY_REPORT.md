# Güvenlik

Saldırı denemesi yapılmadı. Aşağısı kod okuması ve `npm audit` sonucudur.

## İncelenen ve yerinde bırakılan korumalar

- Yüklenen dosyanın türü sihirli baytlardan okunuyor; istemcinin verdiği ad ve MIME kullanılmıyor (`lib/bespoke/file-sniff.ts`). Test bunu doğruladı.
- Depolama anahtarı sunucuda üretiliyor. İstemci dosya adı diske yol olarak yazılmıyor.
- Geliştirme deposu `.data/` altında ve `dev-fs://` adresi dönüyor; `public/` içine yazılmıyor. `getServices()` bunu production’da kullanmıyor.
- Form jetonu, honeypot ve hız sınırı duruyor.
- `FORM_SIGNING_SECRET` production’da yoksa sunucu jeton üretmiyor. Geliştirme sırrı yalnızca production dışında.
- Yanıt başlıkları: `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`. `X-Powered-By` kapalı.
- `.env` commit dışında. `.env.example` sır içermiyor.
- `npm audit --omit=dev`: critical 0, high 0, moderate 0, low 0.

## Uygulanmayan

Content-Security-Policy eklenmedi. Mevcut font, görsel ve WebGL yüklerini engelleyip engellemediği bu oturumda doğrulanamadı. Onaysız başlık değişikliği yapılmadı.

Gerçek müşteri verisiyle form gönderilmedi.

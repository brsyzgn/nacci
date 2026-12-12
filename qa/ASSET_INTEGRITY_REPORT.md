# Asset bütünlüğü

`qa/asset-manifest.json` içinde `public/` altındaki 91 medya dosyasının SHA-256 özeti var. Test bu dosyayı yeniden yazmaz. Yeni veya değişmiş bir dosya testi düşürür. Bilinçli bir asset değişikliğinden sonra manifest yalnızca `node scripts/write-asset-manifest.mjs` ile güncellenir.

Kontrol edilen referanslar, kaynak koddan üretilir:

- `data/gemstones.ts` içindeki her taşın orbit ve master dosyası (`assetId` varsa o ad)
- Hatıra para posterleri (`components/forms/coin/visuals.ts`)
- Yüzük metalleri (`ring-<metal>.webp`)
- `data/images.ts` içindeki teslim edilmiş fotoğraf anahtarları
- Leonardo videosu ve posteri

Eksik, boş veya büyük-küçük harf uyuşmazlığı: 0.

Kasıtlı boş slot: Leonardo portresi (`portrait.jpg`). Yorumda duruyor, teste dahil değil, yerine başka görsel konmadı.

Harici veya süresi dolan görsel URL’si bu taramada bulunmadı. Marka görselleri `public/` altında.

`.gem-backup/` manifestte yok ve commit edilmedi.

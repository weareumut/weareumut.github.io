# UMUT site kaynakları

Sayfalar `_src/<dil>/` altında yazılır, ortak üst/alt bölümler `_src/partials/`, ürün verisi `_src/data/products.json`.
Çıktıyı üretmek için depo kökünde:

    python3 _tools/build.py

Üretilen HTML dosyaları depo köküne yazılır ve GitHub Pages tarafından doğrudan sunulur.
`_` ile başlayan klasörler Jekyll tarafından yayımlanmaz.

## Bağış ve raporlar (Faz 2)
- Dış bağış bağlantısı `assets/js/site.js` içindeki `DONATION_URL` değişkenidir. Resmî hedef doğrulanıp proje sahibi onaylayana kadar boş kalır; boşken düğme devre dışıdır.
- Bağış tercihi yalnız `sessionStorage` (`umut-destek`) içinde tutulur; URL'ye veya sunucuya gönderilmez.
- Etki Raporları tek ortak arşivdir: `_src/data/reports.json`. Yalnız kaynağı doğrulanmış ve onaylanmış raporlar eklenir; boşsa "Henüz doğrulanmış rapor eklenmedi." gösterilir.
- Bağış takibinde referans alanı, gerçek doğrulama entegrasyonu olmadan açılmaz. Test verileri bu depoya eklenmez.

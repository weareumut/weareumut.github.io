# UMUT site kaynakları

Sayfalar `_src/<dil>/` altında yazılır, ortak üst/alt bölümler `_src/partials/`, ürün verisi `_src/data/products.json`.
Çıktıyı üretmek için depo kökünde:

    python3 _tools/build.py

Üretilen HTML dosyaları depo köküne yazılır ve GitHub Pages tarafından doğrudan sunulur.
`_` ile başlayan klasörler Jekyll tarafından yayımlanmaz.

# meeting-minutes

Toplantı Defteri: haftalık toplantı yoklaması, kararlar (son tarih + bildirim), geçmiş, PDF tutanak ve yedek. Capacitor/Android uygulaması, saf JS, derleme adımı yok. Web kodu: `www/`.

## Kurallar
- **Kod dili İngilizce:** değişken, fonksiyon, sınıf, dosya adları ve kod yorumları İngilizce. Kullanıcıya görünen metin Türkçe (`t('...')`; yer tutucu `{0}`).
- Dosyalar `index.html`'de sırayla yüklenir: `app.js` (kabuk, ekran yığını), `meeting.js` (tüm özellik), `start.js` (başlatma). Yeni JS dosyası eklenince `index.html` ve `sw.js` `SHELL` listesine ekle.
- Yeni ekran: `SCREENS.ad = function (...args) { ... }`; açmak için `go('ad', ...)` ya da `data-go="ad|arg"`. Yeni üst düzey adlar başka dosyadakilerle çakışmamalı.
- PDF: jsPDF + gömülü Roboto (`www/js/jspdf.umd.min.js`, `www/fonts/`); ilk PDF'te yüklenir, internetsiz çalışır.
- Veri yalnız cihazda (localStorage, anahtar `meeting-minutes.v1`). Yedek: tek JSON dosyası.
- Bildirim kimlikleri: 7200–7299 karar son tarihleri, 7300 yedek hatırlatması.
- Test: `npm run test:smoke` (Playwright). Çıktıyı `| tail -n 50` ile kısalt. Cevaplar kısa olsun.

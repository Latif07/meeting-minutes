# meeting-minutes — Toplantı Defteri

Haftalık toplantılar için Android uygulaması (Capacitor, saf JS):

- **Yoklama:** görev listesi bir kez girilir; her toplantıda ✓ / – / boş işaretlenir.
- **Gündem, kararlar, bilgilendirme:** kararlara sorumlu kişi ve son tarih verilir.
- **Hatırlatma:** son tarihten bir gün önce ve gününde saat 09:00'da bildirim.
- **Geçmiş:** tüm tutanaklar saklanır, aranabilir; açık kararlar tek listede görünür.
- **PDF:** tutanak, ŞYK toplantı raporu düzeninde PDF olarak paylaşılır (logo ayarlardan yüklenir).
- **Yedek:** tüm veri tek JSON dosyasıyla yedeklenir ve geri yüklenir. Veriler yalnız cihazda durur.

## Geliştirme

```
npm install
npm run test:smoke     # Playwright ile ekranlar, PDF, hatırlatmalar ve yedek
npx cap add android    # ilk kurulumda Android projesini oluşturur
npx cap sync android
```

Tarayıcıda denemek için `www/` klasörünü bir statik sunucuyla açmak yeterli (bildirimler yalnız Android'de çalışır).
Proje kuralları için `CLAUDE.md`'ye bak.

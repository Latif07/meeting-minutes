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
# Tarayıcı yoksa: npx playwright install chromium   (ya da CHROMIUM_PATH=/yol/chromium npm run test:smoke)
```

Tarayıcıda denemek için `www/` klasörünü bir statik sunucuyla açmak yeterli (bildirimler yalnız Android'de çalışır).

## Android

`android/` klasörü (Capacitor 8) repoda durur. `www/` değiştikten sonra:

```
npx cap sync android          # web dosyalarını Android projesine kopyalar
npx cap open android          # Android Studio'da açar
cd android && ./gradlew assembleDebug    # APK: android/app/build/outputs/apk/debug/
```

Derlemek için JDK 21 ve Android SDK (API 36) gerekir; `ANDROID_HOME` ayarlı olmalı.
Uygulama kimliği `com.latif07.meetingminutes`; yayınlamadan önce gerekirse `capacitor.config.json` ve
`android/app/build.gradle` içinde değiştir. Simgeler, açılış ekranı ve bildirim simgesi
(`ic_stat_meeting`) `android/app/src/main/res/` altındadır.

Proje kuralları için `CLAUDE.md`'ye bak.

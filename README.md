# AMONG US GPT

Türkçe, Godot kullanmayan JavaScript + Canvas oyun projesi.

## APK ve EXE derleme
1. **Actions** sekmesine gir.
2. **AMONG US GPT - APK ve EXE Derle** iş akışını aç.
3. İstersen **Run workflow** ile elle başlat. Ana dala yeni commit gelince de otomatik derleme başlar.
4. Çalıştırma tamamlanıp başarılı olunca **Artifacts** alanından:
   - `AMONG-US-GPT-Windows-EXE`
   - `AMONG-US-GPT-Android-APK`
   dosyalarını indir.

## Kaynak kod
Kaynak arşivi, GitHub'ın dosya boyutu sınırlarını aşmaması için `source-parts/part00.b64`–`part05.b64` dosyalarına bölünmüştür. Actions iş akışı bu parçaları birleştirerek `AmongUsGPT_JS` projesini çıkarır.

## Teknoloji
- Oyun: JavaScript + Canvas
- Windows: Electron (taşınabilir x64 EXE)
- Android: Capacitor (debug APK)
- Çevrim içi oda: PeerJS / WebRTC, 6 haneli oda kodu

> Kaynak dosyalarının depoda olması, APK veya EXE'nin hazır olduğu anlamına gelmez. Dosyalar ancak ilgili GitHub Actions işi başarılı olursa Artifacts bölümünde oluşur.

Çevrim içi P2P bağlantı, internet ve eşler arası bağlantıya izin veren ağ koşulları gerektirir. Bu ilk sürümde bağlantı kopmasında kalıcı yeniden bağlanma ve özel TURN sunucusu bulunmaz.

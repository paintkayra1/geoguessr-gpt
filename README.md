# AMONG US GPT

Godot kullanmadan hazırlanmış Türkçe oyun projesi. Kaynak paket `AMONG-US-GPT-source.zip` içindedir.

## APK ve EXE alma
1. Depodaki **Actions** sekmesine gir.
2. **AMONG US GPT - APK ve EXE Derle** iş akışını aç.
3. **Run workflow** ile elle başlatabilir veya yeni push sonrası otomatik çalışmasını bekleyebilirsin.
4. İşlem tamamlanınca çalıştırmayı aç ve **Artifacts** alanından `AMONG-US-GPT-Windows-EXE` ve `AMONG-US-GPT-Android-APK` dosyalarını indir.

Derleme çıktıları GitHub Actions tarafından oluşturulur; ZIP'in yüklenmesi tek başına APK/EXE üretildiği anlamına gelmez. Başarılı bir Actions çalıştırması gerekir.

Kaynak kodu Godot değil; JavaScript + Canvas, Electron (Windows), Capacitor (Android) ve PeerJS/WebRTC (çevrim içi oda bağlantısı) kullanır.

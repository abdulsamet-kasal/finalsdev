# finalsdev geliştirme günlüğü

Her geliştirmeden önce bu dosyayı oku. Her değişiklikte tarih, gerekçe, etkilenen alanlar, test sonucu ve kalan işleri aşağıya ekle. Günlüğü kodla birlikte abdulsamet-kasal/finalsdev deposuna commit et. Commit öncesi dosya listesini ve farkları kontrol et.

## Proje haritası

- Next.js App Router ve TypeScript kullanılıyor. app/layout.tsx ile app/style.css ortak görünümü yönetir.
- app/page.tsx dersleri, görevleri, takvimi, çalışma süresini, kartları, testleri ve sohbeti yönetir. Yeni hesaplar örneksiz başlar. app/account.tsx oturumu ve sıralı kayıtları yönetir. Eski localStorage profilleri yalnızca kullanıcının seçimiyle içe aktarılır.
- app/study.ts final notunu hesaplar, çalışma planı oluşturur ve PDF, DOCX, PPTX, TXT metnini çıkarır. Dosya sınırı 12 MB. PDF worker kurulumda public altına kopyalanır.
- Sohbet ve kart üretimi app/api/ai/route.ts üzerinden Google'a gider. İstemci en fazla 40.000 karakter not gönderir. Sohbet son 12 mesajdan kesitleri ve ilgili notların son 20.000 karakterine kadar metni içerir. Kart üretimi q ve a alanlı JSON dizisi bekler. Sunucu 60.000 karakter sınırı ve işlem başına dakika kotası uygular.

## Çalışma düzeni

Node.js 24 ile npm ci, npm run dev. Değişikliklerden sonra npm test ve npm run build çalıştır. Arayüz değişikliklerinde README'deki smoke.py akışını masaüstü ve mobilde kontrol et.

Gemini anahtarı yalnızca sunucudaki GEMINI_API_KEY üzerinden okunur. api.txt ve .env.local yereldir. Bunları commit etme, günlüklerde anahtar ya da gerçek öğrenci notları gösterme. Model değiştirirken ücretsiz katmanı doğrula. Ücretli modele otomatik geçiş ekleme.

## 2026-12-15

- Gemini varsayılanı gemini-3.1-flash-lite oldu. Varsayılan model için test eklendi. Yerel anahtarla POST işleyicisi 2+2 sorusuna HTTP 200 ve doğru yanıt döndürdü.
- Gizli dosyalar Git ve Vercel yüklemelerinden çıkarıldı. PDF worker kurulumunda Windows uyumu için Node.js kullanıldı.
- İlk sürümde canlı ortam doğrulaması bekliyordu.
- Sekiz test ve üretim derlemesi geçti. Linux Chromium gerektiren smoke.py çalıştırılmadı.

### 2026-12-15 · Canlı AI, sohbet ve OCR

- finalsdev.vercel.app üzerinde 502 ve geçersiz anahtar hatası tekrarlandı. Production gizli GEMINI_API_KEY değeri çalışan yerel anahtarla yenilendi. Sohbet, kart ve OCR artık doğrudan generateContent kullanır. Eski GEMINI_MODEL değişkeni kullanılmaz.
- app/page.tsx profil başına tek conversation dizisi kullanır. Eski ders sohbetleri ilk açılışta birleştirilir. Ders ve mod seçimi kaldırıldı. Ders adı, son konuşma, sınavlar, görevler, yanlışlar ve son testler yanıtı şekillendirir.
- app/study.ts fotoğraf ve taranmış PDF sayfalarını sıkıştırır. Takvim yüklemeleri Gemini ile okunur. Aynı ders için tek final saklanır. Tarih, saat ve salon düzenlenebilir. OCR sayfaları kotayı tüketir. Görseldeki bilgileri kontrol etmek gerekir.
- 10 test ve üretim derlemesi geçti. Edge’de 390 px genişlikte örnek PDF ile tarih, saat, salon, görselden not ve bu nota dayalı gerçek sohbet yanıtı denendi.

### 2026-12-15 · Neon ve hesaplar
- Neon Free içinde ayrı finalsdev projesi oluşturuldu. Vercel Production ortamına DATABASE_URL, BETTER_AUTH_SECRET ve BETTER_AUTH_URL eklendi. Gizli değerleri yazdırma. Yerel bağlantının hangi veritabanını kullandığını kontrol et. Geliştirmede ayrı veritabanı tercih et.
- app/auth.ts Better Auth ve PostgreSQL bağlantısını kurar. Şema için scripts/migrate.mjs kullan. app/api/workspace/route.ts oturum sahibine göre okur ve sürüm kontrolüyle yazar. Satırın sahibi asla istemciden belirlenmez. app/workspace.ts veriyi doğrular. Dosya içeriğinden çıkarılan metin dahil alan başına sınır 4 MB.
- Örnek dersler ve yerel profil seçimi kaldırıldı. İlk dersten önce isteğe bağlı eski kayıt aktarımı var. AI ve OCR oturum gerektirir. E-posta doğrulaması ve parola sıfırlama kurulmadı.
- Üretim derlemesi ve Edge üzerinde iki test hesabıyla kayıt, çıkış, tekrar giriş, mobil görünüm, not kalıcılığı, hesap ayrımı, eski sürüm reddi ve sohbet doğrulandı. Test hesapları temizlendi.

### 2026-12-15 · Yönetici onayı, IP, belgeler ve mobil görünüm
- scripts/migrate.mjs ile study_access tablosu eklendi. Sahibi tarafından onaylanan mevcut tek hesap yönetici yapıldı. Yeni kayıtlara yönetici rolü otomatik verilmez. app/auth.ts oturumu, onayı ve tek IP iznini denetler. Yönetici kilitlenmemesi için IP kontrolünden muaftır. Yerel testte geri döngü adresi kullanılır. Canlı ortamda Vercel istemci adresini sağlar. app/api/admin sadece yöneticilere açıktır.
- Kullanıcının tercihiyle e-posta doğrulaması ve şifre sıfırlama ertelendi. Neon yönetilen kimlik hizmetinin paylaşımlı e-posta göndericisi canlı Better Auth sunucumuz için uygun değil.
- app/materials.ts PDF ve fotoğrafları işler. Eski sohbetler archive içinde korunur. app/workspace.ts AI testlerinin doğru cevabını ve dört benzersiz şıkkını doğrular. Sohbet dosya başına açılır. Konu görevleri, kartlar ve AI testleri derse kaydedilir.
- Ayrı test veritabanında yönetici onayı, yanlış IP, IP güncelleme, erişim iptali, PDF ve fotoğraf, test çözme ve sohbet geçişi Edge ile denendi. 320–1440 px sohbet ve 360 px diğer ekranlarda sayfa genişliği kontrol edildi.

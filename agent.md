# finalsdev geliştirme günlüğü

Her geliştirmeden önce bu dosyayı oku. Her değişiklikte tarih, gerekçe, etkilenen alanlar, test sonucu ve kalan işleri aşağıya ekle. Günlüğü kodla birlikte abdulsamet-kasal/finalsdev deposuna commit et. Commit öncesi dosya listesini ve farkları kontrol et.

## Proje haritası

- Next.js App Router ve TypeScript kullanılıyor. app/layout.tsx ile app/style.css ortak görünümü yönetir.
- app/page.tsx dersleri, görevleri, takvimi, çalışma süresini, kartları, testleri ve sohbeti yönetir. activeStudent ve studentList profil seçimini belirler. Profil verileri tarayıcıdaki localStorage içinde saklanır. Şema değişimlerinde mevcut kayıtları koru.
- app/study.ts final notunu hesaplar, çalışma planı oluşturur ve PDF, DOCX, PPTX, TXT metnini çıkarır. Dosya sınırı 12 MB. PDF worker kurulumda public altına kopyalanır.
- Sohbet ve kart üretimi app/api/ai/route.ts üzerinden Google'a gider. İstemci en fazla 40.000 karakter not gönderir. Sohbet son 12 mesajdan kesitleri ve ilgili notların son 20.000 karakterine kadar metni içerir. Kart üretimi q ve a alanlı JSON dizisi bekler. Sunucu 60.000 karakter sınırı ve işlem başına dakika kotası uygular.

## Çalışma düzeni

Node.js 24 ile npm ci, npm run dev. Değişikliklerden sonra npm test ve npm run build çalıştır. Arayüz değişikliklerinde README'deki smoke.py akışını masaüstü ve mobilde kontrol et.

Anahtar yalnızca sunucudaki GEMINI_API_KEY üzerinden okunur. api.txt ve .env.local yereldir. Bunları commit etme, günlüklerde anahtar ya da gerçek öğrenci notları gösterme. Model değiştirirken ücretsiz katmanı doğrula. Ücretli modele otomatik geçiş ekleme.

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

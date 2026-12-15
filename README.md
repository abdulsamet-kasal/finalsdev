# finalsdev

Türkçe final çalışma alanı. Node.js 24 ile `npm ci`, ardından `npm run dev`. Üretim için `npm run build` ve `npm start`.

## Kullanım

Derslerim ekranında ders ve görev ekle. PDF, JPG, PNG, WebP, DOCX, PPTX veya TXT dosyasını ders notlarına aktar. Takvim ekranında final programını PDF veya fotoğraf olarak yükle. Yeni dersler otomatik eklenir, aynı adlı derslerde sınav tarihi güncellenir. Bir ders için tek final tutulur. Tarih, saat ve salonu kontrol edip gerekirse düzenle. Tekrar kartlarına soru ve cevap ekle. Yıldızlı kartları, son denemelerde yanlış yaptıklarını veya tüm desteyi kullanarak bir test başlat. Şıklar aynı dersteki farklı yanıtlardan üretilir. Tek cevap varsa kısa cevap kullanılır. Tekrar aralıkları bir dakika, bir gün veya giderek artan gün sayısıdır.

Örnek dersleri Ayarlar ekranından kaldırabilirsin. Önce kendi dersini ekle. Veriler bu tarayıcının localStorage alanındadır. Tarayıcı verilerini temizlemek çalışmaları siler. Büyük belgeler depolama sınırını aşabilir. Paylaşılan cihazlarda özel materyal kullanma.

## İsteğe bağlı AI

Yerelde proje kökündeki `.env.local` dosyasına `GEMINI_API_KEY=anahtarınız` satırını ekle ve geliştirme sunucusunu yeniden başlat. Vercel'de aynı değişkeni Production ortamına ekleyip yeniden dağıt. Anahtarı public klasörüne veya Git'e ekleme.

[Google fiyatlandırmasına](https://ai.google.dev/gemini-api/docs/pricing) göre Flash-Lite ücretsiz katmanda kullanılabilir. AI Studio'da projenin Free Tier olduğunu doğrula. Ücretli projelerde aynı model ücret doğurabilir.

Sohbet, kartlar ve OCR gemini-3.1-flash-lite kullanır. Herkese açık AI uç noktası çalışan sunucu örneği başına dakikada IP başına 6, toplam 24 istekle sınırlı. Dağıtık kota koruması için Vercel Firewall kullan. Google proje kotasını kontrol et.

Sınav programı sayfaları, fotoğraflar ve taranmış not sayfaları OCR için Google Gemini’ye gönderilir. Metin içeren PDF notları öncelikle tarayıcıda okunur. Dosya sınırı 12 MB. Her OCR sayfası ayrı istek tüketir. Okunamayan veya yılı eksik sınavlar atlanabilir.

AI asistan profil başına tek sohbet tutar. Mod seçmeden yaz. Ders adı geçerse o ders, aksi halde etkin ders kullanılır. Yanıt için son 12 mesajdan kesitler, ilgili notların son 20.000 karakterine kadar metin, sınavlar, görevler, yanlışlar, odak seansı sayısı ve son testler Google ile paylaşılır. Kart üretiminde seçilen bölümün ilk 40.000 karakterine kadar metin gönderilir. Hassas belge yükleme.

## Doğrulama

`npm test` not hesaplamayı, planı, takvim doğrulamasını ve AI uç noktasını sınar. Python Playwright ve /usr/bin/chromium bulunan Linux ortamında üretim derlemesinden sonra `npm start -- -p 3131` çalışırken ayrı bir terminalde `python smoke.py` çalıştır.

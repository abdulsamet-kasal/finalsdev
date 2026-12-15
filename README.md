# finalsdev

Türkçe final çalışma alanı. Node.js 24 ile `npm ci` çalıştır. Yerel geliştirme için ayrı bir PostgreSQL veritabanı kullan. `.env.local` içinde DATABASE_URL, BETTER_AUTH_SECRET (rastgele en az 32 bayt), BETTER_AUTH_URL (http://localhost:3000) tanımla. `node --env-file=.env.local scripts/migrate.mjs` ile tabloları kur ve `npm run dev` çalıştır. Vercel’de BETTER_AUTH_URL canlı sitenin adresi olmalı. Üretim için `npm run build` ve `npm start`.

## Kullanım

Derslerim ekranında ders ve görev ekle. PDF, JPG, PNG, WebP, DOCX, PPTX veya TXT dosyasını ders notlarına aktar. Takvim ekranında final programını PDF veya fotoğraf olarak yükle. Yeni dersler otomatik eklenir, aynı adlı derslerde sınav tarihi güncellenir. Bir ders için tek final tutulur. Tarih, saat ve salonu kontrol edip gerekirse düzenle. Tekrar kartlarına soru ve cevap ekle. Yıldızlı kartları, son denemelerde yanlış yaptıklarını veya tüm desteyi kullanarak bir test başlat. Şıklar aynı dersteki farklı yanıtlardan üretilir. Tek cevap varsa kısa cevap kullanılır. Tekrar aralıkları bir dakika, bir gün veya giderek artan gün sayısıdır.

E-posta ve en az 10 karakterli şifre ile kaydol. Yönetici, Yönetim ekranında son görülen genel IP adresini teyit edip tek bir IPv4 veya IPv6 adresi tanımlayarak hesabı onaylar. Ardından Tekrar kontrol et düğmesini kullan. Ağ değişiminde yönetici adresi güncelleyebilir veya erişimi durdurabilir. Yönetici hesabı IP kısıtlamasından muaftır. Aynı genel IP arkasındaki cihazlar ayırt edilmez. İlk dersini ekle veya programını yükle. Önceden kullandığın tarayıcıda kendi eski profilini ilk dersini eklemeden önce içe aktarabilirsin. Eski yerel kopya silinmez. Paylaşılan cihazlarda yerel kopyayı diğer kullanıcılar da görebilir. E-posta doğrulaması ve parola sıfırlama henüz yok.

Çalışma alanı Neon PostgreSQL üzerinde kullanıcı başına tek JSON kaydı olarak saklanır. Dosyaların kendisi kaydedilmez. Toplam kayıt sınırı 4 MB. Sayfadan çıkmadan önce Kaydedildi bilgisini bekle. İki cihazda aynı anda değişiklik olursa sunucu eski sürümle yazmayı reddeder. Yerel değişikliklerini kopyalayıp sayfayı yenile. Hesap ayarlarından çıkış yapabilirsin.

## İsteğe bağlı AI

Yerelde proje kökündeki `.env.local` dosyasına `GEMINI_API_KEY=anahtarınız` satırını ekle ve geliştirme sunucusunu yeniden başlat. Vercel'de aynı değişkeni Production ortamına ekleyip yeniden dağıt. Anahtarı public klasörüne veya Git'e ekleme.

[Google fiyatlandırmasına](https://ai.google.dev/gemini-api/docs/pricing) göre Flash-Lite ücretsiz katmanda kullanılabilir. AI Studio'da projenin Free Tier olduğunu doğrula. Ücretli projelerde aynı model ücret doğurabilir.

Sohbet, kartlar ve OCR gemini-3.1-flash-lite kullanır. Oturum gerektiren AI uç noktası çalışan sunucu örneği başına dakikada IP başına 6, toplam 24 istekle sınırlı. Dağıtık kota koruması için Vercel Firewall kullan. Google proje kotasını kontrol et.

Sınav programı sayfaları, fotoğraflar ve taranmış not sayfaları OCR için Google Gemini’ye gönderilir. Metin içeren PDF notları öncelikle tarayıcıda okunur. Dosya sınırı 12 MB. Her OCR sayfası ayrı istek tüketir. Okunamayan veya yılı eksik sınavlar atlanabilir.

AI asistan içinde Not yükle ile PDF, JPG, PNG veya WebP seç. Gemini metni okuyarak ders, konu görevleri, kartlar ve çoktan seçmeli test oluşturur. Her dosya için yeni sohbet açılır. Konular, Kartlar ve Testler düğmeleri ilgili derse gider. Yeni sohbet ve Geçmiş sohbetler ile görüşmeleri yönet. Uzun notlar 24.000 karakterlik bölümler halinde işlenir. Mod seçmeden yaz. Ders adı geçerse o ders, aksi halde etkin ders kullanılır. Yanıt için son 12 mesajdan kesitler, ilgili notların son 20.000 karakterine kadar metin, sınavlar, görevler, yanlışlar, odak seansı sayısı ve son testler Google ile paylaşılır. Kart üretiminde seçilen bölümün ilk 40.000 karakterine kadar metin gönderilir. Hassas belge yükleme.

## Doğrulama

`npm test` not hesaplamayı, planı, takvim doğrulamasını ve AI uç noktasını sınar. Python Playwright ile smoke.py için TEST_URL, TEST_EMAIL, TEST_PASSWORD, SECOND_TEST_EMAIL ve SECOND_TEST_PASSWORD tanımla. Yalnızca IP adresi onaylanmış test hesapları kullan. Bu test hesap verisini değiştirir.

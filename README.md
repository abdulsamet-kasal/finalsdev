# finalsdev

Türkçe final çalışma alanı. Node.js 24 ile `npm ci`, ardından `npm run dev`. Üretim için `npm run build` ve `npm start`.

## Kullanım

Derslerim ekranında ders ve görev ekle. PDF, DOCX, PPTX veya TXT dosyasından metni notlara aktar. Taranmış belgeler için OCR yoktur. Takvimden dersin sınav tarihini seç. Tekrar kartlarına soru ve cevap ekle. Yıldızlı kartları, son denemelerde yanlış yaptıklarını veya tüm desteyi kullanarak bir test başlat. Şıklar aynı dersteki farklı yanıtlardan üretilir. Tek cevap varsa kısa cevap kullanılır. Tekrar aralıkları bir dakika, bir gün veya giderek artan gün sayısıdır.

Örnek dersleri Ayarlar ekranından kaldırabilirsin. Önce kendi dersini ekle. Veriler bu tarayıcının localStorage alanındadır. Tarayıcı verilerini temizlemek çalışmaları siler. Büyük belgeler depolama sınırını aşabilir. Paylaşılan cihazlarda özel materyal kullanma.

## İsteğe bağlı AI

Yerelde proje kökündeki `.env.local` dosyasına `GEMINI_API_KEY=anahtarınız` satırını ekle ve geliştirme sunucusunu yeniden başlat. Vercel'de aynı değişkeni Production ortamına ekleyip yeniden dağıt. Önceki GEMINI_MODEL tanımını kaldırarak varsayılanı kullan. Anahtarı public klasörüne veya Git'e ekleme.

[Google fiyatlandırmasına](https://ai.google.dev/gemini-api/docs/pricing) göre Flash-Lite ücretsiz katmanda kullanılabilir. AI Studio'da projenin Free Tier olduğunu doğrula. Ücretli projelerde aynı model ücret doğurabilir.

Sunucuda GEMINI_API_KEY tanımla. GEMINI_MODEL varsayılanı gemini-3.1-flash-lite. Kod sorulmaz. Herkese açık AI uç noktası çalışan sunucu örneği başına dakikada IP başına 6, toplam 24 istekle sınırlı. Dağıtık kota koruması için Vercel Firewall kullan. Google proje kotasını kontrol et.

Derslerim bölümünde not yükle, süreyi, tarihi ve seviyeyi ayarla. Bölümlere ayrılan yerel plan yanlışları da kullanır. Kart üretirken seçilen bölümün, sohbet ederken ders notlarının ilk 40.000 karakteri, ders tercihleri ve yanlışlar Google ile paylaşılır. Sohbette son altı mesajdan da bağlam gönderilir. Yerel profiller Ayarlar üzerinden yönetilir ve aynı tarayıcıdaki kişiler tarafından erişilebilir.

## Doğrulama

`npm test` not hesaplayıcıyı sınar. Python Playwright ve /usr/bin/chromium bulunan Linux ortamında üretim derlemesinden sonra `npm start -- -p 3131` çalışırken ayrı bir terminalde `python smoke.py` çalıştır.

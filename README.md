# finalsdev

Türkçe final çalışma alanı. Node.js 24 ile `npm ci`, ardından `npm run dev`. Üretim için `npm run build` ve `npm start`.

## Kullanım

Derslerim ekranında ders ve görev ekle. PDF, DOCX, PPTX veya TXT dosyasından metni notlara aktar. Taranmış belgeler için OCR yoktur. Takvimden dersin sınav tarihini seç. Tekrar kartlarına soru ve cevap ekle. Yıldızlı kartları, son denemelerde yanlış yaptıklarını veya tüm desteyi kullanarak bir test başlat. Şıklar aynı dersteki farklı yanıtlardan üretilir. Tek cevap varsa kısa cevap kullanılır. Tekrar aralıkları bir dakika, bir gün veya giderek artan gün sayısıdır.

Örnek dersleri Ayarlar ekranından kaldırabilirsin. Önce kendi dersini ekle. Veriler bu tarayıcının localStorage alanındadır. Tarayıcı verilerini temizlemek çalışmaları siler. Büyük belgeler depolama sınırını aşabilir. Paylaşılan cihazlarda özel materyal kullanma.

## İsteğe bağlı AI

Sunucuda GEMINI_API_KEY ve yüksek entropili özel FINALS_TOKEN tanımla. Yerelde .env.local kullanılabilir. AI erişim kodu olarak FINALS_TOKEN girilir. API anahtarını hiçbir zaman arayüze girme. Sorular ve notların ilk 12.000 karakteri yalnızca Gönder ile Google Gemini'e iletilir. Bu kod sadece AI servisini korur. Çok kullanıcılı oturum, sunucu tarafında veri eşitleme ve kullanım kotası henüz yoktur.

Varsayılan model `gemini-3.1-flash-lite`. Google AI Studio üzerinden projenin Free Tier düzeyinde olduğunu ve model kotasını kontrol et. Gerekirse GEMINI_MODEL ile değiştir. Ücretli modele otomatik geçiş yoktur. Hassas belgeleri gönderme.

## Doğrulama

`npm test` not hesaplayıcıyı sınar. Python Playwright ve /usr/bin/chromium bulunan Linux ortamında üretim derlemesinden sonra `npm start -- -p 3131` çalışırken ayrı bir terminalde `python smoke.py` çalıştır.

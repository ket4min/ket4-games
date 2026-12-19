# ket4 Games — Ben Kimim? v4

Cloudflare Workers ve SQLite Durable Objects ile 2–8 kişilik Türkçe tarayıcı oyunu. Sesli sohbet Discord üzerinden yürür. Portreler, logo ve yazı tipleri yereldir.

## GitHub üzerinden güncelleme

1. ZIP’i çıkar. GitHub’da mevcut ket4-games deponun ana dizinine gir. Devam eden maçların bitmesini bekle. Önceki sürümün odaları yeni sürüme aktarılmaz.
2. Bilgisayarda Add file → Upload files ekranını aç. ZIP içindeki public klasörünü ve yanındaki dosyaları birlikte sürükle. Üst klasörü veya ZIP'in kendisini yükleme. public/index.html, public/catalog.js ve worker.js yollarını kontrol et. Önceden dosya silmen gerekmez.
3. Commit changes ile kaydet. Aynı GitHub dalına bağlı Cloudflare Workers Builds yapılandırman otomatik dağıtım yapıyorsa tamamlanmasını bekle. Dağıtım komutu npx wrangler deploy, kök dizin depo köküdür. Worker adı ket4-games, sınıf Room, bağlama ROOMS, ilk SQLite geçişi v1 korunur. Mevcut Cloudflare projenin Worker adı farklıysa yüklemeden önce wrangler.jsonc içindeki name değerini eşleştir.
4. Adresi yeniden açıp yeni oda oluştur. Ünlüler seçeneğine bas ve davet bağlantısını paylaş. Eski sekmelerde sayfayı yenile. Pakette herhangi bir ücretli plana geçiş işlemi yoktur.

## Oyun

- Her tur seçilen kategoriden 24 farklı kart seçilir. Futbolcular 70, Ünlüler 75 kişidir. Aynı isim iki kategoride farklı çizimler kullanabilir. Ünlüler public/assets/celebrities altında sekiz WebP dosyasındadır. İlk yedisi 5×2, sonuncusu 5×1 profilden oluşur. Sıra public/catalog.js dosyasındadır.
- Her oyuncu farklı bir gizli karakter alır. Kendi karakteri tahmin yapana dek oyuncuya açıklanmaz. Diğer oyuncuların karakterleri Oyuncular bölümündedir. Dar ekranlarda oyuncu listesini yana kaydır.
- Sıran geldiğinde Discord’da sorunu sor. Kartları istediğin zaman dokunarak kapatıp açabilirsin. Tahmin et sadece açık kartları gösterir. Bir kart seçip Onayla düğmesine basarsan tahmin kesinleşir. Geri ile seçimden vazgeçebilirsin.
- Geç ve normal süre aşımı yalnızca sırayı değiştirir. Kartlar aynı turda korunur, yeni turda hepsi açılır. Son oyuncu tek başına kaldığında yeni bir 30 saniye başlar. Süre aşımı veya Geç bu oyuncuya 0 puan verir ve turu bitirir.
- N tur başındaki oyuncu sayısıdır. Doğru tahmin 2 × (N − önceki soru döngülerindeki doğru sayısı), yanlış tahmin −N puan. Aynı döngüde doğru bilenler eşit puan alır.
- Kopan oyuncu 60 saniye içinde aynı tarayıcıdan geri dönebilir. Sayaç durmaz. Sonuçta en yüksek toplam kazanır.

## Yerel deneme

Node.js 22 veya daha yenisiyle npm install ve npm run dev çalıştır. İki bağımsız oturum için normal ve gizli pencere kullan. Oyun mantığı testleri için npm test çalıştır.

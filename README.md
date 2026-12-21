# ket4 Games · Ben Kimim? v4.5

Türkçe, 2–8 kişilik çevrim içi tahmin oyunu. Konuşmak için Discord veya başka bir sesli kanal kullanın. Oyun mikrofon izni istemez.

## GitHub üzerinden güncelleme

1. Devam eden maçı bitir. ZIP dosyasını bilgisayarında bir klasöre çıkar. GitHub’da Cloudflare’a bağlı deponun ana dizinine git.
2. **Add file → Upload files** seç. Çıkardığın klasörün içindeki `public` klasörünü ve yanındaki `worker.js`, `wrangler.jsonc`, `package.json`, `game.test.js`, `README.md` dosyalarını birlikte sürükle. ZIP’i veya onu içine alan üst klasörü yükleme.
3. Mevcut Worker adını ya da bağlantı ayarlarını değiştirdiysen GitHub’daki `wrangler.jsonc` dosyanı koru. Bu pakette Worker adı `ket4-games`, nesne sınıfı `Room`, bağlantı adı `ROOMS` ve SQLite geçişi `v1` olarak kaldı. Aynı isimleri kullanıyorsan dosyaları olduğu gibi yükleyebilirsin.
4. Yüklemede `public/index.html`, `public/assets/characters/01.webp` ve kökte `worker.js` göründüğünden emin ol. Önceden hiçbir dosyayı silmen gerekmiyor. Eski `public/assets/characters/portraits.webp` dosyası depoda kalsa da oyun artık onu okumuyor.
5. **Commit changes** ile Cloudflare’a bağlı dala kaydet. Otomatik dağıtım kuruluysa bitmesini bekle. Dağıtım komutu `npx wrangler deploy`, çalışma klasörü deponun kök dizinidir. Bu paket hesap veya ödeme ayarlarını değiştirmez.
6. Dağıtım bitince siteyi yenile. Ana sayfadaki **Karakterler** görseline dokun. İlk kart Polat Alemdar, son üç kart Wolverine, Pembe Panter ve Tyrion Lannister olmalı. Eski simgeleri görüyorsan önbelleği atlayarak yenile.
7. Yeni bir oda oluştur. Lobide **Karakterler** kategorisini seç ve davet bağlantısını arkadaşına gönder. En az iki kişi olduğunuzda **Maçı başlat** düğmesini kullanabilirsin.

`index.html` dosyasını çift tıklamak çok oyunculu sunucuyu başlatmaz. Tüm klasör yapısını koru. Oyunu kendi bilgisayarında çalıştırmak için aşağıdaki yerel test adımlarını izle.

## Bu sürümde

- Karakterler kategorisindeki 100 kartın her birinde ilgili karakterin mor şimşekli portresi var. 1–10 ve 21–40 numaralarındaki 30 portre referanslara göre yeniden çizildi. Diğer 70 kart, gönderilen kaynak görsellerin arka planı temizlenerek, kadrajı ayarlanarak ve çizgi roman tarzı kontur, ışık ve gölge eklenerek hazırlandı. Oyunun çalışması için orijinal fotoğraf arşivini yüklemen gerekmez.
- Ana sayfadan beş kategoriyi, lobide **Kartları gör** düğmesinden seçili kategoriyi inceleyebilirsin. Galeride bir karta dokunarak büyüt. Ayrıntı ekranında sağa veya sola kaydırabilir, ok düğmelerine dokunabilir ya da klavyedeki ok tuşlarını kullanabilirsin. **Galeriye dön** düğmesi seni kaldığın yere götürür. Karakterin ait olduğu yapımın adı yalnızca galeride gösterilir.
- Maç ekranı cihazın yönüne göre düzenlenir. Tur ve soru döngüsü üstte, kalan süre ve oyun düğmeleri kolay erişilebilen bir çubukta görünür. Oyuncu listesi sıra kimdeyse onu gösterecek şekilde kayar.
- Oyuncu adının yanındaki resme dokunarak on avatardan birini seçebilir veya kendi fotoğrafını yükleyebilirsin. Yalnızca 112 × 112 piksellik kare kopyası lobiye gönderilir. Sunucu maç başlarken fotoğrafı oyun durumundan kaldırır.
- Üstteki ket4 Games logosu ana sayfaya döner. Bağlantı koparsa ya da logoya dokunursan 60 saniye içinde aynı tarayıcıdan dönebilirsin. Ana sayfada **Odaya dön** düğmesini kullan. Maç süresi işlemeye devam eder. **Odadan ayrıl** seçeneğini onayladığında yerin hemen boşalır.
- Aynı sekmede sayfayı yenilesen bile kapattığın kartlar o tur boyunca korunur. Yeni turda tüm kartlar açılır.

## Kartlar

| Kategori | Kart sayısı | Her görsel dosyasındaki düzen |
|---|---:|---|
| Futbolcular | 70 | 5 × 2 |
| Ünlüler | 75 | 5 × 2, son dosya 5 × 1 |
| Futbol Kulüpleri | 80 | 5 × 4 |
| Hayvanlar | 96 | 8 × 6 |
| Karakterler | 100 | 5 × 4 |
| Toplam | 421 | |

Kart adları `public/catalog.js` içinde. `public/assets/characters` altındaki 01–05 numaralı beş WebP dosyasının her birinde 20 ayrı 384 × 384 piksel kare bulunur. Sıra her sayfada soldan sağa, yukarıdan aşağıya ilerler. Örneğin 100. kart, beşinci dosyanın sağ alt karesidir. Galerideki ve oyundaki kareleri `public/ui.js` eşleştirir.

## Oyun kuralları

- Oda sahibi bir kategori ve 2, 3 veya 5 tur seçer. Her turda 24 farklı kart rastgele seçilir. Her oyuncuya farklı bir gizli kart atanır. Sunucu, tahminini yapana kadar kendi kartının kimliğini senden gizler.
- Sıran geldiğinde herkese sesli soru sormak için 30 saniyen var. İstediğin an kart kapatabilir ve kapalı kartları yeniden açabilirsin. **Geç** ile sıranı devredebilirsin. Soru döngüsünün tamamlanması kartları değiştirmez.
- Her turda tek tahmin yapabilirsin. **Tahmin et** yalnızca açık kartları gösterir. Kartı seç, görseli ve ismi kontrol et, sonra **Onayla** ile kesinleştir. **Geri** ile vazgeçebilirsin.
- Tur başındaki oyuncu sayısı N ise doğru tahminin puanı 2 × (N − önceki soru döngülerindeki doğru sayısı), yanlış tahminin puanı −N olur. Aynı döngüde doğru bilenler eşit puan alır. Örneğin dört kişide ilk iki doğru aynı döngüdeyse ikisi de 8 puan alır. Sonraki döngüde gelen üçüncü doğru 4 puan alır.
- Tek kişi kalınca son 30 saniye başlar. Süre dolarsa veya son kişi geçerse 0 puan alır ve tur biter. Maç sonunda toplam puanı en yüksek oyuncu kazanır. Eşitlikte birincilik paylaşılır. Oda sahibi **Lobiye dön** ile aynı odada yeni maç düzenleyebilir.

## Yerel test

Node.js 22 veya daha yeni bir sürüm kullan. Proje kökünde `npm install` ve ardından `npm run dev` çalıştır. Adresi iki bağımsız tarayıcı profilinde aç. Otomatik testler için `npm test`, dağıtım yapmadan derlemeyi kontrol etmek için `npx wrangler deploy --dry-run` kullan.

## Mevcut kulüp armalarının kaynakları

- Adana Demirspor ve Göztepe için https://github.com/luukhopman/football-logos (2024–25 ve logos dizinleri).
- Bursaspor için https://tmssl.akamaized.net/images/wappen/big/20.png
- Diğer 77 kulüp için API-Sports (https://media.api-sports.io/football/teams/ adresindeki takım görselleri).
- Armalar ilgili hak sahiplerine aittir. Bu bağımsız oyun kulüplerle resmî bir ortaklık ifade etmez.

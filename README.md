# ket4 Games — Ben Kimim? v2

Discord sesli sohbet üzerinden oynanan 2–8 kişilik futbolcu tahmin oyunu.

## Özellikler
- Cloudflare Worker + Durable Objects gerçek zamanlı lobi
- 6 karakter oda kodu, davet linki, 2–8 oyuncu
- Her oyuncuya benzersiz gizli futbolcu; kendi gizli futbolcusu istemciye gönderilmez
- Her maçta 24 kişilik rastgele havuz
- 30 saniye tur, tahmin ve turu geçme
- Yanlış tahmin -5; doğru tahmin puanı 2N-2(R-1)
- 2, 3 veya 5 tur
- Oyuncu başına yerel kart eleme işaretleri
- 60 saniye yeniden bağlanma tokeni
- Mobil uyumlu koyu mor arayüz

## Deploy
Mevcut Worker'ı değiştirmeden önce yedek alın. Repo köküne `worker.js`, `wrangler.jsonc`, `package.json` ve `public/` klasörünü aktarın. `npx wrangler deploy` çalıştırın.

## Görseller
Futbolcu portreleri Wikipedia REST özetlerinden istemci tarafında yüklenir; erişilemeyen görseller isim baş harfleriyle gösterilir. Kulüp/ülke armaları bu pakette henüz eşleştirilmiş değildir. Bu nedenle armaların tamamının mevcut olduğu iddia edilmez.

## Illustrated footballer portraits
The game ships with 70 locally hosted, custom-generated portrait illustrations in `public/assets/players/`. The browser uses the local portrait map in `public/app.js`; it does not fetch player photos from Wikipedia or other third-party image hosts.

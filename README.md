# Cafe World — Kafe Simülasyonu

Cafe World, Canvas ve SVG varlıklarıyla çalışan özgün bir kafe yönetimi oyununun ilk oynanabilir sürümüdür.

## Başlatma
Node.js 20.19+ önerilir.
```bash
npm install
npm run dev
```
Codespaces kullanıyorsan 5173 portunu tarayıcıda aç. Üretim derlemesi: `npm run build`.

## Oynanış
1. Müşteri kafeye girip boş masaya ilerler.
2. Müşteriye tıkla ve siparişini al.
3. Tezgâhtaki espresso makinesine tıkla.
4. Kahve hazır olduğunda müşteriye tekrar tıkla.
5. Her servis 15 altın ve 10 XP kazandırır.
6. Mağazadan 50 altına masa satın alarak kapasiteyi artır.

Altın, XP, seviye, enerji ve masa verileri tarayıcıda otomatik saklanır.

## Yapı
- src/main.ts: oyun döngüsü ve sipariş mantığı
- src/style.css: arayüz ve mobil uyumluluk
- public/assets/environment: kafe arka planı
- public/assets/characters: barista ve müşteri çizimleri

Bu sürüm başlangıç oynanışını içerir. Dekor yerleştirme, çalışan yapay zekâsı, daha fazla tarif ve ses efektleri sonraki adımlardır.
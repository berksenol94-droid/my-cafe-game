# Cafe World — Kafe Simülasyonu

Cafe World, tarayıcıda çalışan özgün bir kafe yönetimi oyunudur. Oyun alanı Canvas ile çizilir; kafe mimarisi ve karakterler bağımsız SVG varlıklarıdır.

## Başlatma

Node.js 20.19+ veya 22.12+ önerilir.

    npm install
    npm run dev

Codespaces kullanılıyorsa 5173 portunu tarayıcıda aç.

Üretim derlemesi:

    npm run build

## Oynanış

1. Müşteri masasına ulaştığında karakterine tıkla ve siparişi al.
2. Tezgâhın üzerindeki espresso makinesine tıkla.
3. Kahve hazırlandığında müşteriye tekrar tıkla ve servis et.
4. Her servis için 15 altın ve 10 XP kazan.
5. Mağazadan 50 altına yeni masa alarak kafenin kapasitesini artır.

Altın, XP, seviye ve masa bilgileri tarayıcıda otomatik saklanır.

## Dosyalar

- src/main.ts: oyun döngüsü, müşteri ve servis mantığı
- src/style.css: arayüz ve mobil uyumluluk
- public/assets/environment: kafe arka planı
- public/assets/characters: barista ve müşteri çizimleri

## Durum

Bu, ilk oynanabilir sürümdür. Daha sonra dekor yerleştirme modu, tarif çeşitleri, çalışan yapay zekâsı, ses efektleri, animasyon geçişleri ve daha geniş seviye sistemi eklenebilir.
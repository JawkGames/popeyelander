# Popeye Lander v0.02

**v0.02** — Logodaki “Lander” sözcüğünün son harfi daha net okunacak şekilde düzeltildi.

Popeye'nin uçan teknesini yeşil çizgiye iki ayağıyla indir. İlk komut uçuşu başlatır. Dönüşü bırakınca açı korunur. Yatay sürati kesmek için ters yöne eğilip kısa itiş ver ve inişten önce tekneyi düzelt. Kayaya, suya, martılara veya dikenli hava aracına temas bir can götürür. Üç canla başlarsın.

## Kontroller ve göstergeler

- Yatay 1280 × 720. Soldaki dönüş ve sağdaki itiş aynı anda kullanılabilir.
- Tarayıcıda A/D veya sol/sağ ok, W/yukarı ok/boşluk, P duraklatma, O tam ekran. Sağ üst düğme de tam ekranı açar. Yön kilidi tarayıcı desteğine bağlıdır.
- Ses düğmesi sırayla müziği, tüm sesleri kapatır ve ardından ikisini açar. Dil, rekor ve ses ayarı cihazda saklanır.
- Hızlar platforma göredir. Yatay ve dikey hızın ardından eğim gelir. Altlarındaki değerler güvenli sınırlardır. Çift yönlü dikey ok ayakların güverteden yüksekliğini, kesik ok rüzgârı gösterir.
- Android geri tuşu uçuşu duraklatır, alt ekranlardan menüye döner. Girişte iki saniye içinde iki kez basınca çıkar.

| Bölüm | Yatay hız (px/sn) | Dikey hız (px/sn) | Eğim |
| --- | ---: | ---: | ---: |
| 1–3 | 72 | 108 | 25° |
| 4–10 | 54 | 78 | 17° |
| 11 ve sonrası | 46 | 64 | 13° |

Fizik 120 Hz, görüntü hedefi 60 FPS. Motor ivmesi 196 px/sn², dönüş 81°/sn ve en yüksek eğim 68°. Yakıt 100 birimdir. Motor saniyede 8,5 birim tüketir. Varil 38 birim, ıspanak 24 birim ekler. Ispanak dört saniye itişi %33 artırır ve tüketimi 3 birim/sn düzeyine indirir. 20 birimin altında uyarı duyulur.

İniş puanı bölüm × 100 × platform çarpanı + aşağı yuvarlanmış (kalan yakıt × 10). Genişlik 220 pikselden itibaren ×2, 160–219 arası ×3, daha dar platformlarda ×5. 30 tasarlanmış rotadan sonra rastgele rota üretilir. Kaza aynı rotayı tekrar açar.

## AdMob

| Kullanım | Kimlik |
| --- | --- |
| Uygulama | ca-app-pub-7983529419004158~2983631100 |
| Geçiş | ca-app-pub-7983529419004158/7405257697 |
| Ödüllü | ca-app-pub-7983529419004158/5118839855 |
| Ödüllü geçiş | ca-app-pub-7983529419004158/9880211949 |

Teen (13+), isTestMode false. Her üç bölümün sonunda ileri düğmesiyle geçiş kontrol edilir. Açılıştan ve son geçişten itibaren en az 60 saniye, son ödülden itibaren 45 saniye beklenir. Beşin katlarında isteğe bağlı ödüllü geçiş yalnız yakıt puanını ikiye katlar. Canlar bitince oyun başına bir defa +1 can kazanılabilir. Tarayıcıda ödüller anında verilir. Android'de kullanıcı onayı ve reklamın ödül bildirimi kontrol edilir.

## Geliştirme

Node 22.12+ ile npm ci çalıştır. Kök dizini HTTP ile sun (örneğin python3 -m http.server 8000). Grafik üretimi için node tools/sprites.mjs kullan. npm test reklam taklidini, giriş komutlarıyla iniş simülasyonlarını ve Playwright kontrollerini çalıştırır. Playwright Chromium kurulu olmalı veya CHROME_BIN tarayıcı yolunu göstermeli.

Android paketi com.jawk.popeyelander. Hazırlık sırası node scripts/hazirla.js www, node scripts/hazirla.js config, npx cap add android (ilk sefer), npx cap sync android ve node scripts/hazirla.js android. Çıktı dizinleri sürüm kontrolü dışındadır. Android iş akışı yalnız elle başlatılır.

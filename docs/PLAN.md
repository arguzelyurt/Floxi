# Floxi — Oyun Tasarımı ve Faz Planı

## Kısaca

Floxi, 2026'nın en çok kazandıran hybridcasual türü olan "flow / konveyör" bulmacası.
Tahtada piksel bir resim (mozaik) var. Resmin etrafında bir ray dönüyor. Alttaki şeritlerde
renkli boya damlaları (**flox**) sırada bekliyor. Her flox'un bir rengi ve bir **şarjı** (kaç piksel silebileceği) var.

1. Bir şeridin en öndeki flox'una dokunursun, flox raya çıkar ve resmin etrafında **bir tur** atar.
2. Raydaki her durakta, baktığı yöndeki **ilk görünür piksele** bakar. Renk tutarsa o pikseli siler ve şarjı 1 azalır.
3. Şarj biterse flox kaybolur (**temiz tur**). Tur bittiğinde şarjı kalmışsa **rıhtıma** park eder (5 yer).
4. Rıhtımdaki flox'a dokunup tekrar tura gönderebilirsin.
5. Rıhtım doluyken bir flox'un daha park etmesi gerekirse **tıkanırsın**.
6. Resmin tamamı silinince seviye biter.

Dış katmanlar silindikçe içerideki renkler görünür hâle gelir. Bütün strateji, hangi rengi hangi sırayla göndereceğine karar vermek.

## Rakiplerden farkımız (Pixel Flow, Colony Flow, Yarn Flow…)

| Fark | Neden önemli |
|---|---|
| **Sakin mod / sıra tabanlı:** her tur tamamen çözülür, refleks ya da zaman baskısı yok | Rakipler yarı gerçek zamanlı. Biz "düşünerek oynanan" tarafı sahipleniyoruz, geri al da adil kalıyor |
| **Önizleme:** flox'a basılı tutunca hangi pikselleri sileceğini ve kaç şarjın artacağını görürsün | Şansa değil düşünmeye dayalı oyun. Hiçbir rakipte yok |
| **Her seviye çözülebilir garanti:** üretici seviyeyi bir çözüm üzerinden kurar (testler ilk 60 seviyeyi çözücüyle de doğrular) | "İmkânsız seviye" şikâyeti olmaz, ipucu her zaman çalışır |
| **Temiz tur yıldızları:** rıhtıma hiç park etmeden bitirirsen 3 yıldız | Önizlemeyi kullanmaya teşvik eder, ustalık hedefi verir |
| **Günlük Mozaik + paylaşım:** herkese aynı günlük bulmaca, sunucusuz (tohumlu üretim) | Sıfır maliyetle her gün tekrar gelme sebebi |
| **Adil reklam:** oyun ortasında reklam yok, ilk seviyeler reklamsız | Kötü yorum almayı önler |
| **Renk körlüğü modu:** her renge sembol | Erişilebilirlik, mağaza öne çıkarmalarında artı |

## Teknik kısıtlar

- Sunucu ve işletme maliyeti yok. Her şey cihazda çalışıyor, seviyeler tohumla üretiliyor.
- Gelir: IAP + reklam (AdMob).
- Expo SDK 58 + React Native 0.88, TypeScript. Reklam, mağaza, bildirim ve Firebase katmanı hazır.
- Ses yok, sadece titreşim. İstenirse sonra eklenir.

## Fazlar

### Faz 1 — Oynanabilir prototip
- [x] Çekirdek kurallar: ray yolu, görünür piksel, tur simülasyonu, rıhtım, tıkanma
- [x] Üretici: rastgele simetrik piksel resimler + elle çizilmiş 6 resim, çözüm üzerinden flox üretimi
- [x] Çözücü (DFS) + ipucu, katmanlı resimlerle zorluk eğrisi, her 10. seviye "Zor" (rıhtımda bir yer eksik)
- [x] Testler (kurallar, üretici, ilk 60 seviyenin çözülebilirliği)
- [x] Oyun ekranı: tahta, ray animasyonu, şeritler, rıhtım, önizleme, geri al, ipucu, yeniden başla, yıldızlar
- [ ] Gerçek cihazda his testi: tur hızı, dokunma alanları, zorluk eğrisi
- [ ] 10 kişilik test

### Faz 2 — Gelir ve kalıcılık
- [x] AdMob + izin formu + ATT, adil reklam kuralları, ödüllü reklam, mağaza (reklamsız, destekçi, başlangıç, kurtarma, kumbara, coin paketleri, geri yükleme), MMKV kayıt
- [x] Coin ekonomisi, seviye ödülü, reklamla 2 kat coin
- [x] Güçlendiriciler: geri al, ipucu, **öne al** (şeritte arkadaki flox'u gönder), **+1 rıhtım yeri**; tıkanınca reklamla kurtarma (günde 3)
- [x] Engeller: gizli piksel (16+, rengi görünür olunca açılır), kilitli şerit (26+, çözülebilirlik korunarak)
- [ ] Çift renkli flox (ertelendi: şarj dengesini iki renge bölmek üreticiyi karmaşıklaştırıyor, oyuncu testinden sonra karar)
- [x] Firebase (proje: floxi-9517f): Analytics, Crashlytics, Remote Config bağlandı. İlk veriler telefonda geliştirme derlemesi çalışınca görünür
- [ ] Gerçek cihazda reklam + sandbox satın alma testi

Not: İlk planda "Süper Flox" (bir rengi tek turda temizle) vardı. Çıkarıldı, çünkü o renkteki diğer flox'ların şarjı boşa düşer ve rıhtım kilitlenir. Yerine "Öne al" geldi; şarj dengesini bozmuyor.

### Faz 3 — Meta ve tekrar gelme
- [x] Ana menü
- [x] Günlük Mozaik + seri + paylaşım metni
- [x] Koleksiyon albümü (elle çizilmiş 10 resim: ilk 100 seviye)
- [x] Renk körlüğü modu
- [x] Yerel bildirimler (günde en fazla bir: günlük hazır, seri tehlikede, görevler, kumbara, geri dönüş)
- [x] Günlük görevler + sandık
- [ ] 100. seviyeden sonrası için yeni resimler (şu an 10 resim döngüyle tekrar ediyor)

### Faz 3.5 — İlk deneme sonrası (kullanıcı geri bildirimi)
- [x] Flox hızı ayarı (Yavaş/Normal/Hızlı, varsayılan eskisinden yavaş) + tahtaya dokununca turu bitir
- [x] Görsel: kabartmalı pikseller, silinen pikselde patlama, flox'un arkasında iz, ray durak noktaları
- [x] Coin marketi: güçlendirici paketleri, 5 tema, 4 flox görünümü, 4 piksel stili
- [x] Tutarlı tasarım dili: lacivert palet, kartlar, oyunda alttaki rozetli araç kartları
- [x] Alt sekme çubuğu: Ana sayfa · Günlük · Market · Koleksiyon · Ayarlar (Günlük sekmesinde haftalık seri takvimi; Ayarlar'da geliştirme derlemesine özel seviye atlama)

### Faz 4.5 — Hareketli harita: Ray Adaları
- [x] Genel harita: her harita gökyüzünde inip kalkan bir ada, adalar rayla bağlı; flox'lar raydan bulunduğun adaya akar. Adanın üstünde haritanın ilk koleksiyon resmi (bulunduğun adada ilerleme kadar renkli). Biten ada ✓, bulunduğun ada parlar (halka, bayrak, sandık, "Gir"), sıradaki kilitli ada bulut altında kilit titrer, uzaktakiler soluk; piksel kuşlar ve yıldızlar
- [x] Harita içi: seviyeler büyük adada yılan gibi kıvrılan ray üzerinde duraklar (biten yeşil + yıldız, bulunduğun sarı + "Buradasın", kalan gri, Zor seviyede "!", resim seviyesi resim çerçevesi), rayın sonunda harita ödülü sandığı, altta "Sıradaki · Oyna"
- [x] Seviye kartı: durağa dokununca; tahta önizlemesi etrafında dönen flox'lar, yıldızlar, en fazla coin, harita ödülüne kalan seviye, sıradaki resim. Biten seviye tekrar oynanabilir (yalnız yıldız rekoru güncellenir, coin yok)
- [x] Yerleşim hesapları `src/core/mapLayout.ts` (testli), animasyonlar Animated + native driver, yeni yerel paket yok. "Hareketi azalt" açıksa animasyonlar durur
- [ ] Telefonda his testi: animasyon akıcılığı, 45 seviyelik haritalarda kaydırma

### Faz 4.6 — Üç para, canlar, sandıklar ve Şans Çarkı (canlılık)
- [x] Üç para: **Coin** (bol, günlük), **Elmas** (değerli), **Kağıt para** (sandık, çark, özel ürünler). Bütün fiyat ve ödüller `src/core/prices.ts`; cüzdan ve hareket kaydı `src/core/wallet.ts`; kayıt üzerindeki işlemler `src/game/economy.ts`. Kural: para seviye satın almaz. Eski kayıtlara bir kez 20 elmas + 1 kağıt para
- [x] Elmas kazanılan yerler: harita bitirme (10 + 2 × harita), koleksiyona yeni resim (3), Günlük Mozaik serisinin 7. (5) ve 30. (30) günü, görev sandığı (2), çark, sandık. Kağıt para: her harita (1), görev sandığı (%50), çark, reklam (günde 5 hak: 25 coin ya da 1 kağıt para)
- [x] Elmasla: tıkanınca devam +1 yer (15, seviye başına 1), 30 dk sınırsız can (20), canları doldur (10), 15 dk coin x2 (25), seri koruyucu (40, en çok 3), takas 10 → 500 coin (tek yön), destansı (60) / efsane (150) kozmetikler, özel ürünler (Altın Saray 200, Kuzey Işıkları 250, Elmas kaide 150)
- [x] Kağıt parayla: Gümüş (2) ve Altın (5) sandık, çarkı tekrar çevirme (1), Süper güçlendirici paketi (3), özel ürünler (Şekerleme teması 6, Banknot kaide 4). Bronz sandık 400 coin
- [x] Sandıklar (`src/core/chests.ts`): olasılıklar ekranda; açılış animasyonu (ışınlar, sallanma, kartlar). Şans Çarkı: günde 1 bedava (yerel gün), 8 dilim; ana sayfada dönen çark kutusu + "Bedava!", markette tam çark
- [x] Canlar (`src/core/lives.ts`): 5 can, her biri 10 dakikada dolar. Seviyeye girmek için en az 1 can; "Baştan başla" (oyunda ya da tıkanınca) 1 can harcar; kazanınca ve çıkınca (seviye kaydedilir) can gitmez. Can paneli: reklamla +1, 300 coin ya da 10 elmasla doldur, 30 dk sınırsız can. Günlük Mozaik cansız
- [x] Market üç sayfa: Görünüm · Sandık & Çark · Elmas (elmas paketleri, elmasla alınanlar, takas). Üstte üç para hapı
- [x] Gerçek para: coin paketleri yerine elmas paketleri (`floxi.gems_80/500/1200/2800`), başlangıç paketi 300 elmas + 2.000 coin + 3 kağıt para, destekçiye 500 elmas
- [x] Ana sayfa canlı: harfleri dalga gibi zıplayan renkli logo, çevresindeki rayda dönen flox'lar, süzülen pikseller, zıplayan vitrin, nefes alan "Oyna" düğmesi (can yoksa sayaç), çark / Günlük Mozaik / koleksiyon kutuları, can ve üç para sayacı
- [x] Alt bar renkli: her sekmenin kendi rengi ve çizim ikonu (`scripts/make_icons.py`), seçilen ikon zıplar, renkli baloncuk ve kayan çizgi, bekleyen şeyde atan kırmızı ışık
- [ ] App Store Connect: elmas ürünlerini aç, coin ürünlerini satıştan kaldır (docs/STORE.md)
- [ ] Telefonda denge ve his testi

### Faz 4.7 — Görevler, renkler, yıldız kuralları, reklam ilkesi
- [x] Ana sayfada haritaya giriş canlı (`src/ui/map/MapEntry.tsx`): önceki / bulunduğun / sıradaki ada inip kalkar, raydan flox'lar akar, bayrak, sandık, kuşlar, kilitli ada bulutta, "Gir" atar
- [x] Görevler (`src/core/missions.ts`, `weekly.ts`, `src/ui/MissionsPanel.tsx`): ana sayfada sallanan görev ikonu + toplanacak sayısıyla kırmızı ışık (alt barda da). Günde 4 görev, biri büyük görev (+2 elmas); yeni türler: piksel patlat, temiz atış, art arda kazan, resim seviyesi. Dördü toplanınca toplam ödül sandığı (50 coin + ipucu + 2 elmas + %50 kağıt para). Haftalık 3 görev (elmas + 1 kağıt para), pazartesi yenilenir. Gün yerel saate göre; toplanmayan ödül silinir, sayaç ve uyarı var
- [x] Renkler ayrıştırıldı (en yakın iki renk arası Lab ≥ 40, testli); isabet belirgin: vuran flox'tan piksele renkli ışın, pikselde beyaz halka, vuran flox büyür
- [x] Yıldızlar: eski kural (hiç park etmeden 3★) karıştırılmış seviyelerde imkânsız olabiliyordu. Yeni: her seviyenin sınırı çözücünün çözümünden (`parFor`): 3★ rıhtıma en çok `par` flox, 2★ en çok par + 2, 1★ bitir. Oyunda yıldız göstergesi ve "?" kuralları; kazanma kartında ve seviye kartında sınır yazar
- [x] Zorluk eğrisi yumuşadı (`targetWinRate`): ilk seviyeler kolay, yavaş artış, 150'den sonra sabit; Zor seviyeler biraz zor, resim seviyeleri dinlenme
- [x] Reklam ilkesi: zorunlu reklam yok, geçiş reklamı kaldırıldı. Altta küçük banner (`src/ui/AdBanner.tsx`; oyunda yer ayrılır, tahta küçülür, hiçbir şeyin üstüne binmez; "Reklamsız" ile kalkar). İsteğe bağlı videolar: tıkanınca, can, güçlendirici bitince 1 bedava (seviye başına), 2x coin, reklam parası
- [x] İsabet izi kozmetik oldu: Market'te ayrı "İsabet" sekmesi; Standart (bedava), Lazer, Noktalı, Şimşek, Yıldız tozu, Gökkuşağı, Altın ışın (120 elmas, özel). Çizim `GameScreen.BeamView`
- [x] Oyun ekranı banner ile sığar: tahta, diğer parçalar (başlık, bilgi, yıldız, rıhtım, en az 2 sıra şerit, güçlendiriciler, banner) yerleştikten sonra kalan alana göre büyür (`CHROME_H`, güvenli alan payları dahil); güçlendirici düğmeleri ve flox'lar biraz küçüldü; yer varsa şeritlerde 3 sıra
- [x] Elmas kumbarası (`src/ui/PiggyBank.tsx`): 30. seviyeden sonra her seviye +1 elmas, 300'de dolar, 150'den sonra gerçek parayla (`floxi.piggy_bank`, 2,99 $) kırılır. Ana sayfada haritanın altında ve Market > Elmas'ta hareketli kart: kumbara zıplar ve sallanır, yarığına elmaslar düşer, dolum çubuğu parlar (150'de kırılır çizgisi), sağda "İçinde 💎 N"; kırılabilirken çerçeve nabız gibi parlar, dolunca DOLU. 15. seviyeden itibaren kilitli hali görünür ("En çok 💎 300"). Dokununca pencere: büyük kumbara, kazanılacak elmas, adımlar, "Kır · fiyat"; kırılınca elmaslar fışkırır. Eski coin birikimi elmasa çevrildi (15 coin = 1 elmas)
- [x] iPad: `supportsTablet` + `requireFullScreen` (yalnız dikey). İçerik ortada en çok 640 genişlikte sütun (`src/ui/layout.ts` `useAppSize`), pencereler de ortalanır; oyunda tahta hücresi tablette 46'ya kadar büyür
- [ ] App Store için iPad ekran görüntüleri (13", 2064×2752)
- [ ] AdMob banner birim kimlikleri (PROD_UNITS.banner)

### Faz 4.8 — Tek tek atış, açık tema, ASMR, hareketli temalar
- [x] (Sonradan değişti: rayda aynı anda 4 flox, `rail.ts` MAX_ON_RAIL = 4.) Çözücü, üretici ve oyun aynı sıralı model
- [x] Yıldızlar: par = çözücünün çözümündeki rıhtıma inen flox sayısı (+1 pay kalktı); 3★ ≤ par, 2★ ≤ par + 2. Bir flox daha inerse yıldız gidecekse gösterge kırmızı uyarı verir
- [x] Zorluk eğrisi sıkılaştı (`targetWinRate`, bot oranı): 1–10 ≈ %71, 11–40 ≈ %46, 41–100 ≈ %40, 100+ ≈ %33, Zor ≈ %21 (ölçüm). Yarım kalan eski seviye kaydı silinir (`genV`)
- [x] Açık, renkli tema; koyu tema kaldırıldı. Palet `palette.ts` (UI, FONT), yazı tipleri Baloo 2 + Nunito, zemin `ui/Backdrop.tsx` (gök mavisi → krem → pembe, yükselen parçacıklar). Ana sayfa tasarımdaki gibi (logo kartı, gradyan Oyna, açık harita şeridi, 4'lü kartlar, ince kumbara), beyaz alt bar, açık haritalar ve pencereler, temaların açık sürümleri, açık uygulama ikonu
- [x] ASMR: parlak top raydan piksele uçar (isabet izi kozmetiği topun izi), piksel patlar (iki halka, parçalar, "pop!"), seri rozeti (art arda temiz atış), renk bitince tahtada ışık dalgası, kazanınca konfeti ve sırayla dolan yıldızlar, dokununca flox esner
- [x] Sesler kendimiz üretildi: `scripts/make_sounds.py` (numpy sentez) → `assets/sounds/<paket>/*.wav`, `services/sound.ts` (önceden yüklü oynatıcı havuzu, sessiz anahtarına uyar). Olaylar: dokun, fırlat, 8 perdelik pop (seri yükseldikçe tizleşir), rıhtım, renk bitti, kazanma. Titreşim ayrı
- [x] Ayarlar: Efekt sesleri, Titreşim, Efekt yoğunluğu (Az / Normal / Çok)
- [x] Ses paketleri (Market › Sesler, dokununca dinlenir): Baloncuk (bedava), Cam (2.000 coin ya da 60 elmas), Ahşap (60 elmas), Su damlası (3 kağıt para)
- [x] Hareketli temalar (`ui/ThemeScene.tsx`): Market › Tema'da filtreler (Hepsi / Sadece coin / Sadece elmas / Sadece kağıt para) ve rozetler. Yeni: Şeker Bulutu (yalnız coin 3.000), Mercan Resif (yalnız elmas 150), Gün Batımı Plajı (yalnız kağıt para 5), Bahar Bahçesi (1.500 coin ya da 40 elmas), Lunapark (yalnız elmas 250), Kar Küresi (yalnız kağıt para 8). Eski temalara da hafif hareket. Tek paraya özel ürünler sandıktan çıkmaz
- [ ] Telefonda deneme: sesler, titreşim, akıcılık (eski cihazda "Az" yoğunluk)
- [ ] Mağaza ekran görüntüleri yeniden (açık tema), iPad 13" dahil

### Faz 4 — Yayın (şu an) · ayrıntı: docs/RELEASE.md
- [x] Floxi ikonu, adaptif ikon, açılış ekranı
- [x] Gizlilik politikası + KVKK taslağı (ad/e-posta eksik, herkese açık yapılmalı)
- [x] Mağaza metinleri, ürün listesi, gizlilik beyanları (docs/STORE.md), ekran görüntüleri (store/)
- [x] Yayın ayarları (1.0.0, şifreleme beyanı, reklam içerik sınırı) + `npm run release-check`
- [ ] AdMob uygulama ve reklam birimi kimlikleri
- [ ] Gerçek cihazda reklam + sandbox satın alma testi
- [ ] App Store Connect ve Play Console kurulumu, Play kapalı testi (12 kişi / 14 gün)
- [ ] EAS production derlemesi ve gönderim
- [x] İngilizce arayüz (otomatik dil algılama + Ayarlar'da seçim), İngilizce mağaza metinleri ve görselleri; yayın bütün ülkelere açılabilir

### Faz 4.9 — Denge, 1000 seviye, yumuşak renkler, ödül akışı
- [x] Zorluk: yavaş zorlaşan ana hat + 10'luk dalga (`CURVE`, `WAVE`); resim seviyeleri çerçeveli (artık bedava değil); 1000 seviyenin tamamı çözücüyle doğrulandı
- [x] Şekiller: `src/core/shapes.ts` (36 simetrik siluet × 7 renk deseni). `GEN_V` 3
- [x] 28 harita, 1000 seviye (1000'den sonrası sonsuz). Koleksiyon 100 resim (5, 15 … 995. seviyeler)
- [x] Toplar ve zeminler kısıldı (parlak beyaz/krem yok)
- [x] Ödül akışı `ui/RewardFly.tsx`: coin/elmas/kağıt para artınca yukarı akar
- [ ] Telefonda denge, renk ve efekt denemesi
- [x] Rayda en çok 3 flox; tıkanınca reklamla can alıp baştan başlama
- [x] Kilitli rıhtım yerleri: seviyenin yerleri + 1 reklamla + 1 elmasla (en çok 5, deneme boyunca). "+1 Yer" güçlendiricisi bir kilidi bedava açar

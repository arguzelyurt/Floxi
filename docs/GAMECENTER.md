# Game Center başarımları

App Store Connect → Floxi → **Game Center** → Başarımlar → **+**. Kimlikler koddakiyle harfi harfine aynı olmalı (`src/core/achievements.ts`).
Her biri için: Gizli = Hayır, Birden fazla kazanılabilir = Hayır. İki dil ekle: İngilizce (ABD) ve Türkçe. Görseller `store/gamecenter/` içinde.
Başarımlar uygulama sürümüyle birlikte incelemeye gönderilir: 1.0.4 sürüm sayfasında Game Center'ı işaretle ve başarımları ekle.

| Kimlik | Puan | Türkçe ad | Türkçe açıklama | English title | English description | Görsel |
|---|---|---|---|---|---|---|
| `floxi.ach.level_1` | 5 | İlk Flox | İlk seviyeni bitir | First Flox | Finish your first level | level_1.png |
| `floxi.ach.level_10` | 10 | Isınma Turu | 10 seviye bitir | Warm-Up | Finish 10 levels | level_10.png |
| `floxi.ach.level_50` | 20 | Rayda Usta | 50 seviye bitir | Rail Rider | Finish 50 levels | level_50.png |
| `floxi.ach.level_100` | 30 | Yüzler Kulübü | 100 seviye bitir | Century Club | Finish 100 levels | level_100.png |
| `floxi.ach.level_250` | 50 | Durdurulamaz | 250 seviye bitir | Unstoppable | Finish 250 levels | level_250.png |
| `floxi.ach.level_500` | 75 | Yarı Yol | 500 seviye bitir | Halfway There | Finish 500 levels | level_500.png |
| `floxi.ach.level_1000` | 100 | Floxi Efsanesi | 1000 seviye bitir | Floxi Legend | Finish 1000 levels | level_1000.png |
| `floxi.ach.perfect_10` | 10 | Tertemiz | 10 seviyeyi 3 yıldızla bitir | Spotless | Get 3 stars on 10 levels | perfect_10.png |
| `floxi.ach.perfect_50` | 30 | Yıldız Avcısı | 50 seviyeyi 3 yıldızla bitir | Star Hunter | Get 3 stars on 50 levels | perfect_50.png |
| `floxi.ach.perfect_200` | 75 | Kusursuz | 200 seviyeyi 3 yıldızla bitir | Flawless | Get 3 stars on 200 levels | perfect_200.png |
| `floxi.ach.pictures_5` | 20 | İlk Koleksiyon | Albüme 5 resim ekle | First Collection | Add 5 pictures to your album | pictures_5.png |
| `floxi.ach.pictures_25` | 50 | Koleksiyoncu | Albüme 25 resim ekle | Collector | Add 25 pictures to your album | pictures_25.png |
| `floxi.ach.pictures_100` | 100 | Tam Albüm | Albüme 100 resim ekle | Full Album | Add 100 pictures to your album | pictures_100.png |
| `floxi.ach.map_1` | 15 | Kaşif | İlk haritayı tamamla | Explorer | Complete your first map | map_1.png |
| `floxi.ach.map_all` | 100 | Dünya Turu | Bütün haritaları tamamla | World Tour | Complete every map | map_all.png |
| `floxi.ach.streak_3` | 10 | Alışkanlık | Günlük Mozaik'te 3 günlük seri yap | Habit | Reach a 3-day Daily Mosaic streak | streak_3.png |
| `floxi.ach.streak_7` | 30 | Haftalık Seri | Günlük Mozaik'te 7 günlük seri yap | Week Streak | Reach a 7-day Daily Mosaic streak | streak_7.png |
| `floxi.ach.streak_30` | 75 | Ayın Ustası | Günlük Mozaik'te 30 günlük seri yap | Month Master | Reach a 30-day Daily Mosaic streak | streak_30.png |

Toplam puan: 805 / 1000. "Kazanmadan önce" ve "kazandıktan sonra" açıklamalarına aynı metin girilebilir.

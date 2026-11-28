# HaramBro Anime Stüdyo

Türkçe arayüzlü, İngilizce anime seslendirme ve konuşan karakter video aracı. Tek aktif ses motoru Fish Audio, seçili ses Anime Girl (reference ID 0dfcb12204c54dd6beb2d7f89822e76e). Yalnızca s2.1-pro-free kullanılır; ücretli modele otomatik geçiş yapılmaz.

- 15 karakter: GIF referansından esinlenen özgün minik gövdeli, kalın konturlu Nocturne ve Pearl (çift karakter modunda birbirlerinin eşi); Columbina tarzı koyu saçlı, kanatlı ve dantel göz maskeli özgün anime kafa; Yukkuri Marisa/Reimu tarzı iki özgün yeniden çizim, isteğe bağlı çift karakter modu (seçilen konuşur, diğeri dinler); klasik Luna/Mika, manga portresi Honey, minik idol Momo, peluş kedi Yuki, köpek kapüşonlu Cocoa, tavşan Sora, minik cadı Hana, piksel robot Piko ve hayalet Mochi. Yukkuri tasarımları referans videoya göre yeniden çizilmiştir; özgün Touhou sprite dosyaları kullanılmaz. Görsel galeri ve sessiz animasyon denemesi bulunur. Ağız hareketi ses genliğine bağlıdır; fonem tabanlı değildir.
- WAV/MP3 içe aktarma ve dışa aktarma; Fish Audio'nun orijinal MP3 dosyası doğrudan indirilebilir. Video çıktısı tarayıcının MediaRecorder desteğine göre MP4/WebM.
- İngilizce metin Fish Audio'ya gönderilir. Video ve içe aktarılan ses tarayıcıda kalır.
- Canlı site: https://harambro5.com/anime-tts/
- Cloudflare Worker: harambro-anime-studio. FISH_API_KEY ve STUDIO_ACCESS_PASSWORD yalnızca şifreli Worker Secrets olarak tutulur. GitHub'a veya tarayıcı koduna yazılmaz.
- Önceki eSpeak, Orpheus ve Qwen seçenekleri aktif web arayüzünden ve canlı Worker'dan kaldırılmıştır. Otomatik kelime altyazısı bu Fish Audio entegrasyonunda bulunmaz.
- Ücretsiz model erişimi ve ses kullanım hakları sağlayıcının koşullarına tabidir. 
- Ana stüdyo kodu GPL-3.0-or-later. Üçüncü taraf MP3 kodlayıcısı wasm-media-encoders kendi lisansına tabidir. LICENSE-studio.txt dosyasına bakın.

## Karşılıklı diyalog
- Sahne modu: tek karakter, çift karakter (A anlatıcı), A/B diyalog. A ve B ayrı ayrı seçilir. Satırları `A: Hello!` ve `B: Hi!` biçiminde yazın. En fazla 20 satır ve 2000 karakter. Her satır aynı Fish Audio sesiyle ayrı üretilir; gerçek ses uzunlukları kullanılarak sessizlik arasıyla birleştirilir. Bu nedenle konuşan taraf zamanlaması ses uzunluğuna bağlıdır, tahmini metin uzunluğuna değil. WAV/MP3/video çıktısı birleşik ses üzerinden çalışır. MP3 için tarayıcı kodlayıcısı kullanılır.
- İçe aktarılan sesin A/B zamanlaması bilinmediğinden çift karakter moduna geçilir. Animasyon denemesi API isteği yapmaz. Karşılıklı yön, dinleme tepkileri, ayrı boyut, aralık, yüz ifadeleri ve isteğe bağlı satır altyazısı vardır. Yön verme 2B aynalama, göz konumu ve eğim ile yapılır; gerçek 3B takip değildir.

## Şeffaf video katmanı
- Varsayılan: şeffaf MOV (QuickTime PNG/RGBA + PCM ses), kare kare yerel tarayıcı üretimi. Arka plan videosu ve önizleme kare deseni dosyaya girmez. 720/1080 uzun kenar, 15/24/30 FPS, 512 MB dosya sınırı. PNG sıkıştırması nedeniyle dosyalar büyük olabilir. Bazı editörler PNG kodekli MOV kabul etmez; bu HEVC-alpha veya ProRes 4444 değildir.
- Alternatif: yeşil ekran MP4/WebM ve Chroma Key. Normal mod mevcut arka plan videosunu korur. Şeffaf MOV için sunucuya görüntü veya ses yüklenmez. Test örneği FFmpeg ile PNG RGBA ve PCM ses olarak açılmıştır.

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

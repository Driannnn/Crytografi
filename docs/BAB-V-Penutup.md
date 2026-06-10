# BAB V PENUTUP

## 5.1 Kesimpulan

Berdasarkan hasil perancangan, implementasi, dan pengujian aplikasi laboratorium enkripsi data berbasis web "CipherLab" yang telah diuraikan pada bab-bab sebelumnya, dapat ditarik beberapa kesimpulan sebagai berikut:

1. Aplikasi web "CipherLab" berhasil dirancang dan dibangun sebagai media demonstrasi keamanan data menggunakan arsitektur *full-stack* berbasis Next.js, React, dan TypeScript. Aplikasi telah berhasil di-*deploy* secara publik melalui platform cloud Vercel dan dapat diakses pada tautan https://cryptografi-kel-5.vercel.app/, sehingga memenuhi tujuan untuk menghasilkan platform enkripsi dan dekripsi pesan yang berfungsi sepenuhnya dan dapat diakses dari mana saja.

2. Logika lima algoritma kriptografi beserta satu fungsi *hash*, yaitu Caesar Cipher, Vigenère Cipher, Rail Fence Cipher, AES-256, DES, dan SHA-256, telah berhasil diimplementasikan secara akurat pada antarmuka web. Seluruh komputasi dijalankan pada sisi *client* (peramban), sehingga proses enkripsi dan dekripsi berjalan secara *real-time* tanpa mengirimkan data sensitif pengguna ke server, sekaligus menjaga privasi data.

3. Hasil pengujian dengan metode *Black-box Testing* membuktikan bahwa setiap algoritma bekerja secara tepat dan sesuai dengan dasar matematisnya:
   - **Kriptografi klasik** terbukti akurat dalam pergeseran karakter (Caesar menghasilkan `LQIRUPDWLND` dari `INFORMATIKA`), keselarasan pengulangan kunci (Vigenère menghasilkan `WEFKWGCAY` dari `MAHASISWA` dengan kunci `KEY`), dan ketepatan transposisi pola zigzag (Rail Fence menghasilkan `SEMAITMEAANSKN`).
   - **Kriptografi modern** (AES-256-CBC dan DES) terbukti mampu memproses data per blok, menambahkan *padding*, menurunkan kunci, serta menggunakan IV acak, dan berhasil mengembalikan *ciphertext* menjadi *plaintext* utuh saat proses dekripsi menggunakan *passphrase* yang sesuai.
   - **Fungsi hash SHA-256** terbukti bekerja satu arah dan berhasil mendemonstrasikan *Avalanche Effect*, di mana penambahan satu karakter spasi mengubah nilai *hash* secara total (100%), sehingga valid digunakan untuk verifikasi integritas data.

4. Sistem berhasil memastikan pemrosesan karakter dan penyelarasan kunci berjalan dengan tepat. Pada algoritma klasik, karakter non-alfabet diperlakukan secara konsisten dan pengulangan kunci pada Vigenère selaras dengan panjang *plaintext*, sehingga pesan dapat didekripsi kembali ke bentuk aslinya tanpa kerusakan struktur data (*alignment shift*).

5. Berdasarkan hasil *User Acceptance Test* (UAT), antarmuka aplikasi dinilai *user-friendly*, memiliki navigasi yang jelas antar algoritma, dan kinerja yang cepat berkat eksekusi *client-side*. Hal ini membuktikan bahwa CipherLab efektif berfungsi sebagai laboratorium virtual interaktif untuk memvisualisasikan dan membedakan karakteristik algoritma substitusi, transposisi, enkripsi simetris, dan fungsi *hash*.

## 5.2 Saran

Aplikasi CipherLab masih memiliki ruang untuk dikembangkan lebih lanjut. Adapun saran untuk pengembangan di masa mendatang adalah sebagai berikut:

1. Memperluas cakupan objek enkripsi yang tidak hanya terbatas pada data teks (*string*), tetapi juga mencakup berkas dokumen, gambar, maupun media lainnya.

2. Menambahkan dukungan algoritma kriptografi asimetris (kunci publik) seperti RSA atau ECC, sehingga aplikasi dapat mendemonstrasikan skema pertukaran kunci dan tanda tangan digital (*digital signature*).

3. Melengkapi aplikasi dengan modul analisis keamanan, misalnya simulasi serangan kriptoanalisis sederhana (*brute force* atau analisis frekuensi) pada algoritma klasik, sebagai sarana edukasi mengenai kelemahan masing-masing algoritma.

4. Meningkatkan fitur visualisasi pipeline agar lebih interaktif, misalnya dengan kontrol kecepatan animasi per langkah dan penjelasan kontekstual pada setiap tahapan transformasi bit.

5. Menambahkan fitur ekspor hasil dan riwayat operasi ke dalam format berkas (seperti PDF atau CSV) untuk mendukung kebutuhan dokumentasi dan pembelajaran.

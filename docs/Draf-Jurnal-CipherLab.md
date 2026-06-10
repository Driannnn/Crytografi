> **Catatan penyusunan (bukan bagian naskah):** Draf ini mengikuti sistematika dan gaya selingkung template JTIIK – Fakultas Ilmu Komputer Universitas Brawijaya (dua kolom, Times New Roman 10pt, spasi tunggal, margin 3-3-2-2 cm, sitasi Harvard-Anglia dengan nama belakang KAPITAL). Bagian yang masih memerlukan konfirmasi penulis ditandai dengan **[PERLU DIKONFIRMASI]**. Dua data pada draf abstrak/judul lama telah dikoreksi agar sesuai kode sumber: (a) pustaka kriptografi yang dipakai adalah modul `crypto` bawaan Node.js, bukan Crypto-JS; (b) algoritma "DES" diimplementasikan sebagai Triple-DES (`des-ede3-cbc`). Lihat catatan di akhir berkas.

---

# IMPLEMENTASI ALGORITMA KRIPTOGRAFI (CAESAR, VIGENÈRE, AES, DES, DAN SHA-256) PADA APLIKASI LABORATORIUM ENKRIPSI DATA BERBASIS WEB

**Ello Adrian Hariadi¹, Muhammad Dwi Saputra², Eka Verarina³, Leony Andika Triwicaksono⁴**

¹,²,³,⁴Program Studi Informatika, Fakultas Teknik, Universitas Negeri Surabaya

Email: ¹[PERLU DIKONFIRMASI]@mhs.unesa.ac.id, ²[PERLU DIKONFIRMASI], ³[PERLU DIKONFIRMASI], ⁴[PERLU DIKONFIRMASI]

\*Penulis korespondensi: [PERLU DIKONFIRMASI — tandai salah satu penulis dengan \*]

*(Naskah masuk: 02 Juni 2026, diterima untuk diterbitkan: dd mmm yyyy)*

---

## Abstrak

Di era digital, pertukaran informasi rentan terhadap ancaman keamanan sehingga penerapan kriptografi menjadi esensial untuk menjaga kerahasiaan dan integritas data. Penelitian ini bertujuan merancang dan mengimplementasikan sebuah aplikasi laboratorium kriptografi berbasis web bernama "CipherLab" sebagai media demonstrasi dan pembelajaran interaktif. Aplikasi ini mendemonstrasikan algoritma kriptografi klasik (Caesar Cipher, Vigenère Cipher, dan Rail Fence Cipher), algoritma modern (Advanced Encryption Standard/AES-256 dan Triple-DES), serta fungsi hash satu arah (SHA-256) secara *real-time*. Sistem dibangun menggunakan arsitektur *full-stack* berbasis Next.js dengan React dan TypeScript, sementara seluruh komputasi kriptografi dieksekusi sepenuhnya pada sisi klien (*client-side*) menggunakan modul kriptografi bawaan platform sehingga *plaintext* dan kunci tidak pernah dikirimkan ke server demi menjaga privasi pengguna. Pengujian fungsional dilakukan dengan metode *Black-box Testing*. Hasil pengujian menunjukkan seluruh algoritma berfungsi akurat sesuai dasar matematisnya: pergeseran karakter pada kriptografi klasik terbukti tepat, enkripsi modern berbasis blok berhasil mengembalikan *ciphertext* menjadi *plaintext* utuh menggunakan *passphrase* yang sesuai, dan fungsi SHA-256 berhasil mendemonstrasikan *Avalanche Effect*. Aplikasi telah berhasil di-*deploy* secara publik dan dinilai *user-friendly* berdasarkan *User Acceptance Test*, membuktikan efektivitasnya sebagai laboratorium virtual untuk membedakan karakteristik algoritma substitusi, transposisi, enkripsi simetris, dan fungsi *hash*.

**Kata kunci:** AES, aplikasi web, CipherLab, DES, kriptografi, SHA-256

---

# IMPLEMENTATION OF CRYPTOGRAPHY ALGORITHMS (CAESAR, VIGENÈRE, AES, DES, AND SHA-256) IN A WEB-BASED DATA ENCRYPTION LABORATORY APPLICATION

## Abstract

In the digital era, information exchange is vulnerable to security threats, making the application of cryptography essential for maintaining data confidentiality and integrity. This research aims to design and implement a web-based cryptography laboratory application called "CipherLab" as an interactive demonstration and learning medium. The application demonstrates classical cryptographic algorithms (Caesar Cipher, Vigenère Cipher, and Rail Fence Cipher), modern algorithms (Advanced Encryption Standard/AES-256 and Triple-DES), and a one-way hash function (SHA-256) in real-time. The system is built on a full-stack architecture based on Next.js with React and TypeScript, while all cryptographic computation is executed entirely on the client-side using the platform's built-in cryptographic module, so that plaintext and keys are never transmitted to the server in order to preserve user privacy. Functional testing was conducted using the Black-box Testing method. The test results show that all algorithms function accurately according to their mathematical foundations: the character shifting in classical cryptography is proven precise, modern block-based encryption successfully restores ciphertext to its complete plaintext using the correct passphrase, and the SHA-256 function successfully demonstrates the Avalanche Effect. The application has been successfully deployed publicly and is rated user-friendly based on a User Acceptance Test, proving its effectiveness as a virtual laboratory for distinguishing the characteristics of substitution, transposition, symmetric encryption, and hash function algorithms.

**Keywords:** AES, CipherLab, cryptography, DES, SHA-256, web application

---

## 1. PENDAHULUAN

Perkembangan teknologi informasi dan komunikasi telah menjadikan pertukaran data digital sebagai bagian tak terpisahkan dari aktivitas sehari-hari. Seiring meningkatnya volume informasi yang dipertukarkan melalui jaringan publik, meningkat pula risiko terhadap kerahasiaan (*confidentiality*), integritas (*integrity*), dan keaslian (*authenticity*) data. Kriptografi hadir sebagai disiplin ilmu yang menyediakan mekanisme matematis untuk melindungi informasi dari pihak yang tidak berwenang, baik melalui penyandian pesan (enkripsi) maupun melalui verifikasi keutuhan data menggunakan fungsi *hash* (Stallings, 2017).

Secara umum, algoritma kriptografi dapat dikelompokkan menjadi kriptografi klasik dan kriptografi modern. Kriptografi klasik, seperti Caesar Cipher, Vigenère Cipher, dan Rail Fence Cipher, bekerja pada tataran karakter melalui prinsip substitusi dan transposisi, sehingga relatif mudah dipahami namun lemah terhadap serangan analitis. Sebaliknya, kriptografi modern, seperti Advanced Encryption Standard (AES) dan Data Encryption Standard (DES), bekerja pada tataran bit dan blok data dengan tingkat keamanan yang jauh lebih tinggi (Daemen & Rijmen, 2002). Di samping algoritma penyandian, fungsi *hash* satu arah seperti SHA-256 berperan penting dalam menjamin integritas data melalui sifat *Avalanche Effect*, yaitu perubahan kecil pada masukan menghasilkan perubahan besar pada keluaran (NIST, 2015).

Meskipun konsep-konsep tersebut bersifat fundamental, pemahaman terhadap perbedaan karakteristik antaralgoritma kerap menjadi kendala dalam proses pembelajaran. Hal ini disebabkan sifat algoritma yang abstrak dan minimnya media yang mampu memvisualisasikan proses transformasi data secara langsung dan interaktif. Ketiadaan umpan balik *real-time* membuat pembelajar kesulitan membandingkan perilaku algoritma substitusi, transposisi, enkripsi simetris, dan fungsi *hash* secara berdampingan.

Berdasarkan permasalahan tersebut, penelitian ini bertujuan merancang dan membangun sebuah aplikasi laboratorium enkripsi data berbasis web bernama "CipherLab" yang mampu mendemonstrasikan enam algoritma kriptografi—Caesar Cipher, Vigenère Cipher, Rail Fence Cipher, AES-256, Triple-DES, dan SHA-256—secara terpadu dan *real-time*. Ruang lingkup penelitian dibatasi pada pemrosesan objek berupa data teks, dengan seluruh komputasi kriptografi dijalankan pada sisi klien untuk menjaga privasi data pengguna. Aplikasi diharapkan dapat berfungsi sebagai laboratorium virtual interaktif yang memudahkan pemahaman dan pembedaan karakteristik masing-masing algoritma.

## 2. METODE PENELITIAN

Penelitian ini menggunakan pendekatan rekayasa perangkat lunak yang dilaksanakan melalui tahapan analisis kebutuhan, perancangan, implementasi, dan pengujian. Bagian ini memformulasikan dasar matematis tiap algoritma yang diimplementasikan serta metode pengujian yang digunakan untuk memvalidasi fungsionalitas sistem.

### 2.1 Formulasi Algoritma Kriptografi Klasik

**Caesar Cipher** merupakan algoritma substitusi monoalfabetik yang menggeser setiap karakter alfabet sejauh *k* posisi. Untuk setiap karakter *plaintext* P_i, proses enkripsi dan dekripsi dinyatakan pada Persamaan (1) dan (2):

$$C_i = (P_i + k) \bmod 26 \tag{1}$$

$$P_i = (C_i - k + 26) \bmod 26 \tag{2}$$

dengan P_i dan C_i adalah representasi numerik karakter (A = 0, …, Z = 25) dan *k* adalah nilai pergeseran. Karakter non-alfabet tidak diubah, dan operasi modulo memastikan pergeseran membungkus (*wrap-around*) dalam rentang A–Z maupun a–z.

**Vigenère Cipher** adalah pengembangan substitusi polialfabetik yang menggunakan kata kunci sepanjang *m* karakter untuk menentukan besar pergeseran tiap posisi. Proses enkripsi dinyatakan pada Persamaan (3):

$$C_i = (P_i + K_{(i \bmod m)}) \bmod 26 \tag{3}$$

dengan K adalah deret pergeseran yang diturunkan dari karakter kunci. Kunci diulang menyesuaikan panjang *plaintext*. Pada implementasi, indeks kunci hanya bertambah ketika karakter yang diproses merupakan alfabet, sehingga penyelarasan kunci (*alignment*) tetap terjaga meski terdapat karakter non-alfabet di dalam teks.

**Rail Fence Cipher** termasuk kategori *cipher* transposisi. Karakter *plaintext* dituliskan mengikuti pola zigzag pada sejumlah *r* rel (dengan *r* ≥ 2), kemudian dibaca baris demi baris untuk menghasilkan *ciphertext*. Keamanan algoritma ini bergantung pada pengaturan ulang posisi karakter, bukan penggantian nilainya.

### 2.2 Formulasi Algoritma Kriptografi Modern dan Fungsi Hash

**AES-256-CBC** merupakan algoritma enkripsi simetris berbasis blok dengan panjang kunci 256 bit yang beroperasi pada blok data 128 bit. Pada implementasi CipherLab, kunci 32-*byte* diturunkan dari *passphrase* pengguna melalui fungsi SHA-256, sebagaimana dinyatakan pada Persamaan (4):

$$Key = \text{SHA-256}(passphrase) \tag{4}$$

Mode operasi yang digunakan adalah *Cipher Block Chaining* (CBC), di mana tiap blok *plaintext* di-XOR dengan blok *ciphertext* sebelumnya sebelum dienkripsi, sebagaimana Persamaan (5) dan (6):

$$C_0 = E_{Key}(P_0 \oplus IV) \tag{5}$$

$$C_j = E_{Key}(P_j \oplus C_{j-1}), \quad j \geq 1 \tag{6}$$

dengan *IV* (*Initialization Vector*) sepanjang 16 *byte* dibangkitkan secara acak pada tiap operasi enkripsi dan disisipkan di awal keluaran dengan format `iv:cipher` (Base64).

**Triple-DES (3DES-EDE)** diterapkan sebagai representasi keluarga algoritma DES. Algoritma ini menjalankan operasi DES sebanyak tiga kali dengan pola *Encrypt–Decrypt–Encrypt* menggunakan tiga sub-kunci, sebagaimana Persamaan (7):

$$C = E_{K_3}(D_{K_2}(E_{K_1}(P))) \tag{7}$$

Kunci 24-*byte* diturunkan dari 24 *byte* pertama keluaran SHA-256 atas *passphrase*, dengan blok 8 *byte* dan mode CBC menggunakan *IV* acak 8-*byte*. Penggunaan Triple-DES dipilih karena DES tunggal (kunci efektif 56 bit) telah dianggap tidak aman dan memerlukan *provider* legasi pada lingkungan eksekusi modern.

**SHA-256** adalah fungsi *hash* kriptografis satu arah yang memetakan masukan dengan panjang sembarang menjadi nilai ringkas 256 bit (Persamaan 8):

$$h = \text{SHA-256}(M), \quad |h| = 256 \text{ bit} \tag{8}$$

Sifat satu arah dan *collision-resistant* menjadikannya tepat untuk verifikasi integritas data. Pada sistem, operasi dekripsi terhadap SHA-256 ditolak secara eksplisit karena fungsi *hash* tidak dapat dibalik.

### 2.3 Metode Pengujian

Validasi fungsional sistem dilakukan menggunakan metode ***Black-box Testing***, yaitu pengujian yang berfokus pada kesesuaian keluaran terhadap masukan tanpa meninjau struktur kode internal. Setiap algoritma diuji dengan masukan terkontrol untuk memverifikasi: (a) ketepatan hasil enkripsi terhadap dasar matematisnya; (b) kemampuan dekripsi mengembalikan *ciphertext* menjadi *plaintext* utuh; dan (c) khusus SHA-256, pembuktian *Avalanche Effect*. Selain itu, dilakukan ***User Acceptance Test*** (UAT) untuk menilai aspek kebergunaan (*usability*) antarmuka dari sudut pandang pengguna akhir.

## 3. PERANCANGAN SISTEM

### 3.1 Arsitektur Sistem

CipherLab dibangun menggunakan arsitektur *full-stack* berbasis Next.js (App Router) dengan React dan TypeScript pada sisi klien, serta *Route Handler* Next.js sebagai lapisan *backend* yang berkomunikasi dengan basis data PostgreSQL melalui ORM Prisma. Sistem disusun ke dalam empat lapisan utama sebagaimana dirangkum pada Tabel 1.

**Tabel 1. Lapisan Arsitektur Sistem CipherLab**

| Lapisan | Tanggung Jawab |
|---------|----------------|
| Presentation (Client) | Menyajikan antarmuka, menerima input, menampilkan hasil dan animasi visualisasi. |
| Crypto Engine (Client-side) | Menjalankan komputasi kriptografi langsung di peramban tanpa mengirim *plaintext* ke server. |
| API / Service | Autentikasi pengguna dan persistensi riwayat operasi (CRUD) ter-*scope* per pengguna. |
| Data / Persistence | Menyimpan kredensial pengguna dan riwayat enkripsi/dekripsi secara permanen. |

Karakteristik utama arsitektur ini adalah pelaksanaan seluruh proses enkripsi, dekripsi, dan *hashing* pada sisi klien melalui modul terpadu. *Plaintext* dan kunci tidak pernah dikirim ke server; server hanya menyimpan hasil akhir untuk keperluan riwayat sehingga risiko kebocoran data sensitif dalam transit dapat ditekan. Antarmuka kriptografi terpadu menyediakan dua fungsi tunggal, yaitu `encrypt(text, algorithm, key)` dan `decrypt(text, algorithm, key)`, yang melakukan *routing* ke modul algoritma yang sesuai berikut validasi kunci spesifik tiap algoritma.

Autentikasi pengguna menggunakan strategi sesi berbasis *JSON Web Token* (JWT) dengan dua penyedia, yaitu Google OAuth dan kredensial email/kata sandi yang di-*hash* menggunakan `bcrypt`. Persistensi riwayat ter-*scope* per pengguna: permintaan dari pengguna anonim dikembalikan dengan status `401` dan diabaikan tanpa menampilkan galat, sedangkan pengguna terautentikasi memperoleh akses penuh untuk melihat, menyimpan, dan menghapus riwayat operasinya.

### 3.2 Algoritma yang Didukung

Sistem mendukung enam algoritma yang merepresentasikan empat kategori kriptografi, sebagaimana dirangkum pada Tabel 2.

**Tabel 2. Algoritma Kriptografi yang Didukung**

| Algoritma | Tipe | Jenis Kunci |
|-----------|------|-------------|
| Caesar Cipher | Substitusi | Angka *shift* |
| Vigenère Cipher | Substitusi polialfabetik | Kata kunci (huruf) |
| Rail Fence Cipher | Transposisi | Jumlah rel (≥ 2) |
| AES-256-CBC | Simetris modern | *Passphrase* |
| Triple-DES (3DES-EDE) | Simetris klasik | *Passphrase* |
| SHA-256 | *Hash* satu arah | — |

### 3.3 Alur Proses dan Pemodelan Fungsional

Alur proses utama dimulai ketika pengguna memilih algoritma, memasukkan teks dan kunci, lalu menekan tombol Encrypt atau Decrypt. Sistem memvalidasi kelengkapan teks, ketersediaan kunci, dan kesesuaian format kunci terhadap algoritma terpilih. Apabila validasi gagal, sistem menampilkan pesan galat dan membatalkan operasi. Apabila valid, sistem memanggil fungsi terpadu, menampilkan hasil di antarmuka, dan—khusus pengguna terautentikasi—menyimpan hasil ke basis data riwayat.

Kebutuhan fungsional dimodelkan melalui *use case diagram* yang melibatkan tiga aktor, yaitu Pengguna Anonim, Pengguna Terautentikasi, dan Google OAuth Provider sebagai sistem eksternal. Pengguna Anonim dapat memakai seluruh fitur kriptografi dan visualisasi, namun hasil operasinya tidak disimpan. Pengguna Terautentikasi mewarisi seluruh kemampuan tersebut dengan tambahan kemampuan mengelola riwayat. Operasi penyimpanan riwayat di-*include* oleh proses enkripsi/dekripsi/hash, tetapi hanya tereksekusi penuh apabila pengguna telah masuk.

> **[PERLU DIKONFIRMASI]** Diagram arsitektur (Gambar 1), *flowchart* proses (Gambar 2), dan *use case diagram* (Gambar 3) tersedia dalam bentuk diagram Mermaid pada [`docs/BAB-III-Perancangan-Sistem.md`](docs/BAB-III-Perancangan-Sistem.md) dan [`docs/Use-Case-Diagram.md`](docs/Use-Case-Diagram.md). Diagram-diagram tersebut perlu dirender menjadi gambar (hitam-putih, dapat dibaca jelas) sesuai ketentuan template sebelum naskah final.

## 4. HASIL DAN PEMBAHASAN

Bagian ini memaparkan hasil pengujian *Black-box* terhadap keenam algoritma serta pembahasan kesesuaiannya dengan dasar teori.

### 4.1 Pengujian Kriptografi Klasik

Pengujian terhadap algoritma klasik membuktikan ketepatan operasi substitusi dan transposisi. Hasil pengujian dirangkum pada Tabel 3.

**Tabel 3. Hasil Pengujian Algoritma Kriptografi Klasik**

| Algoritma | Masukan | Kunci | Keluaran |
|-----------|---------|-------|----------|
| Caesar Cipher | INFORMATIKA | 3 | LQIRUPDWLND |
| Vigenère Cipher | MAHASISWA | KEY | WEFKWGCAY |
| Rail Fence Cipher | (teks uji) | — | SEMAITMEAANSKN |

Pada Caesar Cipher, masukan `INFORMATIKA` dengan pergeseran 3 menghasilkan `LQIRUPDWLND`, yang sesuai dengan Persamaan (1). Pada Vigenère Cipher, masukan `MAHASISWA` dengan kunci `KEY` menghasilkan `WEFKWGCAY`; keselarasan pengulangan kunci sepanjang *plaintext* terbukti tepat sesuai Persamaan (3). Pada Rail Fence Cipher, pola transposisi zigzag terbukti benar dengan keluaran `SEMAITMEAANSKN`. Pada seluruh algoritma klasik, karakter non-alfabet diperlakukan secara konsisten dan proses dekripsi berhasil mengembalikan pesan ke bentuk aslinya tanpa pergeseran penyelarasan (*alignment shift*).

### 4.2 Pengujian Kriptografi Modern

Pengujian algoritma modern (AES-256-CBC dan Triple-DES) membuktikan bahwa sistem mampu memproses data per blok, menambahkan *padding*, menurunkan kunci dari *passphrase*, serta membangkitkan *IV* acak pada tiap operasi. Pengujian putaran penuh (*round-trip*) menunjukkan bahwa *ciphertext* berhasil dikembalikan menjadi *plaintext* utuh ketika proses dekripsi menggunakan *passphrase* yang sesuai. Penggunaan *IV* acak menyebabkan *ciphertext* berbeda pada tiap operasi meskipun *plaintext* dan kunci identik, sehingga memperkuat keamanan terhadap analisis pola. Apabila pemisah *IV* tidak ditemukan pada masukan dekripsi, sistem melempar galat *"Invalid encrypted format"* sebagai mekanisme penanganan kesalahan.

### 4.3 Pengujian Fungsi Hash dan Avalanche Effect

Pengujian SHA-256 membuktikan sifat satu arah fungsi *hash*: upaya dekripsi terhadap nilai *hash* ditolak secara eksplisit oleh sistem. Lebih lanjut, pengujian berhasil mendemonstrasikan ***Avalanche Effect***, yaitu penambahan satu karakter spasi pada masukan mengubah nilai *hash* keluaran secara menyeluruh (perubahan mendekati 100% pada bit keluaran). Karakteristik ini membuktikan kelayakan SHA-256 untuk verifikasi integritas data, karena modifikasi sekecil apa pun pada data akan terdeteksi melalui perbedaan nilai *hash* yang signifikan.

### 4.4 Pengujian Penerimaan Pengguna

Berdasarkan hasil *User Acceptance Test* (UAT), antarmuka aplikasi dinilai *user-friendly*, memiliki navigasi yang jelas antaralgoritma, serta kinerja yang cepat berkat eksekusi *client-side*. Hasil ini menunjukkan bahwa CipherLab efektif berfungsi sebagai laboratorium virtual interaktif untuk memvisualisasikan dan membedakan karakteristik algoritma substitusi, transposisi, enkripsi simetris, dan fungsi *hash*. Aplikasi juga telah berhasil di-*deploy* secara publik dan dapat diakses melalui jaringan internet.

> **[PERLU DIKONFIRMASI]** Data UAT (jumlah responden, butir pertanyaan, dan skor kuantitatif, mis. skala Likert atau persentase) belum tersedia. Apabila ada, mohon dilampirkan agar Subbab 4.4 dapat menyajikan tabel hasil yang konkret dan tidak sekadar deskriptif.

## 5. KESIMPULAN

Aplikasi web "CipherLab" berhasil dirancang dan dibangun sebagai media demonstrasi keamanan data menggunakan arsitektur *full-stack* berbasis Next.js, React, dan TypeScript, serta telah di-*deploy* secara publik sehingga dapat diakses dari mana saja. Logika lima algoritma kriptografi beserta satu fungsi *hash*—Caesar Cipher, Vigenère Cipher, Rail Fence Cipher, AES-256, Triple-DES, dan SHA-256—telah diimplementasikan secara akurat dengan seluruh komputasi dijalankan pada sisi klien, sehingga proses berjalan *real-time* tanpa mengirim data sensitif ke server.

Hasil pengujian *Black-box* membuktikan setiap algoritma bekerja sesuai dasar matematisnya: kriptografi klasik akurat dalam pergeseran dan transposisi karakter, kriptografi modern mampu memproses data per blok dan mengembalikan *ciphertext* menjadi *plaintext* utuh, serta SHA-256 terbukti satu arah dan mendemonstrasikan *Avalanche Effect*. Berdasarkan *User Acceptance Test*, aplikasi dinilai *user-friendly* dengan navigasi jelas dan kinerja cepat, sehingga terbukti efektif sebagai laboratorium virtual interaktif untuk membedakan karakteristik algoritma substitusi, transposisi, enkripsi simetris, dan fungsi *hash*.

Penelitian ini masih memiliki ruang pengembangan, antara lain memperluas objek enkripsi ke berkas dokumen dan media, menambahkan dukungan algoritma kriptografi asimetris seperti RSA atau ECC, melengkapi modul analisis serangan kriptoanalisis sederhana sebagai sarana edukasi, serta menambahkan fitur ekspor hasil dan riwayat operasi.

## DAFTAR PUSTAKA

> **[PERLU DIKONFIRMASI]** Template JTIIK mensyaratkan pustaka yang benar-benar dirujuk dalam naskah, diutamakan terbitan 5 tahun terakhir, dengan sumber non-jurnal (buku/standar) tidak melebihi 20%. Daftar di bawah adalah **kandidat rujukan** untuk sitasi yang telah saya sisipkan di teks (Stallings, 2017; Daemen & Rijmen, 2002; NIST, 2015). Saya tidak menambahkan rujukan jurnal fiktif. Mohon verifikasi, lengkapi, dan tambahkan rujukan jurnal/konferensi terbaru yang relevan sebelum naskah final.

DAEMEN, J. & RIJMEN, V., 2002. *The Design of Rijndael: AES — The Advanced Encryption Standard*. Berlin: Springer-Verlag.

NIST (National Institute of Standards and Technology), 2015. *Secure Hash Standard (SHS)*. FIPS PUB 180-4. Gaithersburg: U.S. Department of Commerce.

STALLINGS, W., 2017. *Cryptography and Network Security: Principles and Practice*. 7th ed. Harlow: Pearson Education.

---

## Catatan Penyusun untuk Penulis (bukan bagian naskah)

1. **Koreksi data dari kode sumber.** Abstrak/judul lama menyebut "Crypto-JS"; kode sumber ([`src/lib/crypto/aes.ts`](src/lib/crypto/aes.ts:8), [`src/lib/crypto/sha256.ts`](src/lib/crypto/sha256.ts:7)) menggunakan modul `crypto` bawaan Node.js (`createCipheriv`, `createHash`) dan [`package.json`](package.json:12) tidak memuat dependensi `crypto-js`. Draf telah memakai istilah netral "modul kriptografi bawaan platform". Mohon konfirmasi apakah istilah ini dipertahankan.
2. **DES vs Triple-DES.** Judul menyebut "DES"; implementasi ([`src/lib/crypto/des.ts`](src/lib/crypto/des.ts:18)) memakai `des-ede3-cbc` (Triple-DES). Draf menjelaskan ini secara eksplisit. Judul tetap dipertahankan sesuai versi Anda agar konsisten dengan submission; bila perlu, judul dapat diubah menjadi "3DES".
3. **Data yang masih ditunggu:** alamat email penulis + penanda korespondensi (\*); data kuantitatif UAT; rendering gambar diagram (arsitektur, *flowchart*, *use case*); serta daftar pustaka final (terutama rujukan jurnal 5 tahun terakhir).
4. **Persamaan matematika** ditulis dalam notasi LaTeX bernomor; saat dipindah ke template Word JTIIK, gunakan Equation Editor/MathType sesuai ketentuan, dengan nomor rata kanan kolom.
5. **Contoh Rail Fence** (`SEMAITMEAANSKN`) diambil apa adanya dari [`docs/BAB-V-Penutup.md`](docs/BAB-V-Penutup.md:12); teks masukan uji tidak dinyatakan eksplisit di sumber, sehingga kolom "Masukan" pada Tabel 3 saya tandai sebagai "(teks uji)". Mohon lengkapi bila ingin ditampilkan.

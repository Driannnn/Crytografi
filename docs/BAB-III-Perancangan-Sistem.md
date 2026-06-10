# BAB III PERANCANGAN SISTEM

Bab ini menguraikan rancangan sistem aplikasi **CipherLab**, sebuah aplikasi web edukatif untuk melakukan enkripsi, dekripsi, dan visualisasi algoritma kriptografi. Perancangan dibagi menjadi tiga bagian utama: arsitektur sistem secara keseluruhan, perancangan alur algoritma proses enkripsi dan dekripsi, serta pemodelan kebutuhan fungsional melalui *use case diagram*.

---

## 3.1 Arsitektur Sistem Aplikasi CipherLab

CipherLab dibangun menggunakan arsitektur *full-stack* berbasis **Next.js 16 (App Router)** dengan **React 19** dan **TypeScript** pada sisi *client*, serta *Route Handler* Next.js sebagai lapisan *backend* yang berkomunikasi dengan basis data **PostgreSQL** melalui ORM **Prisma 7**. Seluruh antarmuka dirender pada sisi *client* (`'use client'`) dalam bentuk *Single Page Application* (SPA) dengan navigasi berbasis *tab*.

### 3.1.1 Lapisan Arsitektur

Sistem disusun ke dalam empat lapisan utama:

| Lapisan | Komponen | Tanggung Jawab |
|---------|----------|----------------|
| **Presentation (Client)** | `Navbar`, `HeroSection`, `CryptoForm`, `VisualizeSection`, `HistorySection`, `AboutSection`, `AuthGate`, `LoginForm` | Menyajikan antarmuka pengguna, menerima input, menampilkan hasil dan animasi visualisasi. |
| **Crypto Engine (Client-side)** | Modul `src/lib/crypto/*` (`caesar`, `vigenere`, `railfence`, `aes`, `des`, `sha256`) dengan antarmuka terpadu `encrypt()` / `decrypt()` | Menjalankan komputasi kriptografi langsung di peramban tanpa mengirim *plaintext* ke server. |
| **API / Service** | *Route Handler* `/api/history`, `/api/auth/register`, `/api/auth/[...nextauth]` | Autentikasi pengguna dan persistensi riwayat operasi (CRUD) yang ter-*scope* per pengguna. |
| **Data / Persistence** | Prisma Client + PostgreSQL (model `User`, `Account`, `Session`, `CryptoHistory`) | Menyimpan kredensial pengguna dan riwayat enkripsi/dekripsi secara permanen. |

### 3.1.2 Diagram Arsitektur

```mermaid
flowchart TB
    subgraph Client["CLIENT — Browser (Next.js + React 19)"]
        UI["UI Components\n(Navbar, CryptoForm,\nVisualizeSection, HistorySection)"]
        ENGINE["Crypto Engine\nsrc/lib/crypto/*\n(Caesar, Vigenère, Rail Fence,\nAES-256, 3DES, SHA-256)"]
        STORE["History Store (Zustand)\nfetch / addRecord / clearHistory"]
        AUTHCTX["AuthProvider\n(next-auth/react Session)"]
    end

    subgraph Server["SERVER — Next.js Route Handlers"]
        AUTHAPI["/api/auth/*\nNextAuth (JWT)\n+ /register (bcrypt)"]
        HISTAPI["/api/history\nGET / POST / DELETE\n(scoped by userId)"]
    end

    subgraph DB["DATABASE — PostgreSQL (Prisma 7)"]
        T1[("users")]
        T2[("accounts / sessions")]
        T3[("crypto_history")]
    end

    UI --> ENGINE
    ENGINE -->|hasil operasi| STORE
    STORE -->|POST/GET/DELETE| HISTAPI
    AUTHCTX -->|signIn/signOut| AUTHAPI
    HISTAPI -->|Prisma Client| T3
    AUTHAPI -->|Prisma Client| T1
    AUTHAPI -->|Prisma Client| T2
    HISTAPI -. validasi sesi .-> AUTHAPI
```

### 3.1.3 Karakteristik Desain Arsitektur

1. **Komputasi kriptografi di sisi *client*.** Seluruh proses enkripsi, dekripsi, dan *hashing* dijalankan di peramban melalui modul `src/lib/crypto`. *Plaintext* dan kunci tidak pernah dikirim ke server, sehingga server hanya menyimpan hasil akhir untuk keperluan riwayat. Pendekatan ini mengurangi risiko kebocoran data sensitif dalam transit.

2. **Antarmuka kriptografi terpadu.** Berkas `src/lib/crypto/index.ts` menyediakan dua fungsi tunggal, `encrypt(text, algorithm, key)` dan `decrypt(text, algorithm, key)`, yang melakukan *routing* ke modul algoritma yang tepat berdasarkan tipe `AlgorithmType`. Setiap algoritma menjalankan validasi kunci spesifik (mis. kunci Caesar harus numerik, kunci Vigenère harus alfabetik, Rail Fence ≥ 2).

3. **Autentikasi berbasis JWT.** Autentikasi menggunakan **NextAuth v4** dengan strategi sesi *JWT* (bukan *database session*). Tersedia dua penyedia: **Google OAuth** dan **Credentials (email/password)** dengan *hashing* `bcrypt` (cost 10). Identitas pengguna (`user.id`) disisipkan ke dalam *token* sehingga setiap permintaan API dapat di-*scope* tanpa *round-trip* tambahan ke basis data.

4. **Persistensi riwayat ter-*scope* per pengguna.** *Endpoint* `/api/history` menolak permintaan anonim dengan status `401` dan hanya mengembalikan atau menghapus catatan milik pengguna yang sedang masuk (`where: { userId }`). Pengguna anonim tetap dapat melakukan enkripsi secara lokal, hanya saja hasilnya tidak dipersistensi.

5. **Manajemen *state* riwayat dengan Zustand.** *Store* `useHistoryStore` mengelola pemuatan (`fetchHistory`), penambahan (`addRecord`), dan penghapusan (`clearHistory`) riwayat, serta menangani status `401` sebagai keadaan "anonim" yang wajar tanpa menampilkan galat.

### 3.1.4 Algoritma Kriptografi yang Didukung

| Algoritma | Tipe | Jenis Kunci | Catatan Implementasi |
|-----------|------|-------------|----------------------|
| Caesar Cipher | Substitusi | Angka *shift* | Formula `(p + k) mod 26`, karakter non-alfabet tidak diubah. |
| Vigenère Cipher | Substitusi polialfabetik | Kata kunci (huruf) | Kunci diulang sepanjang teks. |
| Rail Fence Cipher | Transposisi | Jumlah rel (≥ 2) | Pola zigzag, dibaca baris demi baris. |
| AES-256-CBC | Simetris modern | *Passphrase* | Kunci 32-byte diturunkan via SHA-256, IV acak 16-byte di-*prepend* (`iv:cipher`). |
| 3DES-EDE (Triple DES) | Simetris klasik | *Passphrase* | Kunci 24-byte, 16 ronde Feistel × 3, mode CBC. |
| SHA-256 | *Hash* satu arah | — | Hanya operasi *hash*; dekripsi ditolak secara eksplisit. |

---

## 3.2 Perancangan Alur Algoritma (Flowchart Proses Enkripsi dan Dekripsi)

Bagian ini menjelaskan alur proses utama saat pengguna melakukan enkripsi atau dekripsi melalui komponen `CryptoForm`, mulai dari input hingga penyimpanan riwayat.

### 3.2.1 Flowchart Proses Utama (Enkripsi / Dekripsi)

```mermaid
flowchart TD
    A([Mulai]) --> B[Pengguna memilih algoritma]
    B --> C[Input teks dan kunci]
    C --> D{Tekan tombol\nEncrypt / Decrypt}
    D --> E{Teks kosong?}
    E -- Ya --> E1[Tampilkan galat:\n'Please enter text']
    E1 --> C
    E -- Tidak --> F{Algoritma butuh kunci\n& kunci kosong?}
    F -- Ya --> F1[Tampilkan galat:\n'Key is required']
    F1 --> C
    F -- Tidak --> G{Validasi format kunci\nsesuai algoritma}
    G -- Tidak valid --> G1[Tampilkan galat\nformat kunci]
    G1 --> C
    G -- Valid --> H{Mode operasi?}
    H -- Encrypt --> I[Panggil encrypt text, algorithm, key]
    H -- Decrypt --> J[Panggil decrypt text, algorithm, key]
    I --> K[Routing ke modul algoritma\nvia src/lib/crypto/index.ts]
    J --> K
    K --> L{Operasi berhasil?}
    L -- Tidak --> L1[Tangkap error\nTampilkan pesan]
    L1 --> M([Selesai])
    L -- Ya --> N[Tampilkan hasil di UI]
    N --> O{Pengguna terautentikasi?}
    O -- Ya --> P[addRecord -> POST /api/history\nsimpan ke crypto_history]
    O -- Tidak --> Q[Status 401 diabaikan\nhasil tidak dipersistensi]
    P --> R[Perbarui History Store\n& tampilkan toast sukses]
    Q --> R
    R --> M
```

### 3.2.2 Flowchart Validasi Kunci per Algoritma

Setiap algoritma memiliki aturan validasi kunci tersendiri yang dijalankan baik di sisi UI (`CryptoForm`) maupun di lapisan *engine* (`index.ts`):

```mermaid
flowchart TD
    A([Validasi Kunci]) --> B{Algoritma?}
    B -- Caesar --> C{Kunci angka?}
    C -- Tidak --> C1[Galat: kunci harus angka]
    C -- Ya --> OK
    B -- Vigenère --> D{Kunci huruf saja?}
    D -- Tidak --> D1[Galat: kunci harus alfabet]
    D -- Ya --> OK
    B -- Rail Fence --> E{Kunci angka >= 2?}
    E -- Tidak --> E1[Galat: rel minimal 2]
    E -- Ya --> OK
    B -- AES / DES --> F{Panjang kunci >= 1?}
    F -- Tidak --> F1[Galat: passphrase wajib]
    F -- Ya --> OK
    B -- SHA-256 --> G[Tanpa kunci]
    G --> OK([Lolos validasi])
```

### 3.2.3 Flowchart Proses Enkripsi AES-256-CBC (Detail)

Sebagai contoh algoritma simetris modern, berikut alur internal modul `src/lib/crypto/aes.ts`:

```mermaid
flowchart TD
    A([Mulai Enkripsi AES]) --> B{Panjang kunci >= 1?}
    B -- Tidak --> B1[Throw Error]
    B -- Ya --> C[Derive key:\nSHA-256 passphrase -> 32 byte]
    C --> D[Generate IV acak 16 byte]
    D --> E[createCipheriv aes-256-cbc, key, iv]
    E --> F[update teks UTF-8 -> Base64]
    F --> G[final -> gabungkan blok]
    G --> H[Format keluaran:\nivBase64 : cipherBase64]
    H --> I([Selesai])
```

Pada proses **dekripsi**, alur dibalik: keluaran dipisah berdasarkan pemisah titik dua (`:`) menjadi IV dan *ciphertext*, kunci diturunkan ulang dari *passphrase* yang sama, lalu `createDecipheriv` mengembalikan *plaintext*. Apabila pemisah IV tidak ditemukan, sistem melempar galat *"Invalid encrypted format"*.

### 3.2.4 Catatan Khusus SHA-256

SHA-256 merupakan fungsi *hash* satu arah. Pada fungsi `decrypt`, pemilihan algoritma `sha256` secara eksplisit melempar galat *"SHA-256 is a one-way hash function and cannot be decrypted"*, sehingga pengguna tidak dapat melakukan dekripsi terhadap nilai *hash*.

---

## 3.3 Use Case Diagram Sistem

Bagian ini memodelkan kebutuhan fungsional sistem CipherLab berdasarkan interaksi aktor dengan fitur yang tersedia.

### 3.3.1 Identifikasi Aktor

| Aktor | Deskripsi |
|-------|-----------|
| **Pengguna Anonim (Guest)** | Pengunjung yang belum masuk. Dapat menggunakan seluruh fitur kriptografi dan visualisasi, tetapi hasil operasinya tidak disimpan. |
| **Pengguna Terautentikasi (Registered User)** | Pengguna yang masuk melalui Google OAuth atau email/password. Memperoleh akses penuh termasuk penyimpanan dan pengelolaan riwayat. |
| **Google OAuth Provider** | Aktor sistem eksternal yang menangani autentikasi melalui akun Google. |

### 3.3.2 Use Case Diagram

```mermaid
flowchart LR
    Guest([Pengguna Anonim])
    User([Pengguna Terautentikasi])
    Google[[Google OAuth Provider]]

    subgraph System["Sistem CipherLab"]
        UC1((Memilih Algoritma))
        UC2((Mengenkripsi Teks))
        UC3((Mendekripsi Teks))
        UC4((Menghasilkan Hash SHA-256))
        UC5((Memvisualisasikan Algoritma))
        UC6((Menyalin Hasil ke Clipboard))
        UC7((Mendaftar Akun))
        UC8((Masuk / Login))
        UC9((Keluar / Logout))
        UC10((Melihat Riwayat))
        UC11((Menyimpan Riwayat))
        UC12((Menghapus Riwayat))
        UC13((Melihat Informasi Algoritma))
    end

    Guest --- UC1
    Guest --- UC2
    Guest --- UC3
    Guest --- UC4
    Guest --- UC5
    Guest --- UC6
    Guest --- UC7
    Guest --- UC8
    Guest --- UC13

    User --- UC1
    User --- UC2
    User --- UC3
    User --- UC4
    User --- UC5
    User --- UC6
    User --- UC9
    User --- UC10
    User --- UC11
    User --- UC12
    User --- UC13

    UC8 -. extend .-> Google
    UC2 -. include .-> UC11
    UC3 -. include .-> UC11
    UC4 -. include .-> UC11
    UC10 -. requires login .-> UC8
```

> Catatan: *Use case* `Menyimpan Riwayat` (UC11) di-*include* oleh operasi enkripsi/dekripsi/hash, namun hanya tereksekusi penuh apabila pengguna terautentikasi; bagi pengguna anonim, permintaan penyimpanan dikembalikan dengan status `401` dan diabaikan.

### 3.3.3 Deskripsi Use Case Utama

**UC2 — Mengenkripsi Teks**

| Aspek | Keterangan |
|-------|-----------|
| Aktor | Pengguna Anonim / Terautentikasi |
| Prakondisi | Pengguna telah memilih algoritma dan mengisi teks (serta kunci bila diperlukan). |
| Alur Utama | (1) Pengguna menekan tombol *Encrypt*; (2) sistem memvalidasi teks dan kunci; (3) sistem memanggil `encrypt()` dan melakukan *routing* ke modul algoritma; (4) hasil ditampilkan; (5) bila terautentikasi, hasil disimpan ke `crypto_history`. |
| Alur Alternatif | Validasi gagal → sistem menampilkan pesan galat dan membatalkan operasi. |
| Pascakondisi | *Ciphertext* tampil di UI; *toast* sukses muncul; riwayat diperbarui (jika login). |

**UC8 — Masuk / Login**

| Aspek | Keterangan |
|-------|-----------|
| Aktor | Pengguna Anonim, Google OAuth Provider |
| Prakondisi | Pengguna belum memiliki sesi aktif. |
| Alur Utama | (1) Pengguna memilih metode (Google atau email/password); (2) NextAuth memverifikasi kredensial — `bcrypt.compare` untuk email/password atau alur OAuth untuk Google; (3) `user.id` disisipkan ke *token* JWT; (4) sesi aktif dibuat. |
| Alur Alternatif | Kredensial salah / akun OAuth tanpa *password* → autentikasi ditolak dengan pesan generik *"invalid credentials"*. |
| Pascakondisi | Sesi pengguna aktif; fitur riwayat terbuka melalui `AuthGate`. |

**UC10 — Melihat Riwayat**

| Aspek | Keterangan |
|-------|-----------|
| Aktor | Pengguna Terautentikasi |
| Prakondisi | Pengguna telah masuk (dijaga oleh komponen `AuthGate`). |
| Alur Utama | (1) Pengguna membuka *tab* History; (2) `fetchHistory` memanggil `GET /api/history`; (3) server mengembalikan catatan milik pengguna terurut berdasarkan `createdAt` menurun; (4) daftar riwayat ditampilkan. |
| Alur Alternatif | Pengguna anonim membuka *tab* History → `AuthGate` menampilkan formulir login alih-alih riwayat. |
| Pascakondisi | Daftar riwayat operasi kriptografi tampil di UI. |

---

## Ringkasan Bab

Bab III telah memaparkan rancangan sistem CipherLab dari tiga sudut pandang: **arsitektur** yang memisahkan komputasi kriptografi di sisi *client* dari persistensi dan autentikasi di sisi server; **alur algoritma** enkripsi/dekripsi beserta validasi kunci dan penanganan kasus khusus SHA-256; serta **use case diagram** yang memodelkan interaksi tiga aktor dengan fitur-fitur sistem. Rancangan ini menjadi dasar bagi implementasi yang dibahas pada bab berikutnya.

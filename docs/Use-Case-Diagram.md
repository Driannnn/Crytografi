# Use Case Diagram Sistem CipherLab

Dokumen ini memuat *use case diagram* sistem CipherLab dalam satu diagram tunggal yang disederhanakan agar mudah dibaca dan tidak terjadi garis yang saling bertabrakan. Penyederhanaan dilakukan dengan menerapkan **generalisasi aktor**: Pengguna Terautentikasi mewarisi seluruh kemampuan Pengguna Anonim, sehingga setiap aktor cukup terhubung ke use case yang benar-benar khas miliknya.

---

## 1. Identifikasi Aktor

| Aktor | Deskripsi |
|-------|-----------|
| **Pengguna Anonim** | Pengunjung yang belum masuk. Dapat memakai seluruh fitur kriptografi dan visualisasi, namun hasil operasi tidak disimpan. |
| **Pengguna Terautentikasi** | Pengguna yang sudah masuk (Google atau email/password). Mewarisi semua kemampuan Pengguna Anonim, ditambah pengelolaan riwayat. |
| **Google OAuth** | Sistem eksternal yang menangani autentikasi via akun Google. |

---

## 2. Use Case Diagram

Relasi *«inherits»* menandakan Pengguna Terautentikasi memiliki semua akses Pengguna Anonim, sehingga garis dari kedua aktor tidak menumpuk. Relasi *include* dipakai untuk operasi turunan "Mengelola Riwayat", dan *extend* untuk autentikasi via Google.

```mermaid
flowchart LR
    Guest([Pengguna Anonim])
    User([Pengguna Terautentikasi])
    Google[[Google OAuth]]

    subgraph PUBLIC["Fitur Umum"]
        direction TB
        U1((Mengenkripsi Teks))
        U2((Mendekripsi Teks))
        U3((Menghasilkan Hash))
        U4((Memvisualisasikan Algoritma))
        U5((Masuk / Login))
    end

    subgraph PRIVATE["Fitur Terautentikasi"]
        direction TB
        U6((Mengelola Riwayat))
        U7((Keluar / Logout))
        U6 -. include .-> R1((Melihat Riwayat))
        U6 -. include .-> R2((Menyimpan Riwayat))
        U6 -. include .-> R3((Menghapus Riwayat))
    end

    Guest --> PUBLIC
    User -. inherits .-> Guest
    User --> PRIVATE
    U5 -. extend .-> Google
```

---

## 3. Deskripsi Singkat Use Case

| Kode | Use Case | Aktor | Keterangan |
|------|----------|-------|-----------|
| UC1 | Mengenkripsi Teks | Anonim, Terautentikasi | Memproses teks dengan algoritma terpilih; hasil disimpan bila pengguna login. |
| UC2 | Mendekripsi Teks | Anonim, Terautentikasi | Mengembalikan *ciphertext* ke *plaintext* (kecuali SHA-256). |
| UC3 | Menghasilkan Hash | Anonim, Terautentikasi | Operasi SHA-256 satu arah, tanpa kunci. |
| UC4 | Memvisualisasikan Algoritma | Anonim, Terautentikasi | Menampilkan animasi langkah algoritma. |
| UC5 | Masuk / Login | Anonim | Autentikasi via Google OAuth atau email/password. |
| UC6 | Mengelola Riwayat | Terautentikasi | Melihat, menyimpan, dan menghapus riwayat operasi. |
| UC7 | Keluar / Logout | Terautentikasi | Mengakhiri sesi aktif. |

> Catatan: Penyimpanan riwayat bersifat otomatis menyertai operasi enkripsi/dekripsi/hash, tetapi hanya tereksekusi bila pengguna terautentikasi. Permintaan dari pengguna anonim dikembalikan dengan status `401` dan diabaikan tanpa galat.

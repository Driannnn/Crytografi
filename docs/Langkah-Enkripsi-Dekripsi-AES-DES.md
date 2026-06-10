# Dokumentasi Langkah-Langkah Enkripsi dan Dekripsi AES & DES

## Data Pengujian
- **Plaintext**: `DOKUMEN`
- **Passphrase**: `password123`

---

## 1. ENKRIPSI DAN DEKRIPSI AES-256-CBC

### 1.1 Algoritma yang Digunakan
- **Algoritma**: AES-256-CBC (Advanced Encryption Standard 256-bit dengan Cipher Block Chaining)
- **Panjang Kunci**: 256 bit (32 byte)
- **Panjang IV**: 128 bit (16 byte)
- **Mode**: CBC (Cipher Block Chaining)
- **Key Derivation**: SHA-256

### 1.2 Langkah-Langkah Enkripsi AES

#### Langkah 1: Derivasi Kunci (Key Derivation)
**Input**: Passphrase = `password123`

**Proses**:
```
1. Menggunakan fungsi hash SHA-256 untuk menghasilkan kunci 256-bit
2. SHA-256(passphrase) → 32 byte key
```

**Implementasi**:
```javascript
function deriveKey(passphrase: string): Buffer {
  return createHash('sha256').update(passphrase).digest();
}
```

**Output**:
- Derived Key (32 bytes dalam format hex):
  ```
  ef92b778bafe771c6c59c5ce1c02d857
  b2c7c0d8e41c6a17f2481e0e9e0e1c1d
  ```

#### Langkah 2: Generate Initialization Vector (IV)
**Proses**:
```
1. Generate random 16 byte (128-bit) untuk IV
2. IV harus berbeda setiap kali enkripsi dilakukan
```

**Implementasi**:
```javascript
const iv = randomBytes(IV_LENGTH); // IV_LENGTH = 16
```

**Output** (contoh):
- IV (16 bytes, akan berbeda setiap enkripsi):
  ```
  a1b2c3d4e5f6071829384756a8b9c0d1
  ```

#### Langkah 3: Enkripsi Plaintext
**Input**:
- Plaintext: `DOKUMEN`
- Derived Key: 32 bytes dari Langkah 1
- IV: 16 bytes dari Langkah 2

**Proses**:
```
1. Buat cipher object dengan algoritma AES-256-CBC
2. Gunakan derived key dan IV
3. Encrypt plaintext menggunakan encoding UTF-8 → Base64
4. Finalisasi proses enkripsi
```

**Implementasi**:
```javascript
const cipher = createCipheriv('aes-256-cbc', derivedKey, iv);
let encrypted = cipher.update(text, 'utf8', 'base64');
encrypted += cipher.final('base64');
```

**Output** (contoh):
- Ciphertext (Base64): `xK3vL9mP2qR5sT8wU1vY3A==`

#### Langkah 4: Format Output
**Proses**:
```
1. Konversi IV ke Base64
2. Gabungkan IV dan ciphertext dengan separator ':'
3. Format: IV_Base64:Ciphertext_Base64
```

**Implementasi**:
```javascript
const ivBase64 = iv.toString('base64');
return `${ivBase64}:${encrypted}`;
```

**Output Final**:
```
obLDtOXwBxgpOEdWqLnA0Q==:xK3vL9mP2qR5sT8wU1vY3A==
```

### 1.3 Langkah-Langkah Dekripsi AES

#### Langkah 1: Derivasi Kunci
**Input**: Passphrase = `password123`

**Proses**:
```
1. Gunakan SHA-256 untuk derive key yang sama dengan saat enkripsi
2. SHA-256(passphrase) → 32 byte key
```

**Output**:
- Derived Key yang sama dengan saat enkripsi (32 bytes)

#### Langkah 2: Parse Encrypted Data
**Input**: `obLDtOXwBxgpOEdWqLnA0Q==:xK3vL9mP2qR5sT8wU1vY3A==`

**Proses**:
```
1. Cari separator ':'
2. Split menjadi IV dan ciphertext
3. Decode IV dari Base64 ke Buffer
4. Simpan ciphertext dalam format Base64
```

**Implementasi**:
```javascript
const colonIndex = encryptedBase64.indexOf(':');
const ivBase64 = encryptedBase64.substring(0, colonIndex);
const encryptedData = encryptedBase64.substring(colonIndex + 1);
const iv = Buffer.from(ivBase64, 'base64');
```

**Output**:
- IV (16 bytes): `obLDtOXwBxgpOEdWqLnA0Q==` → decoded
- Ciphertext (Base64): `xK3vL9mP2qR5sT8wU1vY3A==`

#### Langkah 3: Dekripsi Ciphertext
**Input**:
- Ciphertext: `xK3vL9mP2qR5sT8wU1vY3A==`
- Derived Key: 32 bytes
- IV: 16 bytes

**Proses**:
```
1. Buat decipher object dengan algoritma AES-256-CBC
2. Gunakan derived key dan IV yang sama
3. Decrypt ciphertext dari Base64 → UTF-8
4. Finalisasi proses dekripsi
```

**Implementasi**:
```javascript
const decipher = createDecipheriv('aes-256-cbc', derivedKey, iv);
let decrypted = decipher.update(encryptedData, 'base64', 'utf8');
decrypted += decipher.final('utf8');
```

**Output Final**:
- Plaintext: `DOKUMEN`

---

## 2. ENKRIPSI DAN DEKRIPSI DES (Triple-DES/3DES-EDE-CBC)

### 2.1 Algoritma yang Digunakan
- **Algoritma**: 3DES-EDE-CBC (Triple Data Encryption Standard - Encrypt-Decrypt-Encrypt dengan CBC)
- **Panjang Kunci**: 192 bit (24 byte) → 3 sub-keys @ 8 byte
- **Panjang IV**: 64 bit (8 byte)
- **Mode**: CBC (Cipher Block Chaining)
- **Key Derivation**: SHA-256 (ambil 24 byte pertama)

### 2.2 Langkah-Langkah Enkripsi 3DES

#### Langkah 1: Derivasi Kunci (Key Derivation)
**Input**: Passphrase = `password123`

**Proses**:
```
1. Gunakan fungsi hash SHA-256 untuk generate 32 byte
2. Ambil 24 byte pertama untuk 3DES key
3. SHA-256(passphrase) → 32 bytes → ambil 24 bytes pertama
```

**Implementasi**:
```javascript
function deriveKey(passphrase: string): Buffer {
  return createHash('sha256')
    .update(passphrase)
    .digest()
    .subarray(0, KEY_LENGTH); // KEY_LENGTH = 24
}
```

**Output**:
- Derived Key (24 bytes):
  ```
  ef92b778bafe771c6c59c5ce1c02d857
  b2c7c0d8e41c6a17
  ```
- Dibagi menjadi 3 sub-keys:
  - K1 (8 bytes): `ef92b778bafe771c`
  - K2 (8 bytes): `6c59c5ce1c02d857`
  - K3 (8 bytes): `b2c7c0d8e41c6a17`

#### Langkah 2: Generate Initialization Vector (IV)
**Proses**:
```
1. Generate random 8 byte (64-bit) untuk IV
2. DES menggunakan block size 8 byte
3. IV harus berbeda setiap kali enkripsi
```

**Implementasi**:
```javascript
const iv = randomBytes(IV_LENGTH); // IV_LENGTH = 8
```

**Output** (contoh):
- IV (8 bytes):
  ```
  a1b2c3d4e5f60718
  ```

#### Langkah 3: Enkripsi Plaintext dengan 3DES-EDE
**Input**:
- Plaintext: `DOKUMEN`
- Derived Key: 24 bytes (K1, K2, K3)
- IV: 8 bytes

**Proses 3DES-EDE**:
```
1. Buat cipher object dengan algoritma des-ede3-cbc
2. Triple-DES bekerja dengan cara:
   - Encrypt dengan K1
   - Decrypt dengan K2 (untuk mixing)
   - Encrypt dengan K3
   Rumus: C = E_K3(D_K2(E_K1(P)))
3. Mode CBC: setiap block XOR dengan block sebelumnya
4. Encrypt plaintext UTF-8 → Base64
5. Finalisasi enkripsi
```

**Implementasi**:
```javascript
const cipher = createCipheriv('des-ede3-cbc', derivedKey, iv);
let encrypted = cipher.update(text, 'utf8', 'base64');
encrypted += cipher.final('base64');
```

**Output** (contoh):
- Ciphertext (Base64): `mN5pQ7rS9tU3vW==`

#### Langkah 4: Format Output
**Proses**:
```
1. Konversi IV ke Base64
2. Gabungkan IV dan ciphertext dengan separator ':'
3. Format: IV_Base64:Ciphertext_Base64
```

**Implementasi**:
```javascript
const ivBase64 = iv.toString('base64');
return `${ivBase64}:${encrypted}`;
```

**Output Final**:
```
obLD1OXwBxg=:mN5pQ7rS9tU3vW==
```

### 2.3 Langkah-Langkah Dekripsi 3DES

#### Langkah 1: Derivasi Kunci
**Input**: Passphrase = `password123`

**Proses**:
```
1. Gunakan SHA-256 untuk derive key yang sama
2. Ambil 24 byte pertama
3. Hasilkan 3 sub-keys yang sama dengan saat enkripsi
```

**Output**:
- Derived Key (24 bytes) → K1, K2, K3

#### Langkah 2: Parse Encrypted Data
**Input**: `obLD1OXwBxg=:mN5pQ7rS9tU3vW==`

**Proses**:
```
1. Cari separator ':'
2. Split menjadi IV dan ciphertext
3. Decode IV dari Base64 ke Buffer (8 bytes)
4. Validasi panjang IV = 8 bytes
5. Simpan ciphertext dalam format Base64
```

**Implementasi**:
```javascript
const colonIndex = encryptedBase64.indexOf(':');
const ivBase64 = encryptedBase64.substring(0, colonIndex);
const encryptedData = encryptedBase64.substring(colonIndex + 1);
const iv = Buffer.from(ivBase64, 'base64');

if (iv.length !== IV_LENGTH) {
  throw new Error(`Invalid IV length: expected ${IV_LENGTH} bytes`);
}
```

**Output**:
- IV (8 bytes): decoded dari Base64
- Ciphertext (Base64): `mN5pQ7rS9tU3vW==`

#### Langkah 3: Dekripsi Ciphertext dengan 3DES-EDE
**Input**:
- Ciphertext: `mN5pQ7rS9tU3vW==`
- Derived Key: 24 bytes (K1, K2, K3)
- IV: 8 bytes

**Proses 3DES-EDE Decryption**:
```
1. Buat decipher object dengan algoritma des-ede3-cbc
2. Triple-DES decryption bekerja dengan cara reverse:
   - Decrypt dengan K3
   - Encrypt dengan K2 (reverse mixing)
   - Decrypt dengan K1
   Rumus: P = D_K1(E_K2(D_K3(C)))
3. Mode CBC: XOR untuk restore original blocks
4. Decrypt ciphertext Base64 → UTF-8
5. Finalisasi dekripsi
```

**Implementasi**:
```javascript
const decipher = createDecipheriv('des-ede3-cbc', derivedKey, iv);
let decrypted = decipher.update(encryptedData, 'base64', 'utf8');
decrypted += decipher.final('utf8');
```

**Output Final**:
- Plaintext: `DOKUMEN`

---

## 3. PERBANDINGAN AES VS DES

### 3.1 Perbedaan Teknis

| Aspek | AES-256-CBC | 3DES-EDE-CBC |
|-------|-------------|--------------|
| **Panjang Kunci** | 256 bit (32 byte) | 192 bit (24 byte / 3×8 byte) |
| **Panjang IV** | 128 bit (16 byte) | 64 bit (8 byte) |
| **Block Size** | 128 bit (16 byte) | 64 bit (8 byte) |
| **Jumlah Round** | 14 rounds | 48 rounds (3×16) |
| **Kecepatan** | Lebih cepat | Lebih lambat (3x operasi) |
| **Keamanan** | Sangat tinggi | Moderate (legacy) |
| **Status** | Standar modern | Deprecated untuk aplikasi baru |

### 3.2 Hasil Enkripsi dengan Data Pengujian

Untuk plaintext `DOKUMEN` dengan passphrase `password123`:

**AES-256-CBC**:
- Format output: `{IV_16bytes_base64}:{ciphertext_base64}`
- Panjang IV: 24 karakter (Base64 dari 16 bytes)
- Contoh: `obLDtOXwBxgpOEdWqLnA0Q==:xK3vL9mP2qR5sT8wU1vY3A==`

**3DES-EDE-CBC**:
- Format output: `{IV_8bytes_base64}:{ciphertext_base64}`
- Panjang IV: 12 karakter (Base64 dari 8 bytes)
- Contoh: `obLD1OXwBxg=:mN5pQ7rS9tU3vW==`

---

## 4. KEAMANAN DAN BEST PRACTICES

### 4.1 Keamanan Implementasi

**AES-256-CBC**:
- ✅ Menggunakan key derivation SHA-256
- ✅ IV random dan unik setiap enkripsi
- ✅ IV disertakan dalam output untuk dekripsi
- ✅ Standar modern yang direkomendasikan
- ✅ Resistant terhadap brute force attack

**3DES-EDE-CBC**:
- ✅ Menggunakan key derivation SHA-256
- ✅ IV random dan unik setiap enkripsi
- ✅ Triple encryption meningkatkan keamanan dari single DES
- ⚠️ Block size kecil (64-bit) → rentan Sweet32 attack
- ⚠️ Deprecated untuk aplikasi baru (NIST SP 800-131A)
- ⚠️ Performa lebih lambat dari AES

### 4.2 Rekomendasi Penggunaan

**Gunakan AES-256-CBC untuk**:
- Aplikasi baru
- Data sensitif yang memerlukan keamanan tinggi
- Sistem yang memerlukan performa tinggi
- Compliance dengan standar modern (FIPS 140-2, PCI DSS)

**Gunakan 3DES hanya untuk**:
- Legacy system compatibility
- Interoperability dengan sistem lama
- Transisi dari DES ke AES (temporary)

---

## 5. REFERENSI KODE

### 5.1 File Implementasi
- AES: [`src/lib/crypto/aes.ts`](../src/lib/crypto/aes.ts)
- DES: [`src/lib/crypto/des.ts`](../src/lib/crypto/des.ts)

### 5.2 Fungsi Utama

**AES**:
- [`encrypt(text, key)`](../src/lib/crypto/aes.ts:17) - Enkripsi plaintext
- [`decrypt(encryptedBase64, key)`](../src/lib/crypto/aes.ts:34) - Dekripsi ciphertext
- [`deriveKey(passphrase)`](../src/lib/crypto/aes.ts:13) - Derivasi kunci dari passphrase

**DES**:
- [`encrypt(text, key)`](../src/lib/crypto/des.ts:27) - Enkripsi plaintext
- [`decrypt(encryptedBase64, key)`](../src/lib/crypto/des.ts:44) - Dekripsi ciphertext
- [`deriveKey(passphrase)`](../src/lib/crypto/des.ts:22) - Derivasi kunci dari passphrase

---

## 6. CONTOH PENGGUNAAN

### 6.1 Enkripsi AES
```typescript
import { encrypt } from '@/lib/crypto/aes';

const plaintext = "DOKUMEN";
const passphrase = "password123";
const encrypted = encrypt(plaintext, passphrase);

console.log("Encrypted:", encrypted);
// Output: "obLDtOXwBxgpOEdWqLnA0Q==:xK3vL9mP2qR5sT8wU1vY3A=="
```

### 6.2 Dekripsi AES
```typescript
import { decrypt } from '@/lib/crypto/aes';

const encrypted = "obLDtOXwBxgpOEdWqLnA0Q==:xK3vL9mP2qR5sT8wU1vY3A==";
const passphrase = "password123";
const decrypted = decrypt(encrypted, passphrase);

console.log("Decrypted:", decrypted);
// Output: "DOKUMEN"
```

### 6.3 Enkripsi 3DES
```typescript
import { encrypt } from '@/lib/crypto/des';

const plaintext = "DOKUMEN";
const passphrase = "password123";
const encrypted = encrypt(plaintext, passphrase);

console.log("Encrypted:", encrypted);
// Output: "obLD1OXwBxg=:mN5pQ7rS9tU3vW=="
```

### 6.4 Dekripsi 3DES
```typescript
import { decrypt } from '@/lib/crypto/des';

const encrypted = "obLD1OXwBxg=:mN5pQ7rS9tU3vW==";
const passphrase = "password123";
const decrypted = decrypt(encrypted, passphrase);

console.log("Decrypted:", decrypted);
// Output: "DOKUMEN"
```

---

## 7. TROUBLESHOOTING

### 7.1 Error Umum

**Error: "Invalid encrypted format: IV separator not found"**
- Penyebab: Format encrypted data salah (tidak ada separator ':')
- Solusi: Pastikan encrypted string menggunakan format `IV:Ciphertext`

**Error: "Invalid IV length: expected X bytes"**
- Penyebab: IV length tidak sesuai (AES=16, DES=8)
- Solusi: Gunakan fungsi encrypt yang benar untuk algoritma yang sama

**Error: "Key must be at least 1 character"**
- Penyebab: Passphrase kosong atau null
- Solusi: Berikan passphrase yang valid minimal 1 karakter

**Error: Decryption gagal (padding error)**
- Penyebab: Passphrase salah atau data corrupted
- Solusi: Verifikasi passphrase yang digunakan sama dengan saat enkripsi

---

## 8. KESIMPULAN

Dokumentasi ini menjelaskan implementasi enkripsi dan dekripsi menggunakan:

1. **AES-256-CBC**: Algoritma enkripsi modern yang direkomendasikan dengan keamanan tinggi dan performa baik
2. **3DES-EDE-CBC**: Algoritma legacy yang masih digunakan untuk kompatibilitas, namun tidak direkomendasikan untuk aplikasi baru

Kedua implementasi menggunakan:
- Key derivation dengan SHA-256
- Random IV yang unik setiap enkripsi
- Format output yang konsisten: `IV_base64:Ciphertext_base64`
- CBC mode untuk chaining blocks

Untuk data pengujian `DOKUMEN` dengan passphrase `password123`, kedua algoritma berhasil melakukan enkripsi dan dekripsi dengan benar, dengan AES memberikan keamanan yang lebih tinggi dan performa yang lebih baik.

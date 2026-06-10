# Security Headers Implementation

## Overview

CipherLab implements comprehensive HTTP security headers to protect against common web vulnerabilities including XSS, clickjacking, MIME sniffing, and information leakage.

## Implemented Headers

| Header | Fungsi | Prioritas | Status |
|--------|--------|-----------|--------|
| `Content-Security-Policy` | Mitigasi XSS | Sangat penting | ✅ Implemented |
| `X-Frame-Options` | Anti clickjacking | Penting | ✅ Implemented |
| `X-Content-Type-Options` | Cegah MIME sniffing | Penting | ✅ Implemented |
| `Referrer-Policy` | Lindungi info URL | Penting | ✅ Implemented |
| `Permissions-Policy` | Batasi akses browser API | Bagus ada | ✅ Implemented |
| `Strict-Transport-Security` | Paksa HTTPS | Penting | ✅ Implemented |
| `X-XSS-Protection` | XSS Protection (legacy) | Penting | ✅ Implemented |

## Configuration

All security headers are configured in [`next.config.ts`](../next.config.ts):

```typescript
async headers() {
  return [
    {
      source: '/:path*',
      headers: [
        {
          key: 'Content-Security-Policy',
          value: [
            "default-src 'self'",
            "script-src 'self' 'unsafe-eval' 'unsafe-inline'",
            "style-src 'self' 'unsafe-inline'",
            "img-src 'self' data: https:",
            "font-src 'self' data:",
            "connect-src 'self'",
            "frame-ancestors 'none'",
            "base-uri 'self'",
            "form-action 'self'"
          ].join('; ')
        },
        {
          key: 'X-Frame-Options',
          value: 'DENY'
        },
        {
          key: 'X-Content-Type-Options',
          value: 'nosniff'
        },
        {
          key: 'Referrer-Policy',
          value: 'strict-origin-when-cross-origin'
        },
        {
          key: 'Permissions-Policy',
          value: [
            'camera=()',
            'microphone=()',
            'geolocation=()',
            'interest-cohort=()'
          ].join(', ')
        },
        {
          key: 'Strict-Transport-Security',
          value: 'max-age=31536000; includeSubDomains'
        },
        {
          key: 'X-XSS-Protection',
          value: '1; mode=block'
        }
      ],
    },
  ];
}
```

## Header Details

### 1. Content-Security-Policy (CSP)

**Fungsi**: Mitigasi serangan XSS dengan mengontrol sumber resource yang diizinkan

**Konfigurasi**:
- `default-src 'self'` - Hanya izinkan resource dari domain yang sama
- `script-src 'self' 'unsafe-eval' 'unsafe-inline'` - Script hanya dari same-origin (unsafe-* diperlukan Next.js)
- `style-src 'self' 'unsafe-inline'` - Style dari same-origin dan inline
- `img-src 'self' data: https:` - Gambar dari same-origin, data URI, dan HTTPS
- `font-src 'self' data:` - Font dari same-origin dan data URI
- `connect-src 'self'` - API calls hanya ke same-origin
- `frame-ancestors 'none'` - Mencegah embedding dalam iframe
- `base-uri 'self'` - Batasi base URL
- `form-action 'self'` - Form submission hanya ke same-origin

**Catatan**: `unsafe-inline` dan `unsafe-eval` diperlukan untuk Next.js. Untuk production yang lebih ketat, gunakan nonce-based CSP.

### 2. X-Frame-Options

**Fungsi**: Anti clickjacking

**Konfigurasi**: `DENY`

Mencegah halaman dimuat dalam iframe/frame/embed/object, melindungi dari serangan clickjacking.

### 3. X-Content-Type-Options

**Fungsi**: Cegah MIME sniffing

**Konfigurasi**: `nosniff`

Memaksa browser untuk menghormati Content-Type yang dideklarasikan server, mencegah MIME confusion attacks.

### 4. Referrer-Policy

**Fungsi**: Lindungi informasi URL

**Konfigurasi**: `strict-origin-when-cross-origin`

- Same-origin requests: kirim full URL
- Cross-origin requests: hanya kirim origin (tidak ada path/query)
- Downgrade HTTPS→HTTP: tidak kirim referrer

Melindungi parameter sensitif dalam URL dari bocor ke situs eksternal.

### 5. Permissions-Policy

**Fungsi**: Batasi akses browser API

**Konfigurasi**:
```
camera=(), microphone=(), geolocation=(), interest-cohort=()
```

Menonaktifkan akses ke:
- Camera API
- Microphone API
- Geolocation API
- FLoC/Interest Cohort tracking

Mengurangi attack surface dan melindungi privasi pengguna.

### 6. Strict-Transport-Security (HSTS)

**Fungsi**: Paksa penggunaan HTTPS

**Konfigurasi**: `max-age=31536000; includeSubDomains`

- Memaksa browser menggunakan HTTPS selama 1 tahun
- Berlaku untuk semua subdomain
- **PENTING**: Hanya efektif jika aplikasi di-deploy dengan HTTPS

### 7. X-XSS-Protection

**Fungsi**: XSS Protection untuk browser lama

**Konfigurasi**: `1; mode=block`

Legacy header untuk IE, Chrome, Safari lama. Memblokir halaman jika XSS terdeteksi. Modern browsers mengabaikan ini karena sudah ada CSP.

## Verification

### Otomatis dengan Script

```bash
# Pastikan server berjalan
npm run dev

# Di terminal lain, jalankan verifikasi
npm run security:verify
```

Script akan memeriksa semua header dan menampilkan status masing-masing.

### Manual dengan Browser DevTools

1. Buka aplikasi di browser
2. Buka Developer Tools (F12)
3. Tab Network
4. Reload halaman
5. Klik request ke halaman utama
6. Tab Headers → Response Headers
7. Verifikasi semua security headers ada

### Manual dengan curl

```bash
curl -I http://localhost:3000
```

Output akan menampilkan semua response headers.

## Testing

Comprehensive security testing documented in [`Security-Testing-Documentation.md`](./Security-Testing-Documentation.md).

Test coverage:
- ✅ CSRF Protection (3 test cases)
- ✅ XSS Mitigation (7 test cases)
- ✅ SQL Injection Prevention
- ✅ HTML Injection

**Test Result**: 10/10 passed (100%)

## Production Considerations

### HTTPS Requirement

**CRITICAL**: `Strict-Transport-Security` header hanya efektif dengan HTTPS aktif.

Untuk production:
```bash
# Pastikan deploy dengan HTTPS
# Vercel/Netlify otomatis menyediakan HTTPS
# Self-hosted: gunakan Let's Encrypt atau reverse proxy (Caddy/nginx)
```

### CSP Tightening

Untuk production yang lebih ketat, pertimbangkan:

```typescript
// next.config.ts - Production CSP
{
  key: 'Content-Security-Policy',
  value: [
    "default-src 'self'",
    "script-src 'self' 'nonce-{RANDOM}'", // Gunakan nonce, hapus unsafe-*
    "style-src 'self' 'nonce-{RANDOM}'",
    "img-src 'self' data: https:",
    "font-src 'self' data:",
    "connect-src 'self' https://api.example.com", // Whitelist API eksternal
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "upgrade-insecure-requests" // Force HTTPS
  ].join('; ')
}
```

Implementasi nonce requires dynamic header generation:
```typescript
// middleware.ts
export function middleware(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const cspHeader = `script-src 'self' 'nonce-${nonce}'; ...`;
  
  const response = NextResponse.next();
  response.headers.set('Content-Security-Policy', cspHeader);
  return response;
}
```

### Monitoring

Set up CSP violation reporting:

```typescript
"report-uri /api/csp-report",
"report-to csp-endpoint"
```

Implementasi endpoint untuk log violations:
```typescript
// app/api/csp-report/route.ts
export async function POST(req: Request) {
  const report = await req.json();
  console.error('CSP Violation:', report);
  // Log to monitoring service
  return new Response('OK', { status: 200 });
}
```

## Troubleshooting

### Issue: CSP blocking legitimate resources

**Solusi**: Update CSP directive untuk allow resource tersebut

Example: Allow Google Fonts
```typescript
"font-src 'self' data: https://fonts.gstatic.com",
"style-src 'self' 'unsafe-inline' https://fonts.googleapis.com"
```

### Issue: HSTS not working

**Cause**: HSTS requires HTTPS connection

**Solusi**: 
1. Deploy dengan HTTPS enabled
2. Atau disable HSTS untuk local development:

```typescript
// next.config.ts - development only
const securityHeaders = process.env.NODE_ENV === 'production'
  ? [/* all headers including HSTS */]
  : [/* all headers except HSTS */];
```

### Issue: X-Frame-Options blocking legitimate iframe

**Solusi**: Jika perlu embed di domain tertentu:
```typescript
{
  key: 'X-Frame-Options',
  value: 'SAMEORIGIN' // Allow same-origin framing
}
```

Atau gunakan CSP frame-ancestors untuk kontrol lebih granular:
```typescript
"frame-ancestors 'self' https://trusted-domain.com"
```

## References

- [OWASP Secure Headers Project](https://owasp.org/www-project-secure-headers/)
- [MDN Web Security](https://developer.mozilla.org/en-US/docs/Web/Security)
- [Content Security Policy Reference](https://content-security-policy.com/)
- [Security Headers Scanner](https://securityheaders.com/)

## Maintenance

**Review Period**: Quarterly (setiap 3 bulan)

**Checklist**:
- [ ] Test semua headers masih aktif
- [ ] Review CSP policy untuk resource baru
- [ ] Check browser compatibility
- [ ] Update documentation jika ada perubahan
- [ ] Run security scan dengan OWASP ZAP

**Last Updated**: June 10, 2026

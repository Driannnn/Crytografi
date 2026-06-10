#!/usr/bin/env node

/**
 * Security Headers Verification Script
 * 
 * This script verifies that all required security headers are present
 * in the application's HTTP responses.
 * 
 * Usage:
 *   node scripts/verify-security-headers.js
 *   
 * Or after starting the dev server:
 *   npm run dev
 *   node scripts/verify-security-headers.js http://localhost:3000
 */

const http = require('http');
const https = require('https');
const url = require('url');

// Konfigurasi headers yang diharapkan
const EXPECTED_HEADERS = {
  'content-security-policy': {
    priority: 'Sangat Penting',
    description: 'Mitigasi XSS',
    mustContain: ["default-src 'self'", "frame-ancestors 'none'"]
  },
  'x-frame-options': {
    priority: 'Penting',
    description: 'Anti clickjacking',
    expectedValue: 'DENY'
  },
  'x-content-type-options': {
    priority: 'Penting',
    description: 'Cegah MIME sniffing',
    expectedValue: 'nosniff'
  },
  'referrer-policy': {
    priority: 'Penting',
    description: 'Lindungi info URL',
    expectedValue: 'strict-origin-when-cross-origin'
  },
  'permissions-policy': {
    priority: 'Bagus Ada',
    description: 'Batasi akses browser API',
    mustContain: ['camera=()']
  },
  'strict-transport-security': {
    priority: 'Penting',
    description: 'Paksa HTTPS',
    mustContain: ['max-age=']
  },
  'x-xss-protection': {
    priority: 'Penting',
    description: 'XSS Protection (legacy)',
    expectedValue: '1; mode=block'
  }
};

function checkHeaders(targetUrl) {
  const parsedUrl = url.parse(targetUrl);
  const client = parsedUrl.protocol === 'https:' ? https : http;

  return new Promise((resolve, reject) => {
    const request = client.get(targetUrl, (response) => {
      const headers = response.headers;
      const results = [];

      console.log('\n🔍 Verifikasi Security Headers\n');
      console.log(`Target URL: ${targetUrl}`);
      console.log(`Status: ${response.statusCode}\n`);
      console.log('─'.repeat(80));

      let allPassed = true;

      Object.entries(EXPECTED_HEADERS).forEach(([headerName, config]) => {
        const headerValue = headers[headerName.toLowerCase()];
        let status = '✅';
        let message = 'OK';

        if (!headerValue) {
          status = '❌';
          message = 'MISSING';
          allPassed = false;
        } else if (config.expectedValue && headerValue !== config.expectedValue) {
          status = '⚠️';
          message = `Expected: ${config.expectedValue}, Got: ${headerValue}`;
          allPassed = false;
        } else if (config.mustContain) {
          const missing = config.mustContain.filter(str => !headerValue.includes(str));
          if (missing.length > 0) {
            status = '⚠️';
            message = `Missing: ${missing.join(', ')}`;
            allPassed = false;
          }
        }

        results.push({
          header: headerName,
          status,
          message,
          priority: config.priority,
          description: config.description,
          value: headerValue || 'NOT PRESENT'
        });
      });

      // Tampilkan hasil
      results.forEach(result => {
        console.log(`${result.status} ${result.header.toUpperCase()}`);
        console.log(`   Prioritas: ${result.priority}`);
        console.log(`   Fungsi: ${result.description}`);
        console.log(`   Status: ${result.message}`);
        if (result.value !== 'NOT PRESENT') {
          console.log(`   Value: ${result.value.substring(0, 80)}${result.value.length > 80 ? '...' : ''}`);
        }
        console.log('');
      });

      console.log('─'.repeat(80));
      console.log(allPassed ? '\n✅ Semua security headers terpasang dengan benar!' : '\n⚠️  Ada headers yang perlu diperbaiki!');
      console.log('');

      resolve(allPassed);
    });

    request.on('error', (error) => {
      console.error('❌ Error:', error.message);
      console.error('\n💡 Pastikan server sudah berjalan dengan: npm run dev');
      reject(error);
    });

    request.setTimeout(5000, () => {
      request.destroy();
      reject(new Error('Request timeout'));
    });
  });
}

// Main execution
const targetUrl = process.argv[2] || 'http://localhost:3000';

checkHeaders(targetUrl)
  .then((passed) => {
    process.exit(passed ? 0 : 1);
  })
  .catch((error) => {
    console.error('Verification failed:', error.message);
    process.exit(1);
  });

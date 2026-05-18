'use client';

import { Shield, Github, Heart } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-[rgba(0,240,255,0.08)] bg-[rgba(5,5,16,0.9)] backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Logo & Copyright */}
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#00f0ff]" />
            <span className="font-[family-name:var(--font-orbitron)] text-sm font-semibold text-[#00f0ff]">
              CipherLab
            </span>
            <span className="text-gray-600 text-xs ml-1">© 2024</span>
          </div>

          {/* Center text */}
          <div className="flex items-center gap-1 text-gray-600 text-xs">
            <span>Powered by</span>
            <Heart className="w-3 h-3 text-[#b000ff]" />
            <span>Advanced Cryptography</span>
          </div>

          {/* Social links */}
          <div className="flex items-center gap-3">
            <a
              href="#"
              className="text-gray-600 hover:text-[#00f0ff] transition-colors"
              aria-label="GitHub"
            >
              <Github className="w-4 h-4" />
            </a>
            <a
              href="#"
              className="text-gray-600 hover:text-[#00f0ff] transition-colors"
              aria-label="Security"
            >
              <Shield className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

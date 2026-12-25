import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { digestFingerprint } from './scripts/digest-fingerprint.mjs';

export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? '/pocketgo/' : '/',
  plugins: [
    react(),
    tailwindcss(),
    {
      // NAS 발송기가 읽어 보고, 규칙이 달라졌으면 다시 배포하라고 알린다
      name: 'digest-rules',
      apply: 'build',
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'digest-rules.json',
          source: JSON.stringify({ fingerprint: digestFingerprint() }),
        });
      },
    },
  ],
});

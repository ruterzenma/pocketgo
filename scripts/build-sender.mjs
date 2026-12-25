// NAS 발송기를 파일 하나(sender/build/sender.mjs)로 묶는다: npm run build:sender
import { build } from 'esbuild';
import { digestFingerprint } from './digest-fingerprint.mjs';

await build({
  entryPoints: ['sender/src/main.ts'],
  outfile: 'sender/build/sender.mjs',
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  logLevel: 'warning',
  define: { __RULES_FINGERPRINT__: JSON.stringify(digestFingerprint()) },
});
console.log('sender/build/sender.mjs', digestFingerprint());

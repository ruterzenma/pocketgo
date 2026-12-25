import { setTimeout as sleep } from 'node:timers/promises';
import { APP_VERSION } from '../../src/version';
import { Sender } from './sender';

declare const __RULES_FINGERPRINT__: string;

const env = (name: string, fallback: string) => process.env[name]?.trim() || fallback;
const log = (message: string) => console.log(`${new Date().toISOString()} ${message}`);

const sender = new Sender(
  {
    dataDir: env('DATA_DIR', '/app/data'),
    ntfyServer: env('NTFY_SERVER', 'https://ntfy.sh'),
    feedBase: env('FEED_BASE', 'https://raw.githubusercontent.com/bigfoott/ScrapedDuck/data'),
    siteUrl: env('SITE_URL', 'https://ruterzenma.github.io/pocketgo/'),
    adminTopic: env('ADMIN_TOPIC', ''),
    mailboxUrl: env('MAILBOX_URL', '').replace(/\/+$/, ''),
    mailboxToken: env('MAILBOX_TOKEN', ''),
    rulesFingerprint: __RULES_FINGERPRINT__,
  },
  { now: () => new Date(), fetch, sleep: (ms) => sleep(ms).then(() => undefined), log }
);

let stopping = false;
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.on(signal, () => {
    if (stopping) return;
    stopping = true;
    log('끄는 중: 보내던 한 통을 마치고 꺼집니다');
    sender.stop();
  });
}

log(`포고 알림 발송기 ${APP_VERSION} 시작`);
await sender.start();
while (!stopping) {
  try {
    await sender.tick();
    await sender.sendTests();
  } catch (e) {
    log(`오류: ${e instanceof Error ? e.message : '알 수 없음'}`);
  }
  for (let i = 0; i < 30 && !stopping; i++) await sleep(1000);
}
process.exit(0);

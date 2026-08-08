// Trigger content engine manually (untuk testing / cron lokal)
import * as path from 'path';

try {
  process.loadEnvFile(path.join(process.cwd(), '.env.local'));
} catch {
  // optional
}

const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
const cronSecret = process.env.CRON_SECRET || '';
const limit = process.argv[2] || '5';

async function main() {
  const url = `${baseUrl}/api/admin/content-engine/generate?limit=${limit}`;
  console.log(`Triggering: POST ${url}`);
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${cronSecret}` }
  });
  const body = await res.text();
  console.log(`Status: ${res.status}`);
  console.log(body);
}

main().catch((e) => { console.error(e); process.exit(1); });
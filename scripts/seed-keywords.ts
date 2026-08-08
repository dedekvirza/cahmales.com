// Seed keywords (PRD v3.1 — idempotent via upsert)
import * as fs from 'fs';
import * as path from 'path';
import { Pool } from 'pg';

const pool = new Pool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: parseInt(process.env.DB_PORT || '5433'),
  database: process.env.DB_NAME || 'cahmales',
  user: process.env.DB_USER || 'cahmales_app',
  password: process.env.DB_PASSWORD,
});

async function main() {
  const data = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'scripts', 'seed-keywords.json'), 'utf-8'));

  const rows = data.keywords.map((k: any) => [
    k.keyword, k.slug, k.category, k.intent, k.volume ?? 0, k.kd ?? 0
  ]);

  console.log(`Upserting ${rows.length} keywords...`);

  const chunkSize = 50;
  let total = 0;
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const placeholders: string[] = [];
    const values: any[] = [];
    let p = 1;

    for (const r of chunk) {
      placeholders.push(`($${p},$${p+1},$${p+2},$${p+3},$${p+4},$${p+5})`);
      values.push(r[0], r[1], r[2], r[3], r[4], r[5]);
      p += 6;
    }

    try {
      await pool.query(
        `INSERT INTO seo_keywords (keyword, slug, category, search_intent, estimated_volume, keyword_difficulty)
         VALUES ${placeholders.join(',')}
         ON CONFLICT (keyword) DO UPDATE SET
           slug=EXCLUDED.slug, category=EXCLUDED.category,
           search_intent=EXCLUDED.search_intent, estimated_volume=EXCLUDED.estimated_volume,
           keyword_difficulty=EXCLUDED.keyword_difficulty`,
        values
      );
      total += chunk.length;
      console.log(`  ${i + chunk.length}/${rows.length}`);
    } catch (err) {
      console.error(`Chunk ${i}-${i + chunk.length} failed:`, (err as Error).message);
    }
  }

  console.log(`\nDone: ${total}/${rows.length} keywords seeded.`);
  await pool.end();
}

main().catch((e) => { console.error(e); process.exit(1); });

// Seed document_templates dari folder lib/ai/templates/*.json (PRD v3.1)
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
  const TEMPLATES_DIR = path.join(process.cwd(), 'lib', 'ai', 'templates');
  const files = fs.readdirSync(TEMPLATES_DIR).filter((f) => f.endsWith('.json') && f !== 'modules-index.json');

  let total = 0;
  for (const f of files) {
    const raw = fs.readFileSync(path.join(TEMPLATES_DIR, f), 'utf-8');
    const tpl = JSON.parse(raw);
    if (!tpl.slug || !tpl.category || !tpl.fields || !tpl.template_html || !tpl.ai_prompt_template) {
      console.warn(`  skip ${f}: missing required fields`);
      continue;
    }
    const row = [
      tpl.category, tpl.slug, tpl.name, tpl.description || '',
      JSON.stringify(tpl.fields), tpl.template_html, tpl.ai_prompt_template,
      tpl.seo_title || null, tpl.seo_description || null,
      tpl.seo_keywords || null, true
    ];
    try {
      await pool.query(
        `INSERT INTO document_templates
           (category, slug, name, description, fields, template_html, ai_prompt_template, seo_title, seo_description, seo_keywords, is_active)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         ON CONFLICT (slug) DO UPDATE SET
           name=EXCLUDED.name, description=EXCLUDED.description, fields=EXCLUDED.fields,
           template_html=EXCLUDED.template_html, ai_prompt_template=EXCLUDED.ai_prompt_template`,
        row
      );
      total++;
      console.log(`  OK ${tpl.slug}`);
    } catch (err) {
      console.error(`  ${f} failed:`, (err as Error).message);
    }
  }
  console.log(`\nDone: ${total} templates seeded.`);
  await pool.end();
}

main().catch((e) => { console.error(e); process.exit(1); });

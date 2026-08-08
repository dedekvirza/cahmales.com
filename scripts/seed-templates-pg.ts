// Seed 46 document templates ke Postgres
import { getClient } from '@/lib/db/shim';
// @ts-nocheck — script, bukan untuk runtime bundling
import * as fs from 'fs';
import * as path from 'path';

async function main() {
  const client = getClient();
  const templatesDir = path.join(process.cwd(), 'lib', 'ai', 'templates');
  const files = fs.readdirSync(templatesDir).filter((f) => f.endsWith('.json') && f !== 'modules-index.json');

  let inserted = 0;
  for (const f of files) {
    const raw = fs.readFileSync(path.join(templatesDir, f), 'utf-8');
    const t = JSON.parse(raw);
    if (!t?.slug) continue;

    const { error } = await client.from('document_templates')
      .insert({
        slug: t.slug,
        name: t.name,
        category: t.category,
        description: t.description,
        template_html: t.template_html,
        fields_schema: t.fields ?? [],
        seo_title: t.seo_title,
        seo_description: t.seo_description,
        seo_keywords: t.seo_keywords ?? []
      });

    if (!error) {
      inserted++;
    } else {
      console.error(`Failed ${t.slug}:`, error.message);
    }
  }

  console.log(`✅ Seeded ${inserted}/${files.length} templates`);
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
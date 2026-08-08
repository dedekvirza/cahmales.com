// Admin: templates CRUD (PRD v3.1)
import { NextRequest, NextResponse } from 'next/server';
import { query, queryOne } from '@/lib/db/client';

export const runtime = 'nodejs';

export async function GET() {
  const rows = await query('SELECT * FROM document_templates ORDER BY category LIMIT 500');
  return NextResponse.json({ templates: rows });
}

export async function POST(req: NextRequest) {
  if (!req.headers.get('authorization')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = await req.json();
  const row = await queryOne(
    'SELECT * FROM document_templates WHERE slug = $1 LIMIT 1',
    [body.slug]
  );
  if (row) {
    return NextResponse.json({ template: row });
  }
  const inserted = await queryOne(
    `INSERT INTO document_templates (category, slug, name, description, fields, template_html, ai_prompt_template)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [body.category, body.slug, body.name, body.description, JSON.stringify(body.fields), body.template_html, body.ai_prompt_template]
  );
  return NextResponse.json({ template: inserted });
}

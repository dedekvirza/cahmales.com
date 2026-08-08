import pg from 'pg';
const { Pool } = pg;

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'nissa_db',
  user: 'postgres'
});

try {
  // Test 1: Connection
  const connTest = await pool.query('SELECT NOW()');
  console.log('✓ Database connected');

  // Test 2: Check tables
  const tables = await pool.query(`
    SELECT table_name FROM information_schema.tables 
    WHERE table_schema = 'public' ORDER BY table_name
  `);
  console.log('✓ Tables created:', tables.rows.map(r => r.table_name).join(', '));

  // Test 3: Check generated_documents structure
  const cols = await pool.query(`
    SELECT column_name, data_type FROM information_schema.columns 
    WHERE table_name = 'generated_documents' ORDER BY ordinal_position
  `);
  console.log('✓ generated_documents columns:', cols.rows.map(r => `${r.column_name}:${r.data_type}`).join(', '));

  // Test 4: Check template file
  const fs = await import('fs');
  const tmpl = JSON.parse(fs.readFileSync('./lib/ai/templates/surat-lamaran-kerja.json', 'utf-8'));
  console.log('✓ Template loaded:', tmpl.slug, '-', tmpl.fields.length, 'fields');

  await pool.end();
  console.log('\n✅ All MVP checks passed!');
} catch (err) {
  console.error('✗ Error:', err.message);
  process.exit(1);
}

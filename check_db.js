import { query, queryOne } from './lib/db/client';

async function verifyDB() {
  try {
    const res = await queryOne('SELECT NOW() as time');
    console.log('✅ DB Connected:', res.time);
    const users = await query('SELECT count(*) as count FROM users');
    console.log('👤 Total Users:', users[0].count);
    const docs = await query('SELECT count(*) as count FROM generated_documents');
    console.log('📄 Total Docs:', docs[0].count);
    process.exit(0);
  } catch (err) {
    console.error('❌ DB Error:', err.message);
    process.exit(1);
  }
}

verifyDB();
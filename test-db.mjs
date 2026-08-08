import pg from 'pg';
const { Pool } = pg;

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'nissa_db',
  user: 'nissa_user',
  password: 'nissa_password',
});

try {
  const result = await pool.query('SELECT NOW()');
  console.log('✓ Database connected successfully');
  console.log('Current time from DB:', result.rows[0]);
  await pool.end();
} catch (err) {
  console.error('✗ Database connection failed:', err.message);
  process.exit(1);
}

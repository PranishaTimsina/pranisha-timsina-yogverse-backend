const pool = require('./config/db');

async function migrate() {
    try {
        await pool.query(`
            ALTER TABLE users 
            ADD COLUMN IF NOT EXISTS photo VARCHAR(255),
            ADD COLUMN IF NOT EXISTS address TEXT,
            ADD COLUMN IF NOT EXISTS phone_number VARCHAR(50),
            ADD COLUMN IF NOT EXISTS cv VARCHAR(255),
            ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'approved';
        `);
        console.log('Migration successful');
    } catch (err) {
        console.error('Migration error:', err);
    } finally {
        pool.end();
    }
}

migrate();

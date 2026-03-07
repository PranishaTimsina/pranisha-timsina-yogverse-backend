const pool = require('./config/db');

async function migrate() {
    try {
        console.log('Adding is_featured column to classes table...');
        await pool.query('ALTER TABLE classes ADD COLUMN is_featured BOOLEAN DEFAULT FALSE;');
        console.log('Migration successful.');
    } catch (err) {
        if (err.code === '42701') {
            console.log('Column already exists.');
        } else {
            console.error('Migration failed:', err.message);
        }
    } finally {
        pool.end();
    }
}

migrate();
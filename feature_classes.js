const pool = require('./config/db');

async function featureTwoClasses() {
    try {
        const res = await pool.query('SELECT id, type FROM classes ORDER BY id DESC LIMIT 2');
        if (res.rows.length > 0) {
            const ids = res.rows.map(r => r.id);
            console.log(`Setting classes ${ids.join(', ')} to featured...`);
            await pool.query('UPDATE classes SET is_featured = TRUE WHERE id = ANY($1::int[])', [ids]);
            console.log('Successfully featured classes.');
        } else {
            console.log('No classes found to feature.');
        }
    } catch (err) {
        console.error('Error featuring classes:', err.message);
    } finally {
        pool.end();
    }
}

featureTwoClasses();
const { Pool } = require('pg');
const p = new Pool({ host: 'localhost', user: 'postgres', password: 'postgres', database: 'yogverse_db', port: 5432 });
p.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name='classes' ORDER BY ordinal_position")
    .then(r => { r.rows.forEach(row => console.log(row.column_name, ':', row.data_type)); p.end(); })
    .catch(e => { console.error(e.message); p.end(); });

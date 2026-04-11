const p = require('./config/db');
p.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name='users' ORDER BY ordinal_position")
    .then(r => { r.rows.forEach(row => console.log(row.column_name, ':', row.data_type)); p.end(); })
    .catch(e => { console.error(e.message); p.end(); });

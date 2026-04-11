const { Client } = require('pg');
const fs = require('fs');
const client = new Client({ user: 'postgres', password: 'postgres', host: 'localhost', database: 'yogverse_db', port: 5432 });
client.connect();
client.query("SELECT t.typname, e.enumlabel FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid", (err, res) => {
    if(err) console.error(err);
    else {
        const enums = {};
        res.rows.forEach(r => {
            if (!enums[r.typname]) enums[r.typname] = [];
            enums[r.typname].push(r.enumlabel);
        });
        fs.writeFileSync('all_enums.json', JSON.stringify(enums, null, 2));
    }
    client.end();
});

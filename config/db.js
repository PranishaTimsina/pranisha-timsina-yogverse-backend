const { Pool, types } = require('pg');
require('dotenv').config();

types.setTypeParser(1082, (val) => val);
types.setTypeParser(1184, (val) => val ? val.substring(0, 10) : val);
types.setTypeParser(1114, (val) => val ? val.substring(0, 10) : val);

const pool = new Pool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT,
});

module.exports = pool;

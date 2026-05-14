const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'autotest',
  password: '221022',
  port: 5432,
});

module.exports = pool;
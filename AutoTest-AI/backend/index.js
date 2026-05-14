const express = require('express');
const app = express();
const pool = require('./db');

const testcaseRoutes = require('./routes/testcase');

app.use(express.json());


app.use('/testcase', testcaseRoutes);

app.get('/', (req, res) => {
  res.send('AutoTest AI Backend Running 🚀');
});

// Database connection test
app.get('/db', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.send('Database connection error ❌');
  }
});

app.listen(5000, () => {
  console.log('Server running on port 5000');
});
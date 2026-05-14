const express = require('express');
const cors = require('cors');  // CORS যোগ করুন
const app = express();
const pool = require('./db');

const testcaseRoutes = require('./routes/testcase');

// Middleware
app.use(cors());              // CORS enable
app.use(express.json());      // JSON parse করার জন্য

// Routes
app.use('/testcase', testcaseRoutes);

// Home route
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
    res.status(500).json({ error: 'Database connection error ❌' });
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

const PORT = 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`✅ CORS enabled - Frontend can connect`);
});
const express = require('express');
const router = express.Router();
const pool = require('../db');

// Create test case
router.post('/', async (req, res) => {
  const { title, description, status } = req.body;

  try {
    const result = await pool.query(
      'INSERT INTO testcases (title, description, status) VALUES ($1, $2, $3) RETURNING *',
      [title, description, status]
    );

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.send('Error saving test case');
  }
});

module.exports = router;
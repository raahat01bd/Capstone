const express = require('express');
const router = express.Router();
const pool = require('../db');

// ✅ GET - সব টেস্ট কেস দেখাবে (এটাই নতুন যোগ করছি)
router.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM testcases ORDER BY id DESC');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error fetching test cases' });
  }
});

// ✅ GET - একটি নির্দিষ্ট টেস্ট কেস দেখাবে
router.get('/:id', async (req, res) => {
  const { id } = req.params;
  
  try {
    const result = await pool.query('SELECT * FROM testcases WHERE id = $1', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Test case not found' });
    }
    
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error fetching test case' });
  }
});

// ✅ POST - নতুন টেস্ট কেস তৈরি (আপনার已有的 কোড)
router.post('/', async (req, res) => {
  const { title, description, status } = req.body;

  try {
    const result = await pool.query(
      'INSERT INTO testcases (title, description, status) VALUES ($1, $2, $3) RETURNING *',
      [title, description, status || 'Pending']
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error saving test case' });
  }
});

// ✅ PUT - টেস্ট কেস আপডেট করবে
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { title, description, status } = req.body;

  try {
    const result = await pool.query(
      'UPDATE testcases SET title = $1, description = $2, status = $3 WHERE id = $4 RETURNING *',
      [title, description, status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Test case not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error updating test case' });
  }
});

// ✅ DELETE - টেস্ট কেস ডিলিট করবে
router.delete('/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query('DELETE FROM testcases WHERE id = $1 RETURNING *', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Test case not found' });
    }

    res.json({ message: 'Test case deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error deleting test case' });
  }
});

module.exports = router;
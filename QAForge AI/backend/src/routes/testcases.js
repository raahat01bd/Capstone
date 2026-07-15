const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { verifyToken } = require('../middleware/auth');

router.use(verifyToken);

// Get all test cases
router.get('/', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM test_cases ORDER BY created_at DESC');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get single test case
router.get('/:id', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM test_cases WHERE id = $1', [req.params.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Test case not found' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Create test case
router.post('/', async (req, res) => {
    const { title, description, steps, expected_result, priority } = req.body;
    
    try {
        const result = await pool.query(
            `INSERT INTO test_cases (title, description, steps, expected_result, priority, created_by) 
             VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
            [title, description, JSON.stringify(steps), expected_result, priority || 'Medium', req.user.userId]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Update test case
router.put('/:id', async (req, res) => {
    const { title, description, steps, expected_result, priority, status } = req.body;
    
    try {
        const result = await pool.query(
            `UPDATE test_cases SET 
                title = COALESCE($1, title),
                description = COALESCE($2, description),
                steps = COALESCE($3, steps),
                expected_result = COALESCE($4, expected_result),
                priority = COALESCE($5, priority),
                status = COALESCE($6, status),
                updated_at = CURRENT_TIMESTAMP
             WHERE id = $7 RETURNING *`,
            [title, description, steps, expected_result, priority, status, req.params.id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Test case not found' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Delete test case
router.delete('/:id', async (req, res) => {
    try {
        const result = await pool.query('DELETE FROM test_cases WHERE id = $1 RETURNING *', [req.params.id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Test case not found' });
        }
        res.json({ message: 'Test case deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
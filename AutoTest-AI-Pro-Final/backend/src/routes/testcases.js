const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { verifyToken } = require('../middleware/auth');
const AIService = require('../services/aiService');
const BrowserAutomation = require('../services/browserAutomation');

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
        if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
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
            'INSERT INTO test_cases (title, description, steps, expected_result, priority) VALUES ($1, $2, $3, $4, $5) RETURNING *',
            [title, description, JSON.stringify(steps), expected_result, priority]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// AI Generate test cases
router.post('/ai/generate', async (req, res) => {
    const { requirement } = req.body;
    const result = await AIService.generateTestCases(requirement);
    res.json(result);
});

// Execute test case
router.post('/:id/execute', async (req, res) => {
    const { id } = req.params;
    
    try {
        const testCase = await pool.query('SELECT * FROM test_cases WHERE id = $1', [id]);
        if (testCase.rows.length === 0) return res.status(404).json({ error: 'Test case not found' });
        
        const automation = new BrowserAutomation();
        await automation.init();
        
        const steps = typeof testCase.rows[0].steps === 'string' 
            ? JSON.parse(testCase.rows[0].steps) 
            : testCase.rows[0].steps;
        
        const result = await automation.executeTest(steps);
        await automation.close();
        
        // Save execution result
        await pool.query(
            'INSERT INTO test_executions (test_case_id, execution_status, execution_time_ms, logs) VALUES ($1, $2, $3, $4)',
            [id, result.passed ? 'Passed' : 'Failed', result.duration, JSON.stringify(result.results)]
        );
        
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Delete test case
router.delete('/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM test_cases WHERE id = $1', [req.params.id]);
        res.json({ message: 'Deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
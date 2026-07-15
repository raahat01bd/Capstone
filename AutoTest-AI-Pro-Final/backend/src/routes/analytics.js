const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { verifyToken } = require('../middleware/auth');
const AIService = require('../services/aiService');

router.use(verifyToken);

router.get('/dashboard', async (req, res) => {
    try {
        const totalTests = await pool.query('SELECT COUNT(*) FROM test_cases');
        const totalExecutions = await pool.query('SELECT COUNT(*) FROM test_executions');
        const passRate = await pool.query(`
            SELECT ROUND(COUNT(CASE WHEN execution_status = 'Passed' THEN 1 END) * 100.0 / COUNT(*), 2) as rate 
            FROM test_executions
        `);
        
        // Get flaky tests
        const executions = await pool.query('SELECT * FROM test_executions');
        const flakyTests = await AIService.detectFlakyTests(executions.rows);
        
        res.json({
            summary: {
                total_testcases: parseInt(totalTests.rows[0].count),
                total_executions: parseInt(totalExecutions.rows[0].count),
                pass_rate: parseFloat(passRate.rows[0]?.rate || 0),
                flaky_tests: flakyTests.totalFlaky
            }
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Security scan endpoint
router.post('/security-scan', async (req, res) => {
    const { endpoint } = req.body;
    const result = await AIService.securityScan(endpoint);
    res.json(result);
});

module.exports = router;
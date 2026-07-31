const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { verifyToken } = require('../middleware/auth');

router.use(verifyToken);

// ============================================
// GET DASHBOARD STATISTICS
// ============================================
router.get('/dashboard', async (req, res) => {
    try {
        // Total test cases
        const totalTests = await pool.query('SELECT COUNT(*) FROM test_cases');
        
        // Total executions
        const totalExecutions = await pool.query('SELECT COUNT(*) FROM test_executions');
        
        // Pass rate
        const passRate = await pool.query(
            `SELECT 
                ROUND(COUNT(CASE WHEN execution_status = 'Passed' THEN 1 END) * 100.0 / NULLIF(COUNT(*), 0), 2) as rate
             FROM test_executions`
        );
        
        // Recent executions (last 7 days)
        const recentExecutions = await pool.query(
            `SELECT 
                DATE(executed_at) as date,
                COUNT(*) as total,
                SUM(CASE WHEN execution_status = 'Passed' THEN 1 ELSE 0 END) as passed,
                SUM(CASE WHEN execution_status = 'Failed' THEN 1 ELSE 0 END) as failed
             FROM test_executions
             WHERE executed_at >= NOW() - INTERVAL '7 days'
             GROUP BY DATE(executed_at)
             ORDER BY date ASC`
        );
        
        // Priority distribution
        const priorityDist = await pool.query(
            `SELECT priority, COUNT(*) as count
             FROM test_cases
             GROUP BY priority`
        );
        
        // Top failing tests
        const topFailing = await pool.query(
            `SELECT 
                tc.id,
                tc.title,
                COUNT(CASE WHEN te.execution_status = 'Failed' THEN 1 END) as fail_count
             FROM test_cases tc
             JOIN test_executions te ON tc.id = te.test_case_id
             GROUP BY tc.id, tc.title
             HAVING COUNT(CASE WHEN te.execution_status = 'Failed' THEN 1 END) > 0
             ORDER BY fail_count DESC
             LIMIT 5`
        );
        
        res.json({
            summary: {
                total_testcases: parseInt(totalTests.rows[0].count) || 0,
                total_executions: parseInt(totalExecutions.rows[0].count) || 0,
                pass_rate: parseFloat(passRate.rows[0]?.rate || 0)
            },
            recent_executions: recentExecutions.rows || [],
            priority_distribution: priorityDist.rows || [],
            top_failing_tests: topFailing.rows || []
        });
        
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
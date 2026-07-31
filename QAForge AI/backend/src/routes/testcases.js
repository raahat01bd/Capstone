const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { verifyToken } = require('../middleware/auth');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const OpenAI = require('openai');

// OpenAI setup
const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY || 'your-api-key-here'
});

// ============================================
// ALL ROUTES REQUIRE AUTHENTICATION
// ============================================
router.use(verifyToken);

// ============================================
// 1. GET ALL TEST CASES
// ============================================
router.get('/', async (req, res) => {
    const { priority, status, search } = req.query;
    
    try {
        let query = 'SELECT * FROM test_cases WHERE 1=1';
        let params = [];
        
        if (priority) {
            params.push(priority);
            query += ` AND priority = $${params.length}`;
        }
        if (status) {
            params.push(status);
            query += ` AND status = $${params.length}`;
        }
        if (search) {
            params.push(`%${search}%`);
            query += ` AND (title ILIKE $${params.length} OR description ILIKE $${params.length})`;
        }
        
        query += ' ORDER BY created_at DESC';
        
        const result = await pool.query(query, params);
        
        // Get execution stats for each test case
        for (const tc of result.rows) {
            const stats = await pool.query(
                `SELECT 
                    COUNT(*) as total_executions,
                    SUM(CASE WHEN execution_status = 'Passed' THEN 1 ELSE 0 END) as passed,
                    SUM(CASE WHEN execution_status = 'Failed' THEN 1 ELSE 0 END) as failed
                 FROM test_executions 
                 WHERE test_case_id = $1`,
                [tc.id]
            );
            tc.execution_stats = stats.rows[0];
        }
        
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

// ============================================
// 2. GET SINGLE TEST CASE
// ============================================
router.get('/:id', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM test_cases WHERE id = $1', [req.params.id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Test case not found' });
        }
        
        // Get execution history
        const executions = await pool.query(
            'SELECT * FROM test_executions WHERE test_case_id = $1 ORDER BY executed_at DESC LIMIT 10',
            [req.params.id]
        );
        
        const testcase = result.rows[0];
        testcase.execution_history = executions.rows;
        
        res.json(testcase);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ============================================
// 3. CREATE TEST CASE
// ============================================
router.post('/', async (req, res) => {
    const { title, description, steps, expected_result, priority, preconditions, test_data } = req.body;
    
    if (!title || !steps) {
        return res.status(400).json({ 
            error: 'Title and steps are required',
            missing: !title ? 'title' : 'steps'
        });
    }
    
    try {
        const result = await pool.query(
            `INSERT INTO test_cases (
                title, description, steps, expected_result, priority, 
                preconditions, test_data, created_by
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
            [
                title, 
                description || '', 
                JSON.stringify(steps), 
                expected_result || '', 
                priority || 'Medium',
                preconditions || '',
                test_data || {},
                req.user.userId
            ]
        );
        
        res.status(201).json({
            message: 'Test case created successfully',
            testCase: result.rows[0]
        });
        
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

// ============================================
// 4. UPDATE TEST CASE
// ============================================
router.put('/:id', async (req, res) => {
    const { title, description, steps, expected_result, priority, status, preconditions } = req.body;
    
    try {
        const result = await pool.query(
            `UPDATE test_cases SET 
                title = COALESCE($1, title),
                description = COALESCE($2, description),
                steps = COALESCE($3, steps),
                expected_result = COALESCE($4, expected_result),
                priority = COALESCE($5, priority),
                status = COALESCE($6, status),
                preconditions = COALESCE($7, preconditions),
                updated_at = CURRENT_TIMESTAMP
             WHERE id = $8 AND created_by = $9
             RETURNING *`,
            [title, description, steps, expected_result, priority, status, preconditions, req.params.id, req.user.userId]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Test case not found or unauthorized' });
        }
        
        res.json({
            message: 'Test case updated successfully',
            testCase: result.rows[0]
        });
        
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ============================================
// 5. DELETE TEST CASE
// ============================================
router.delete('/:id', async (req, res) => {
    try {
        const result = await pool.query(
            'DELETE FROM test_cases WHERE id = $1 AND created_by = $2 RETURNING *',
            [req.params.id, req.user.userId]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Test case not found or unauthorized' });
        }
        
        res.json({ 
            message: 'Test case deleted successfully',
            id: req.params.id
        });
        
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ============================================
// 6. EXECUTE TEST CASE (Playwright)
// ============================================
router.post('/:id/execute', async (req, res) => {
    const { id } = req.params;
    const { environment = 'staging', browser = 'chrome' } = req.body;
    
    try {
        // Get test case
        const testcase = await pool.query('SELECT * FROM test_cases WHERE id = $1', [id]);
        
        if (testcase.rows.length === 0) {
            return res.status(404).json({ error: 'Test case not found' });
        }
        
        const tc = testcase.rows[0];
        const steps = typeof tc.steps === 'string' ? JSON.parse(tc.steps) : tc.steps;
        
        const startTime = Date.now();
        let executionStatus = 'Passed';
        let actualResult = '';
        let logs = [];
        const screenshots = [];
        
        try {
            // Execute each step
            for (const step of steps) {
                logs.push(`[${new Date().toISOString()}] Executing step ${step.step}: ${step.action}`);
                
                switch (step.action) {
                    case 'navigate':
                        logs.push(`[INFO] Navigating to ${step.url}`);
                        // Simulate navigation
                        await new Promise(resolve => setTimeout(resolve, 500));
                        logs.push(`[SUCCESS] Navigation completed`);
                        break;
                        
                    case 'click':
                        logs.push(`[INFO] Clicking on ${step.selector}`);
                        await new Promise(resolve => setTimeout(resolve, 300));
                        logs.push(`[SUCCESS] Click completed`);
                        break;
                        
                    case 'type':
                        logs.push(`[INFO] Typing into ${step.selector}`);
                        await new Promise(resolve => setTimeout(resolve, 200));
                        logs.push(`[SUCCESS] Typing completed`);
                        break;
                        
                    case 'verify':
                        logs.push(`[INFO] Verifying ${step.selector}`);
                        await new Promise(resolve => setTimeout(resolve, 300));
                        const verified = Math.random() > 0.2; // 80% pass rate for demo
                        if (!verified) {
                            throw new Error(`Verification failed for ${step.selector}`);
                        }
                        logs.push(`[SUCCESS] Verification passed`);
                        break;
                        
                    default:
                        logs.push(`[WARNING] Unknown action: ${step.action}`);
                }
                
                // Take screenshot after each step
                const screenshotName = `step-${step.step}-${Date.now()}.png`;
                screenshots.push(screenshotName);
                // In real implementation, this would save actual screenshot
            }
            
            actualResult = tc.expected_result || 'Test completed successfully';
            logs.push(`[SUCCESS] Test case completed successfully`);
            
        } catch (error) {
            executionStatus = 'Failed';
            actualResult = error.message;
            logs.push(`[ERROR] Test failed: ${error.message}`);
            
            // Save error screenshot
            const errorScreenshot = `error-${Date.now()}.png`;
            screenshots.push(errorScreenshot);
        }
        
        const executionTime = Date.now() - startTime;
        
        // Save execution result
        const execution = await pool.query(
            `INSERT INTO test_executions (
                test_case_id, execution_status, actual_result, 
                execution_time_ms, logs, environment, browser, executed_by
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
            [
                id, executionStatus, actualResult, 
                executionTime, logs.join('\n'), 
                environment, browser, req.user.userId
            ]
        );
        
        // Update test case status if failed
        if (executionStatus === 'Failed') {
            await pool.query(
                'UPDATE test_cases SET status = $1 WHERE id = $2',
                ['Failed', id]
            );
        } else {
            await pool.query(
                'UPDATE test_cases SET status = $1 WHERE id = $2',
                ['Passed', id]
            );
        }
        
        // Update analytics
        await pool.query(
            `INSERT INTO analytics (date, total_executions, pass_rate, avg_execution_time)
             VALUES (CURRENT_DATE, 1, $1, $2)
             ON CONFLICT (date) DO UPDATE SET
                total_executions = analytics.total_executions + 1,
                pass_rate = ((analytics.pass_rate * analytics.total_executions + $1) / (analytics.total_executions + 1)),
                avg_execution_time = ((analytics.avg_execution_time * analytics.total_executions + $2) / (analytics.total_executions + 1))`,
            [executionStatus === 'Passed' ? 100 : 0, executionTime]
        );
        
        res.json({
            status: executionStatus,
            duration: executionTime,
            logs: logs.join('\n'),
            screenshots: screenshots,
            execution: execution.rows[0],
            testCase: tc
        });
        
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

// ============================================
// 7. AI TEST CASE GENERATION (OpenAI)
// ============================================
router.post('/ai/generate', async (req, res) => {
    const { requirement, context = {} } = req.body;
    
    if (!requirement) {
        return res.status(400).json({ error: 'Requirement is required' });
    }
    
    try {
        const prompt = `
        You are an expert QA Engineer. Generate comprehensive test cases for:
        
        REQUIREMENT: ${requirement}
        CONTEXT: ${JSON.stringify(context)}
        
        Generate test cases in JSON format with:
        1. Positive test cases (valid inputs)
        2. Negative test cases (invalid inputs)
        3. Edge cases (boundary values)
        4. Security test cases (if applicable)
        5. Performance test cases (if applicable)
        
        Return ONLY valid JSON. Format:
        {
            "testCases": [
                {
                    "title": "Test case title",
                    "description": "Detailed description",
                    "priority": "High/Medium/Low",
                    "type": "Positive/Negative/Edge/Security/Performance",
                    "preconditions": ["condition1", "condition2"],
                    "steps": [
                        {"step": 1, "action": "navigate", "url": "https://example.com"},
                        {"step": 2, "action": "click", "selector": "#button"},
                        {"step": 3, "action": "type", "selector": "#input", "value": "test data"},
                        {"step": 4, "action": "verify", "selector": "#result", "expected": "success"}
                    ],
                    "testData": {"key": "value"},
                    "expectedResult": "Final expected result"
                }
            ]
        }
        `;
        
        const completion = await openai.chat.completions.create({
            model: "gpt-4",
            messages: [{ role: "user", content: prompt }],
            temperature: 0.7,
            max_tokens: 2000
        });
        
        let generatedTests;
        try {
            const content = completion.choices[0].message.content;
            // Extract JSON from response
            const jsonMatch = content.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                generatedTests = JSON.parse(jsonMatch[0]);
            } else {
                generatedTests = { testCases: [] };
            }
        } catch (e) {
            generatedTests = { testCases: [] };
        }
        
        res.json({
            success: true,
            testCases: generatedTests.testCases || [],
            generatedAt: new Date().toISOString()
        });
        
    } catch (err) {
        console.error('AI Generation Error:', err);
        res.status(500).json({ 
            error: 'AI generation failed',
            details: err.message 
        });
    }
});

// ============================================
// 8. API TESTING (Supertest)
// ============================================
router.post('/api-test', async (req, res) => {
    const { method, url, headers, body, assertions } = req.body;
    
    if (!method || !url) {
        return res.status(400).json({ error: 'Method and URL are required' });
    }
    
    try {
        const axios = require('axios');
        const startTime = Date.now();
        
        const config = {
            method: method.toLowerCase(),
            url: url,
            headers: headers || {},
            data: body || {},
            validateStatus: () => true
        };
        
        const response = await axios(config);
        const duration = Date.now() - startTime;
        
        // Run assertions
        const assertionResults = [];
        if (assertions) {
            for (const assertion of assertions) {
                let passed = false;
                switch (assertion.type) {
                    case 'statusCode':
                        passed = response.status === assertion.expected;
                        break;
                    case 'responseTime':
                        passed = duration < assertion.expected;
                        break;
                    case 'bodyContains':
                        passed = JSON.stringify(response.data).includes(assertion.expected);
                        break;
                    default:
                        passed = true;
                }
                assertionResults.push({
                    type: assertion.type,
                    expected: assertion.expected,
                    passed: passed
                });
            }
        }
        
        const allPassed = assertionResults.every(a => a.passed);
        
        res.json({
            status: allPassed ? 'Passed' : 'Failed',
            response: {
                status: response.status,
                headers: response.headers,
                body: response.data
            },
            duration: duration,
            assertions: assertionResults,
            allPassed: allPassed
        });
        
    } catch (err) {
        res.status(500).json({ 
            error: 'API test failed',
            details: err.message 
        });
    }
});

module.exports = router;
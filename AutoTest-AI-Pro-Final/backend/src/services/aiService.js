const OpenAI = require('openai');
const axios = require('axios');
const pool = require('../config/db');

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
});

class AIService {
    
    // 1. AI Test Case Generator
    static async generateTestCases(requirement, context = {}) {
        const prompt = `
        You are an expert QA Engineer. Generate comprehensive test cases for:
        
        REQUIREMENT: ${requirement}
        CONTEXT: ${JSON.stringify(context)}
        
        Generate test cases in JSON format with:
        1. Positive test cases
        2. Negative test cases
        3. Edge cases
        4. Security test cases
        5. Performance test cases
        
        Return JSON:
        {
            "testCases": [
                {
                    "title": "Test case title",
                    "description": "Detailed description",
                    "priority": "High/Medium/Low",
                    "type": "Positive/Negative/Edge/Security/Performance",
                    "steps": [
                        {"step": 1, "action": "Do something", "expected": "Expected result"}
                    ],
                    "expectedResult": "Final expected result"
                }
            ]
        }
        `;
        
        try {
            const completion = await openai.chat.completions.create({
                model: "gpt-4",
                messages: [{ role: "user", content: prompt }],
                temperature: 0.7
            });
            
            const result = JSON.parse(completion.choices[0].message.content);
            return { success: true, testCases: result.testCases };
        } catch (error) {
            console.error('AI Generation Error:', error);
            return { success: false, error: error.message };
        }
    }
    
    // 2. AI Failure Analyzer
    static async analyzeFailure(testExecution) {
        const prompt = `
        Analyze this test failure:
        
        TEST NAME: ${testExecution.testName}
        ERROR: ${testExecution.errorMessage}
        STACK TRACE: ${testExecution.stackTrace || 'Not available'}
        
        Return JSON:
        {
            "rootCause": "What caused the failure",
            "confidence": "0-100%",
            "possibleFixes": ["fix1", "fix2"],
            "affectedComponent": "Frontend/Backend/Database/Network"
        }
        `;
        
        const completion = await openai.chat.completions.create({
            model: "gpt-4",
            messages: [{ role: "user", content: prompt }]
        });
        
        return JSON.parse(completion.choices[0].message.content);
    }
    
    // 3. AI Test Prioritization
    static async prioritizeTests(testCases) {
        const prompt = `
        Prioritize these ${testCases.length} test cases:
        ${JSON.stringify(testCases.map(t => ({ title: t.title, priority: t.priority })))}
        
        Return JSON with prioritized order:
        {
            "prioritizedIds": ["id1", "id2"],
            "executionStrategy": "Run critical first",
            "estimatedTimeSavings": "60%"
        }
        `;
        
        const completion = await openai.chat.completions.create({
            model: "gpt-4",
            messages: [{ role: "user", content: prompt }]
        });
        
        return JSON.parse(completion.choices[0].message.content);
    }
    
    // 4. AI Script Generator
    static async generateAutomationScript(testCase) {
        const prompt = `
        Generate Playwright automation script for:
        TEST CASE: ${JSON.stringify(testCase)}
        
        Return complete JavaScript code.
        `;
        
        const completion = await openai.chat.completions.create({
            model: "gpt-4",
            messages: [{ role: "user", content: prompt }]
        });
        
        return { script: completion.choices[0].message.content };
    }
    
    // 5. AI Defect Prediction
    static async predictDefectRisk(moduleName, history) {
        const prompt = `
        Based on past data, predict defect risk for ${moduleName}:
        HISTORY: ${JSON.stringify(history)}
        
        Return JSON:
        {
            "riskScore": "0-100",
            "riskLevel": "Low/Medium/High/Critical",
            "predictedIssues": ["issue1", "issue2"]
        }
        `;
        
        const completion = await openai.chat.completions.create({
            model: "gpt-4",
            messages: [{ role: "user", content: prompt }]
        });
        
        return JSON.parse(completion.choices[0].message.content);
    }
    
    // 6. Root Cause Analysis
    static async rootCauseAnalysis(failureData) {
        const analysis = {
            frontend: false,
            backend: false,
            database: false,
            network: false,
            confidence: 0
        };
        
        if (failureData.errorMessage.includes('selector') || 
            failureData.errorMessage.includes('element')) {
            analysis.frontend = true;
            analysis.confidence = 85;
        }
        
        if (failureData.errorMessage.includes('500') || 
            failureData.errorMessage.includes('503')) {
            analysis.backend = true;
            analysis.confidence = 90;
        }
        
        if (failureData.errorMessage.includes('connection refused')) {
            analysis.database = true;
            analysis.confidence = 95;
        }
        
        return analysis;
    }
    
    // 7. Flaky Test Detection
    static async detectFlakyTests(executions) {
        const flakyTests = [];
        
        for (const test of executions) {
            const totalRuns = test.runs.length;
            const passes = test.runs.filter(r => r.status === 'Passed').length;
            const passRate = (passes / totalRuns) * 100;
            
            if (passRate > 20 && passRate < 80) {
                flakyTests.push({
                    testId: test.id,
                    testName: test.name,
                    passRate: passRate.toFixed(2) + '%',
                    flakinessScore: Math.abs(50 - passRate) * 2
                });
            }
        }
        
        return { flakyTests, totalFlaky: flakyTests.length };
    }
    
    // 8. Security Scanner (OWASP)
    static async securityScan(endpoint) {
        const vulnerabilities = [];
        
        // Test SQL Injection
        const sqlPayloads = ["' OR '1'='1", "'; DROP TABLE users; --"];
        for (const payload of sqlPayloads) {
            try {
                await axios.get(`${endpoint}?id=${encodeURIComponent(payload)}`);
            } catch(e) {
                if (e.response?.data?.includes('SQL')) {
                    vulnerabilities.push({ type: 'SQL Injection', severity: 'Critical' });
                }
            }
        }
        
        // Test XSS
        const xssPayloads = ["<script>alert('XSS')</script>"];
        for (const payload of xssPayloads) {
            try {
                const response = await axios.get(`${endpoint}?q=${payload}`);
                if (response.data?.includes(payload)) {
                    vulnerabilities.push({ type: 'XSS', severity: 'High' });
                }
            } catch(e) {}
        }
        
        return {
            endpoint,
            vulnerabilities,
            totalFound: vulnerabilities.length,
            riskScore: vulnerabilities.length * 20
        };
    }
}

module.exports = AIService;
import React, { useState } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000/api';

function AIStudio({ token }) {
    const [requirement, setRequirement] = useState('');
    const [generatedTests, setGeneratedTests] = useState([]);
    const [loading, setLoading] = useState(false);
    const [apiMethod, setApiMethod] = useState('GET');
    const [apiUrl, setApiUrl] = useState('');
    const [apiBody, setApiBody] = useState('{}');
    const [apiResult, setApiResult] = useState(null);

    // ============================================
    // AI TEST GENERATION
    // ============================================
    const generateTests = async () => {
        if (!requirement.trim()) {
            alert('Please enter a requirement');
            return;
        }

        setLoading(true);
        try {
            const response = await axios.post(`${API}/testcases/ai/generate`, 
                { requirement },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            
            if (response.data.success) {
                setGeneratedTests(response.data.testCases || []);
                alert(`✨ Generated ${response.data.testCases?.length || 0} test cases!`);
            }
        } catch (error) {
            alert('❌ AI generation failed: ' + (error.response?.data?.error || error.message));
        }
        setLoading(false);
    };

    // ============================================
    // API TESTING
    // ============================================
    const runApiTest = async () => {
        if (!apiUrl.trim()) {
            alert('Please enter an API URL');
            return;
        }

        setLoading(true);
        try {
            let body = {};
            try {
                body = JSON.parse(apiBody);
            } catch (e) {
                body = {};
            }

            const response = await axios.post(`${API}/testcases/api-test`, {
                method: apiMethod,
                url: apiUrl,
                body: body,
                headers: { 'Content-Type': 'application/json' }
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            setApiResult(response.data);
        } catch (error) {
            alert('❌ API test failed: ' + (error.response?.data?.error || error.message));
        }
        setLoading(false);
    };

    // ============================================
    // SAVE AI GENERATED TESTS
    // ============================================
    const saveGeneratedTest = async (test) => {
        try {
            await axios.post(`${API}/testcases`, {
                title: test.title,
                description: test.description || '',
                steps: test.steps || [{"step":1,"action":"navigate","url":"https://example.com"}],
                priority: test.priority || 'Medium'
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            alert('✅ Test case saved successfully!');
        } catch (error) {
            alert('❌ Save failed: ' + (error.response?.data?.error || error.message));
        }
    };

    return (
        <div className="ai-studio-page">
            <div className="page-header">
                <h1>🧠 AI Studio</h1>
                <p>AI-powered test case generation and API testing</p>
            </div>

            {/* ============================================
            AI TEST GENERATOR
            ============================================ */}
            <div className="ai-card">
                <div className="ai-card-header">
                    <div className="ai-icon">🤖</div>
                    <div>
                        <h3>AI Test Case Generator</h3>
                        <p>Describe your requirement and let AI create test cases</p>
                    </div>
                </div>

                <textarea
                    className="ai-input"
                    rows="4"
                    placeholder="Example: User should be able to login with email and password. The system should validate credentials and redirect to dashboard."
                    value={requirement}
                    onChange={(e) => setRequirement(e.target.value)}
                />

                <button className="btn-primary" onClick={generateTests} disabled={loading}>
                    {loading ? '⏳ Generating...' : '✨ Generate Test Cases'}
                </button>

                {generatedTests.length > 0 && (
                    <div className="ai-results">
                        <h4>📋 Generated Test Cases ({generatedTests.length})</h4>
                        {generatedTests.map((test, idx) => (
                            <div key={idx} className="ai-test-item">
                                <div className="ai-test-header">
                                    <div className="ai-test-title">{test.title || `Test ${idx + 1}`}</div>
                                    <div className="test-priority" data-priority={test.priority || 'Medium'}>
                                        {test.priority || 'Medium'}
                                    </div>
                                </div>
                                <div className="ai-test-desc">{test.description || 'No description'}</div>
                                <div className="ai-test-type">
                                    Type: {test.type || 'Functional'}
                                </div>
                                <div className="ai-test-steps">
                                    <details>
                                        <summary>📝 Steps ({test.steps?.length || 0})</summary>
                                        <pre>{JSON.stringify(test.steps, null, 2)}</pre>
                                    </details>
                                </div>
                                <button 
                                    className="btn-primary" 
                                    onClick={() => saveGeneratedTest(test)}
                                    style={{ marginTop: '0.5rem', padding: '0.3rem 1rem', fontSize: '0.8rem' }}
                                >
                                    💾 Save to Test Cases
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* ============================================
            API TESTING
            ============================================ */}
            <div className="ai-card" style={{ marginTop: '1.5rem' }}>
                <div className="ai-card-header">
                    <div className="ai-icon">🔬</div>
                    <div>
                        <h3>API Testing</h3>
                        <p>Test your REST APIs directly from the platform</p>
                    </div>
                </div>

                <div className="api-test-form">
                    <div className="api-test-row">
                        <select 
                            value={apiMethod} 
                            onChange={(e) => setApiMethod(e.target.value)}
                            className="api-method-select"
                        >
                            <option value="GET">GET</option>
                            <option value="POST">POST</option>
                            <option value="PUT">PUT</option>
                            <option value="DELETE">DELETE</option>
                            <option value="PATCH">PATCH</option>
                        </select>
                        <input
                            type="text"
                            className="api-url-input"
                            placeholder="Enter API URL (e.g., https://api.example.com/users)"
                            value={apiUrl}
                            onChange={(e) => setApiUrl(e.target.value)}
                        />
                        <button className="btn-primary" onClick={runApiTest} disabled={loading}>
                            {loading ? '⏳ Testing...' : '▶ Send'}
                        </button>
                    </div>

                    <div className="api-body-input">
                        <label>Request Body (JSON):</label>
                        <textarea
                            value={apiBody}
                            onChange={(e) => setApiBody(e.target.value)}
                            rows="4"
                            placeholder='{"key": "value"}'
                        />
                    </div>
                </div>

                {apiResult && (
                    <div className="api-result">
                        <h4>📊 API Test Result</h4>
                        <div className={`api-status ${apiResult.status === 'Passed' ? 'passed' : 'failed'}`}>
                            Status: {apiResult.status}
                        </div>
                        <div className="api-response">
                            <p><strong>Duration:</strong> {apiResult.duration}ms</p>
                            <p><strong>Response Status:</strong> {apiResult.response?.status}</p>
                            <details>
                                <summary>📄 Response Body</summary>
                                <pre>{JSON.stringify(apiResult.response?.body || {}, null, 2)}</pre>
                            </details>
                        </div>
                        {apiResult.assertions && (
                            <div className="api-assertions">
                                <h5>Assertions:</h5>
                                {apiResult.assertions.map((a, idx) => (
                                    <div key={idx} className={`assertion ${a.passed ? 'passed' : 'failed'}`}>
                                        {a.type}: {a.passed ? '✅ Passed' : '❌ Failed'}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

export default AIStudio;
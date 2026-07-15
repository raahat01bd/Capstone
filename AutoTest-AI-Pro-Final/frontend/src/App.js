import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000/api';

function App() {
    const [token, setToken] = useState(localStorage.getItem('token'));
    const [user, setUser] = useState(null);
    const [testCases, setTestCases] = useState([]);
    const [analytics, setAnalytics] = useState(null);
    const [activeTab, setActiveTab] = useState('dashboard');
    
    // Login handler
    const handleLogin = async (email, password) => {
        try {
            const response = await axios.post(`${API}/auth/login`, { email, password });
            localStorage.setItem('token', response.data.token);
            setToken(response.data.token);
            setUser(response.data.user);
        } catch (error) {
            alert('Login failed: ' + error.response?.data?.error);
        }
    };
    
    // Load test cases
    const loadTestCases = async () => {
        try {
            const response = await axios.get(`${API}/testcases`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setTestCases(response.data);
        } catch (error) {
            console.error('Error loading test cases:', error);
        }
    };
    
    // Load analytics
    const loadAnalytics = async () => {
        try {
            const response = await axios.get(`${API}/analytics/dashboard`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setAnalytics(response.data.summary);
        } catch (error) {
            console.error('Error loading analytics:', error);
        }
    };
    
    // AI Generate test cases
    const aiGenerateTests = async (requirement) => {
        try {
            const response = await axios.post(`${API}/testcases/ai/generate`, 
                { requirement },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            alert(`Generated ${response.data.testCases?.length || 0} test cases!`);
            loadTestCases();
        } catch (error) {
            alert('AI generation failed: ' + error.message);
        }
    };
    
    // Execute test
    const executeTest = async (id) => {
        try {
            const response = await axios.post(`${API}/testcases/${id}/execute`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            alert(`Test ${response.data.passed ? 'PASSED' : 'FAILED'} in ${response.data.duration}ms`);
            loadAnalytics();
        } catch (error) {
            alert('Execution failed: ' + error.message);
        }
    };
    
    // Security scan
    const runSecurityScan = async () => {
        const endpoint = prompt('Enter endpoint to scan (e.g., http://localhost:5000):');
        if (endpoint) {
            try {
                const response = await axios.post(`${API}/analytics/security-scan`, 
                    { endpoint },
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                alert(`Security scan complete!\nFound ${response.data.totalFound} vulnerabilities\nRisk Score: ${response.data.riskScore}`);
            } catch (error) {
                alert('Scan failed: ' + error.message);
            }
        }
    };
    
    useEffect(() => {
        if (token) {
            loadTestCases();
            loadAnalytics();
        }
    }, [token]);
    
    // Login screen
    if (!token) {
        return <LoginPage onLogin={handleLogin} />;
    }
    
    return (
        <div className="app">
            <nav className="navbar">
                <div className="logo">🤖 AutoTest AI Pro</div>
                <div className="nav-links">
                    <button onClick={() => setActiveTab('dashboard')}>📊 Dashboard</button>
                    <button onClick={() => setActiveTab('testcases')}>📝 Test Cases</button>
                    <button onClick={() => setActiveTab('ai')}>🧠 AI Features</button>
                    <button onClick={() => setActiveTab('security')}>🔒 Security</button>
                </div>
                <div className="user-info">
                    <span>{user?.email}</span>
                    <button onClick={() => { localStorage.clear(); setToken(null); }}>Logout</button>
                </div>
            </nav>
            
            <div className="container">
                {activeTab === 'dashboard' && (
                    <div className="dashboard">
                        <h1>Dashboard</h1>
                        <div className="stats-grid">
                            <div className="stat-card">
                                <h3>Total Test Cases</h3>
                                <div className="stat-value">{analytics?.total_testcases || 0}</div>
                            </div>
                            <div className="stat-card">
                                <h3>Total Executions</h3>
                                <div className="stat-value">{analytics?.total_executions || 0}</div>
                            </div>
                            <div className="stat-card">
                                <h3>Pass Rate</h3>
                                <div className="stat-value">{analytics?.pass_rate || 0}%</div>
                            </div>
                            <div className="stat-card">
                                <h3>Flaky Tests</h3>
                                <div className="stat-value">{analytics?.flaky_tests || 0}</div>
                            </div>
                        </div>
                    </div>
                )}
                
                {activeTab === 'testcases' && (
                    <div className="testcases">
                        <div className="create-test">
                            <h2>Create Test Case</h2>
                            <input id="testTitle" placeholder="Title" />
                            <textarea id="testDesc" placeholder="Description" rows="3"></textarea>
                            <textarea id="testSteps" placeholder='Steps (JSON): [{"step":1,"action":"navigate","url":"https://example.com"}]' rows="4"></textarea>
                            <button onClick={() => {
                                const title = document.getElementById('testTitle').value;
                                const description = document.getElementById('testDesc').value;
                                const steps = JSON.parse(document.getElementById('testSteps').value);
                                axios.post(`${API}/testcases`, { title, description, steps, priority: 'Medium' }, {
                                    headers: { Authorization: `Bearer ${token}` }
                                }).then(() => { loadTestCases(); alert('Created!'); });
                            }}>Create Test Case</button>
                        </div>
                        
                        <div className="test-list">
                            <h2>Test Cases</h2>
                            {testCases.map(tc => (
                                <div key={tc.id} className="test-card">
                                    <h3>{tc.title}</h3>
                                    <p>{tc.description}</p>
                                    <span className={`priority ${tc.priority}`}>{tc.priority}</span>
                                    <div className="actions">
                                        <button onClick={() => executeTest(tc.id)}>▶ Run</button>
                                        <button onClick={() => {
                                            axios.delete(`${API}/testcases/${tc.id}`, {
                                                headers: { Authorization: `Bearer ${token}` }
                                            }).then(() => loadTestCases());
                                        }}>Delete</button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
                
                {activeTab === 'ai' && (
                    <div className="ai-features">
                        <h1>🧠 AI-Powered Features</h1>
                        <div className="ai-card">
                            <h3>AI Test Case Generator</h3>
                            <textarea id="aiRequirement" rows="4" placeholder="Enter requirement...&#10;Example: User login with email and password"></textarea>
                            <button onClick={() => {
                                const req = document.getElementById('aiRequirement').value;
                                aiGenerateTests(req);
                            }}>🤖 Generate Test Cases</button>
                        </div>
                        
                        <div className="ai-card">
                            <h3>Flaky Test Detection</h3>
                            <button onClick={() => loadAnalytics()}>🔍 Detect Flaky Tests</button>
                            {analytics?.flaky_tests > 0 && <p>⚠️ Found {analytics.flaky_tests} flaky tests</p>}
                        </div>
                    </div>
                )}
                
                {activeTab === 'security' && (
                    <div className="security">
                        <h1>🔒 Security Testing</h1>
                        <div className="security-card">
                            <h3>OWASP Security Scanner</h3>
                            <p>Scan endpoints for vulnerabilities:</p>
                            <button onClick={runSecurityScan}>🛡️ Run Security Scan</button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

// Login Component
function LoginPage({ onLogin }) {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [username, setUsername] = useState('');
    
    const handleSubmit = async () => {
        if (isLogin) {
            onLogin(email, password);
        } else {
            try {
                await axios.post('http://localhost:5000/api/auth/register', { username, email, password });
                onLogin(email, password);
            } catch (error) {
                alert('Registration failed: ' + error.response?.data?.error);
            }
        }
    };
    
    return (
        <div className="login-container">
            <div className="login-card">
                <h1>🤖 AutoTest AI Pro</h1>
                <h2>{isLogin ? 'Login' : 'Register'}</h2>
                {!isLogin && (
                    <input type="text" placeholder="Username" value={username} onChange={e => setUsername(e.target.value)} />
                )}
                <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
                <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} />
                <button onClick={handleSubmit}>{isLogin ? 'Login' : 'Register'}</button>
                <p onClick={() => setIsLogin(!isLogin)}>
                    {isLogin ? "Don't have an account? Register" : "Already have an account? Login"}
                </p>
            </div>
        </div>
    );
}

export default App;
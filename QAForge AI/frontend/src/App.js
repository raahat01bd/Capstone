import React, { useState } from 'react';
import axios from 'axios';
import './styles/global.css';

// Import Pages
import Dashboard from './pages/Dashboard';
import TestCases from './pages/TestCases';
import AIStudio from './pages/AIStudio';


const API = 'http://localhost:5000/api';

function App() {
    const [token, setToken] = useState(localStorage.getItem('token'));
    const [user, setUser] = useState(null);
    const [testCases, setTestCases] = useState([]);
    const [activeTab, setActiveTab] = useState('dashboard');
    
    // Load test cases
    const loadTestCases = async () => {
        try {
            const response = await axios.get(`${API}/testcases`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setTestCases(response.data);
        } catch (error) {
            console.error('Error:', error);
        }
    };
    
    React.useEffect(() => {
        if (token) {
            loadTestCases();
        }
    }, [token]);
    
    // Login function
    const handleLogin = async (emailOrUsername, password) => {
        try {
            // First try with email
            let response = await axios.post(`${API}/auth/login`, { 
                email: emailOrUsername, 
                password 
            });
            
            localStorage.setItem('token', response.data.token);
            setToken(response.data.token);
            setUser(response.data.user);
            return { success: true };
        } catch (error) {
            // If email fails, try with username
            try {
                // For username login, we need to use email field with username
                // Our backend supports email login only, so we need to find user by username first
                const usersResponse = await axios.get(`${API}/users?username=${emailOrUsername}`);
                if (usersResponse.data.length > 0) {
                    const user = usersResponse.data[0];
                    const response = await axios.post(`${API}/auth/login`, { 
                        email: user.email, 
                        password 
                    });
                    localStorage.setItem('token', response.data.token);
                    setToken(response.data.token);
                    setUser(response.data.user);
                    return { success: true };
                }
            } catch (e) {
                // Both failed
            }
            return { 
                success: false, 
                error: '❌ Invalid email/username or password. Please try again.' 
            };
        }
    };
    
    // Logout
    const handleLogout = () => {
        localStorage.clear();
        setToken(null);
        setUser(null);
    };
    
    if (!token) {
        return <LoginPage onLogin={handleLogin} />;
    }
    
    return (
        <div className="app">
            <nav className="navbar">
                <div className="logo">
                    <span>🔍</span> QAForge AI
                </div>
                <div className="nav-links">
                    <button 
                        className={activeTab === 'dashboard' ? 'active' : ''} 
                        onClick={() => setActiveTab('dashboard')}
                    >
                        📊 Dashboard
                    </button>
                    <button 
                        className={activeTab === 'testcases' ? 'active' : ''} 
                        onClick={() => setActiveTab('testcases')}
                    >
                        📝 Test Cases
                    </button>
                    <button 
                        className={activeTab === 'ai' ? 'active' : ''} 
                        onClick={() => setActiveTab('ai')}
                    >
                        🤖 AI Studio
                    </button>
                </div>
                <div className="user-info">
                    <div className="user-avatar">
                        {user?.email?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <span className="user-email">{user?.email || 'User'}</span>
                    <button className="logout-btn" onClick={handleLogout}>🚪 Logout</button>
                </div>
            </nav>
            
            <div className="container">
                {activeTab === 'dashboard' && (
                    <div>
                        <h1>📊 Dashboard</h1>
                        <p style={{ color: 'rgba(255,255,255,0.5)', marginBottom: '1.5rem' }}>
                            Welcome to QAForge AI Platform
                        </p>
                        <div className="stats">
                            <div className="stat-card">
                                <h3>📋 Total Test Cases</h3>
                                <div className="stat-value">{testCases.length}</div>
                            </div>
                            <div className="stat-card">
                                <h3>✅ Pass Rate</h3>
                                <div className="stat-value">0%</div>
                            </div>
                            <div className="stat-card">
                                <h3>⏱️ Avg Execution</h3>
                                <div className="stat-value">0ms</div>
                            </div>
                            <div className="stat-card">
                                <h3>🐛 Bugs Found</h3>
                                <div className="stat-value">0</div>
                            </div>
                        </div>
                    </div>
                )}
                
                {activeTab === 'testcases' && (
                    <div>
                        <h1>📝 Test Cases</h1>
                        {testCases.length === 0 ? (
                            <div style={{ 
                                textAlign: 'center', 
                                padding: '3rem', 
                                color: 'rgba(255,255,255,0.3)',
                                background: 'rgba(255,255,255,0.03)',
                                borderRadius: '16px',
                                marginTop: '1.5rem'
                            }}>
                                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📭</div>
                                <p>No test cases yet. Create your first test case!</p>
                            </div>
                        ) : (
                            testCases.map(tc => (
                                <div key={tc.id} className="test-card">
                                    <h3>{tc.title}</h3>
                                    <p>{tc.description || 'No description'}</p>
                                    <span style={{ 
                                        display: 'inline-block',
                                        padding: '0.2rem 0.6rem',
                                        borderRadius: '20px',
                                        fontSize: '0.7rem',
                                        background: tc.priority === 'High' ? 'rgba(255,71,87,0.2)' : 
                                                    tc.priority === 'Medium' ? 'rgba(255,165,2,0.2)' : 
                                                    'rgba(46,213,115,0.2)',
                                        color: tc.priority === 'High' ? '#ff4757' : 
                                               tc.priority === 'Medium' ? '#ffa502' : '#2ed573'
                                    }}>
                                        {tc.priority || 'Medium'}
                                    </span>
                                </div>
                            ))
                        )}
                    </div>
                )}
                
                {activeTab === 'ai' && (
                    <div>
                        <h1>🤖 AI Studio</h1>
                        <p style={{ color: 'rgba(255,255,255,0.5)' }}>
                            AI-powered test case generation and code review
                        </p>
                        <div className="stat-card" style={{ marginTop: '1.5rem' }}>
                            <h3>AI Test Generator</h3>
                            <p style={{ color: 'rgba(255,255,255,0.4)', margin: '0.5rem 0' }}>
                                Enter your requirement and let AI generate test cases
                            </p>
                            <textarea 
                                style={{
                                    width: '100%',
                                    padding: '1rem',
                                    background: 'rgba(0,0,0,0.3)',
                                    border: '1px solid rgba(255,255,255,0.1)',
                                    borderRadius: '12px',
                                    color: '#fff',
                                    fontSize: '0.95rem',
                                    minHeight: '100px',
                                    margin: '0.5rem 0'
                                }}
                                placeholder="Example: User should be able to login with email and password..."
                            />
                            <button className="login-btn" style={{ width: 'auto', padding: '0.7rem 2rem' }}>
                                🤖 Generate Test Cases
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

// ============================================
// LOGIN PAGE - Complete New Design
// ============================================
function LoginPage({ onLogin }) {
    const [isLogin, setIsLogin] = useState(true);
    const [emailOrUsername, setEmailOrUsername] = useState('');
    const [password, setPassword] = useState('');
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const handleSubmit = async () => {
        setLoading(true);
        setError('');
        setSuccess('');

        if (isLogin) {
            // Login: email/username + password
            if (!emailOrUsername || !password) {
                setError('⚠️ Please enter email/username and password.');
                setLoading(false);
                return;
            }

            const result = await onLogin(emailOrUsername, password);
            if (!result.success) {
                setError(result.error || '❌ Invalid credentials. Please try again.');
            }
        } else {
            // Register: username + email + password
            if (!username || !email || !password) {
                setError('⚠️ All fields are required.');
                setLoading(false);
                return;
            }

            // Email validation
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                setError('⚠️ Please enter a valid email address.');
                setLoading(false);
                return;
            }

            try {
                const response = await axios.post(`${API}/auth/register`, {
                    username,
                    email,
                    password
                });

                if (response.data.token) {
                    setSuccess('✅ Registration successful! Please login.');
                    setIsLogin(true);
                    setPassword('');
                    setEmail('');
                    setUsername('');
                    setEmailOrUsername('');
                }
            } catch (err) {
                setError(err.response?.data?.error || '❌ Registration failed. Please try again.');
            }
        }
        setLoading(false);
    };

    return (
        <div className="login-wrapper">
            {/* Floating Particles */}
            <div className="particles">
                {[...Array(10)].map((_, i) => (
                    <div key={i} className="particle"></div>
                ))}
            </div>

            <div className="login-container-glass">
                <div className="login-brand">
                    <div className="login-logo-wrapper">
                        <div className="login-logo-icon">🔍</div>
                    </div>
                    <h1>QAForge AI</h1>
                    <p className="subtitle">AI-Powered Quality Assurance</p>
                </div>

                <div className="login-card">
                    <h2>{isLogin ? 'Welcome Back' : 'Create Account'}</h2>
                    <p className="form-subtitle">
                        {isLogin ? 'Sign in to continue' : 'Start your QA journey'}
                    </p>

                    {/* Error & Success Messages */}
                    <div className={`error-msg ${error ? 'show' : ''}`}>{error}</div>
                    <div className={`success-msg ${success ? 'show' : ''}`}>{success}</div>

                    {!isLogin ? (
                        // Register Form
                        <>
                            <div className="input-group">
                                <span className="input-icon">👤</span>
                                <input
                                    type="text"
                                    placeholder="Username"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                />
                            </div>
                            <div className="input-group">
                                <span className="input-icon">📧</span>
                                <input
                                    type="email"
                                    placeholder="Email address"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                            </div>
                        </>
                    ) : (
                        // Login Form
                        <div className="input-group">
                            <span className="input-icon">👤</span>
                            <input
                                type="text"
                                placeholder="Email or Username"
                                value={emailOrUsername}
                                onChange={(e) => setEmailOrUsername(e.target.value)}
                            />
                        </div>
                    )}

                    {/* Password Field with Show/Hide */}
                    <div className="input-group password-group">
                        <span className="input-icon">🔒</span>
                        <input
                            type={showPassword ? 'text' : 'password'}
                            placeholder="Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
                        />
                        <button
                            type="button"
                            className="password-toggle"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label="Toggle password visibility"
                        >
                            {showPassword ? '👁️' : '👁️‍🗨️'}
                        </button>
                    </div>

                    <button className="login-btn" onClick={handleSubmit} disabled={loading}>
                        {loading ? '⏳ Please wait...' : (isLogin ? '🚀 Sign In' : '✨ Create Account')}
                    </button>

                    <p className="switch-auth">
                        {isLogin ? "Don't have an account? " : "Already have an account? "}
                        <span onClick={() => { 
                            setIsLogin(!isLogin); 
                            setError(''); 
                            setSuccess('');
                            setPassword('');
                        }}>
                            {isLogin ? 'Register' : 'Sign In'}
                        </span>
                    </p>
                </div>
            </div>
        </div>
    );
}

export default App;
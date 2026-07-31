import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000/api';

function TestCases({ token }) {
    const [testCases, setTestCases] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [priorityFilter, setPriorityFilter] = useState('');
    const [executing, setExecuting] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [newTestCase, setNewTestCase] = useState({
        title: '',
        description: '',
        steps: '[{"step":1,"action":"navigate","url":"https://example.com"}]',
        priority: 'Medium'
    });

    useEffect(() => {
        loadTestCases();
    }, [search, priorityFilter]);

    const loadTestCases = async () => {
        try {
            const params = new URLSearchParams();
            if (search) params.append('search', search);
            if (priorityFilter) params.append('priority', priorityFilter);
            
            const response = await axios.get(`${API}/testcases?${params}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setTestCases(response.data || []);
        } catch (error) {
            console.error('Error loading test cases:', error);
        }
        setLoading(false);
    };

    const createTestCase = async () => {
        try {
            const steps = JSON.parse(newTestCase.steps);
            const response = await axios.post(`${API}/testcases`, {
                title: newTestCase.title,
                description: newTestCase.description,
                steps: steps,
                priority: newTestCase.priority
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (response.status === 201) {
                alert('✅ Test case created successfully!');
                setShowForm(false);
                setNewTestCase({
                    title: '',
                    description: '',
                    steps: '[{"step":1,"action":"navigate","url":"https://example.com"}]',
                    priority: 'Medium'
                });
                loadTestCases();
            }
        } catch (error) {
            alert('❌ Error: ' + (error.response?.data?.error || error.message));
        }
    };

    const executeTest = async (id) => {
        setExecuting(id);
        try {
            const response = await axios.post(`${API}/testcases/${id}/execute`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            alert(`✅ Test ${response.data.status} in ${response.data.duration}ms`);
            loadTestCases();
        } catch (error) {
            alert('❌ Execution failed: ' + (error.response?.data?.error || error.message));
        }
        setExecuting(null);
    };

    const deleteTestCase = async (id) => {
        if (!window.confirm('Delete this test case?')) return;
        
        try {
            await axios.delete(`${API}/testcases/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            alert('✅ Deleted successfully');
            loadTestCases();
        } catch (error) {
            alert('❌ Delete failed');
        }
    };

    if (loading) {
        return (
            <div className="loading-container">
                <div className="loading-spinner"></div>
                <p>Loading test cases...</p>
            </div>
        );
    }

    return (
        <div className="testcases-page">
            <div className="page-header">
                <h1>📝 Test Cases</h1>
                <p>Create and manage your test automation suite</p>
            </div>

            {/* Controls */}
            <div className="test-controls">
                <div className="search-bar">
                    <input
                        type="text"
                        placeholder="🔍 Search test cases..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                    <select 
                        value={priorityFilter} 
                        onChange={(e) => setPriorityFilter(e.target.value)}
                    >
                        <option value="">All Priorities</option>
                        <option value="High">🔴 High</option>
                        <option value="Medium">🟡 Medium</option>
                        <option value="Low">🟢 Low</option>
                    </select>
                    <button className="btn-primary" onClick={() => setShowForm(!showForm)}>
                        + Create Test
                    </button>
                </div>
            </div>

            {/* Create Form */}
            {showForm && (
                <div className="form-card">
                    <h3>✨ Create New Test Case</h3>
                    <div className="form-group">
                        <label>Title *</label>
                        <input
                            type="text"
                            value={newTestCase.title}
                            onChange={(e) => setNewTestCase({...newTestCase, title: e.target.value})}
                            placeholder="Enter test case title"
                        />
                    </div>
                    <div className="form-group">
                        <label>Description</label>
                        <textarea
                            value={newTestCase.description}
                            onChange={(e) => setNewTestCase({...newTestCase, description: e.target.value})}
                            placeholder="Describe what this test does"
                            rows="3"
                        />
                    </div>
                    <div className="form-group">
                        <label>Priority</label>
                        <select
                            value={newTestCase.priority}
                            onChange={(e) => setNewTestCase({...newTestCase, priority: e.target.value})}
                        >
                            <option value="High">High</option>
                            <option value="Medium">Medium</option>
                            <option value="Low">Low</option>
                        </select>
                    </div>
                    <div className="form-group">
                        <label>Steps (JSON format)</label>
                        <textarea
                            value={newTestCase.steps}
                            onChange={(e) => setNewTestCase({...newTestCase, steps: e.target.value})}
                            rows="5"
                        />
                        <div className="helper-text">
                            💡 Example: [{"step":1,"action":"navigate","url":"https://google.com"}]
                        </div>
                    </div>
                    <div className="form-actions">
                        <button className="btn-primary" onClick={createTestCase}>✨ Create</button>
                        <button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
                    </div>
                </div>
            )}

            {/* Test Cases List */}
            {testCases.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-icon">📭</div>
                    <h3>No Test Cases Yet</h3>
                    <p>Create your first test case to get started</p>
                    <button className="btn-primary" onClick={() => setShowForm(true)}>
                        + Create Test Case
                    </button>
                </div>
            ) : (
                <div className="testcases-grid">
                    {testCases.map(tc => (
                        <div key={tc.id} className="test-card">
                            <div className="test-card-header">
                                <div className="test-priority" data-priority={tc.priority || 'Medium'}>
                                    {tc.priority || 'Medium'}
                                </div>
                                <button className="delete-icon" onClick={() => deleteTestCase(tc.id)}>
                                    🗑️
                                </button>
                            </div>
                            <h3 className="test-title">{tc.title}</h3>
                            <p className="test-desc">{tc.description?.substring(0, 100) || 'No description'}</p>
                            <div className="test-stats">
                                <span>📊 {tc.steps?.length || 0} steps</span>
                                <span className={`status-${tc.status || 'Active'}`}>
                                    {tc.status || 'Active'}
                                </span>
                                {tc.execution_stats?.total_executions > 0 && (
                                    <>
                                        <span>✅ {tc.execution_stats.passed || 0}</span>
                                        <span>❌ {tc.execution_stats.failed || 0}</span>
                                    </>
                                )}
                            </div>
                            <button 
                                className="btn-execute" 
                                onClick={() => executeTest(tc.id)}
                                disabled={executing === tc.id}
                            >
                                {executing === tc.id ? '⏳ Running...' : '▶ Run Test'}
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default TestCases;
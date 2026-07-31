import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000/api';

function Dashboard({ token }) {
    const [stats, setStats] = useState({
        total_testcases: 0,
        total_executions: 0,
        pass_rate: 0
    });
    const [recentExecutions, setRecentExecutions] = useState([]);
    const [priorityDist, setPriorityDist] = useState([]);
    const [topFailing, setTopFailing] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadDashboard();
    }, []);

    const loadDashboard = async () => {
        try {
            const response = await axios.get(`${API}/analytics/dashboard`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setStats(response.data.summary || { total_testcases: 0, total_executions: 0, pass_rate: 0 });
            setRecentExecutions(response.data.recent_executions || []);
            setPriorityDist(response.data.priority_distribution || []);
            setTopFailing(response.data.top_failing_tests || []);
        } catch (error) {
            console.error('Error loading dashboard:', error);
        }
        setLoading(false);
    };

    if (loading) {
        return (
            <div className="loading-container">
                <div className="loading-spinner"></div>
                <p>Loading dashboard...</p>
            </div>
        );
    }

    return (
        <div className="dashboard-page">
            <div className="page-header">
                <h1>📊 Dashboard</h1>
                <p>Real-time test automation analytics and insights</p>
            </div>

            {/* Stats Grid */}
            <div className="stats-grid">
                <div className="stat-card gradient-blue">
                    <div className="stat-icon">📋</div>
                    <div className="stat-info">
                        <div className="stat-value">{stats.total_testcases}</div>
                        <div className="stat-label">Total Test Cases</div>
                    </div>
                </div>
                <div className="stat-card gradient-green">
                    <div className="stat-icon">▶️</div>
                    <div className="stat-info">
                        <div className="stat-value">{stats.total_executions}</div>
                        <div className="stat-label">Total Executions</div>
                    </div>
                </div>
                <div className="stat-card gradient-purple">
                    <div className="stat-icon">📈</div>
                    <div className="stat-info">
                        <div className="stat-value">{stats.pass_rate}%</div>
                        <div className="stat-label">Pass Rate</div>
                    </div>
                </div>
                <div className="stat-card gradient-orange">
                    <div className="stat-icon">🐛</div>
                    <div className="stat-info">
                        <div className="stat-value">{topFailing.length}</div>
                        <div className="stat-label">Failing Tests</div>
                    </div>
                </div>
            </div>

            {/* Charts Row */}
            <div className="charts-row">
                {/* Recent Executions Chart */}
                <div className="chart-card">
                    <h3>📊 Recent Executions (Last 7 Days)</h3>
                    {recentExecutions.length === 0 ? (
                        <div className="chart-empty">No executions yet</div>
                    ) : (
                        <div className="execution-chart">
                            {recentExecutions.map((day) => (
                                <div key={day.date} className="chart-bar-group">
                                    <div className="chart-bars">
                                        <div 
                                            className="chart-bar passed" 
                                            style={{ 
                                                height: `${day.total > 0 ? (day.passed / day.total) * 100 : 0}%`,
                                                backgroundColor: '#2ed573'
                                            }}
                                        ></div>
                                        <div 
                                            className="chart-bar failed" 
                                            style={{ 
                                                height: `${day.total > 0 ? (day.failed / day.total) * 100 : 0}%`,
                                                backgroundColor: '#ff4757'
                                            }}
                                        ></div>
                                    </div>
                                    <div className="chart-label">
                                        {new Date(day.date).toLocaleDateString('en', { weekday: 'short' })}
                                    </div>
                                    <div className="chart-numbers">
                                        <span className="passed-count">✅ {day.passed}</span>
                                        <span className="failed-count">❌ {day.failed}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Priority Distribution */}
                <div className="chart-card">
                    <h3>🎯 Priority Distribution</h3>
                    {priorityDist.length === 0 ? (
                        <div className="chart-empty">No test cases yet</div>
                    ) : (
                        <div className="priority-dist">
                            {priorityDist.map((item) => (
                                <div key={item.priority} className="priority-item">
                                    <span className={`priority-label ${item.priority}`}>
                                        {item.priority || 'Unknown'}
                                    </span>
                                    <div className="priority-bar-wrapper">
                                        <div 
                                            className="priority-bar" 
                                            style={{ 
                                                width: `${(item.count / priorityDist.reduce((sum, p) => sum + p.count, 0)) * 100}%`,
                                                backgroundColor: item.priority === 'High' ? '#ff4757' :
                                                              item.priority === 'Medium' ? '#ffa502' : '#2ed573'
                                            }}
                                        ></div>
                                    </div>
                                    <span className="priority-count">{item.count}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Top Failing Tests */}
            {topFailing.length > 0 && (
                <div className="chart-card">
                    <h3>🔴 Top Failing Tests</h3>
                    <div className="failing-tests">
                        {topFailing.map((test) => (
                            <div key={test.id} className="failing-test-item">
                                <span className="failing-test-name">{test.title}</span>
                                <span className="failing-test-count">❌ {test.fail_count} failures</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Quick Actions */}
            <div className="quick-actions">
                <div className="quick-card" onClick={() => window.location.hash = '#create'}>
                    <div className="quick-icon">➕</div>
                    <div>Create Test</div>
                </div>
                <div className="quick-card" onClick={() => window.location.hash = '#ai'}>
                    <div className="quick-icon">🤖</div>
                    <div>AI Generate</div>
                </div>
                <div className="quick-card" onClick={() => window.location.hash = '#testcases'}>
                    <div className="quick-icon">📋</div>
                    <div>View All Tests</div>
                </div>
            </div>
        </div>
    );
}

export default Dashboard;
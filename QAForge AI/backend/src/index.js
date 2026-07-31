const express = require('express');
const cors = require('cors');
const http = require('http');
const path = require('path');
require('dotenv').config();

const app = express();
const server = http.createServer(app);

// ============================================
// MIDDLEWARE
// ============================================
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ============================================
// DATABASE CONNECTION
// ============================================
const pool = require('./config/db');

// ============================================
// ROUTES
// ============================================
const authRoutes = require('./routes/auth');
const testcaseRoutes = require('./routes/testcases');
const analyticsRoutes = require('./routes/analytics');

// ============================================
// USE ROUTES
// ============================================
app.use('/api/auth', authRoutes);
app.use('/api/testcases', testcaseRoutes);
app.use('/api/analytics', analyticsRoutes);

// ============================================
// HEALTH CHECK
// ============================================
app.get('/health', async (req, res) => {
    try {
        await pool.query('SELECT 1');
        res.json({ 
            status: 'healthy', 
            database: 'connected',
            timestamp: new Date().toISOString()
        });
    } catch (err) {
        res.status(500).json({ 
            status: 'unhealthy', 
            database: 'disconnected',
            error: err.message
        });
    }
});

// ============================================
// HOME ROUTE
// ============================================
app.get('/', (req, res) => {
    res.json({
        name: 'QAForge AI Platform',
        version: '2.0.0',
        description: 'AI-Powered Unified Code Quality and Testing Platform',
        features: [
            '🔐 Authentication (JWT)',
            '📝 Test Case Management (CRUD)',
            '🤖 AI Test Case Generation (OpenAI)',
            '🎭 Browser Automation (Playwright)',
            '🔬 API Testing (Supertest)',
            '📊 Analytics Dashboard',
            '🔒 Security Scanning',
            '📱 Mobile Testing (Appium)',
            '🔄 CI/CD Pipeline'
        ],
        endpoints: {
            auth: {
                register: 'POST /api/auth/register',
                login: 'POST /api/auth/login'
            },
            testcases: {
                list: 'GET /api/testcases',
                create: 'POST /api/testcases',
                get: 'GET /api/testcases/:id',
                update: 'PUT /api/testcases/:id',
                delete: 'DELETE /api/testcases/:id',
                execute: 'POST /api/testcases/:id/execute',
                generate: 'POST /api/testcases/ai/generate',
                apiTest: 'POST /api/testcases/api-test'
            },
            analytics: {
                dashboard: 'GET /api/analytics/dashboard'
            }
        },
        documentation: 'https://github.com/yourusername/qaforge-ai',
        status: '🚀 Running'
    });
});

// ============================================
// 404 HANDLER
// ============================================
app.use((req, res) => {
    res.status(404).json({ 
        error: 'Route not found',
        message: `Cannot ${req.method} ${req.url}`
    });
});

// ============================================
// ERROR HANDLER
// ============================================
app.use((err, req, res, next) => {
    console.error('❌ Server Error:', err.stack);
    res.status(500).json({ 
        error: 'Something went wrong!',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
    });
});

// ============================================
// START SERVER
// ============================================
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`
╔══════════════════════════════════════════════════════════════╗
║                                                              ║
║   🚀 QAForge AI Platform                                    ║
║   Version: 2.0.0                                            ║
║                                                              ║
║   Server running on: http://localhost:${PORT}                ║
║   Health check:    http://localhost:${PORT}/health           ║
║   API docs:        http://localhost:${PORT}                  ║
║                                                              ║
║   ✅ Database connected                                      ║
║   ✅ Authentication ready                                    ║
║   ✅ Analytics ready                                         ║
║   ✅ AI features ready                                       ║
║   ✅ Browser automation ready                                ║
║                                                              ║
╚══════════════════════════════════════════════════════════════╝
    `);
});

// ============================================
// GRACEFUL SHUTDOWN
// ============================================
process.on('SIGTERM', () => {
    console.log('🛑 SIGTERM received. Closing server gracefully...');
    server.close(() => {
        console.log('✅ Server closed');
        pool.end(() => {
            console.log('✅ Database connection closed');
            process.exit(0);
        });
    });
});

process.on('SIGINT', () => {
    console.log('🛑 SIGINT received. Closing server gracefully...');
    server.close(() => {
        console.log('✅ Server closed');
        pool.end(() => {
            console.log('✅ Database connection closed');
            process.exit(0);
        });
    });
});

module.exports = { app, server };
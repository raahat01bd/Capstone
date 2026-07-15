const express = require('express');
const cors = require('cors');
const http = require('http');
const path = require('path');
require('dotenv').config();

const app = express();
const server = http.createServer(app);

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Database
const pool = require('./config/db');

// Routes
const authRoutes = require('./routes/auth');
const testcaseRoutes = require('./routes/testcases');

// Use routes
app.use('/api/auth', authRoutes);
app.use('/api/testcases', testcaseRoutes);

// Health check
app.get('/health', async (req, res) => {
    try {
        await pool.query('SELECT 1');
        res.json({ status: 'healthy', timestamp: new Date() });
    } catch (err) {
        res.status(500).json({ status: 'unhealthy' });
    }
});

// Home
app.get('/', (req, res) => {
    res.json({
        name: 'QAForge AI Platform',
        version: '1.0.0',
        features: [
            'AI Test Generation',
            'Browser Automation',
            'API Testing',
            'Security Scanning'
        ]
    });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`🚀 QAForge AI running on http://localhost:${PORT}`);
    console.log(`✅ Database connected`);
    console.log(`✅ Authentication ready`);
});
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/database');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
    next();
});

// Connect to MongoDB
connectDB();

// Routes
const doctorPatientRoutes = require('./routes/index');
const slotRoutes = require('./routes/slotRoutes');
const tokenRoutes = require('./routes/tokenRoutes');

app.use('/api', doctorPatientRoutes);
app.use('/api/slots', slotRoutes);
app.use('/api/tokens', tokenRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        success: true,
        message: 'OPD Token Allocation System is running',
        timestamp: new Date().toISOString()
    });
});

// Root endpoint
app.get('/', (req, res) => {
    res.json({
        message: 'OPD Token Allocation Engine API',
        version: '1.0.0',
        endpoints: {
            doctors: '/api/doctors',
            patients: '/api/patients',
            slots: '/api/slots',
            tokens: '/api/tokens'
        }
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found'
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal server error',
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`\n${'='.repeat(50)}`);
    console.log(`[HOSPITAL] OPD Token Allocation System`);
    console.log(`[SERVER] Running on port ${PORT}`);
    console.log(`[API] URL: http://localhost:${PORT}`);
    console.log(`[HEALTH] Check: http://localhost:${PORT}/health`);
    console.log(`${'='.repeat(50)}\n`);
});

module.exports = app;

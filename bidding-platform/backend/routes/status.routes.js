const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

// @route   GET api/status
// @desc    Check API and DB health
// @access  Public
router.get('/', (req, res) => {
    // 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
    const dbStatus = mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected';
    
    res.json({
        server: 'Online',
        database: dbStatus,
        uptime: process.uptime(),
        timestamp: new Date()
    });
});

module.exports = router;
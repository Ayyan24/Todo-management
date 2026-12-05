const express = require('express');
const mongoose = require('mongoose');
const authRoutes = require('./auth.routes');
const todoRoutes = require('./todo.routes');
const userRoutes = require('./user.routes');
const adminRoutes = require('./admin.routes');

const router = express.Router();

router.get('/health', (_req, res) => {
  const readyStateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  res.status(200).json({
    success: true,
    message: 'API is healthy',
    database: readyStateMap[mongoose.connection.readyState] || 'unknown',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/todos', todoRoutes);
router.use('/users', userRoutes);
router.use('/admin', adminRoutes);

module.exports = router;

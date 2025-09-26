const express = require('express');
const router = express.Router();

const yaml = require('js-yaml');
const authRoutes = require('./auth');
const solisRoutes = require('./solis');
const chatRoutes = require('./chat');
const solisAIRoutes = require('./solisai');

// Use the route modules
router.use('/auth', authRoutes);
router.use('/solis', solisRoutes);
router.use('/chat', chatRoutes);
router.use('/solisai', solisAIRoutes);

module.exports = router;

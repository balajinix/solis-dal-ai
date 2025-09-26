// ### backend/src/routes/solis/index.js

const express = require('express');
const solisController = require('./solisController');

const router = express.Router();

/**
 * @route   POST /api/solis/data
 * @desc    Get top endpoints with performance metrics
 * @access  Private
 */
router.post('/data', solisController.getFederatedData);

module.exports = router;
/**
 * SolisAI Chat routes
 */
const express = require('express');
const solisAIController = require('./solisAIController');

const router = express.Router();

/**
 * @route   GET /api/solisai/history
 * @desc    Get chat history from the SolisAI service
 * @access  Public
 */
router.get('/history', solisAIController.getHistory);

/**
 * @route   POST /api/solisai
 * @desc    Process a chat message through the SolisAI service
 * @access  Public
 */
router.post('/', solisAIController.processMessage);

/**
 * @route   POST /api/solisai/reset
 * @desc    Reset the chat history
 * @access  Public
 */
router.post('/reset', solisAIController.resetChat);

module.exports = router;

/**
 * Chat routes
 */
const express = require('express');
const chatController = require('./chatController');

const router = express.Router();

/**
 * @route   GET /api/chat/history
 * @desc    Get chat history from the LLM service
 * @access  Public
 */
router.get('/history', chatController.getHistory);

/**
 * @route   POST /api/chat
 * @desc    Process a chat message through the LLM service
 * @access  Public
 */
router.post('/', chatController.processMessage);

/**
 * @route   POST /api/chat/reset
 * @desc    Reset the chat history
 * @access  Public
 */
router.post('/reset', chatController.resetChat);

module.exports = router;
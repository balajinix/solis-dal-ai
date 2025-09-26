/**
 * Chat Controller
 * Handles chat-related logic and communication with the LLM service
 */
const axios = require('axios');

// Get LLM service URL from environment variable or use default
const LLM_SERVICE_URL = process.env.LLM_SERVICE_URL || 'http://localhost:5005/api';

/**
 * Get chat history from the LLM service
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
exports.getHistory = async (req, res) => {
  try {
    console.log(`Fetching chat history from LLM service at: ${LLM_SERVICE_URL}/history`);
    const response = await axios.get(`${LLM_SERVICE_URL}/history`);
    console.log('History response received from LLM service');
    res.json(response.data);
  } catch (error) {
    console.error('Error fetching chat history from LLM service:', error.message);
    res.status(500).json({ 
      error: 'Failed to fetch chat history',
      message: error.message
    });
  }
};

/**
 * Process a chat message through the LLM service
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
exports.processMessage = async (req, res) => {
  try {
    const { message } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }
    
    console.log(`Sending message to LLM service at: ${LLM_SERVICE_URL}/chat`);
    
    const response = await axios.post(`${LLM_SERVICE_URL}/chat`, { message });
    console.log('Response received from LLM service');
    
    res.json(response.data);
  } catch (error) {
    console.error('Error processing message with LLM service:', error.message);
    res.status(500).json({ 
      error: 'Failed to process message',
      message: error.message
    });
  }
};

/**
 * Reset the chat by calling the LLM service
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
exports.resetChat = async (req, res) => {
  try {
    console.log(`Resetting chat at LLM service: ${LLM_SERVICE_URL}/reset`);
    const response = await axios.post(`${LLM_SERVICE_URL}/reset`);
    console.log('Reset response received from LLM service');
    res.json(response.data);
  } catch (error) {
    console.error('Error resetting chat with LLM service:', error.message);
    res.status(500).json({ 
      error: 'Failed to reset chat',
      message: error.message
    });
  }
};
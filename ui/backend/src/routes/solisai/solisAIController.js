/**
 * SolisAI Chat Controller
 * Handles API requests for SolisAI-based chat functionality
 */
const solisAIService = require('../../services/solisAIService');

/**
 * Get chat history from the SolisAI service
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
exports.getHistory = async (req, res) => {
  try {
    const history = await solisAIService.getHistory();
    res.json(history);
  } catch (error) {
    console.error('Error in getHistory controller:', error);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Process a chat message using the SolisAI service
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
exports.processMessage = async (req, res) => {
  try {
    const { message, graphql_query } = req.body;
    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const response = await solisAIService.processMessage(message, 'default', graphql_query);
    res.json(response);
  } catch (error) {
    console.error('Error in processMessage controller:', error);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Reset the chat history in the SolisAI service
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
exports.resetChat = async (req, res) => {
  try {
    const response = await solisAIService.resetChat();
    res.json(response);
  } catch (error) {
    console.error('Error in resetChat controller:', error);
    res.status(500).json({ error: error.message });
  }
};

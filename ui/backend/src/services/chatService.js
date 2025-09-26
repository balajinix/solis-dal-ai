/**
 * Chat Service
 * Handles communication with the Python LLM service
 */
const axios = require('axios');

class ChatService {
  constructor() {
    // Initialize with the Python LLM service URL from environment or use default
    this.llmServiceUrl = process.env.LLM_SERVICE_URL || 'http://localhost:5005/api';
  }

  /**
   * Get the chat history from the LLM service
   * @returns {Promise<Object>} Object containing the chat messages
   */
  async getHistory() {
    try {
      const response = await axios.get(`${this.llmServiceUrl}/history`);
      return response.data;
    } catch (error) {
      console.error('Error fetching chat history from LLM service:', error);
      throw new Error('Failed to fetch chat history from LLM service');
    }
  }

  /**
   * Process a user message by sending it to the LLM service
   * @param {string} message - The user's message content
   * @returns {Promise<Object>} Response from the LLM service
   */
  async processMessage(message) {
    try {
      const response = await axios.post(`${this.llmServiceUrl}/chat`, {
        message: message
      });
      return response.data;
    } catch (error) {
      console.error('Error processing message with LLM service:', error);
      throw new Error('Failed to process message with LLM service');
    }
  }

  /**
   * Reset the chat by calling the LLM service reset endpoint
   * @returns {Promise<Object>} Status object from the LLM service
   */
  async resetChat() {
    try {
      const response = await axios.post(`${this.llmServiceUrl}/reset`);
      return response.data;
    } catch (error) {
      console.error('Error resetting chat with LLM service:', error);
      throw new Error('Failed to reset chat with LLM service');
    }
  }
}

module.exports = new ChatService();
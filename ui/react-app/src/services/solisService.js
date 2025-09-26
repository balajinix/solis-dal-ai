import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_BASE_URL || 'http://localhost:9002/api';

/**
 * Service to interact with GraphQL backend endpoints via the Solis service
 */
class FederationService {
  /**
   * Execute a GraphQL query using the backend as a proxy
   * 
   * @param {Object} options - Query options
   * @param {string} options.query - The GraphQL query to execute
   * @param {Object} options.variables - Variables for the GraphQL query
   * @param {Object} options.context - Additional context (like app name) to pass to the backend
   * @returns {Promise<Object>} - The response data
   */
  async executeGraphQL({ query, variables, context = {} }) {
    try {
      console.log('Executing GraphQL query via backend service');
      
      const response = await axios.post(`${API_BASE_URL}/solis/data`, {
        query,
        variables,
        context
      });
      
      console.log('GraphQL response received');
      return response.data;
    } catch (error) {
      console.error('Error executing GraphQL query:', error);
      throw error;
    }
  }
}

export default new FederationService();
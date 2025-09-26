// ### backend/src/services/solisService.js
const axios = require("axios");
const config = require("../config/config");
// const mockData = require("./mockSolisData");

/**
 * Solis Service to handle Federated API interactions
 */
class SolisService {
  constructor() {
    this.baseUrl = config.solis.apiUrl;
    this.apiToken = config.solis.apiToken;
  }

// Assisted by watsonx Code Assistant 
/**
 * Executes a GraphQL query with the provided variables.
 * @param {string} query - The GraphQL query.
 * @param {object} variables - The variables to be used in the query.
 * @returns {object} - The response data from the GraphQL API.
 */
  async executeGraphQL(query, variables) {
    try {
      console.log('SolisService: Executing GraphQL query with variables:', 
        JSON.stringify(variables, null, 2));
            
      // Make the real API call
      const response = await axios({
        url: this.baseUrl,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `apikey ${this.apiToken}`
        },
        data: {
          query,
          variables
        }
      });
      // return mockData
      return response.data;
    } catch (error) {
      console.error("Error executing GraphQL query:", error);
      throw error;
    }
  }

  /**
   * Legacy method for backward compatibility
   * @deprecated Use executeGraphQL instead
   */
  async getFederatedData(query, variables) {
    return this.executeGraphQL(query, variables);
  }
}

module.exports = new SolisService();
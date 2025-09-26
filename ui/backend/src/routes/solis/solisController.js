const solisService = require('../../services/solisService');

/**
 * Generic endpoint to execute GraphQL queries against the Solis API
 * @param {Object} req - Express request object
 * @param {Object} req.body - Request body
 * @param {string} req.body.query - GraphQL query to execute
 * @param {Object} req.body.variables - Variables for the GraphQL query
 * @param {Object} req.body.context - Additional context information
 * @param {Object} res - Express response object
 * @returns {Promise<void>}
 */
async function getFederatedData(req, res) {
  try {
    console.log('Solis Controller: About to execute GraphQL query');

    const { query, variables, context = {} } = req.body;

    const appName = context?.selectedApp || req.query.app || 'robotshop-aws';

    console.log(`GraphQL operation for app: ${appName}`);
    console.log('#######  Solis backend route service vars and query: ', query, JSON.stringify(variables, null, 2));
    const data = await solisService.executeGraphQL(query, variables);

    res.json(data);
  } catch (error) {
    console.error('Error executing GraphQL query:', error);
    res.status(500).json({ 
      error: 'Failed to execute GraphQL query',
      message: error.message
    });
  }
}

module.exports = {
  getFederatedData
};
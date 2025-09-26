// GraphQL query for retrieving budget data
export const budgetQuery = `
query GetBudgets {
  apptio_budgets {
    result {
      id
      name
      basis
      ownerId
      viewId
      months {
        month
        threshold
      }
    }
  }
}
`;

/**
 * Default variables for the vulnerabilities query
 * This query doesn't require variables, sp include an empty object
 */
export const defaultVariables = {};
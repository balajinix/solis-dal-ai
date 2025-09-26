/**
 * GraphQL query for the Concert Data component
 */
export const vulnerabilitiesQuery = `
query GetVulnerabilities {
  concert_vulnerabilities(
    page_size: 15
    page_number: 0
  ) {
    cves {
      cve
      exceptions_requested
      cvss
      highest_finding_risk_score
      description
      severity
      total_findings
      has_open_tickets
      open_tickets
      package_name
      package_version
      state
      wx_details
      wx_recommendation
      related_cves
      access_point_count
      application_count
      comment
      highest_finding_priority
      has_unassessed_findings
      has_exceptions_requested
    }
  }
}
`;

/**
 * Default variables for the vulnerabilities query
 * This query doesn't require variables, sp include an empty object
 */
export const defaultVariables = {};
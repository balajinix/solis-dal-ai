/**
 * GraphQL query for the Federation Table component
 */
export const applicationsQuery = `
query Applications($fillTimeSeries: Boolean, $input: instana_callGroup_request, 
                   $f: instana_ApplicationFilter!, $n: Int, $a: String, 
                   $l: String!) 
{
  applications: instana_applications(first: $n, filter: $f, after: $a) {
     edges {
      node {
        id
        label
        optimizations {
          actions {
            displayName
            risk {
              severity
              description
              importance
            }
          }
        }
        vulnerabilities ( application_name: $l ) {
          vulnerability_details {
            cve
            severity
            highest_finding_risk_score
            has_open_tickets
            description
            findings {
              priority
              risk_score
              source_entity_name
              source_entity_type
            }
            has_exceptions_requested
            has_open_tickets
            state
          }
        }
        performance (fillTimeSeries: $fillTimeSeries, input: $input) {
          items {
            name
            metrics
            timestamp
          }
        }
        services {
          id
          label
          technologies
          types
          endpoints {
            id
            label
            technologies
            type
            syntheticType
          }
        }
      }
    }
  }
}
`;

/**
 * Default variables for the query
 */
export const getFederationVariables = (appName, groupBy) => ({
  l: appName,
  f: {
    label: { "eq": appName },
    timeFrame: {
      ge: "2025-03-18T15:10:57Z",
      le: "2025-03-18T20:10:57Z"
    }
  },
  n: 10,
  a: "",
  fillTimeSeries: false,
  input: {
    timeFrame: {
      to: Date.now(),
      windowSize: 86400000 // 24 hours in milliseconds
    },
    tagFilterExpression: {
      type: "EXPRESSION",
      logicalOperator: "AND",
      elements: [
        {
          type: "TAG_FILTER",
          name: "application.name",
          operator: "CONTAINS",
          entity: "DESTINATION",
          value: appName
        }
      ]
    },
    metrics: [
      {
        metric: "erroneousCalls",
        aggregation: "SUM"
      },
      {
        metric: "errors",
        aggregation: "MEAN"
      },
      {
        metric: "latency",
        aggregation: "MEAN"
      },
      {
        metric: "calls",
        aggregation: "SUM"
      }
    ],
    order: {
      by: "erroneousCalls",
      direction: "DESC"
    },
    group: {
      groupbyTag: groupBy,
      groupbyTagEntity: "DESTINATION"
    },
    pagination: {
      retrievalSize: 100
    },
    includeInternal: false,
    includeSynthetic: false
  }
});
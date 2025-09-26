/**
 * GraphQL query for the Monitoring Table component
 */
export const callGroupQuery = `
query instana_callGroup($fillTimeSeries: Boolean, $input: instana_callGroup_request) {
  instana_callGroup(fillTimeSeries: $fillTimeSeries, input: $input) {
    items {
      name
      metrics
      timestamp
    }
    totalHits
    totalRepresentedItemCount
    totalRetainedItemCount
    canLoadMore
  }
}
`;

/**
 * Default variables for the callGroup query
 */
export const getDefaultVariables = (appName) => ({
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
      groupbyTag: "endpoint.name",
      groupbyTagEntity: "DESTINATION"
    },
    pagination: {
      retrievalSize: 15
    },
    includeInternal: false,
    includeSynthetic: false
  }
});
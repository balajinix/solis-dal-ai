import React, { useState, useEffect } from "react";
import {
  Table,
  TableHead,
  TableRow,
  TableHeader,
  TableBody,
  TableCell,
  Loading,
  InlineNotification,
  Tag,
  Link
} from "@carbon/react";
import federationService from "../../services/solisService";
import TableModal from "../../components/TableModal";
import { applicationsQuery, getFederationVariables } from "./queries";
import "./FederationTable.scss";

const FederationTable = ({ selectedApp }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [applicationData, setApplicationData] = useState([]);
  const [expandedRows, setExpandedRows] = useState({});
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedActions, setSelectedActions] = useState([]);
  const [selectedAppName, setSelectedAppName] = useState("");
  
  // State for CVE modal
  const [cveModalOpen, setCveModalOpen] = useState(false);
  const [selectedCVEs, setSelectedCVEs] = useState([]);
  const [selectedCVEAppName, setSelectedCVEAppName] = useState("");
  
  // State for performance data
  const [applicationPerformance, setApplicationPerformance] = useState(null);  // New state for app performance
  const [servicePerformance, setServicePerformance] = useState(null);
  const [endpointPerformance, setEndpointPerformance] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        console.log("Executing GraphQL query for app:", selectedApp);

        // Execute the application performance query
        const applicationVariables = getFederationVariables(selectedApp, 'application.name');
        const applicationPerfResponse = await federationService.executeGraphQL({
          query: applicationsQuery,
          variables: applicationVariables,
          context: { selectedApp }
        });
        
        // Execute the service performance query
        const serviceVariables = getFederationVariables(selectedApp, 'service.name');
        const servicePerfResponse = await federationService.executeGraphQL({
          query: applicationsQuery,
          variables: serviceVariables,
          context: { selectedApp }
        });

        // Execute the endpoint performance query
        const endpointVariables = getFederationVariables(selectedApp, 'endpoint.name');
        const endpointPerfResponse = await federationService.executeGraphQL({
          query: applicationsQuery,
          variables: endpointVariables,
          context: { selectedApp }
        });
        
        const response = servicePerfResponse;

        // Set performance data
        setApplicationPerformance(applicationPerfResponse?.data?.applications?.edges[0]?.node?.performance);
        setServicePerformance(servicePerfResponse?.data?.applications?.edges[0]?.node?.performance);
        setEndpointPerformance(endpointPerfResponse?.data?.applications?.edges[0]?.node?.performance);

        const processedData = processApplicationData(response);
        setApplicationData(processedData);
        setLoading(false);
      } catch (err) {
        console.error("Error in FederationTable:", err);
        setError(err.message || "Failed to fetch application data");
        setLoading(false);
      }
    };
    fetchData();
  }, [selectedApp]);

  // Helper function to find performance metrics for a given name
  const findPerformanceMetrics = (perfData, name) => {
    if (!perfData?.items) return null;
    return perfData.items.find(item => item.name === name);
  };

  // Helper function to format metrics for display
  const formatMetrics = (metrics) => {
    if (!metrics) return {};
    
    const extractValue = (metricArray) => {
      if (Array.isArray(metricArray) && metricArray.length > 0 && Array.isArray(metricArray[0])) {
        return metricArray[0][1];
      }
      return 0;
    };

    return {
      calls: extractValue(metrics["calls.sum"]),
      erroneousCalls: extractValue(metrics["erroneousCalls.sum"]),
      errors: parseFloat(extractValue(metrics["errors.mean"]) || 0).toFixed(4),
      latency: parseFloat(extractValue(metrics["latency.mean"]) || 0).toFixed(2)
    };
  };

  const processApplicationData = (apiResponse) => {
    console.log("Federation API Response:", apiResponse);
    if (
      !apiResponse ||
      !apiResponse.data ||
      !apiResponse.data.applications ||
      !apiResponse.data.applications.edges
    ) {
      console.warn("Empty API response or unexpected format received");
      return [];
    }

    const tableRows = [];
    let rowId = 0;

    const createApplicationRow = (app) => {
      rowId++;
      const appRowId = `app-${rowId}`;
      
      const actions = app.optimizations?.flatMap(optimization => 
        optimization.actions || []
      ) || [];
      
      const vulnerabilities = app.vulnerabilities?.vulnerability_details || [];

      tableRows.push({
        id: appRowId,
        appId: app.id,
        name: app.label,
        type: "application",
        boundaryScope: app.boundaryScope,
        serviceCount: app.services?.length || 0,
        endpointCount:
          app.services?.reduce(
            (count, service) => count + (service.endpoints?.length || 0),
            0
          ) || 0,
        technologies: [],
        isExpandable: app.services && app.services.length > 0,
        level: 0,
        parentId: null,
        actions: actions,
        vulnerabilities: vulnerabilities
      });
      return appRowId;
    };

    const createServiceRow = (service, appId, appRowId) => {
      rowId++;
      const serviceRowId = `service-${rowId}`;
      tableRows.push({
        id: serviceRowId,
        appId: appId,
        serviceId: service.id,
        name: service.label,
        type: "service",
        technologies: service.technologies || [],
        serviceTypes: service.types || [],
        endpointCount: service.endpoints?.length || 0,
        isExpandable: service.endpoints && service.endpoints.length > 0,
        level: 1,
        parentId: appRowId
      });
      return serviceRowId;
    };

    const createEndpointRow = (endpoint, appId, serviceId, serviceRowId) => {
      rowId++;
      tableRows.push({
        id: `endpoint-${rowId}`,
        appId: appId,
        serviceId: serviceId,
        endpointId: endpoint.id,
        name: endpoint.label,
        type: "endpoint",
        technologies: endpoint.technologies || [],
        endpointType: endpoint.type,
        syntheticType: endpoint.syntheticType,
        isExpandable: false,
        level: 2,
        parentId: serviceRowId
      });
    };

    apiResponse.data.applications.edges.forEach((edge) => {
      const app = edge.node;
      const appRowId = createApplicationRow(app);

      if (app.services && app.services.length > 0) {
        app.services.forEach((service) => {
          const serviceRowId = createServiceRow(service, app.id, appRowId);

          if (service.endpoints && service.endpoints.length > 0) {
            service.endpoints.forEach((endpoint) => {
              createEndpointRow(endpoint, app.id, service.id, serviceRowId);
            });
          }
        });
      }
    });

    return tableRows;
  };

  const toggleRowExpansion = (rowId) => {
    setExpandedRows((prev) => ({
      ...prev,
      [rowId]: !prev[rowId]
    }));
  };

  const openActionsModal = (actions, appName) => {
    setSelectedActions(actions);
    setSelectedAppName(appName);
    setModalOpen(true);
  };
  
  const openCVEModal = (vulnerabilities, appName) => {
    setSelectedCVEs(vulnerabilities);
    setSelectedCVEAppName(appName);
    setCveModalOpen(true);
  };

  const isRowVisible = (row) => {
    if (row.level === 0) {
      return true;
    } else if (row.level === 1) {
      return expandedRows[row.parentId] === true;
    } else if (row.level === 2) {
      const serviceVisible = expandedRows[row.parentId] === true;

      const parentService = applicationData.find((r) => r.id === row.parentId);
      if (parentService) {
        return serviceVisible && expandedRows[parentService.parentId] === true;
      }
      return false;
    }
    return false;
  };

  // Modal configurations remain unchanged...
  const actionModalColumns = [
    { key: 'displayName', header: 'Action' },
    { 
      key: 'severity', 
      header: 'Severity',
      renderTag: (severity) => {
        switch (severity) {
          case "CRITICAL":
            return "red";
          case "MAJOR":
            return "magenta";
          case "MINOR":
            return "purple";
          default:
            return "gray";
        }
      }
    },
    { key: 'description', header: 'Description' }
  ];
  
  const cveModalColumns = [
    { key: 'cve', header: 'CVE' },
    { 
      key: 'severity', 
      header: 'Severity',
      renderTag: (severity) => {
        const upperSeverity = typeof severity === 'string' ? severity.toUpperCase() : severity;
        switch (upperSeverity) {
          case "CRITICAL":
            return "red";
          case "HIGH":
            return "magenta";
          case "MEDIUM":
            return "purple";
          case "LOW":
            return "blue";
          default:
            return "gray";
        }
      }
    },
    { key: 'highest_finding_risk_score', header: 'Risk Score' },
    { 
      key: 'has_open_tickets', 
      header: 'Open Tickets',
      render: (value) => value ? 'Yes' : 'No'
    },
    { key: 'description', header: 'Details', render: (value) => value || 'No details available' }
  ];

  const prepareActionsData = () => {
    return selectedActions.map((action) => ({
      displayName: action.displayName,
      severity: action.risk.severity,
      description: action.risk.description
    }));
  };
  
  const prepareCVEData = () => {
    return selectedCVEs.map((cve) => ({
      cve: cve.cve,
      severity: cve.severity,
      highest_finding_risk_score: cve.highest_finding_risk_score,
      has_open_tickets: cve.has_open_tickets,
      description: cve.description || 'No details available',
      state: cve.state
    }));
  };

  const headers = [
    { key: "name", header: "Name" },
    { key: "type", header: "Type" },
    { key: "technologies", header: "Technologies" },
    { key: "details", header: "Details" },
    { key: "performance", header: "Performance" },
    { key: "actions", header: "Recommended Actions" },
    { key: "risks", header: "Risks" }
  ];

  if (loading) {
    return (
      <Loading
        description="Loading data..."
        withOverlay={false}
        small
      />
    );
  }

  if (error) {
    return (
      <InlineNotification
        kind="error"
        title="Error loading data, check console logs"
        subtitle={error}
        lowContrast
      />
    );
  }

  if (applicationData.length === 0) {
    return (
      <InlineNotification
        kind="info"
        title="No application data available"
        subtitle="No applications were found for the selected criteria."
        lowContrast
      />
    );
  }

  const visibleRows = applicationData.filter((row) => isRowVisible(row));

  return (
    <div className="federation-table application-hierarchy">
      <Table>
        <TableHead>
          <TableRow>
            {headers.map((header) => (
              <TableHeader key={header.key}>{header.header}</TableHeader>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {visibleRows.map((row) => {
            const isExpanded = expandedRows[row.id] === true;
            const indentationPadding = row.level * 24;

            const chevronIcon = isExpanded ? "V" : ">";

            // Get performance metrics for application rows
            let applicationMetrics = null;
            if (row.type === "application" && applicationPerformance) {
              const metrics = findPerformanceMetrics(applicationPerformance, row.name);
              applicationMetrics = metrics ? formatMetrics(metrics.metrics) : null;
            }

            // Get performance metrics for service rows
            let serviceMetrics = null;
            if (row.type === "service" && servicePerformance) {
              const metrics = findPerformanceMetrics(servicePerformance, row.name);
              serviceMetrics = metrics ? formatMetrics(metrics.metrics) : null;
            }

            // Get performance metrics for endpoint rows
            let endpointMetrics = null;
            if (row.type === "endpoint" && endpointPerformance) {
              const metrics = findPerformanceMetrics(endpointPerformance, row.name);
              endpointMetrics = metrics ? formatMetrics(metrics.metrics) : null;
            }

            return (
              <TableRow key={row.id} className={`row-level-${row.level}`}>
                <TableCell>
                  <div style={{ display: "flex", alignItems: "center" }}>
                    <div
                      style={{ paddingLeft: `${indentationPadding}px` }}
                    ></div>
                    {row.isExpandable ? (
                      <button
                        className="expand-button"
                        onClick={() => toggleRowExpansion(row.id)}
                        aria-label={isExpanded ? "Collapse" : "Expand"}
                      >
                       <span style={{ fontSize: "16px", fontWeight: "bold" }}>{chevronIcon}</span>
                      </button>
                    ) : (
                      <div style={{ width: "16px", marginRight: "8px" }}></div>
                    )}
                    <span>{row.name}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Tag
                    type={
                      row.type === "application"
                        ? "blue"
                        : row.type === "service"
                        ? "green"
                        : "purple"
                    }
                  >
                    {row.type}
                  </Tag>
                </TableCell>
                <TableCell>
                  {row.technologies &&
                    row.technologies.map((tech, idx) => (
                      <Tag key={idx} type="gray" className="tech-tag">
                        {tech}
                      </Tag>
                    ))}
                  {row.serviceTypes &&
                    row.serviceTypes.map((type, idx) => (
                      <Tag key={idx} type="teal" className="tech-tag">
                        {type}
                      </Tag>
                    ))}
                </TableCell>
                <TableCell>
                  {row.type === "application" && (
                    <div className="details-column">
                      <div>Services: {row.serviceCount}</div>
                      <div>Endpoints: {row.endpointCount}</div>
                      <div>Scope: {row.boundaryScope}</div>
                    </div>
                  )}
                  {row.type === "service" && (
                    <div className="details-column">
                      <div>Endpoints: {row.endpointCount}</div>
                    </div>
                  )}
                  {row.type === "endpoint" && (
                    <div className="details-column">
                      <div>Type: {row.endpointType}</div>
                      {row.syntheticType && (
                        <div>Synthetic: {row.syntheticType}</div>
                      )}
                    </div>
                  )}
                </TableCell>
                <TableCell>
                  {row.type === "application" && applicationMetrics && (
                    <div className="performance-column">
                      <div>Calls: {applicationMetrics.calls?.toLocaleString()}</div>
                      <div style={{ 
                        color: applicationMetrics.latency > 500 ? '#fa4d56' : // Red for > 500ms
                               applicationMetrics.latency > 250 ? '#ff8389' : // Orange for > 250ms
                               'inherit' 
                      }}>
                        Latency: {applicationMetrics.latency}ms
                      </div>
                    </div>
                  )}
                  {row.type === "service" && serviceMetrics && (
                    <div className="performance-column">
                      <div>Calls: {serviceMetrics.calls?.toLocaleString()}</div>
                      <div style={{ 
                        color: serviceMetrics.latency > 500 ? '#fa4d56' : // Red for > 500ms
                               serviceMetrics.latency > 250 ? '#ff8389' : // Orange for > 250ms
                               'inherit' 
                      }}>
                        Latency: {serviceMetrics.latency}ms
                      </div>
                    </div>
                  )}
                  {row.type === "endpoint" && endpointMetrics && (
                    <div className="performance-column">
                      <div style={{ 
                        color: endpointMetrics.latency > 500 ? '#fa4d56' : // Red for > 500ms
                               endpointMetrics.latency > 250 ? '#ff8389' : // Orange for > 250ms
                               'inherit' 
                      }}>
                        Latency: {endpointMetrics.latency}ms
                      </div>
                      <div>Calls: {endpointMetrics.calls?.toLocaleString()}</div>
                      {endpointMetrics.errors && parseFloat(endpointMetrics.errors) > 0 && (
                        <div>Errors: {endpointMetrics.errors}</div>
                      )}
                      {endpointMetrics.erroneousCalls > 0 && (
                        <div>ErrCalls: {endpointMetrics.erroneousCalls.toLocaleString()}</div>
                      )}
                    </div>
                  )}
                </TableCell>
                <TableCell>
                  {row.type === "application" && row.actions && row.actions.length > 0 ? (
                    <Link onClick={() => openActionsModal(row.actions, row.name)}>
                      Actions ({row.actions.length})
                    </Link>
                  ) : null}
                </TableCell>
                <TableCell>
                  {row.type === "application" && row.vulnerabilities && row.vulnerabilities.length > 0 ? (
                    <Link onClick={() => openCVEModal(row.vulnerabilities, row.name)}>
                      CVE ({row.vulnerabilities.length})
                    </Link>
                  ) : null}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      
      {/* Actions Modal */}
      <TableModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        modalHeading={`Turbonomic Recommended Actions for ${selectedAppName}`}
        data={prepareActionsData()}
        columns={actionModalColumns}
        emptyStateMessage="No recommended actions for this application."
      />
      
      {/* CVE Modal */}
      <TableModal
        isOpen={cveModalOpen}
        onClose={() => setCveModalOpen(false)}
        modalHeading={`Vulnerability Risks for ${selectedCVEAppName}`}
        data={prepareCVEData()}
        columns={cveModalColumns}
        emptyStateMessage="No vulnerability risks for this application."
      />
    </div>
  );
};

export default FederationTable;
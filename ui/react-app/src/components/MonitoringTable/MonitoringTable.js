import React, { useState, useEffect } from 'react';
import { DataTable, Table, TableHead, TableRow, TableHeader, TableBody, TableCell, Loading, InlineNotification } from '@carbon/react';
import federationService from '../../services/solisService';
import { callGroupQuery, getDefaultVariables } from './queries';
import './MonitoringTable.scss';

const MonitoringTable = ({ selectedApp }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tableData, setTableData] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        console.log('Executing GraphQL query for monitoring data, app:', selectedApp);
        
        const variables = getDefaultVariables(selectedApp);
        
        const response = await federationService.executeGraphQL({
          query: callGroupQuery,
          variables,
          context: { selectedApp }
        });
        
        // Process the data from the API response
        const processedData = processApiResponse(response);
        setTableData(processedData);
        setLoading(false);
      } catch (err) {
        console.error('Error in MonitoringTable:', err);
        setError(err.message || 'Failed to fetch monitoring data');
        setLoading(false);
      }
    };

    fetchData();
  }, [selectedApp]);


  const processApiResponse = (apiResponse) => {
    // Debug log the response structure
    // console.log('Instana API Response:', apiResponse);
    
    // Handle empty response
    if (!apiResponse) {
      console.warn('Empty API response received');
      return [];
    }

    let items = [];
    
    if (apiResponse.data?.instana_callGroup?.items) {
      items = apiResponse.data.instana_callGroup.items;
    } 
    else if (apiResponse.items) {
      items = apiResponse.items;
    }
    // Fallback
    else {
      console.warn('Unexpected API response format:', apiResponse);
      return [];
    }

    // Map the items to the format expected by the table
    return items.map(item => {
      const getMetricValue = (metricName) => {
        try {
          if (item.metrics?.[metricName]) {
            return item.metrics[metricName][0][1];
          }
          return 0;
        } catch (err) {
          console.warn(`Error extracting metric ${metricName}:`, err);
          return 0;
        }
      };

      const calls = getMetricValue('calls.sum');
      const latency = getMetricValue('latency.mean');
      const erroneousCalls = getMetricValue('erroneousCalls.sum');

      let errorRate = '0.00';
      let errorRateNumeric = 0;
      if (erroneousCalls > 0 && calls > 0) {
        errorRateNumeric = (erroneousCalls / calls) * 100;
        errorRate = errorRateNumeric.toFixed(2);
      }

      return {
        id: item.name || `endpoint-${Math.random().toString(36).substr(2, 9)}`,
        name: item.name || 'Unknown Endpoint',
        calls: typeof calls === 'number' ? calls.toLocaleString() : '0',
        latency: typeof latency === 'number' ? latency.toLocaleString() : '0',
        errorRate: `${errorRate}%`,
        _rawLatency: latency || 0,
        _rawErrorRate: errorRateNumeric || 0
      };
    });
  };

  // styling for thresholds - 500ms is bad, right?
  const getLatencyStyle = (latencyValue) => {
    const latencyNum = parseFloat(latencyValue.replace(/,/g, ''));
    if (latencyNum > 500) {
      return { color: '#FF0000', fontWeight: 'bold' };
    } else if (latencyNum > 100) {
      return { color: '#FF8C00', fontWeight: 'bold' };
    }
    return {};
  };

  // styling for error rate based on threshold - used 70
  const getErrorRateStyle = (errorRateValue) => {
    const errorRateNum = parseFloat(errorRateValue.replace(/%/g, ''));
    if (errorRateNum > 70) {
      return { color: '#FF0000', fontWeight: 'bold' };
    } else if (errorRateNum > 20) {
      return { color: '#FF8C00', fontWeight: 'bold' };
    }
    return {};
  };

  const headers = [
    { key: 'name', header: 'Endpoint Name' },
    { key: 'calls', header: 'Calls' },
    { key: 'latency', header: 'Latency' },
    { key: 'errorRate', header: 'Erroneous Call Rate' },
  ];

  if (loading) {
    return <Loading description="Loading monitoring data..." withOverlay={false} small />;
  }
  
  if (error) {
    return (
      <InlineNotification
        kind="error"
        title="Error loading endpoint data"
        subtitle={error}
        lowContrast
      />
    );
  }

  if (tableData.length === 0) {
    return (
      <InlineNotification
        kind="info"
        title="No endpoint data available"
        subtitle="No monitoring data was found for the selected criteria."
        lowContrast
      />
    );
  }

  return (
    <div className="monitoring-table">
      <DataTable rows={tableData} headers={headers} size="sm">
        {({ rows, headers, getHeaderProps, getTableProps }) => (
          <Table {...getTableProps()} size="sm">
            <TableHead>
              <TableRow>
                {headers.map((header) => (
                  <TableHeader {...getHeaderProps({ header })} key={header.key}>
                    {header.header}
                  </TableHeader>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  {row.cells.map((cell) => {
                    let cellStyle = {};
                    
                    // Apply conditional styling based on cell type
                    if (cell.info.header === 'latency') {
                      cellStyle = getLatencyStyle(cell.value);
                    } else if (cell.info.header === 'errorRate') {
                      cellStyle = getErrorRateStyle(cell.value);
                    } else if (cell.info.header === 'name') {
                      cellStyle = { color: '#0066CC' };
                    }
                    
                    return (
                      <TableCell key={cell.id} style={cellStyle}>
                        {cell.value}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </DataTable>
    </div>
  );
};

export default MonitoringTable;
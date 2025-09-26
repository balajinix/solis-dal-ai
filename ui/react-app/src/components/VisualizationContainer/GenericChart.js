import React, { useEffect } from "react";
import PropTypes from "prop-types";
import {
  LineChart,
  SimpleBarChart,
  GroupedBarChart, 
  StackedBarChart,
  PieChart 
} from '@carbon/charts-react';
import '@carbon/charts/styles.css';
import { CHART_COLORS } from './VisualizationService';

/**
 * GenericChart component
 * Renders different chart types based on provided type and configuration
 */
const GenericChart = ({ type, data, config }) => {
  // Log chart setup for debugging
  useEffect(() => {
    // console.log(`Rendering ${type} chart with config:`, config);
  }, [type, config]);

  // Handle missing or empty data
  if (!data || !Array.isArray(data) || data.length === 0) {
    return (
      <div style={{ padding: "20px", textAlign: "center", border: "1px solid #ddd" }}>
        No data available for visualization
      </div>
    );
  }
  
  // Ensure we have a config object
  const safeConfig = config || {};
  
  /**
   * Pre-process data to convert string numbers and percentages to actual numbers
   */
  const preprocessData = (originalData) => {
    return originalData.map(item => {
      const processed = {...item};
      
      Object.keys(item).forEach(key => {
        const value = item[key];
        
        if (typeof value === 'string') {
          // Convert percentage strings to numbers
          if (value.endsWith('%')) {
            const numericValue = parseFloat(value.replace('%', ''));
            if (!isNaN(numericValue)) {
              processed[key] = numericValue;
            }
          } 
          // Handle currency strings
          else if (/^[$£€¥][\d,.]+$/.test(value)) {
            const numValue = parseFloat(value.replace(/[$£€¥,]/g, ''));
            if (!isNaN(numValue)) {
              processed[key] = numValue;
            }
          }
          // Handle regular numeric strings
          else if (!isNaN(parseFloat(value))) {
            processed[key] = parseFloat(value);
          }
        }
      });
      
      return processed;
    });
  };
  
  /**
   * Transform data for line and bar charts
   */
  const transformLineBarData = (originalData, xAxisKey, yAxisKeys) => {
    // Safety check for required params
    if (!xAxisKey || !yAxisKeys || !Array.isArray(yAxisKeys) || yAxisKeys.length === 0) {
      console.error('Missing required config for line/bar chart:', { xAxisKey, yAxisKeys });
      return [];
    }

    // Pre-process data
    const processedData = preprocessData(originalData);
    
    const result = [];
    
    // Debug info
    //console.log(`Creating line/bar chart with x-axis: ${xAxisKey}, y-axes: ${yAxisKeys.join(', ')}`);
    
    processedData.forEach((item, rowIndex) => {
      // Skip empty items
      if (!item) return;
      
      // Get x-axis value with fallback
      let xValue = item[xAxisKey];
      if (xValue === undefined || xValue === null) {
        xValue = `Item ${rowIndex+1}`;
      }
      
      // Convert x-value to string for Carbon charts
      xValue = String(xValue);
      
      // Process each y-axis series
      yAxisKeys.forEach((yKey, index) => {
        let yValue = item[yKey];
        
        // Skip undefined/null values
        if (yValue === undefined || yValue === null) return;
        
        // Convert non-numeric to numeric if needed
        if (typeof yValue === 'string') {
          // Try to convert string to number
          yValue = parseFloat(yValue.replace(/[^\d.-]/g, ''));
          if (isNaN(yValue)) return; // Skip if not convertible
        } else if (typeof yValue !== 'number') {
          // For booleans: true -> 1, false -> 0
          yValue = yValue === true ? 1 : 0;
        }
        
        // Add data point
        result.push({
          group: yKey,
          key: xValue,
          value: yValue,
          color: CHART_COLORS[index % CHART_COLORS.length]
        });
      });
    });
    
    return result;
  };


  /**
   * Transform data for stacked bar charts
   * @param {Array} originalData - Original data array
   * @param {string} xAxisKey - X-axis column name
   * @param {Array} yAxisKeys - Y-axis column names (multiple for stacking)
   * @param {boolean} isStacked - Whether this is for a stacked chart
   * @returns {Array} Transformed data for Carbon charts
   */
  const transformStackedBarData = (originalData, xAxisKey, yAxisKeys) => {
    // Safety check for required params
    if (!xAxisKey || !yAxisKeys || !Array.isArray(yAxisKeys) || yAxisKeys.length === 0) {
      console.error('Missing required config for stacked bar chart:', { xAxisKey, yAxisKeys });
      return [];
    }
  
    // Pre-process data
    const processedData = preprocessData(originalData);
    
    // For stacked bar charts with Carbon, we need to transform the data to a different format
    // Each data point needs a 'group' (series name), 'key' (x-axis value), and 'value' (y-axis value)
    const result = [];
    
    // Process each data point
    processedData.forEach((item, rowIndex) => {
      // Skip empty items
      if (!item) return;
      
      // Get x-axis value with fallback
      let xValue = item[xAxisKey];
      if (xValue === undefined || xValue === null) {
        xValue = `Item ${rowIndex+1}`;
      }
      
      // Convert x-value to string for Carbon charts
      xValue = String(xValue);
      
      // Process each y-axis column (each will be a series in the stacked chart)
      yAxisKeys.forEach((yKey, index) => {
        let yValue = item[yKey];
        
        // For stacked charts, we must ensure a numeric value (use 0 for missing/invalid values)
        if (yValue === undefined || yValue === null) {
          yValue = 0;
        } else if (typeof yValue === 'string') {
          // Try to convert string to number
          yValue = parseFloat(yValue.replace(/[^\d.-]/g, ''));
          if (isNaN(yValue)) yValue = 0;
        } else if (typeof yValue !== 'number') {
          // For booleans and other types
          yValue = yValue === true ? 1 : 0;
        }
        
        // Add the data point in Carbon's format
        result.push({
          group: yKey,
          key: xValue,
          value: yValue,
          color: CHART_COLORS[index % CHART_COLORS.length]
        });
      });
    });
    
    return result;
  }

  
  /**
   * Transform data for pie charts
   */
  const transformPieData = (originalData, nameKey, dataKey) => {
    if (!nameKey || !dataKey) {
      console.error('Missing required config for pie chart:', { nameKey, dataKey });
      return [];
    }
    
    // Pre-process data
    const processedData = preprocessData(originalData);
    
    // For pie charts, we need to aggregate data by the nameKey
    const aggregatedData = {};
    
    processedData.forEach((item, index) => {
      if (!item) return; // Skip null items
      
      const name = item[nameKey];
      // Skip if name is undefined
      if (name === undefined || name === null) return;
      
      // Get data value
      let value = item[dataKey];
      // Skip if value is undefined
      if (value === undefined || value === null) return;
      
      // Convert to number if needed
      if (typeof value !== 'number') {
        if (typeof value === 'string') {
          value = parseFloat(value.replace(/[^\d.-]/g, ''));
          if (isNaN(value)) return; // Skip if not convertible
        } else {
          value = value === true ? 1 : 0; // Boolean conversion
        }
      }
      
      // Aggregate values by name
      const nameStr = String(name);
      if (!aggregatedData[nameStr]) {
        aggregatedData[nameStr] = value;
      } else {
        aggregatedData[nameStr] += value;
      }
    });
    
    // Convert aggregated data to the format needed by Carbon charts
    return Object.entries(aggregatedData).map(([name, value], index) => ({
      group: name,
      value: value,
      color: CHART_COLORS[index % CHART_COLORS.length]
    }));
  };
  
  try {
    switch (type) {
      case 'line': {
        // Get config values or show error
        const { xAxis, yAxis } = safeConfig;
        
        if (!xAxis || !yAxis || !Array.isArray(yAxis) || yAxis.length === 0) {
          return (
            <div style={{ padding: "20px", textAlign: "center", border: "1px solid #ddd" }}>
              Missing required configuration for line chart (xAxis and yAxis)
            </div>
          );
        }
        
        // Transform the data
        const chartData = transformLineBarData(data, xAxis, yAxis);
        
        // If no valid data points, show error
        if (chartData.length === 0) {
          return (
            <div style={{ padding: "20px", textAlign: "center", border: "1px solid #ddd" }}>
              No valid data points for line chart visualization
            </div>
          );
        }
        
        const options = {
          title: safeConfig.title || '',
          axes: {
            bottom: {
              title: safeConfig.xAxisTitle || safeConfig.xAxis || '',
              mapsTo: 'key',
              scaleType: 'labels'
            },
            left: {
              title: safeConfig.yAxisTitle || '',
              mapsTo: 'value',
              scaleType: 'linear'
            }
          },
          height: safeConfig.height || '350px',
          width: safeConfig.width || '100%',
          legend: {
            enabled: true,
            alignment: 'center',
            position: 'bottom'
          },
          tooltip: {
            enabled: true
          },
          color: {
            scale: yAxis.reduce((acc, key, index) => {
              acc[key] = CHART_COLORS[index % CHART_COLORS.length];
              return acc;
            }, {})
          },
          data: {
            loading: false
          }
        };
        
        return <LineChart data={chartData} options={options} />;
      }
        
      case 'bar': {
        // Get config values or show error
        const { xAxis, yAxis } = safeConfig;
        
        if (!xAxis || !yAxis || !Array.isArray(yAxis) || yAxis.length === 0) {
          return (
            <div style={{ padding: "20px", textAlign: "center", border: "1px solid #ddd" }}>
              Missing required configuration for bar chart (xAxis and yAxis)
            </div>
          );
        }
        
        // Transform the data
        const chartData = transformLineBarData(data, xAxis, yAxis);
        
        // If no valid data points, show error
        if (chartData.length === 0) {
          return (
            <div style={{ padding: "20px", textAlign: "center", border: "1px solid #ddd" }}>
              No valid data points for bar chart visualization
            </div>
          );
        }
        
        // Build chart options
        const options = {
          title: safeConfig.title || '',
          axes: {
            left: {
              title: safeConfig.yAxisTitle || '',
              mapsTo: 'value',
              scaleType: 'linear'
            },
            bottom: {
              title: safeConfig.xAxisTitle || safeConfig.xAxis || '',
              mapsTo: 'key',
              scaleType: 'labels'
            }
          },
          height: safeConfig.height || '350px',
          width: safeConfig.width || '100%',
          legend: {
            enabled: true,
            alignment: 'center',
            position: 'bottom'
          },
          tooltip: {
            enabled: true
          },
          color: {
            scale: yAxis.reduce((acc, key, index) => {
              acc[key] = CHART_COLORS[index % CHART_COLORS.length];
              return acc;
            }, {})
          },
          data: {
            loading: false
          }
        };
        
        // Choose appropriate bar chart based on number of y-axes
        const BarChartComponent = yAxis.length > 1 ? GroupedBarChart : SimpleBarChart;
        return <BarChartComponent data={chartData} options={options} />;
      }


      case 'stacked-bar': {
        // Get config values or show error
        const { xAxis, yAxis } = safeConfig;
        
        if (!xAxis || !yAxis || !Array.isArray(yAxis) || yAxis.length < 2) {
          return (
            <div style={{ padding: "20px", textAlign: "center", border: "1px solid #ddd" }}>
              Missing required configuration for stacked bar chart (xAxis and multiple yAxis)
            </div>
          );
        }
        
        // Transform the data for stacked format
        const chartData = transformStackedBarData(data, xAxis, yAxis);
        
        // If no valid data points, show error
        if (chartData.length === 0) {
          return (
            <div style={{ padding: "20px", textAlign: "center", border: "1px solid #ddd" }}>
              No valid data points for stacked bar chart visualization
            </div>
          );
        }
        
        // Build chart options
        const options = {
          title: safeConfig.title || '',
          axes: {
            left: {
              title: safeConfig.yAxisTitle || '',
              mapsTo: 'value',
              stacked: true,
              scaleType: 'linear'
            },
            bottom: {
              title: safeConfig.xAxisTitle || safeConfig.xAxis || '',
              mapsTo: 'key',
              scaleType: 'labels'
            }
          },
          height: safeConfig.height || '350px',
          width: safeConfig.width || '100%',
          legend: {
            enabled: true,
            alignment: 'center',
            position: 'bottom'
          },
          tooltip: {
            enabled: true
          },
          color: {
            scale: yAxis.reduce((acc, key, index) => {
              acc[key] = CHART_COLORS[index % CHART_COLORS.length];
              return acc;
            }, {})
          },
          data: {
            loading: false
          }
        };
        
        return <StackedBarChart data={chartData} options={options} />;
      }


      case 'pie': {
        // Get config values or show error
        const { nameKey, dataKey } = safeConfig;
        
        // If missing pie config but have line/bar config, try to adapt
        let effectiveNameKey = nameKey;
        let effectiveDataKey = dataKey;
        
        if (!effectiveNameKey && !effectiveDataKey && safeConfig.xAxis && safeConfig.yAxis) {
          //console.log("Adapting line/bar config for pie chart");
          effectiveNameKey = safeConfig.xAxis;
          effectiveDataKey = Array.isArray(safeConfig.yAxis) && safeConfig.yAxis.length > 0 
            ? safeConfig.yAxis[0] 
            : null;
        }
        
        if (!effectiveNameKey || !effectiveDataKey) {
          return (
            <div style={{ padding: "20px", textAlign: "center", border: "1px solid #ddd" }}>
              Missing required configuration for pie chart (nameKey and dataKey)
            </div>
          );
        }
        
        // Transform the data
        const chartData = transformPieData(data, effectiveNameKey, effectiveDataKey);
        
        // If no valid data points, show error
        if (chartData.length === 0) {
          return (
            <div style={{ padding: "20px", textAlign: "center", border: "1px solid #ddd" }}>
              No valid data points for pie chart visualization
            </div>
          );
        }
        
        // Build chart options
        const options = {
          title: safeConfig.title || '',
          resizable: true,
          height: safeConfig.height || '350px',
          width: safeConfig.width || '100%',
          legend: {
            enabled: true,
            alignment: 'center',
            position: 'bottom'
          },
          tooltip: {
            enabled: true
          },
          color: {
            scale: chartData.reduce((acc, item) => {
              acc[item.group] = item.color;
              return acc;
            }, {})
          },
          data: {
            loading: false
          }
        };
        
        return <PieChart data={chartData} options={options} />;
      }
      
      default:
        // Default to line chart for unknown types
        console.warn(`Unknown chart type: ${type}, defaulting to line chart`);
        return (
          <div style={{ padding: "20px", textAlign: "center", border: "1px solid #ddd" }}>
            <p>Unsupported chart type: {type}</p>
            <p>Please select another visualization type</p>
          </div>
        );
    }
  } catch (error) {
    console.error("Error rendering chart:", error);
    return (
      <div style={{ padding: "20px", textAlign: "center", border: "1px solid #f88" }}>
        <p>Error rendering chart: {error.message}</p>
        <p>Please try another visualization type or check the data format</p>
      </div>
    );
  }
};

GenericChart.propTypes = {
  type: PropTypes.string.isRequired,
  data: PropTypes.array,
  config: PropTypes.object
};

export default GenericChart;

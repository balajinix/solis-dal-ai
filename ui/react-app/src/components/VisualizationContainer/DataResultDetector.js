/**
 * Utility functions to detect and process chat results that contain data
 * for visualization
 */

/**
 * Detects if a message contains structured data that should be displayed
 * as a visualization.
 * 
 * @param {Object} message - The chat message to analyze
 * @returns {Object|null} - Visualization object or null if no data found
 */
export const detectVisualizationData = (message) => {
  // Skip if not an assistant message
  if (!message || message.role !== "assistant") {
    return null;
  }

  // First, check if the message contains a special marker for visualization data
  // This would be the preferred method if your backend can explicitly mark data
  if (message.visualization) {
    return message.visualization;
  }

  // Try to extract JSON content from message
  const jsonData = extractJsonFromMessage(message.content);
  if (jsonData) {
    // Determine visualization type based on data structure
    return determineVisualizationType(jsonData);
  }

  // Check for table-like structures in markdown
  const tableData = extractMarkdownTable(message.content);
  if (tableData) {
    return {
      type: "table",
      data: tableData.data,
      config: {
        columns: tableData.columns
      },
      title: "Table Data"
    };
  }

  return null;
};

/**
 * Extracts JSON objects from message content
 * 
 * @param {String} content - Message content
 * @returns {Object|null} - Extracted JSON or null
 */
export const extractJsonFromMessage = (content) => {
  if (!content) return null;

  // Look for JSON code blocks with ```json format
  const jsonBlockRegex = /```(?:json)?\s*\n([\s\S]*?)\n```/;
  const jsonBlockMatch = content.match(jsonBlockRegex);
  
  if (jsonBlockMatch && jsonBlockMatch[1]) {
    try {
      return JSON.parse(jsonBlockMatch[1]);
    } catch (e) {
      console.error("Error parsing JSON block:", e);
    }
  }

  // Look for any JSON-like structure with { }
  const jsonRegex = /\{[\s\S]*?\}/;
  const jsonMatch = content.match(jsonRegex);
  
  if (jsonMatch) {
    try {
      return JSON.parse(jsonMatch[0]);
    } catch (e) {
      // Not valid JSON or partial match, ignore
    }
  }

  return null;
};

/**
 * Extracts table data from markdown table format
 * 
 * @param {String} content - Message content
 * @returns {Object|null} - Table data or null
 */
export const extractMarkdownTable = (content) => {
  if (!content) return null;

  // Match markdown tables
  const tableRegex = /\|(.+)\|\s*\n\|([-:\s|]+)\|\s*\n(\|.+\|\s*\n)+/g;
  const tableMatch = content.match(tableRegex);
  
  if (!tableMatch) return null;

  // Process the first found table
  const table = tableMatch[0];
  const lines = table.split('\n').filter(line => line.trim());
  
  // Extract headers
  const headerLine = lines[0];
  const headers = headerLine
    .split('|')
    .filter(cell => cell.trim())
    .map(cell => cell.trim());
  
  // Create column definitions
  const columns = headers.map(header => ({
    header,
    key: header.toLowerCase().replace(/\s+/g, '_')
  }));
  
  // Extract data rows
  const dataRows = [];
  for (let i = 2; i < lines.length; i++) {
    const rowCells = lines[i]
      .split('|')
      .filter(cell => cell.trim())
      .map(cell => cell.trim());
    
    if (rowCells.length === headers.length) {
      const rowData = {};
      headers.forEach((header, index) => {
        const key = header.toLowerCase().replace(/\s+/g, '_');
        rowData[key] = rowCells[index];
      });
      dataRows.push(rowData);
    }
  }
  
  return {
    columns,
    data: dataRows
  };
};

/**
 * Determines the best visualization type based on the data structure
 * 
 * @param {Object} data - The data to analyze
 * @returns {Object} - Visualization object with type, data, and config
 */
export const determineVisualizationType = (data) => {
  // Check if it's already in our expected format
  if (data.type && data.data) {
    return data;
  }

  // Handle array of objects (likely a table)
  if (Array.isArray(data)) {
    // Check if the data looks like time series or categories
    const hasTimeSeries = isTimeSeriesData(data);
    
    if (hasTimeSeries) {
      // Find potential numeric columns for y-axis
      const sampleItem = data[0];
      const numericKeys = Object.keys(sampleItem).filter(
        key => typeof sampleItem[key] === "number"
      );
      
      // Find potential time column for x-axis
      const timeKey = Object.keys(sampleItem).find(key => 
        isDateString(sampleItem[key]) || key.toLowerCase().includes('date') || key.toLowerCase().includes('time')
      );
      
      if (timeKey && numericKeys.length > 0) {
        return {
          type: "line",
          data: data,
          config: {
            xKey: timeKey,
            yKeys: numericKeys
          },
          title: "Time Series Data"
        };
      }
    }
    
    // Default to table for arrays of objects
    return {
      type: "table",
      data: data,
      config: {},
      title: "Table Data"
    };
  }

  // Handle objects with series data (for charts)
  if (data.series && Array.isArray(data.series)) {
    return {
      type: data.chartType || "bar",
      data: data.series,
      config: {
        xKey: data.xKey || "name",
        yKeys: data.yKeys || ["value"]
      },
      title: data.title || "Chart Data"
    };
  }

  // If it's a simple object, convert to array for table display
  return {
    type: "table",
    data: [data],
    config: {},
    title: "Object Data"
  };
};

/**
 * Checks if the data appears to be time series data
 * 
 * @param {Array} data - Array of data objects
 * @returns {Boolean} - Whether it looks like time series data
 */
const isTimeSeriesData = (data) => {
  if (!Array.isArray(data) || data.length < 3) return false;
  
  const sampleItem = data[0];
  
  // Check for date fields
  const dateField = Object.keys(sampleItem).find(key => 
    isDateString(sampleItem[key]) || 
    key.toLowerCase().includes('date') || 
    key.toLowerCase().includes('time')
  );
  
  if (!dateField) return false;
  
  // Check if there are also numeric fields that could be plotted
  const hasNumericField = Object.keys(sampleItem).some(key => 
    typeof sampleItem[key] === "number"
  );
  
  return hasNumericField;
};

/**
 * Checks if a string looks like a date
 * 
 * @param {String} str - String to check
 * @returns {Boolean} - Whether it looks like a date
 */
const isDateString = (str) => {
  if (typeof str !== "string") return false;
  
  // Simple date pattern checks
  const datePatterns = [
    /^\d{4}-\d{2}-\d{2}/, // ISO date
    /^\d{2}\/\d{2}\/\d{4}/, // MM/DD/YYYY
    /^\d{2}-\d{2}-\d{4}/, // MM-DD-YYYY
    /^\w+ \d{1,2}, \d{4}/ // Month DD, YYYY
  ];
  
  return datePatterns.some(pattern => pattern.test(str));
};

import React from "react";
import PropTypes from "prop-types";

/**
 * GenericTable component
 * Displays data in a tabular format with vertical scrolling and improved column header simplification
 * 
 * @param {array} data - The data as an array of objects
 * @param {number} scrollHeight - Height of scrollable area (in px)
 */
const GenericTable = ({ data, scrollHeight = 400 }) => {
  if (!data || data.length === 0) return <div>No data available for table display</div>;

  const headers = Object.keys(data[0]);

  /**
   * Processes column headers by removing common prefixes, taking only last two levels,
   * and formatting with spaces
   * @returns {Object} An object with original headers as keys and processed headers as values
   */
  const processHeaders = () => {
    // Find groups of columns that share common prefixes
    const prefixGroups = findPrefixGroups(headers);

    // Process each header based on its group
    const headerMapping = {};
    headers.forEach(header => {
      // Find which group this header belongs to
      const group = prefixGroups.find(group => group.columns.includes(header));

      let processed = header;

      // Step 1: Remove the common prefix for this group if applicable
      if (group && group.prefix) {
        processed = header.substring(group.prefix.length);
        // If the processed name starts with a separator (., _, -), remove it
        processed = processed.replace(/^[._-]/, '');
      }

      // Step 2: Take only the last two levels if separated by dots
      const parts = processed.split('.');
      if (parts.length > 2) {
        processed = parts.slice(-2).join('.');
      }

      // Step 3: Replace dots and underscores with spaces and convert to uppercase
      processed = processed
        .replace(/\./g, ' ')
        .replace(/_/g, ' ')
        .toUpperCase();

      // Step 4: Replace hyphens with spaces
      processed = processed.replace(/-/g, ' ');

      headerMapping[header] = processed;
    });

    return headerMapping;
  };

  /**
   * Find groups of columns that share common prefixes
   * @param {Array<string>} columnHeaders - Array of column headers
   * @returns {Array<Object>} - Array of column groups with their common prefixes
   */
  const findPrefixGroups = (columnHeaders) => {
    // Clone the array to avoid modifying the original
    const remainingHeaders = [...columnHeaders];
    const prefixGroups = [];

    // Helper function to find common prefix between two strings
    const findCommonPrefix = (str1, str2) => {
      const minLength = Math.min(str1.length, str2.length);
      let i = 0;
      while (i < minLength && str1[i] === str2[i]) {
        i++;
      }
      return str1.substring(0, i);
    };

    // Process headers to find groups with common prefixes
    while (remainingHeaders.length > 0) {
      const currentHeader = remainingHeaders.shift();

      // Find headers that might share a prefix with the current header
      const similars = remainingHeaders.filter(header => {
        // Consider headers similar if they share at least 3 characters at the beginning
        const commonPrefix = findCommonPrefix(currentHeader, header);
        return commonPrefix.length >= 3;
      });

      if (similars.length > 0) {
        // We found a potential group
        // Find the common prefix among all headers in this group
        let groupPrefix = currentHeader;
        for (const header of similars) {
          groupPrefix = findCommonPrefix(groupPrefix, header);
        }

        // Only consider it a valid prefix if it's meaningful (at least 3 chars)
        if (groupPrefix.length >= 3) {
          // Make sure prefix ends at a logical boundary (., _, -)
          // If not, find the last occurrence of a separator in the prefix
          const lastDot = groupPrefix.lastIndexOf('.');
          const lastUnderscore = groupPrefix.lastIndexOf('_');
          const lastHyphen = groupPrefix.lastIndexOf('-');

          let lastSeparator = Math.max(lastDot, lastUnderscore, lastHyphen);

          // If we found a separator, use it as the boundary
          if (lastSeparator >= 2) { // Ensure at least 3 chars with the separator
            groupPrefix = groupPrefix.substring(0, lastSeparator + 1);
          }

          // Add this group with all similar columns
          prefixGroups.push({
            prefix: groupPrefix,
            columns: [currentHeader, ...similars]
          });

          // Remove the processed headers from the remaining array
          similars.forEach(header => {
            const index = remainingHeaders.indexOf(header);
            if (index !== -1) {
              remainingHeaders.splice(index, 1);
            }
          });
        } else {
          // Prefix too short, treat as individual header
          prefixGroups.push({
            prefix: '',
            columns: [currentHeader]
          });
        }
      } else {
        // No similar headers found, treat as individual header
        prefixGroups.push({
          prefix: '',
          columns: [currentHeader]
        });
      }
    }

    return prefixGroups;
  };

  // Process the headers
  const headerMapping = processHeaders();

  return (
    <div style={{ 
      overflowX: 'auto',
      margin: 0
    }}>
      <div style={{ 
        overflowY: 'auto',
        maxHeight: `${scrollHeight}px`,
        border: '1px solid #eee',
        borderRadius: '4px'
      }}>
        <table style={{ 
          width: '100%', 
          borderCollapse: 'collapse',
          fontSize: '14px'
        }}>
          <thead style={{ position: 'sticky', top: 0, zIndex: 1 }}>
            <tr>
              {headers.map((header, index) => (
                <th 
                  key={index} 
                  style={{ 
                    padding: '8px 12px',
                    textAlign: 'left',
                    borderBottom: '2px solid #ddd',
                    backgroundColor: '#f5f5f5'
                  }}
                  title={header} // Show full header as tooltip
                >
                  {headerMapping[header]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, rowIndex) => (
              <tr key={rowIndex} style={{ 
                backgroundColor: rowIndex % 2 === 0 ? '#fff' : '#f9f9f9' 
              }}>
                {headers.map((header, cellIndex) => (
                  <td key={cellIndex} style={{ 
                    padding: '8px 12px',
                    borderBottom: '1px solid #ddd'
                  }}>
                    {formatCellValue(row[header])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{
        fontSize: '12px',
        textAlign: 'right',
        marginTop: '8px',
        color: '#666'
      }}>
        Showing all {data.length} rows
      </div>
    </div>
  );
};

/**
 * Format cell value for display
 * @param {any} value - The cell value
 * @returns {string} Formatted value
 */
const formatCellValue = (value) => {
  if (value === null || value === undefined) {
    return '';
  }

  if (typeof value === 'object') {
    return JSON.stringify(value);
  }

  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }

  return value.toString();
};

GenericTable.propTypes = {
  data: PropTypes.array.isRequired,
  scrollHeight: PropTypes.number
};

export default GenericTable;

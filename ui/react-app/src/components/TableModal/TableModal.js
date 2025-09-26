import React, { useMemo } from "react";
import {
  Modal,
  Table,
  TableHead,
  TableRow,
  TableHeader,
  TableBody,
  TableCell,
  Tag
} from "@carbon/react";
import "./TableModal.scss";

/**
 * TableModal is a reusable component for displaying tabular data from GraphQL queries
 * @param {boolean} isOpen - Controls whether the modal is visible
 * @param {function} onClose - Callback function when modal is closed
 * @param {string} modalHeading - Text to display in the modal header
 * @param {Array} data - Array of objects to display in the table
 * @param {Array} columns - Configuration for table columns
 * @param {string} emptyStateMessage - Message to display when no data is available
 * @param {string} size - Size of the modal (xs, sm, md, lg, xl)
 * @returns {JSX.Element} The modal component
 */
const TableModal = ({
  isOpen,
  onClose,
  modalHeading,
  data,
  columns,
  emptyStateMessage = "No data available.",
  size = "lg"
}) => {
  // Define severity order for sorting
  const severityOrder = {
    "CRITICAL": 1,
    "HIGH": 2,
    "MAJOR": 2, // Same priority as HIGH
    "MEDIUM": 3,
    "MINOR": 3, // Same priority as MEDIUM
    "LOW": 4,
    "INFO": 5,
    "": 6 // For empty values
  };

  // Sort data by severity if there's a severity column
  const sortedData = useMemo(() => {
    if (!data || data.length === 0) return [];
    
    // Check if there's a severity column
    const severityColumn = columns.find(col => col.key === 'severity');
    if (!severityColumn) return data;
    
    // Create a copy of the data and sort it
    return [...data].sort((a, b) => {
      const aSeverity = (a.severity || "").toUpperCase();
      const bSeverity = (b.severity || "").toUpperCase();
      
      // Use the severity order map for sorting
      return (severityOrder[aSeverity] || 999) - (severityOrder[bSeverity] || 999);
    });
  }, [data, columns]);

  const renderCell = (item, column) => {
    const value = item[column.key];
    
    if (value === undefined || value === null) {
      return "";
    }

    if (column.renderTag && typeof column.renderTag === "function") {
      const tagType = column.renderTag(value, item);
      // For severity tags, display in uppercase
      const displayValue = typeof value === 'string' ? value.toUpperCase() : 
                          (typeof value === 'object' ? JSON.stringify(value) : String(value));
      return (
        <Tag type={tagType}>
          {displayValue}
        </Tag>
      );
    }

    if (column.render && typeof column.render === "function") {
      return column.render(value, item);
    }

    if (typeof value === 'object' && value !== null) {
      return JSON.stringify(value);
    }

    return value;
  };

  return (
    <Modal
      open={isOpen}
      onRequestClose={onClose}
      modalHeading={modalHeading}
      primaryButtonText="Close"
      onRequestSubmit={onClose}
      size={size}
      className="graphql-modal"
    >
      {sortedData && sortedData.length > 0 ? (
        <Table size="sm">
          <TableHead>
            <TableRow>
              {columns.map((column) => (
                <TableHeader key={column.key}>{column.header}</TableHeader>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {sortedData.map((item, index) => (
              <TableRow key={`row-${index}`}>
                {columns.map((column) => (
                  <TableCell key={`cell-${column.key}-${index}`}>
                    {renderCell(item, column)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <p>{emptyStateMessage}</p>
      )}
    </Modal>
  );
};

export default TableModal;
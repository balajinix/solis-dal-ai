import React from "react";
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

// Assisted by watsonx Code Assistant
/**
 * FederationTableModal is a React component that displays a table of recommended actions for a given application.
 * @param {boolean} isOpen - A boolean value indicating whether the modal is open or closed.
 * @param {function} onClose - A function that is called when the close button is clicked.
 * @param {array} actions - An array of objects representing the recommended actions. Each object should have a displayName, risk, and description property.
 * @param {string} applicationName - A string representing the name of the application.
 * @returns {JSX.Element} - A JSX element representing the modal.
 */
const FederationTableModal = ({
  isOpen,
  onClose,
  actions,
  applicationName
}) => {
  const getSeverityTagType = (severity) => {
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
  };

  return (
    <Modal
      open={isOpen}
      onRequestClose={onClose}
      modalHeading={`Turbonomic Recommended Actions for ${applicationName}`}
      primaryButtonText="Close"
      onRequestSubmit={onClose}
      size="lg"
    >
      {actions && actions.length > 0 ? (
        <Table size="sm">
          <TableHead>
            <TableRow>
              <TableHeader>Action</TableHeader>
              <TableHeader>Severity</TableHeader>
              <TableHeader>Description</TableHeader>
            </TableRow>
          </TableHead>
          <TableBody>
            {actions.map((action, index) => (
              <TableRow key={`action-${index}`}>
                <TableCell>{action.displayName}</TableCell>
                <TableCell>
                  <Tag type={getSeverityTagType(action.risk.severity)}>
                    {action.risk.severity}
                  </Tag>
                </TableCell>
                <TableCell>{action.risk.description}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <p>No recommended actions for this application.</p>
      )}
    </Modal>
  );
};

export default FederationTableModal;

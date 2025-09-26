import React, { useState, useEffect } from "react";
import PropTypes from "prop-types";
import GenericChart from "./GenericChart";
import GenericTable from "./GenericTable";
import VisualizationTypeSelector from "./VisualizationTypeSelector";
import { Modal, TextArea, InlineLoading } from "@carbon/react";
import { getAvailableVisualizationTypes, generateChartConfig } from './VisualizationService';

/**
 * GraphQL Icon Component
 */
const GraphQLIcon = ({ onClick }) => (
  <img  
    src="https://upload.wikimedia.org/wikipedia/commons/1/17/GraphQL_Logo.svg"
    alt="GraphQL"
    style={{
      width: "24px",
      height: "24px",
      cursor: "pointer",
      transition: "transform 0.2s"
    }}  
    title="View/Edit GraphQL Query"
    onClick={onClick}
    onMouseOver={(e) => (e.currentTarget.style.transform = "scale(1.1)")}
    onMouseOut={(e) => (e.currentTarget.style.transform = "scale(1)")}
  />  
);

/**
 * Visualization Container
 */
const VisualizationContainer = ({ 
  visualization, 
  onClose, 
  onTypeChange,
  csvDownloadUrl,
  graphqlQuery,
  tableScrollHeight = 400,
  onExecuteQuery // For executing queries
}) => {
  // State for GraphQL modal
  const [isGraphQLModalOpen, setIsGraphQLModalOpen] = useState(false);
  // State for current visualization type
  const [currentType, setCurrentType] = useState('table');
  // State for available visualization types
  const [availableTypes, setAvailableTypes] = useState(['table']);
  // State for chart configuration - will be auto-generated if needed
  const [chartConfig, setChartConfig] = useState(null);
  // State for editable query
  const [editableQuery, setEditableQuery] = useState('');
  // State for query execution loading
  const [isExecutingQuery, setIsExecutingQuery] = useState(false);
  // State for query editing mode
  const [isEditingQuery, setIsEditingQuery] = useState(false);
  // State for error messages
  const [queryError, setQueryError] = useState(null);
  
  // Effect to initialize visualization type, available types, and chart config
  useEffect(() => {
    if (!visualization) return;
    
    const { type, data, config, availableTypes: providedTypes } = visualization;
    
    // Set initial visualization type (default to table if none provided)
    const initialType = type || 'table';
    setCurrentType(initialType);
    
    // Determine available types if not provided
    if (data && Array.isArray(data) && data.length > 0) {
      // Use provided types or detect from data
      const types = providedTypes || getAvailableVisualizationTypes(data);
      //console.log("Available visualization types:", types);
      setAvailableTypes(types);
      
      // Initialize or update chart config
      if (config) {
        // Use provided config
        setChartConfig(config);
      } else {
        // Generate automatic config for the selected type
        const generatedConfig = generateChartConfig(data, initialType !== 'table' ? initialType : 'line');
        
        // Allow 500ms delay for UI responsiveness before setting config
        // This prevents blocking the main thread for large datasets
        setTimeout(() => {
          //console.log("Generated chart config:", generatedConfig);
          setChartConfig(generatedConfig || {});
        }, 0);
      }
    }
  }, [visualization]);
  
  // Effect to set editable query when graphqlQuery changes
  useEffect(() => {
    if (graphqlQuery) {
      setEditableQuery(graphqlQuery);
    }
  }, [graphqlQuery]);
  
  // If no visualization data is available, return null
  if (!visualization) return null;
  
  const { type, data, config, title, tableData } = visualization;
  
  // Function to handle opening the GraphQL modal
  const handleOpenGraphQLModal = () => {
    setIsGraphQLModalOpen(true);
    setIsEditingQuery(false);
    setQueryError(null);
    // Reset the editable query to the current graphqlQuery
    if (graphqlQuery) {
      setEditableQuery(graphqlQuery);
    }
  };
  
  // Function to handle closing the GraphQL modal
  const handleCloseGraphQLModal = () => {
    setIsGraphQLModalOpen(false);
    setIsEditingQuery(false);
    setQueryError(null);
  };
  
  // Function to handle executing the edited query
  const handleExecuteQuery = async () => {
    if (!editableQuery.trim() || !onExecuteQuery) return;
    
    setIsExecutingQuery(true);
    setQueryError(null);
    
    try {
      await onExecuteQuery(editableQuery);
      // Close the modal after successful execution
      setIsGraphQLModalOpen(false);
    } catch (error) {
      console.error("Error executing query:", error);
      setQueryError(error.message || "Failed to execute query. Please check your syntax.");
    } finally {
      setIsExecutingQuery(false);
    }
  };
  
  // Toggle edit mode for the query
  const toggleEditMode = () => {
    setIsEditingQuery(!isEditingQuery);
    setQueryError(null);
  };
  
  // Handle visualization type change
  const handleTypeChange = (newType) => {
    setCurrentType(newType);
    
    // If switching to a chart type, ensure we have config for that type
    if (newType !== 'table' && data && Array.isArray(data) && data.length > 0) {
      // Always regenerate config when switching chart types for best results
      const newConfig = generateChartConfig(data, newType);
      
      if (newConfig) {
        //console.log(`Generated config for ${newType}:`, newConfig);
        setChartConfig(prevConfig => ({
          ...prevConfig,
          ...newConfig
        }));
      }
    }
    
    // If parent component needs to know
    if (onTypeChange) {
      onTypeChange(newType);
    }
  };
  
  // Determine if we should show a chart or table
  const isTable = currentType === 'table';
  
  // Create a merged config that combines original config and auto-generated config
  const mergedConfig = {
    ...(chartConfig || {}),
    ...(config || {})
  };
  
  // Check if we have valid data for chart rendering
  const hasValidData = data && Array.isArray(data) && data.length > 0;
  
  // Debug info for troubleshooting
  //console.log(`Rendering visualization: type=${currentType}, available types=${availableTypes.join(',')}`);
  
  return (
    <div style={{ marginBottom: "20px" }}>
      {/* Title row with close button */}
      <div style={{ 
        display: "flex", 
        justifyContent: "space-between", 
        alignItems: "center", 
        marginBottom: "16px"
      }}>
        <h3 style={{ margin: 0 }}>{title}</h3>
        
        {onClose && (
          <button 
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              fontSize: "16px",
              cursor: "pointer"
            }}
          >
            ✕
          </button>
        )}
      </div>
      
      {/* Controls row with visualization selector and action buttons */}
      <div style={{ 
        display: "flex", 
        justifyContent: "space-between",
        alignItems: "center", 
        marginBottom: "16px",
        flexWrap: "wrap",
        gap: "12px"
      }}>
        {/* Left side: Visualization Type Selector */}
        <div>
          {availableTypes.length > 1 && (
            <VisualizationTypeSelector 
              availableTypes={availableTypes}
              currentType={currentType}
              onChange={handleTypeChange}
            />
          )}
        </div>
        
        {/* Right side: Action buttons */}
        <div style={{ 
          display: "flex", 
          alignItems: "center", 
          gap: "12px"
        }}>
          {graphqlQuery && (
            <div 
              style={{ 
                display: "flex", 
                alignItems: "center", 
                gap: "6px", 
                padding: "6px 12px",
                backgroundColor: "#f4f4f4",
                borderRadius: "4px",
                cursor: "pointer",
                transition: "background-color 0.2s",
                fontSize: "14px"
              }}
              onClick={handleOpenGraphQLModal}
              onMouseOver={(e) => e.currentTarget.style.backgroundColor = "#e8e8e8"}
              onMouseOut={(e) => e.currentTarget.style.backgroundColor = "#f4f4f4"}
            >
              <GraphQLIcon onClick={(e) => {
                e.stopPropagation(); // Prevent double-triggering
                handleOpenGraphQLModal();
              }} />
              <span>Edit Query</span>
            </div>
          )}
          
          {csvDownloadUrl && (
            <a 
              href={csvDownloadUrl}
              download={`query_result_${new Date().toISOString()}.csv`}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "6px 12px",
                backgroundColor: "#0f62fe",
                color: "white",
                textDecoration: "none",
                borderRadius: "4px",
                fontSize: "14px",
                transition: "background-color 0.2s"
              }}
              onMouseOver={(e) => e.currentTarget.style.backgroundColor = "#0353e9"}
              onMouseOut={(e) => e.currentTarget.style.backgroundColor = "#0f62fe"}
            >
              {/* Download Icon */}
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M8 12L8 4M8 12L5 9M8 12L11 9M14 15H2C1.44772 15 1 14.5523 1 14V2C1 1.44772 1.44772 1 2 1H14C14.5523 1 15 1.44772 15 2V14C15 14.5523 14.5523 15 14 15Z" 
                  stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              Download CSV
            </a>
          )}
        </div>
      </div>
      
      {/* Visualization content */}
      <div style={{ 
        border: "1px solid #e0e0e0", 
        borderRadius: "4px", 
        overflow: "hidden"
      }}>
        {isTable ? (
          // Table View
          <GenericTable 
            data={tableData || data} 
            scrollHeight={tableScrollHeight} 
          />
        ) : (
          // Chart View
          hasValidData ? (
            <GenericChart 
              key={`${currentType}-chart`}
              type={currentType} 
              data={data} 
              config={mergedConfig} 
            />
          ) : (
            <div style={{ padding: "20px", textAlign: "center" }}>
              No data available for chart visualization
            </div>
          )
        )}
      </div>
      
      {graphqlQuery && (
        <Modal
          open={isGraphQLModalOpen}
          onRequestClose={handleCloseGraphQLModal}
          modalHeading={isEditingQuery ? "Edit GraphQL Query" : "GraphQL Query"}
          primaryButtonText={isEditingQuery ? (isExecutingQuery ? "Executing..." : "Execute Query") : "Edit Query"}
          secondaryButtonText="Close"
          onRequestSubmit={isEditingQuery ? handleExecuteQuery : toggleEditMode}
          onSecondarySubmit={handleCloseGraphQLModal}
          primaryButtonDisabled={isExecutingQuery || (isEditingQuery && !editableQuery.trim())}
          size="lg"
        >
          {isExecutingQuery && (
            <div style={{ marginBottom: "16px" }}>
              <InlineLoading description="Executing query..." status="active" />
            </div>
          )}
          
          {queryError && (
            <div style={{ 
              padding: "12px", 
              backgroundColor: "#fff0f0", 
              color: "#e71d36", 
              borderRadius: "4px", 
              marginBottom: "16px",
              fontSize: "14px"
            }}>
              <strong>Error:</strong> {queryError}
            </div>
          )}
          
          <div style={{ overflowX: 'auto', maxHeight: '500px' }}>
            {isEditingQuery ? (
              <TextArea
                id="graphql-query-editor"
                labelText=""
                placeholder="Enter your GraphQL query..."
                rows={15}
                value={editableQuery}
                onChange={(e) => setEditableQuery(e.target.value)}
                style={{ 
                  width: '100%',
                  fontFamily: 'monospace',
                  fontSize: '14px'
                }}
              />
            ) : (
              <pre style={{ 
                backgroundColor: '#f4f4f4', 
                padding: '15px', 
                borderRadius: '5px',
                whiteSpace: 'pre-wrap'
              }}>
                {graphqlQuery}
              </pre>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};

VisualizationContainer.propTypes = {
  visualization: PropTypes.shape({
    type: PropTypes.string.isRequired,
    data: PropTypes.any.isRequired,
    title: PropTypes.string,
    config: PropTypes.object,
    tableData: PropTypes.array,
    availableTypes: PropTypes.arrayOf(PropTypes.string)
  }),
  onClose: PropTypes.func,
  onTypeChange: PropTypes.func,
  csvDownloadUrl: PropTypes.string,
  graphqlQuery: PropTypes.string,
  tableScrollHeight: PropTypes.number,
  onExecuteQuery: PropTypes.func // For executing queries
};

export default VisualizationContainer;

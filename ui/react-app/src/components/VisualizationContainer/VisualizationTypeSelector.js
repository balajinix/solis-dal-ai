import React from "react";
import PropTypes from "prop-types";

/**
 * Visualization Type Selector Component
 * Renders buttons to switch between different visualization types
 */
const VisualizationTypeSelector = ({ availableTypes, currentType, onChange }) => {
  if (!availableTypes || availableTypes.length <= 1) return null;
  
  return (
    <div style={{ marginBottom: '16px', display: 'flex', alignItems: 'center' }}>
      <span style={{ marginRight: '10px', fontWeight: 'bold' }}>View as:</span>
      <div style={{ display: 'flex', gap: '8px' }}>
        {availableTypes.map(type => (
          <button
            key={type}
            onClick={() => onChange(type)}
            style={{
              padding: '6px 12px',
              background: currentType === type ? '#0f62fe' : '#f4f4f4',
              color: currentType === type ? 'white' : '#333',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: currentType === type ? 'bold' : 'normal'
            }}
          >
            {type.charAt(0).toUpperCase() + type.slice(1)}
          </button>
        ))}
      </div>
    </div>
  );
};

VisualizationTypeSelector.propTypes = {
  availableTypes: PropTypes.arrayOf(PropTypes.string).isRequired,
  currentType: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired
};

export default VisualizationTypeSelector;

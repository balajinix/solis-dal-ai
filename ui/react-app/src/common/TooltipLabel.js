import React from 'react';
import { Tooltip } from '@carbon/react';
import { Information } from '@carbon/icons-react';

const TooltipLabel = ({ align, label, tooltip, classNameType }) => {
  const tooltipId = React.useId();

  return (
    <div className="custom-tooltip-label">
      {label}
      <Tooltip
        align={align ? align : "right"}
        label={tooltip}
        className={classNameType}
        triggerClassName="custom-tooltip-trigger"
        tooltipBodyId={tooltipId}
      >
        <button type="button" className="tooltip-trigger-button">
          <Information size={16} />
        </button>
      </Tooltip>
    </div>
  );
};

export default TooltipLabel;
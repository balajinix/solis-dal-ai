import React, { useState, useEffect } from "react";
import federationService from "../../services/solisService";
import { vulnerabilitiesQuery, defaultVariables } from "./queries";
import { Select, SelectItem, SkeletonText, InlineLoading, Tag } from "@carbon/react";

const ConcertData = () => {
  const [cveData, setCveData] = useState({
    priorityCVEs: 0,
    complianceIssues: 0,
    highSevCount: 0,
    criticalSevCount: 0,
    isCompliant: false,
    cves: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCVE, setSelectedCVE] = useState(null);

  useEffect(() => {
    const fetchCVEData = async () => {
      try {
        console.log(
          "ConcertData: Executing GraphQL query for vulnerabilities"
        );
        setLoading(true);
        
        // Execute the GraphQL query using the generic service
        const response = await federationService.executeGraphQL({
          query: vulnerabilitiesQuery,
          variables: defaultVariables,
          context: { component: 'ConcertData' }
        });
        
        const responseData = response || {};

        if (!responseData ||
            typeof responseData !== 'object' ||
            !responseData.data?.concert_vulnerabilities ||
            !Array.isArray(responseData.data?.concert_vulnerabilities.cves) ||
            responseData.data?.concert_vulnerabilities.cves.length === 0) {
          console.log("WARNING: No vulnerability data found or empty data returned");
          setCveData({
            priorityCVEs: 0,
            complianceIssues: 0,
            highSevCount: 0,
            criticalSevCount: 0,
            isCompliant: true,
            cves: []
          });
          setLoading(false);
          return;
        }

        const data = responseData.data.concert_vulnerabilities;
        
        const priorityCVEs = data.cves.filter(
          (cve) =>
            cve.highest_finding_priority === "Priority 1" ||
            cve.highest_finding_priority === "Priority 2"
        ).length;

        const complianceIssues = data.cves.filter(
          (cve) => cve.has_unassessed_findings && !cve.has_exceptions_requested
        ).length;

        const highSevCount = data.cves.filter(
          (cve) => cve.severity === "HIGH"
        ).length;

        const criticalSevCount = data.cves.filter(
          (cve) => cve.severity === "CRITICAL"
        ).length;

        const isCompliant = complianceIssues < 3;

        setCveData({
          priorityCVEs,
          complianceIssues,
          highSevCount,
          criticalSevCount,
          isCompliant,
          cves: data.cves
        });

        // Set first CVE as selected by default if available
        if (data.cves && data.cves.length > 0) {
          setSelectedCVE(data.cves[0]);
        }

        setLoading(false);
      } catch (err) {
        console.error("Error fetching CVE data:", err);
        setError(err.message);
        setLoading(false);
      }
    };

    fetchCVEData();
  }, []);

  const handleCVEChange = (e) => {
    const selectedCVEId = e.target.value;
    const cve = cveData.cves.find(cve => cve.cve === selectedCVEId);
    setSelectedCVE(cve);
  };

  const CVEDetails = ({ cve }) => {
    if (!cve) return null;

    const getSeverityTagType = (severity) => {
      switch (severity) {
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
    };

    return (
      <div style={{ marginTop: "10px", fontSize: "12px" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "10px" }}>
          <Tag type={getSeverityTagType(cve.severity)}>{cve.severity}</Tag>
          <Tag>CVSS: {cve.cvss}</Tag>
          <Tag>Priority: {cve.highest_finding_priority}</Tag>
          <Tag>Findings: {cve.total_findings}</Tag>
        </div>
        
        <div style={{ marginTop: "8px" }}>
          <p style={{ fontWeight: "bold", marginBottom: "4px" }}>Description:</p>
          <div style={{ fontSize: "11px", maxHeight: "80px", overflowY: "auto", padding: "8px", backgroundColor: "#f4f4f4", borderRadius: "4px" }}>
            {cve.description}
          </div>
        </div>
        
        {cve.wx_recommendation && (
          <div style={{ marginTop: "8px" }}>
            <p style={{ fontWeight: "bold", marginBottom: "4px" }}>Watson Recommendation:</p>
            <div style={{ fontSize: "11px", maxHeight: "80px", overflowY: "auto", padding: "8px", backgroundColor: "#f4f4f4", borderRadius: "4px" }}>
              {cve.wx_recommendation}
            </div>
          </div>
        )}
      </div>
    );
  };

  const RiskResilienceUI = () => {
    return (
      <div className="tile-content">
        <div className="tile-text">
          <h5>Risk & Resilience via Concert</h5>
          <br />
          {loading ? (
            <div style={{ padding: "16px 0" }}>
              <SkeletonText paragraph width="100%" lineCount={4} />
            </div>
          ) : error ? (
            <p>Error loading data: {error}</p>
          ) : (
            <>
              <p>Priority CVEs: {cveData.priorityCVEs}</p>
              <p>Compliance Issues: {cveData.complianceIssues}</p>
              <p style={{ color: '#FF0000', fontWeight: 'bold' }}>Critical Severity: {cveData.criticalSevCount}</p>
              <p style={{ color: '#FF8C00', fontWeight: 'bold' }}>High Severity: {cveData.highSevCount}</p>
              
              {/* CVE Details Section */}
              {cveData.cves.length > 0 && (
                <div style={{ marginTop: "16px", borderTop: "1px solid #e0e0e0", paddingTop: "10px" }}>
                  <p style={{ fontWeight: "600", fontSize: "12px", marginBottom: "8px" }}>CVE Details:</p>
                  <Select
                    id="cve-selector"
                    labelText=""
                    hideLabel
                    size="sm"
                    value={selectedCVE ? selectedCVE.cve : ''}
                    onChange={handleCVEChange}
                    style={{
                      width: "100%",
                      marginBottom: "10px"
                    }}
                  >
                    {cveData.cves.map(cve => (
                      <SelectItem
                        key={cve.cve}
                        value={cve.cve}
                        text={cve.cve}
                      />
                    ))}
                  </Select>
                  <CVEDetails cve={selectedCVE} />
                </div>
              )}
            </>
          )}
        </div>
        <div className={`completion-indicator ${loading ? '' : (cveData.isCompliant ? 'completed' : 'not-completed')}`}>
          {loading ? (
            <InlineLoading description="Loading..." status="active" />
          ) : (
            <span>{cveData.isCompliant ? "✔ Compliant" : "✘ Not Compliant"}</span>
          )}
        </div>
      </div>
    );
  };

  // This is super janky but works .. return both the data and the UI component
  return {
    cveData,
    loading,
    error,
    RiskResilienceUI
  };
};

export default ConcertData;
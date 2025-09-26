import React, { useState } from "react";
import {
  Content,
  Grid,
  Column,
  Tile,
  Dropdown,
  Modal,
  CodeSnippet,
  Tabs,
  Tab,
  TabList,
  TabPanels,
  TabPanel
} from "@carbon/react";
import MonitoringTable from "../../components/MonitoringTable/MonitoringTable";
import FederationTable from "../../components/FederationTable/FederationTable";
import ConcertData from "../../components/ConcertData/ConcertData";
import Budgets from "../../components/Budgets/Budgets";
import ChatAI from "../../pages/SolisProducts/ChatAI";
import {
  applicationsQuery,
  getFederationVariables
} from "../../components/FederationTable/queries";
import {
  vulnerabilitiesQuery,
  defaultVariables as vulnerabilitiesVariables
} from "../../components/ConcertData/queries";
import {
  callGroupQuery,
  getDefaultVariables
} from "../../components/MonitoringTable/queries";
import {
  budgetQuery,
  defaultVariables as budgetVariables
} from "../../components/Budgets/queries";
import "../index.scss";

function HomePage() {
  const isCSBCompleted = false;
  const [selectedApp, setSelectedApp] = useState("Quote of the Day");

  const [openModal, setOpenModal] = useState({
    federation: false,
    monitoring: false,
    optimization: false,
    risk: false
  });

  const appOptions = [
    { id: "Quote of the Day", text: "Quote of the Day" },
    { id: "Robot", text: "Robot" },
    { id: "robotshop-aws", text: "robotshop-aws" },
    { id: "Cart App", text: "Cart App" },
    { id: "Discount AP", text: "Discount AP" },
    { id: "Robot Shop (EKS)", text: "Robot Shop (EKS)" },
    { id: "Robot-Shop", text: "Robot-Shop" }
  ];

  const { RiskResilienceUI } = ConcertData();

  const handleOpenModal = (modalName) => {
    setOpenModal({
      ...openModal,
      [modalName]: true
    });
  };

  const handleCloseModal = (modalName) => {
    setOpenModal({
      ...openModal,
      [modalName]: false
    });
  };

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
      title="View GraphQL Query"
      onClick={onClick}
      onMouseOver={(e) => (e.currentTarget.style.transform = "scale(1.1)")}
      onMouseOut={(e) => (e.currentTarget.style.transform = "scale(1)")}
    />
  );

  const graphqlData = {
    federation: {
      query: applicationsQuery,
      variables: getFederationVariables(selectedApp,"endpoint.name | service.name")
    },
    monitoring: {
      query: callGroupQuery,
      variables: getDefaultVariables(selectedApp)
    },
    optimization: {
      query: budgetQuery,
      variables: budgetVariables
    },
    risk: {
      query: vulnerabilitiesQuery,
      variables: vulnerabilitiesVariables
    }
  };

  return (
    <Content style={{ padding: 0, margin: 0 }}>
      <div style={{ 
        display: "flex", 
        height: "calc(100vh - 48px)",
        width: "100%"
        }}>
        {/* Main Content Area - Left Side */}
        <div style={{ 
          width: "65%", 
          overflowY: "auto",
          padding: "0 16px"
        }}>
          <h2 style={{ 
            margin: "0.5rem 0",
            lineHeight: "1.2"
          }}>
            <span style={{ fontWeight: "bold", color: "black" }}>
              Instana, Turbonomics, and Concert integrated through Solis Data
              Layer (GraphQL).
            </span>
          </h2>
  
          {/* App Selector Row */}
          <div style={{ marginBottom: "16px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center"
              }}
            >
              <h4
                style={{
                  fontWeight: "bold",
                  color: "darkblue",
                  marginRight: "16px",
                  marginBottom: 0
                }}
              >
                Application:
              </h4>
              <div style={{ width: "300px" }}>
                <div className="app-selector-container">
                  <Dropdown
                    id="application-selector"
                    titleText=""
                    label="Select an application"
                    items={appOptions}
                    itemToString={(item) => (item ? item.text : "")}
                    selectedItem={appOptions.find(
                      (app) => app.id === selectedApp
                    )}
                    onChange={({ selectedItem }) =>
                      setSelectedApp(selectedItem.id)
                    }
                  />
                </div>
              </div>
            </div>
          </div>

          {/* === ROW 1 === */}
          <div style={{ marginBottom: "16px" }}>
            <Tile className="landing-page__tile" style={{ height: "100%" }}>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  height: "100%",
                  justifyContent: "space-between"
                }}
              >
                <div style={{ width: "100%" }}>
                  <h5
                    style={{
                      marginTop: 0,
                      marginBottom: "8px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center"
                    }}
                  >
                    <span>Optimizations, Vulnerabilites and Performance Details</span>
                    <div style={{ display: "flex", gap: "12px" }}>
                      <GraphQLIcon
                        onClick={() => handleOpenModal("federation")}
                      />
                    </div>
                  </h5>
                  <FederationTable selectedApp={selectedApp} />
                </div>
              </div>
            </Tile>
          </div>

          {/* === ROW 2 === */}
          <div style={{ display: "flex", gap: "16px", marginBottom: "16px" }}>
            <div style={{ width: "50%" }}>
              <Tile
                className="landing-page__tile"
                style={{ padding: "16px", height: "100%" }}
              >
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    height: "100%",
                    justifyContent: "space-between"
                  }}
                >
                  <div>
                    <h5
                      style={{
                        marginTop: 0,
                        marginBottom: "8px",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center"
                      }}
                    >
                      <span>Instana Monitoring Summary</span>
                      <div style={{ display: "flex", gap: "12px" }}>
                        <GraphQLIcon
                          onClick={() => handleOpenModal("monitoring")}
                        />
                      </div>
                    </h5>
                    <p
                      style={{
                        margin: "4px 0",
                        fontWeight: "600",
                        fontSize: "12px"
                      }}
                    >
                      Top Endpoints
                    </p>
                    <MonitoringTable selectedApp={selectedApp} />
                  </div>
                </div>
              </Tile>
            </div>
  
            <div style={{ width: "50%" }}>
              <Tile className="landing-page__tile" style={{ height: "100%" }}>
                <div style={{ position: "relative" }}>
                  <div
                    style={{
                      position: "absolute",
                      top: "16px",
                      right: "16px",
                      zIndex: "1"
                    }}
                  >
                    <GraphQLIcon onClick={() => handleOpenModal("risk")} />
                  </div>
                  <RiskResilienceUI />
                </div>
              </Tile>
            </div>
          </div>

          {/* === ROW 3 === */}
          <div style={{ marginBottom: "16px" }}>
            <Tile className="landing-page__tile" style={{ height: "100%" }}>
              <div className="tile-content">
                <div className="tile-text">
                  <h5
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center"
                    }}
                  >
                    <span>Budgets via Apptio Cloudability</span>
                    <div style={{ display: "flex", gap: "12px" }}>
                      <GraphQLIcon
                        onClick={() => handleOpenModal("optimization")}
                      />
                    </div>
                  </h5>
                  <br />
                  <div className="optimization-summary">
                    <Budgets selectedApp={selectedApp} />
                  </div>
                </div>
                <div
                  className={`completion-indicator ${
                    isCSBCompleted ? "completed" : "not-completed"
                  }`}
                >
                  {isCSBCompleted ? "✔ Aligned" : "✘ Not Optimized"}
                </div>
              </div>
            </Tile>
          </div>
        </div>
        
        {/* Chat AI Component - Right Side */}
        <div style={{ 
          width: "35%", 
          borderLeft: "1px solid #e0e0e0",
          height: "100%"
        }}>
          <ChatAI />
        </div>
      </div>
  
      {/* === MODALS === */}
      {Object.keys(openModal).map((modalName) => (
        <Modal
          key={modalName}
          open={openModal[modalName]}
          modalHeading={`${
            modalName.charAt(0).toUpperCase() + modalName.slice(1)
          } GraphQL`}
          modalLabel={`${
            modalName === "federation"
              ? "Turbonomic + Instana"
              : modalName === "monitoring"
              ? "Instana Monitoring"
              : modalName === "optimization"
              ? "Turbonomics Optimization"
              : "Concert Risk Resilience"
          } data query`}
          primaryButtonText="Close"
          onRequestClose={() => handleCloseModal(modalName)}
          onRequestSubmit={() => handleCloseModal(modalName)}
          size="md"
        >
          <div style={{ marginTop: "1rem" }}>
            <Tabs>
              <TabList aria-label="GraphQL Details">
                <Tab>Query</Tab>
                <Tab>Variables</Tab>
              </TabList>
              <TabPanels>
                <TabPanel>
                  <CodeSnippet type="multi" wrapText={true}>
                    {graphqlData[modalName].query}
                  </CodeSnippet>
                </TabPanel>
                <TabPanel>
                  <CodeSnippet type="multi" wrapText={true}>
                    {JSON.stringify(graphqlData[modalName].variables, null, 2)}
                  </CodeSnippet>
                </TabPanel>
              </TabPanels>
            </Tabs>
          </div>
        </Modal>
      ))}
    </Content>
  );
}

export default HomePage;

import React, { useState, useEffect, useRef } from "react";
import "../index.scss";
import { Content, Button, Tile } from "@carbon/react";

// Markdown rendering libraries for formatting chat messages
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';

// CSV parsing library
import Papa from 'papaparse';

// Custom visualization components and services
import VisualizationContainer from "../../components/VisualizationContainer/VisualizationContainer";
import { detectVisualizationData } from "../../components/VisualizationContainer/DataResultDetector";
import VisualizationService from "../../components/VisualizationContainer/VisualizationService";

// Get the API base URL from the environment variable with fallback
const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://0.0.0.0:9002/api';
const CHAT_API_URL = `${API_BASE_URL}/solisai`;
const SOLISAI_SERVICE_URL = process.env.SOLISAI_SERVICE_URL || 'http://solis-graphql.sl.cloud9.ibm.com:8000/api';

//const DEBUG = true;

/**
 * Message Component - Renders a single chat message with styling based on role
 * Supports markdown formatting including code blocks
 */
const Message = ({ role, content, onMessageProcessed }) => {
  const roleColors = {
    system: "#FFC107",
    user: "#4CAF50",
    assistant: "#2196F3",
    tool: "#00BCD4",
  };
  
  // Detect and extract visualization data from assistant messages
  useEffect(() => {
    if (role === "assistant" && content && onMessageProcessed) {
      const visualizationData = detectVisualizationData({ role, content });
      if (visualizationData) {
        onMessageProcessed(visualizationData);
      }
    }
  }, [role, content, onMessageProcessed]);
  
  const style = {
    padding: "10px",
    borderRadius: "5px",
    marginBottom: "10px",
    backgroundColor: role === "user" ? "#f0f0f0" : "#fff",
    borderLeft: `3px solid ${roleColors[role] || "#ccc"}`,
  };
  
  return (
    <div style={style}>
      {/* Message header showing the sender */}
      <div style={{ fontWeight: "bold", color: roleColors[role] || "#333", marginBottom: "5px" }}>
        {role === "user" ? "You" : role.charAt(0).toUpperCase() + role.slice(1)}
      </div>
      
      {/* Render markdown content with code syntax highlighting */}
      <ReactMarkdown
        components={{
          code({node, inline, className, children, ...props}) {
            // Detect language for syntax highlighting
            const match = /language-(\w+)/.exec(className || '');
            return !inline && match ? (
              <SyntaxHighlighter
                style={vscDarkPlus}
                language={match[1]}
                PreTag="div"
                {...props}
              >
                {String(children).replace(/\n$/, '')}
              </SyntaxHighlighter>
            ) : (
              <code className={className} {...props}>
                {children}
              </code>
            );
          }
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

/**
 * ToolCall Component - Displays results from tool calls in an expandable format
 */
const ToolCall = ({ toolCall }) => {
  const [expanded, setExpanded] = useState(false);
  
  return (
    <div style={{ 
      border: "1px solid #ccc", 
      borderRadius: "5px", 
      padding: "10px", 
      marginBottom: "10px",
      backgroundColor: "#f8f9fa"
    }}>
      <div style={{ fontWeight: "bold", marginBottom: "5px" }}>
        Tool Call: {toolCall.name}
        <button 
          onClick={() => setExpanded(!expanded)}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            float: "right"
          }}
        >
          {expanded ? "▲" : "▼"}
        </button>
      </div>
      
      {expanded && (
        <div>
          <div style={{ marginTop: "10px" }}>
            <div style={{ fontWeight: "bold" }}>Arguments:</div>
            <pre style={{ backgroundColor: "#f1f1f1", padding: "10px", borderRadius: "3px" }}>
              {JSON.stringify(toolCall.arguments, null, 2)}
            </pre>
          </div>
          
          {toolCall.result && (
            <div style={{ marginTop: "10px" }}>
              <div style={{ fontWeight: "bold" }}>Result:</div>
              <pre style={{ backgroundColor: "#f1f1f1", padding: "10px", borderRadius: "3px" }}>
                {JSON.stringify(toolCall.result, null, 2)}
              </pre>
            </div>
          )}
          
          {toolCall.error && (
            <div style={{ marginTop: "10px" }}>
              <div style={{ fontWeight: "bold", color: "red" }}>Error:</div>
              <pre style={{ backgroundColor: "#fff0f0", padding: "10px", borderRadius: "3px" }}>
                {JSON.stringify(toolCall.error, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/**
 * SolisDALAI Component - Main chat interface with visualization
 */
const SolisDALAI = () => {
  // ==================== STATE MANAGEMENT ====================

  // Chat and message state
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [toolCalls, setToolCalls] = useState([]);
  const [error, setError] = useState(null);
  const [latestQueries, setLatestQueries] = useState([]);
  const [isLoadingQueries, setIsLoadingQueries] = useState(true);

  // UI and visualization state
  const [debugMode, setDebugMode] = useState(false);
  const [visualization, setVisualization] = useState(null);

  const [rawQueryData, setRawQueryData] = useState(null);
  const [lastGraphQLQuery, setLastGraphQLQuery] = useState(null);

  // CSV data state
  const [csvData, setCsvData] = useState(null);
  const [csvTableData, setCsvTableData] = useState(null);
  const [csvDownloadUrl, setCsvDownloadUrl] = useState(null);

  // Visualization options state
  const [selectedVizType, setSelectedVizType] = useState('table');

  const [originalUtterance, setOriginalUtterance] = useState("");
  const [currentVisualizationTitle, setCurrentVisualizationTitle] = useState(null);

  // Reference for auto-scrolling to bottom of chat
  const messagesEndRef = useRef(null);

  // Initial setup - fetch chat history when component mounts
  useEffect(() => {
    fetchChatHistory();
    //console.log('API Base URL:', API_BASE_URL);
    //console.log('Chat API URL:', CHAT_API_URL);
  }, []);

  // Auto-scroll when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Debug logging for visualization state changes
  useEffect(() => {
    //if (DEBUG) {
    //  console.log("Visualization state changed:", visualization);
    //}
  }, [visualization]);

  // Clean up download URL when component unmounts
  useEffect(() => {
    return () => {
      if (csvDownloadUrl) {
        URL.revokeObjectURL(csvDownloadUrl);
      }
    };
  }, [csvDownloadUrl]);

  useEffect(() => {
    const fetchLatestQueries = async () => {
      setIsLoadingQueries(true);
      //console.log("SOLISAI_SERVICE_URL:", SOLISAI_SERVICE_URL);

      const url = `${SOLISAI_SERVICE_URL}/queries/latest`;
      //console.log("Fetching latest queries from:", url);

      try {
        const response = await fetch(url);
        if (response.ok) {
          const data = await response.json();
          // Limit to 5 most recent queries for display
          setLatestQueries(data.slice(0, 5));
        } else {
          console.error('Failed to fetch latest queries');
        }
      } catch (error) {
        console.error('Error fetching latest queries:', error);
      } finally {
        setIsLoadingQueries(false);
      }
    };

    fetchLatestQueries();
  }, []);

  const handleSampleQueryClick = (query) => {
    setInputValue(query);
    // Focus on the textarea after selecting a query
    const textarea = document.querySelector('textarea');
    if (textarea) {
      textarea.focus();
    }
  };

  // ==================== DATA FETCHING ====================

  /**
   * Fetch chat history from the backend API
   */
  const fetchChatHistory = async () => {
    try {
      //console.log('Fetching chat history from:', `${CHAT_API_URL}/history`);
      const response = await fetch(`${CHAT_API_URL}/history`);

      if (!response.ok) {
        throw new Error(`Failed to fetch chat history: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      //console.log('Chat history received:', data);

      if (data.messages) {
        // Transform the messages if needed to match the expected format
        const formattedMessages = data.messages.map(msg => {
          // Check if the message already has role and content
          if (msg.role && msg.content) {
            return {
              role: msg.role,
              content: msg.content
            };
          }

          // If the format is different, try to adapt it
          return {
            role: msg.response ? "assistant" : "user",
            content: msg.response || msg.message || ""
          };
        });

        setMessages(formattedMessages);
      }
    } catch (error) {
      console.error("Failed to fetch chat history:", error);
      setError("Failed to load chat history. Please try again later.");
    }
  };


  /**
   * Parse CSV data and create visualizations
   * @param {string} csvString - The CSV data as a string
   * @param {string} graphqlQuery - The GraphQL query used
   * @param {string} reportTitle - The title from the backend report
   */
  const parseCsvData = (csvString, graphqlQuery, reportTitle) => {
    if (!csvString) return;
    
    try {
      //console.log('Parsing CSV data...');
      //console.log('Received reportTitle:', reportTitle);
      
      // Parse CSV data with PapaParse
      const result = Papa.parse(csvString, {
        header: true,
        skipEmptyLines: true,
        dynamicTyping: true // Convert numeric values to numbers
      });
      
      if (result.data && result.data.length > 0) {
        //console.log('CSV parsing successful. Row count:', result.data.length);
        //console.log('First row sample:', result.data[0]);
        
        // Store the parsed data directly - no column processing needed
        setCsvTableData(result.data);
  
        // Handle title logic
        let title = reportTitle || currentVisualizationTitle || "Query Results";
        //console.log('Using visualization title:', title);
        
        // If no reportTitle provided and no saved title, generate one from the query
        if (!reportTitle && !currentVisualizationTitle && graphqlQuery) {
          // Extract the first entity name from the GraphQL query
          const queryMatch = graphqlQuery.match(/{\s*([a-zA-Z0-9_]+)/);
          if (queryMatch && queryMatch[1]) {
            // Convert from camelCase or snake_case to Title Case
            const entityName = queryMatch[1]
              .replace(/([a-z])([A-Z])/g, '$1 $2') // Convert camelCase to space-separated
              .replace(/_/g, ' ') // Convert snake_case to space-separated
              .replace(/^\w|\s\w/g, match => match.toUpperCase()); // Capitalize first letter of each word
            
            title = entityName + " Data";
            //console.log('Generated title from query:', title);
          }
        }
        
        // Save the title for future reference
        if (currentVisualizationTitle !== title && setCurrentVisualizationTitle) {
          setCurrentVisualizationTitle(title);
        }
        
        // Create visualization from CSV data using service
        const vizData = VisualizationService.createVisualization(
          result.data, 
          title,
          selectedVizType
        );
        
        //console.log('Created visualization with title:', vizData.title);
        setVisualization(vizData);
        
        // Create download URL
        const blob = new Blob([csvString], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        setCsvDownloadUrl(url);
      } else {
        console.warn('CSV parsing resulted in no data');
      }
    } catch (error) {
      console.error('Error parsing CSV data:', error);
      setError(`Failed to parse CSV data: ${error.message}`);
    }
  };


  /**
   * Change the current visualization type
   * @param {string} newType - The new visualization type
   */
  const changeVisualizationType = (newType) => {
    if (visualization && visualization.data) {
      setSelectedVizType(newType);

      // Create a new visualization with the selected type
      const newConfig = VisualizationService.generateChartConfig(visualization.data, newType);

      setVisualization({
        ...visualization,
        type: newType,
        config: newConfig.config
      });
    }
  };

  /**
   * Handle GraphQL query data and create visualization
   * @param {Object} queryData - The query response data
   */
  const createQueryVisualization = (queryData, customTitle = null) => {
    if (!queryData) return;

    //console.log('Raw Query Data:', queryData);

    const titleToUse = customTitle || currentVisualizationTitle || "GraphQL Query Result";

    // Extract structured data from the response
    const dataArray = VisualizationService.extractDataFromQuery(queryData);

    if (dataArray) {
      // Create visualization from the extracted data
      const vizData = VisualizationService.createVisualization(
        dataArray, 
        titleToUse,
        selectedVizType
      );

      setCurrentVisualizationTitle(titleToUse);
      setVisualization(vizData);
    } else {
      // Fallback for non-array data
      setVisualization({
        type: "json",
        data: queryData.data?.data || queryData.data || queryData,
        title: titleToUse,
        availableTypes: ['json'],
        tableData: null
      });
      setCurrentVisualizationTitle(titleToUse);
    }
  };

  /**
   * Execute a modified GraphQL query
   * @param {string} query - The GraphQL query to execute
   * @returns {Promise} - Promise that resolves when the query is executed
   */
  const executeModifiedQuery = async (query) => {
    if (!query.trim()) {
      throw new Error("Query cannot be empty");
    }

    const savedTitle = currentVisualizationTitle;

    // Reset visualization state
    setVisualization(null);
    setSelectedVizType('auto');
    setIsLoading(true);
    setError(null);

    // Reset CSV-related state
    setCsvData(null);
    setCsvTableData(null);
    if (csvDownloadUrl) {
      URL.revokeObjectURL(csvDownloadUrl);
      setCsvDownloadUrl(null);
    }

    // Store the GraphQL query for display
    setLastGraphQLQuery(query);

    try {
      //console.log('Executing modified GraphQL query:', query);
      //console.log('Original utterance:', originalUtterance);

      // Send request to backend
      const response = await fetch(CHAT_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ 
          message: originalUtterance || 'Executing GraphQL query',
          graphql_query: query,
          is_edited: true,
          original_title: savedTitle
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to execute query: ${response.status} ${response.statusText}`);
      }

      // Parse the response
      const data = await response.json();
      //console.log('Query execution response:', JSON.stringify(data));

      // Update GraphQL query if a new one is returned
      if (data.graphql_query) {
        setLastGraphQLQuery(data.graphql_query);
      } else if (data.query_data && data.query_data.graphql_query) {
        setLastGraphQLQuery(data.query_data.graphql_query);
      }

      let reportTitle = "Query Results";
      if (data.query_data && data.query_data.title) {
        //console.log('Title found in query_data:', data.query_data.title);
        reportTitle = data.query_data.title;
      } else {
        //console.log('No title in response, using saved title:', savedTitle);
        // If no title in response, use the saved title
        reportTitle = savedTitle;
      }

      // Handle CSV data if available
      const csvData = data.csv_data || (data.query_data && data.query_data.csv_data) || "";

      if (csvData && csvData.length > 0) {
        //console.log('CSV data found, length:', csvData.length);
        // Store the raw CSV data
        setCsvData(csvData);

        // Determine title
        const queryforTitle = data.graphql_query || 
                  (data.query_data && (data.query_data.graphql_query || data.query_data.final_graphql)) || 
                  query;

        //let reportTitle = data.query_data && data.query_data.title ? data.query_data.title : "Query Results";

        // Parse and visualize the CSV data
        parseCsvData(csvData, queryforTitle, reportTitle);
      } else {
        //console.log('No CSV data found in response');

        // Try to extract data for visualization
        if (data.query_data && data.query_data.data) {
          setRawQueryData(data.query_data);
          createQueryVisualization(data.query_data, reportTitle);
        }
      }

      // Add a system message about query execution
      setMessages(prev => [
        ...prev, 
        { 
          role: "system", 
          content: "Modified GraphQL query executed successfully." 
        }
      ]);

      // If we have a response message, add it
      if (data.response) {
        setMessages(prev => [
          ...prev, 
          { 
            role: "assistant", 
            content: data.response 
          }
        ]);
      }

      return data;
    } catch (error) {
      console.error("Error executing modified query:", error);
      setError(`Failed to execute query: ${error.message}`);

      // Add an error message
      setMessages(prev => [
        ...prev,
        {
          role: "system",
          content: `Error executing query: ${error.message}`
        }
      ]);

      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Send a message to the backend API
   */
  const sendMessage = async () => {
    // Don't send empty messages
    if (!inputValue.trim()) return;

    // save the input so that we can use it after editing the generated graphql query
    setOriginalUtterance(inputValue.trim());

    // Add user message to UI immediately
    const userMessage = { role: "user", content: inputValue };
    setMessages(prev => [...prev, userMessage]);

    // Clear input and show loading state
    setInputValue("");
    setIsLoading(true);
    setError(null);

    // Reset CSV-related state
    setCsvData(null);
    setCsvTableData(null);
    if (csvDownloadUrl) {
      URL.revokeObjectURL(csvDownloadUrl);
      setCsvDownloadUrl(null);
    }

    // Reset visualization state
    setVisualization(null);
    setSelectedVizType('auto');

    // Check if the input looks like a GraphQL query
    const looksLikeGraphQL =
      (inputValue.trim().startsWith('query') ||
       inputValue.trim().startsWith('mutation') ||
       inputValue.trim().startsWith('{')) && 
      inputValue.includes('{') &&
      inputValue.includes('}');

    const messageText = looksLikeGraphQL ? 'Executing GraphQL query' : inputValue;
    const graphqlQuery = looksLikeGraphQL ? inputValue.trim() : null;

    // Store the GraphQL query for display
    if (graphqlQuery) {
      setLastGraphQLQuery(graphqlQuery);
    }

    try {
      // Send request to backend
      //console.log('Sending message to:', CHAT_API_URL);
      const response = await fetch(CHAT_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: messageText,
          graphql_query: graphqlQuery,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to send message: ${response.status} ${response.statusText}`);
      }

      // Parse the response
      const data = await response.json();
      //console.log('Full response:', JSON.stringify(data));

      // Check for GraphQL query at the top level
      if (data.graphql_query) {
        //console.log('GraphQL query found at top level:', data.graphql_query);
        setLastGraphQLQuery(data.graphql_query);
      }

      // Check for report and title from react_generate
      let customResponseText = data.response; // Default to standard response
      let reportTitle = "";

      // Handle report from query_data if available
      if (data.query_data && data.query_data.react_report) {
        //console.log('React report found:', data.query_data.react_report);
        customResponseText = data.query_data.react_report;
      }

      // Handle title if available (can be used for context or other UI elements)
      if (data.query_data && data.query_data.title) {
        //console.log('Title found:', data.query_data.title);
        reportTitle = data.query_data.title;
      }

      //console.log('Full query_data:', data.query_data);
      //console.log('Report present:', data.query_data?.react_report ? 'Yes' : 'No');
      //console.log('Title value before CSV processing:', reportTitle);

      // ========== HANDLE CSV DATA ==========
      const csvData = data.csv_data || 
                     (data.query_data && data.query_data.csv_data) ||
                     "";

      if (csvData && csvData.length > 0) {
        //console.log('CSV data found, length:', csvData.length);
        //console.log('First 100 chars of CSV:', csvData.substring(0, 100));
        // Store the raw CSV data
        setCsvData(csvData);

        const queryforTitle = data.graphql_query || 
                     (data.query_data && (data.query_data.graphql_query || data.query_data.final_graphql)) || 
                     lastGraphQLQuery;

        // const displayTitle = data.query_data && data.query_data.title;
        let displayTitle = reportTitle;
        if (data.messages && data.messages.length > 1) {
          // Get the assistant's message (typically the second message)
          const assistantMessage = data.messages.find(msg => msg.role === 'assistant');

          if (assistantMessage && assistantMessage.content) {
            //console.log('Found assistant message content');

            // Extract the first line (title)
            const lines = assistantMessage.content.split('\n');
            if (lines.length > 0) {
              // Remove markdown formatting from title
              displayTitle = lines[0].replace(/\*\*/g, '').trim();
              //console.log('Extracted title from message:', displayTitle);
            }
          }
        }

        // Parse and visualize the CSV data
        parseCsvData(csvData, queryforTitle, displayTitle);

      } else {
        //console.log('No csv_data found in response. Available fields:', Object.keys(data));

        if (data.query_data) {
          //console.log('query_data fields:', Object.keys(data.query_data));

          if (data.query_data.graphql_query || data.query_data.final_graphql) {
            const query = data.query_data.graphql_query || data.query_data.final_graphql;
            //console.log('GraphQL query found in response:', query);
            setLastGraphQLQuery(query);
          }

          // Even without CSV data, we can use query_data for visualization
          if (data.query_data.data) {
            setRawQueryData(data.query_data);
            createQueryVisualization(data.query_data);
          }
        }
      }

      if (data.messages && data.messages.length > 0) {
        const firstMessage = data.messages[0];
        //console.log('First Message:', firstMessage);
        // Try to parse query data from message content
        try {
          // Look for a JSON-like string starting with {"data":
          const queryDataMatch = firstMessage.content.match(/\{\"data\":.+/s);
          if (queryDataMatch) {
            // Try to find a valid JSON string
            const jsonStrings = queryDataMatch[0]
              .match(/\{(?:[^{}]|(?:\{(?:[^{}]|(?:\{[^{}]*\})*)*\})*)*\}/g);

            if (jsonStrings && jsonStrings.length > 0) {
              const parsedQueryData = JSON.parse(jsonStrings[0]);
              //console.log('Parsed Query Data:', parsedQueryData);

              // Set raw query data for display
              setRawQueryData(parsedQueryData);

              // Create visualization from parsed data
              createQueryVisualization(parsedQueryData);
            }
          }
        } catch (parseError) {
          console.error('Error parsing query data:', parseError);
          console.error('Attempted to parse:', 
            firstMessage.content.match(/\{\"data\":.+/s)?.[0]
          );
        }
      }

      // ========== ERROR HANDLING ==========
      if (data.error) {
        setError(data.error);
        return;
      }

      // ========== HANDLE DIFFERENT RESPONSE TYPES ==========
      if (data.type === "command") {
        // Handle command result
        if (data.content) {
          setMessages(prev => [...prev, { role: "system", content: data.content }]);
        }
      } else if (data.type === "chat") {
        // Handle chat messages
        if (data.messages && data.messages.length > 0) {
          // Add only the new messages that aren't already in our state
          // In debug mode, only filter empty messages
          // In normal mode, filter system messages, tool messages, and empty content
          const newMessages = data.messages.filter(
            (msg, index) => {
              if (index === 0 && msg.role === "user") {
                return false;
              }
              const isNew = index >= messages.length || msg.content !== messages[index].content;
              const hasContent = msg.content.trim() !== "";

              if (debugMode) {
                return isNew && hasContent;
              } else {
                return isNew && 
                       msg.role !== "system" && 
                       msg.role !== "tool" &&
                       hasContent;
              }
            }
          );

          if (newMessages.length > 0) {
            setMessages(prev => [...prev, ...newMessages]);
          }
        }

        // Handle tool calls
        if (data.tool_calls && data.tool_calls.length > 0) {
          setToolCalls(data.tool_calls);
        }
      } else {
        // Handle direct response
        const responseMessage = {
          role: "assistant",
          content: customResponseText || data.response || "I received your message but couldn't generate a proper response."
        };

        // If we have a title, we could add it to the message
        if (reportTitle && !customResponseText.includes(reportTitle)) {
          // Only prepend the title if it's not already part of the response
          responseMessage.content = `### ${reportTitle}\n\n${responseMessage.content}`;
        }

        setMessages(prev => [...prev, responseMessage]);
      }
    } catch (error) {
      console.error("Error sending message:", error);
      setError(`Failed to send message: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const resetChat = async () => {
    try {
      //console.log('Resetting chat at:', `${CHAT_API_URL}/reset`);
      const response = await fetch(`${CHAT_API_URL}/reset`, { method: "POST" });

      if (!response.ok) {
        throw new Error(`Failed to reset chat: ${response.status} ${response.statusText}`);
      }

      //console.log('Chat reset successful');
      setMessages([]);
      setToolCalls([]);
      setError(null);
      setVisualization(null);
      setRawQueryData(null);
      setLastGraphQLQuery(null);
      setCsvData(null);
      setCsvTableData(null);
      setSelectedVizType('auto');
      setCurrentVisualizationTitle(null);
      setOriginalUtterance("");

      if (csvDownloadUrl) {
        URL.revokeObjectURL(csvDownloadUrl);
        setCsvDownloadUrl(null);
      }
    } catch (error) {
      console.error("Failed to reset chat:", error);
      setError(`Failed to reset chat: ${error.message}`);
    }
  };

  // Handle message visualization detection
  const handleMessageProcessed = (visualizationData) => {
    if (visualizationData) {
      setVisualization(visualizationData);
    }
  };

  // ==================== RENDERING ====================

  return (
    <Content>
      <div style={{ 
        borderBottom: "1px solid #e0e0e0",
        paddingBottom: "12px",
        marginBottom: "20px",
        marginTop: "0"
      }}>
        <h1 style={{
          fontSize: "32px",
          fontWeight: "600",
          color: "#161616",
          margin: "0"
        }}>
          Solis Observability Suite 360
        </h1>
      </div>

      <div style={{ display: "flex", height: "calc(85vh - 100px)" }}> {/* Adjusted height accounting for title */}
        {/* Left side - Split into non-scrolling visualization area and scrolling queries area */}
        <div style={{
          flex: "0 0 65%",
          width: "65%",
          paddingRight: "16px",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden" // Prevent outer container from scrolling
        }}>
          {/* Visualization container - fixed height, no scroll on container */}
          <div style={{
            flex: "1 0 auto",
            marginBottom: "16px",
            overflow: "hidden" // Visualization has its own internal scrolling
          }}>
            {/* Data visualization area */}
            {(visualization || csvData) ? (
              <Tile style={{ height: "100%", padding: "16px" }}>
                <VisualizationContainer
                  visualization={visualization}
                  onClose={() => setVisualization(null)}
                  onTypeChange={changeVisualizationType}
                  csvDownloadUrl={csvDownloadUrl}
                  graphqlQuery={lastGraphQLQuery}
                  onExecuteQuery={executeModifiedQuery}
                />
              </Tile>
            ) : (
              <Tile className="visualization-container" style={{ height: "100%", padding: "16px" }}>
                <div style={{ display: "flex", flexDirection: "column", height: "100%", justifyContent: "center", alignItems: "center" }}>
                  <h2 style={{ marginBottom: "16px", color: "#161616" }}>Welcome</h2>
                  <p style={{ color: "#666", textAlign: "center", maxWidth: "600px", lineHeight: "1.5" }}>
                    Ask questions about your applications or infrastructure to see visualizations here.
                  </p>
                </div>
              </Tile>
            )}
          </div>

          {/* Latest Queries section - fixed height with internal scrolling */}
          <div style={{
            height: "30%", // Fixed percentage height
            minHeight: "150px", // Ensure minimum height
            overflow: "hidden" // Container itself doesn't scroll
          }}>
            <Tile style={{
              height: "100%",
              padding: "16px",
              display: "flex",
              flexDirection: "column"
            }}>
              <div style={{
                display: "flex",
                alignItems: "center",
                marginBottom: "12px",
                flex: "0 0 auto" // Don't let header shrink
              }}>
                <span style={{ fontWeight: "600", marginRight: "10px", fontSize: "14px" }}>Latest Queries:</span>
              </div>

              {/* Scrollable area for queries */}
              <div style={{
                flex: "1 1 auto",
                overflowY: "auto"
              }}>
                {isLoadingQueries ? (
                  <p style={{ color: "#666", fontSize: "14px" }}>Loading recent queries...</p>
                ) : latestQueries.length > 0 ? (
                  <ul style={{ color: "#666", maxWidth: "100%", padding: "0", listStyleType: "none", margin: 0 }}>
                    {latestQueries.map((query, index) => (
                      <li
                        key={index}
                        onClick={() => handleSampleQueryClick(query)}
                        style={{
                          padding: "10px",
                          margin: "5px 0",
                          backgroundColor: "#f4f4f4",
                          borderRadius: "4px",
                          cursor: "pointer",
                          transition: "background-color 0.2s",
                          fontSize: "14px",
                          lineHeight: "1.4"
                        }}
                        onMouseOver={(e) => e.currentTarget.style.backgroundColor = "#e8e8e8"}
                        onMouseOut={(e) => e.currentTarget.style.backgroundColor = "#f4f4f4"}
                      >
                        {query}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p style={{ color: "#666", fontSize: "14px" }}>No recent queries available yet. Try asking a question to get started.</p>
                )}
              </div>
            </Tile>
          </div>
        </div>

        {/* Right side - Chat area */}
        <div style={{
          flex: "0 0 35%",
          width: "35%",
          borderLeft: "1px solid #e0e0e0",
          height: "100%",
          padding: "0",
          display: "flex",
          flexDirection: "column"
        }}>
          <div className="chat-container" style={{
            margin: "0 auto",
            padding: "20px",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            width: "100%"
          }}>
            <div className="chat-header" style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "20px"
            }}>
              <div>
                <p style={{
                  margin: 0,
                  fontSize: "14px",
                  color: "#666",
                  fontStyle: "italic"
                }}>
                  Ask questions about your applications or infrastructure managed by Solis.
                </p>
              </div>
              <div style={{ display: "flex", alignItems: "center" }}>
                <div style={{
                  display: "flex",
                  alignItems: "center",
                  marginRight: "15px"
                }}>
                  <label
                    htmlFor="debug-toggle-solisai"
                    style={{
                      marginRight: "8px",
                      fontSize: "14px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center"
                    }}
                  >
                    <span style={{ marginRight: "8px" }}>Developer Mode</span>
                    <div
                      style={{ 
                        position: "relative",
                        width: "40px",
                        height: "20px"
                      }}
                    >
                      <input
                        id="debug-toggle-solisai"
                        type="checkbox"
                        checked={debugMode}
                        onChange={() => setDebugMode(!debugMode)}
                        style={{
                          opacity: 0,
                          width: 0,
                          height: 0
                        }}
                      />
                      <span
                        style={{
                          position: "absolute",
                          cursor: "pointer",
                          top: 0,
                          left: 0,
                          right: 0,
                          bottom: 0,
                          backgroundColor: debugMode ? "#2196F3" : "#ccc",
                          borderRadius: "34px",
                          transition: "0.4s"
                        }}
                      >
                        <span
                          style={{
                            position: "absolute",
                            height: "16px",
                            width: "16px",
                            left: debugMode ? "22px" : "2px",
                            bottom: "2px",
                            backgroundColor: "white",
                            borderRadius: "50%",
                            transition: "0.4s"
                          }}
                        ></span>
                      </span>
                    </div>
                  </label>
                </div>
                <Button 
                  kind="danger"
                  size="sm"
                  onClick={resetChat}
                >
                  Reset Chat
                </Button>
              </div>
            </div>

            <div className="messages-container" style={{
              flex: 1,
              overflowY: "auto",
              marginBottom: "20px",
              padding: "10px",
              border: "1px solid #e0e0e0",
              borderRadius: "5px",
              backgroundColor: "#fafafa"
            }}>
              {messages.length === 0 ? (
                <div style={{ textAlign: "center", color: "#888", padding: "20px" }}>
                  Start a conversation by typing a message below.
                </div>
              ) : (
                // Filter messages based on debug mode
                messages.filter(msg => {
                  if (debugMode) {
                    // In debug mode, show all messages with content
                    return msg.content.trim() !== "";
                  } else {
                    // In normal mode, filter out system messages, tool messages, and empty content
                    return msg.role !== "system" && 
                           msg.role !== "tool" && 
                           msg.content.trim() !== "";
                  }
                })
                  .map((msg, index) => (
                    <Message 
                      key={index} 
                      role={msg.role} 
                      content={msg.content} 
                      onMessageProcessed={handleMessageProcessed}
                    />
                  ))
              )}

              {toolCalls.length > 0 && debugMode && (
                <div style={{ marginTop: "20px" }}>
                  <h3>Tool Calls</h3>
                  {toolCalls.map((toolCall, index) => (
                    <ToolCall key={index} toolCall={toolCall} />
                  ))}
                </div>
              )}

              {isLoading && (
                <div style={{ 
                  padding: "10px", 
                  textAlign: "center",
                  color: "#666"
                }}>
                  <div className="typing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              )}

              {error && (
                <div style={{ 
                  padding: "10px", 
                  backgroundColor: "#ffebee", 
                  color: "#d32f2f",
                  borderRadius: "5px",
                  marginTop: "10px"
                }}>
                  {error}
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            <div className="input-container" style={{ 
              display: "flex",
              position: "relative",
              flexDirection: "column"
            }}>
              <textarea
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask a question about your applications or infrastructure..."
                disabled={isLoading}
                style={{
                  width: "100%",
                  padding: "12px",
                  borderRadius: "4px",
                  border: "1px solid #ccc",
                  resize: "vertical",
                  minHeight: "100px",
                  maxHeight: "200px",
                  marginBottom: "16px",
                  fontFamily: "inherit",
                  fontSize: "16px"
                }}
              />
              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "8px" }}>
              <Button
                onClick={sendMessage}
                disabled={isLoading || !inputValue.trim()}
                style={{
                  marginLeft: "10px"
                }}
              >
                Send
              </Button>
              </div>
            </div>

            <style jsx>{`
              .typing-indicator {
                display: inline-flex;
                align-items: center;
              }

              .typing-indicator span {
                height: 8px;
                width: 8px;
                background-color: #666;
                border-radius: 50%;
                display: inline-block;
                margin: 0 2px;
                opacity: 0.4;
                animation: typing 1.4s infinite both;
              }

              .typing-indicator span:nth-child(2) {
                animation-delay: 0.2s;
              }

              .typing-indicator span:nth-child(3) {
                animation-delay: 0.4s;
              }

              @keyframes typing {
                0% { opacity: 0.4; transform: scale(1); }
                50% { opacity: 1; transform: scale(1.2); }
                100% { opacity: 0.4; transform: scale(1); }
              }
            `}</style>
          </div>
        </div>
      </div>
    </Content>
  );
};

export default SolisDALAI;

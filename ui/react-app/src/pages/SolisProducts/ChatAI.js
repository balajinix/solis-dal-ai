import React, { useState, useEffect, useRef } from "react";
import "../index.scss";

// Markdown rendering
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';

// Get the API base URL from the environment variable with fallback
const API_BASE_URL = process.env.REACT_APP_BASE_URL || 'http://localhost:9002/api';

// Build the chat API URL
const CHAT_API_URL = `${API_BASE_URL}/chat`;

// Message component with role styling and markdown support
const Message = ({ role, content, debugMode }) => {
  const roleColors = {
    system: "#FFC107",
    user: "#4CAF50",
    assistant: "#2196F3",
    tool: "#00BCD4",
  };
  
  // Only clean content in normal mode, show everything in debug mode
  const cleanContent = (content, inDebugMode) => {
    // If in debug mode, just check for empty content
    if (inDebugMode) {
      return content && content.trim() !== "" ? content : "";
    }
    
    // In normal mode, filter out JSON and tool calls
    const pythonTagPattern = /<\|python_tag\|>(.*?)(?=$|<\|python_tag\|>)/gs;
    let cleaned = content.replace(pythonTagPattern, '');
    
    // Handle JSON tool calls that look like {"action": "..."}
    const jsonPattern = /^\s*\{\s*"action"\s*:\s*"[^"]+"\s*(?:,\s*"[^"]+"\s*:\s*(?:"[^"]*"|(?:\[[^\]]*\])))*\s*\}\s*$/;
    if (jsonPattern.test(cleaned)) {
      return ""; // Filter out pure JSON messages in normal mode
    }
    
    return cleaned;
  };
  
  // Only render message if there's content after cleaning
  const processedContent = cleanContent(content, debugMode);
  if (!processedContent) {
    return null;
  }
  
  const style = {
    padding: "10px",
    borderRadius: "5px",
    marginBottom: "10px",
    backgroundColor: role === "user" ? "#f0f0f0" : "#fff",
    borderLeft: `3px solid ${roleColors[role] || "#ccc"}`,
  };
  
  return (
    <div style={style}>
      <div style={{ fontWeight: "bold", color: roleColors[role] || "#333", marginBottom: "5px" }}>
        {role === "user" ? "You" : role.charAt(0).toUpperCase() + role.slice(1)}
      </div>
      <ReactMarkdown
        components={{
          code({node, inline, className, children, ...props}) {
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
        {processedContent}
      </ReactMarkdown>
    </div>
  );
};

// Tool call visualization component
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

const ChatAI = () => {
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [toolCalls, setToolCalls] = useState([]);
  const [error, setError] = useState(null);
  const [debugMode, setDebugMode] = useState(false);
  const [autoMode, setAutoMode] = useState(true); // Auto-continue mode enabled by default
  
  const messagesEndRef = useRef(null);
  const autoResponseTimeoutRef = useRef(null);
  
  useEffect(() => {
    // Fetch initial chat history when component mounts
    fetchChatHistory();
    
    // Log API URLs for debugging
    console.log('API Base URL:', API_BASE_URL);
    console.log('Chat API URL:', CHAT_API_URL);
    
    // Clean up any pending timeouts when unmounting
    return () => {
      if (autoResponseTimeoutRef.current) {
        clearTimeout(autoResponseTimeoutRef.current);
      }
    };
  }, []);
  
  useEffect(() => {
    // Scroll to bottom when messages change
    scrollToBottom();
  }, [messages]);
  
  const fetchChatHistory = async () => {
    try {
      console.log('Fetching chat history from:', `${CHAT_API_URL}/history`);
      const response = await fetch(`${CHAT_API_URL}/history`);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch chat history: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log('Chat history received:', data);
      
      if (data.messages) {
        const formattedMessages = data.messages.map(msg => ({
          role: msg.role,
          content: msg.content
        }));
        
        setMessages(formattedMessages);
      }
    } catch (error) {
      console.error("Failed to fetch chat history:", error);
      setError("Failed to load chat history. Please try again later.");
    }
  };
  
  const sendMessage = async (messageText = inputValue, isAutoContinue = false) => {
    if (!messageText.trim()) return;
    
    // Clean up any pending auto-continue
    if (autoResponseTimeoutRef.current) {
      clearTimeout(autoResponseTimeoutRef.current);
      autoResponseTimeoutRef.current = null;
    }
    
    // For auto-continue messages, we don't need to show them in the UI
    if (!isAutoContinue) {
      // Add user message to UI immediately
      const userMessage = { role: "user", content: messageText };
      setMessages(prev => [...prev, userMessage]);
      setInputValue("");
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      console.log('Sending message to:', CHAT_API_URL);
      const response = await fetch(CHAT_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message: messageText }),
      });
      
      if (!response.ok) {
        throw new Error(`Failed to send message: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log('Response received:', data);
      
      if (data.error) {
        setError(data.error);
        return;
      }
      
      if (data.type === "command") {
        // Handle command result
        if (data.content) {
          setMessages(prev => [...prev, { role: "system", content: data.content }]);
        }
        
        // If there are messages in the command response, add them too
        if (data.messages && data.messages.length > 0) {
          const newMessages = data.messages.filter(msg => msg.content.trim() !== "");
          if (newMessages.length > 0) {
            setMessages(prev => [...prev, ...newMessages]);
          }
        }
      } else if (data.type === "chat") {
        // Handle chat messages - get current message count to determine what's new
        const currentMessageCount = messages.length + (isAutoContinue ? 0 : 1); // +1 for the user message we added
        
        if (data.messages && data.messages.length > 0) {
          // Get only new messages (don't filter in any way for debug mode)
          const newMessages = data.messages
            .slice(currentMessageCount)
            .filter(msg => {
              // Only filter out empty messages
              return msg.content && msg.content.trim() !== "";
            });
          
          if (newMessages.length > 0) {
            setMessages(prev => [...prev, ...newMessages]);
          }
        }
        
        // Handle tool calls
        if (data.tool_calls && data.tool_calls.length > 0) {
          setToolCalls(data.tool_calls);
        }
        
        // Handle auto-continue
        if (data.auto_continue && autoMode) {
          console.log('Auto-continue detected:', data.auto_continue_reason);
          
          // Add a system message about auto-continuation if in debug mode
          if (debugMode) {
            setMessages(prev => [
              ...prev, 
              { 
                role: "system", 
                content: `Auto-continuing workflow: ${data.auto_continue_reason || "The assistant is continuing automatically."}` 
              }
            ]);
          }
          
          // Schedule auto-continue to happen after a short delay
          autoResponseTimeoutRef.current = setTimeout(() => {
            console.log('Auto-continuing with yes, continue');
            sendMessage("yes, continue", true);
          }, 500); // Wait 500ms before auto-continuing to allow UI to update
        }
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
      // Clean up any pending auto-continue
      if (autoResponseTimeoutRef.current) {
        clearTimeout(autoResponseTimeoutRef.current);
        autoResponseTimeoutRef.current = null;
      }
      
      console.log('Resetting chat at:', `${CHAT_API_URL}/reset`);
      const response = await fetch(`${CHAT_API_URL}/reset`, { method: "POST" });
      
      if (!response.ok) {
        throw new Error(`Failed to reset chat: ${response.status} ${response.statusText}`);
      }
      
      console.log('Chat reset successful');
      setMessages([]);
      setToolCalls([]);
      setError(null);
    } catch (error) {
      console.error("Failed to reset chat:", error);
      setError(`Failed to reset chat: ${error.message}`);
    }
  };
  
  const toggleAutoMode = () => {
    setAutoMode(!autoMode);
    if (debugMode) {
      setMessages(prev => [
        ...prev, 
        { 
          role: "system", 
          content: `Auto-continue mode ${!autoMode ? 'enabled' : 'disabled'}`
        }
      ]);
    }
  };
  
  return (
    <div className="chat-container" style={{ 
      maxWidth: "800px", 
      margin: "0 auto", 
      padding: "20px",
      height: "100%",
      display: "flex",
      flexDirection: "column"
    }}>
      <div className="chat-header" style={{ 
        display: "flex", 
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: "20px"
      }}>
        <div>
          <h2 style={{ marginBottom: "5px" }}>Chat to modify Widgets</h2>
          <p style={{ 
            margin: 0, 
            fontSize: "14px", 
            color: "#666",
            fontStyle: "italic"
          }}>
            Use this chat to modify any of the components on this page
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center" }}>
          <div style={{ 
            display: "flex", 
            alignItems: "center", 
            marginRight: "15px"
          }}>
            <label 
              htmlFor="debug-toggle" 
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
                  id="debug-toggle"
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
          
          <div style={{ 
            display: "flex", 
            alignItems: "center", 
            marginRight: "15px"
          }}>
            <label 
              htmlFor="auto-toggle" 
              style={{ 
                marginRight: "8px", 
                fontSize: "14px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center"
              }}
            >
              <span style={{ marginRight: "8px" }}>Auto-continue</span>
              <div 
                style={{ 
                  position: "relative",
                  width: "40px",
                  height: "20px"
                }}
              >
                <input
                  id="auto-toggle"
                  type="checkbox"
                  checked={autoMode}
                  onChange={toggleAutoMode}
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
                    backgroundColor: autoMode ? "#4CAF50" : "#ccc",
                    borderRadius: "34px",
                    transition: "0.4s"
                  }}
                >
                  <span 
                    style={{
                      position: "absolute",
                      height: "16px",
                      width: "16px",
                      left: autoMode ? "22px" : "2px",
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
          
          <button 
            onClick={resetChat}
            style={{
              padding: "8px 16px",
              backgroundColor: "#f44336",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer"
            }}
          >
            Reset Chat
          </button>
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
          messages
            .filter(msg => {
              // Only filter out empty messages in both modes
              const hasContent = msg.content && msg.content.trim() !== "";
              
              if (debugMode) {
                // In debug mode, show all non-empty messages
                return hasContent;
              } else {
                // In normal mode, only show user and assistant messages
                return hasContent && (msg.role === "user" || msg.role === "assistant");
              }
            })
            .map((msg, index) => (
              <Message key={index} role={msg.role} content={msg.content} debugMode={debugMode} />
            ))
        )}
        
        {debugMode && toolCalls.length > 0 && (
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
        position: "relative"
      }}>
        <textarea
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="ex. modify the budget widget, change the vertical bars to horizontal..."
          disabled={isLoading}
          style={{
            flex: 1,
            padding: "12px",
            borderRadius: "4px",
            border: "1px solid #ccc",
            resize: "none",
            minHeight: "60px",
            fontFamily: "inherit",
            fontSize: "16px"
          }}
        />
        <button
          onClick={() => sendMessage()}
          disabled={isLoading || !inputValue.trim()}
          style={{
            marginLeft: "10px",
            padding: "0 20px",
            backgroundColor: "#2196F3",
            color: "white",
            border: "none",
            borderRadius: "4px",
            cursor: "pointer",
            opacity: isLoading || !inputValue.trim() ? 0.7 : 1
          }}
        >
          Send
        </button>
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
  );
};

export default ChatAI;
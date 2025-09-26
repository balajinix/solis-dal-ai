import os
import json
import tempfile
import logging
import pandas as pd
from typing import Dict, Any, List, Optional
from pathlib import Path
from pydantic import BaseModel, Field
from langchain_core.runnables import RunnableLambda, RunnableConfig
from langgraph.graph import StateGraph, END
from dotenv import load_dotenv
from collections.abc import AsyncIterable
from datetime import datetime
from typing import Literal
import asyncio

from src.fetch_data import get_data_schema, filter_csv_by_col
from src.preprocessing import preprocess_data
from src.call_LLM import remove_redundant_columns, visualize_data
from src.generate_vis import process_spec, create_vegalite_chart

load_dotenv()

logger = logging.getLogger(__name__)


class ResponseFormat(BaseModel):
    status: Literal["input_required", "completed", "error"] = "completed"
    message: str
    output_dir: Optional[str] = None
    charts_generated: Optional[int] = 0
    data: Optional[Dict[str, Any]] = None


class DashboardVisualizationAgent:
    """Dashboard Visualization Agent using LangGraph pipeline."""
    
    SUPPORTED_CONTENT_TYPES = ["text", "text/plain", "text/csv"]

    def __init__(
        self,
        results_dir: str = "./results",
    ):
        self.results_dir = results_dir
        os.makedirs(self.results_dir, exist_ok=True)
        
        load_dotenv()
        
        # Create the LangGraph
        self.graph = self._create_graph()
        logger.info("Dashboard Visualization Agent initialized successfully")

    def _create_graph(self):
        """Create the LangGraph for data visualization pipeline."""
        builder = StateGraph(state_schema=dict)
        
        # Add nodes
        builder.add_node("load_csv", RunnableLambda(self._load_csv_node))
        builder.add_node("get_schema", RunnableLambda(self._get_schema_node))
        builder.add_node("remove_redundant_columns", RunnableLambda(self._remove_columns_node))
        builder.add_node("preprocess_df", RunnableLambda(self._preprocess_node))
        builder.add_node("filter_data_schema", RunnableLambda(self._filter_schema_node))
        builder.add_node("generate_vis", RunnableLambda(self._generate_vis_node))
        builder.add_node("process_vis_spec", RunnableLambda(self._process_specs_node))
        builder.add_node("render_vega_charts", RunnableLambda(self._render_charts_node))
        
        # Set up the workflow
        builder.set_entry_point("load_csv")
        builder.add_edge("load_csv", "get_schema")
        builder.add_edge("get_schema", "remove_redundant_columns")
        builder.add_edge("remove_redundant_columns", "preprocess_df")
        builder.add_edge("preprocess_df", "filter_data_schema")
        builder.add_edge("filter_data_schema", "generate_vis")
        builder.add_edge("generate_vis", "process_vis_spec")
        builder.add_edge("process_vis_spec", "render_vega_charts")
        builder.set_finish_point("render_vega_charts")
        
        return builder.compile()

    def _load_csv_node(self, state):
        """Load CSV data from file."""
        logger.info("Loading CSV data...")
        try:
            csv_path = state["input_csv"]
            
            # Check if file exists
            if not os.path.exists(csv_path):
                raise FileNotFoundError(f"CSV file not found: {csv_path}")
            
            # Load with options
            df = pd.read_csv(csv_path, encoding='utf-8', na_values=['', 'NA', 'N/A', 'null', 'NULL'])
            
            # Basic validation
            if df.empty:
                raise ValueError("CSV file is empty")
            
            state["df"] = df
            if "nl_query" not in state or not state["nl_query"]:
                state["nl_query"] = "Give me an overview of the data."
            
            logger.info(f"Successfully loaded CSV with {len(df)} rows and {len(df.columns)} columns")
            logger.info(f"Columns: {list(df.columns)}")
            
            return state
        except Exception as e:
            logger.error(f"Error loading CSV: {str(e)}")
            raise Exception(f"Error loading CSV: {str(e)}")

    def _get_schema_node(self, state):
        """Extract data schema from the dataframe."""
        logger.info("Extracting data schema...")
        try:
            state["schema"] = get_data_schema(state["df"])
            logger.info("Successfully extracted data schema")
            return state
        except Exception as e:
            logger.error(f"Error getting schema: {str(e)}")
            raise Exception(f"Error getting schema: {str(e)}")

    def _remove_columns_node(self, state):
        """Remove redundant columns using LLM."""
        logger.info("Analyzing columns for relevance...")
        try:
            # Use LLM-based column selection
            imp_cols = remove_redundant_columns(
                state["schema"], 
                state["nl_query"], 
                state["output_dir"]
            )
            
            # Validate that important columns exist in dataframe
            available_cols = list(state["df"].columns)
            valid_imp_cols = [col for col in imp_cols if col in available_cols]
            
            if not valid_imp_cols:
                logger.warning("No valid important columns found, using all columns")
                valid_imp_cols = available_cols
            
            state["imp_columns"] = valid_imp_cols
            logger.info(f"Identified {len(valid_imp_cols)} important columns: {valid_imp_cols}")
            
            return state
        except Exception as e:
            logger.error(f"Error removing redundant columns: {str(e)}")
            # Fallback to using all columns
            state["imp_columns"] = list(state["df"].columns)
            logger.warning("Falling back to using all columns")
            return state

    def _preprocess_node(self, state):
        """Preprocess the data."""
        logger.info("Preprocessing data...")
        try:
            df = preprocess_data(state["df"], state["imp_columns"])
            
            # Additional validation
            if df.empty:
                logger.warning("DataFrame is empty after preprocessing")
            
            state["df"] = df
            logger.info(f"Successfully preprocessed data - final shape: {df.shape}")
            
            return state
        except Exception as e:
            logger.error(f"Error preprocessing data: {str(e)}")
            # Fallback to minimal preprocessing
            imp_cols = [col for col in state["imp_columns"] if col in state["df"].columns]
            state["df"] = state["df"][imp_cols] if imp_cols else state["df"]
            logger.warning("Used minimal preprocessing due to error")
            return state

    def _filter_schema_node(self, state):
        """Filter schema based on important columns."""
        logger.info("Filtering schema...")
        try:
            state["filtered_schema"] = filter_csv_by_col(state["schema"], state["imp_columns"])
            # Save filtered schema
            with open(os.path.join(state["output_dir"], "data_schema.json"), "w") as f:
                json.dump(state["filtered_schema"], f, indent=2)
            logger.info("Successfully filtered schema")
            return state
        except Exception as e:
            logger.error(f"Error filtering schema: {str(e)}")
            raise Exception(f"Error filtering schema: {str(e)}")

    def _generate_vis_node(self, state):
        """Generate visualization specifications."""
        logger.info("Generating visualization specifications...")
        try:
            spec_list = visualize_data(
                state["filtered_schema"], 
                state["nl_query"], 
                state["output_dir"]
            )
            
            state["spec_list"] = spec_list
            logger.info(f"Generated {len(spec_list)} visualization specifications")
            return state
        except Exception as e:
            logger.error(f"Error generating visualizations: {str(e)}")
            # Fallback to empty spec list
            state["spec_list"] = []
            return state

    def _process_specs_node(self, state):
        """Process and validate visualization specifications."""
        logger.info("Processing visualization specifications...")
        try:
            final_specs, error_count, total_count = process_spec(
                state["spec_list"], 
                state["df"], 
                state["output_dir"]
            )
            
            # Save specifications
            with open(os.path.join(state["output_dir"], "spec_list.json"), "w") as f:
                json.dump(final_specs, f, indent=2)
            state["final_specs"] = final_specs
            state["processing_stats"] = {
                "total_specs": total_count,
                "valid_specs": len(final_specs),
                "error_count": error_count
            }
            
            logger.info(f"Successfully processed {len(final_specs)}/{total_count} specifications")
            
            return state
        except Exception as e:
            logger.error(f"Error processing specs: {str(e)}")
            state["final_specs"] = []
            return state

    def _render_charts_node(self, state):
        """Render the final charts."""
        logger.info("Rendering charts...")
        try:
            charts_count = 0
            chart_files = []
            
            for index, spec in enumerate(state.get("final_specs", [])):
                try:
                    chart_file = create_vegalite_chart(spec, index, state["output_dir"])
                    if chart_file:  # Only count successful renders
                        chart_files.append(chart_file)
                        charts_count += 1
                        logger.info(f"Successfully rendered chart {index + 1}")
                except Exception as chart_error:
                    logger.error(f"Failed to render chart {index + 1}: {chart_error}")
                    continue
            
            state["charts_generated"] = charts_count
            state["chart_files"] = chart_files
            logger.info(f"Successfully rendered {charts_count} charts")
            return state
        except Exception as e:
            logger.error(f"Error rendering charts: {str(e)}")
            state["charts_generated"] = 0
            state["chart_files"] = []
            return state

    def _parse_user_input(self, query: str) -> Dict[str, Any]:
        """Parse user input to extract CSV path and query."""
        # Simple parsing - you can make this more sophisticated
        parts = query.strip().split('\n')
        
        csv_path = None
        nl_query = "Give me an overview of the data."
        
        for part in parts:
            part = part.strip()
            if part.endswith('.csv') or '/csv' in part.lower():
                csv_path = part
            elif part and not part.endswith('.csv'):
                nl_query = part
        
        # If no CSV path found, assume the entire query is the natural language query
        if not csv_path:
            # Look for common patterns that might indicate a file reference
            words = query.split()
            for word in words:
                if word.endswith('.csv') or 'data' in word.lower():
                    csv_path = word
                    break
        
        return {
            "csv_path": csv_path,
            "nl_query": nl_query
        }

    def invoke(self, query: str, context_id: str) -> Dict[str, Any]:
        """Synchronous execution for single query."""
        try:
            parsed_input = self._parse_user_input(query)
            
            if not parsed_input["csv_path"]:
                return {
                    "status": "input_required",
                    "message": "Please provide a CSV file path in your query.",
                    "output_dir": "",
                    "charts_generated": 0
                }
            
            # Create output directory
            output_dir = os.path.join(self.results_dir, f"viz_output_{context_id}")
            Path(output_dir).mkdir(parents=True, exist_ok=True)
            
            # Prepare initial state
            initial_state = {
                "input_csv": parsed_input["csv_path"],
                "output_dir": output_dir,
                "nl_query": parsed_input["nl_query"]
            }
            
            # Execute the graph
            result_state = self.graph.invoke(initial_state)
            
            # Prepare response data
            response_data = {
                "schema": result_state.get("filtered_schema"),
                "specs": result_state.get("final_specs"),
                "important_columns": result_state.get("imp_columns"),
                "chart_files": result_state.get("chart_files", []),
                "processing_stats": result_state.get("processing_stats", {})
            }
            
            return {
                "status": "completed",
                "message": f"Successfully generated {result_state.get('charts_generated', 0)} visualizations",
                "output_dir": output_dir,
                "charts_generated": result_state.get("charts_generated", 0),
                "data": response_data
            }
            
        except Exception as e:
            logger.error(f"Error in invoke: {e}")
            return {
                "status": "error",
                "message": f"Error: {str(e)}",
                "output_dir": "",
                "charts_generated": 0
            }

    async def stream(self, query: str, context_id: str) -> AsyncIterable[dict[str, Any]]:
        """Streaming execution with progress updates."""
        try:
            yield {
                "is_task_complete": False,
                "require_user_input": False,
                "content": "Parsing user input..."
            }
            
            parsed_input = self._parse_user_input(query)
            
            if not parsed_input["csv_path"]:
                yield {
                    "is_task_complete": True,
                    "require_user_input": True,
                    "content": "Please provide a CSV file path in your query. For example: 'Create visualizations from data/sales.csv showing revenue trends'"
                }
                return
            
            # Check if CSV file exists
            if not os.path.exists(parsed_input["csv_path"]):
                yield {
                    "is_task_complete": True,
                    "require_user_input": False,
                    "content": f"Error: CSV file not found at path: {parsed_input['csv_path']}"
                }
                return
            
            # Create output directory
            output_dir = os.path.join(self.results_dir, f"viz_output_{context_id}")
            Path(output_dir).mkdir(parents=True, exist_ok=True)
            
            yield {
                "is_task_complete": False,
                "require_user_input": False,
                "content": f"Processing CSV file: {parsed_input['csv_path']}"
            }
            
            # Prepare initial state
            initial_state = {
                "input_csv": parsed_input["csv_path"],
                "output_dir": output_dir,
                "nl_query": parsed_input["nl_query"]
            }
            
            # Execute the graph with progress updates
            steps = [
                ("load_csv", "Loading CSV data..."),
                ("get_schema", "Analyzing data schema..."),
                ("remove_redundant_columns", "Identifying relevant columns..."),
                ("preprocess_df", "Preprocessing data..."),
                ("filter_data_schema", "Filtering schema..."),
                ("generate_vis", "Generating visualization specifications..."),
                ("process_vis_spec", "Processing specifications..."),
                ("render_vega_charts", "Rendering charts...")
            ]
            
            current_step = 0
            
            # Use asyncio to run the synchronous graph in a thread
            try:
                def run_pipeline():
                    return self.graph.invoke(initial_state)
                
                # Run in thread pool to avoid blocking
                result_state = await asyncio.get_event_loop().run_in_executor(
                    None, run_pipeline
                )
                
                for step_name, step_message in steps:
                    current_step += 1
                    yield {
                        "is_task_complete": False,
                        "require_user_input": False,
                        "content": f"Step {current_step}/{len(steps)}: {step_message}"
                    }
                    # Small delay to show progress
                    await asyncio.sleep(0.1)
                
                # Prepare response data
                response_data = {
                    "schema": result_state.get("filtered_schema"),
                    "specs": result_state.get("final_specs"),
                    "important_columns": result_state.get("imp_columns"),
                    "chart_files": result_state.get("chart_files", []),
                    "processing_stats": result_state.get("processing_stats", {})
                }
                
                charts_generated = result_state.get("charts_generated", 0)
                processing_stats = result_state.get("processing_stats", {})
                
                final_message = f"""Dashboard generation completed successfully!

**Results Summary:**
- Generated **{charts_generated}** interactive visualizations
- Processed **{len(result_state.get('imp_columns', []))}** important columns  
- Created **{len(result_state.get('final_specs', []))}** chart specifications
- Success rate: **{processing_stats.get('valid_specs', 0)}/{processing_stats.get('total_specs', 1)}** specifications

**Output Location:** {output_dir}

**Generated Charts:**
{chr(10).join([f"• {os.path.basename(f)}" for f in result_state.get('chart_files', [])])}

"""
                
                yield {
                    "is_task_complete": True,
                    "require_user_input": False,
                    "content": final_message,
                    "output_dir": output_dir,
                    "charts_generated": charts_generated,
                    "data": response_data
                }
                
            except Exception as graph_error:
                logger.error(f"Error during graph execution: {graph_error}")
                yield {
                    "is_task_complete": True,
                    "require_user_input": False,
                    "content": f"Error during visualization generation: {str(graph_error)}"
                }
                return
                
        except Exception as e:
            logger.error(f"Error during streaming: {e}")
            yield {
                "is_task_complete": True,
                "require_user_input": False,
                "content": f"Error: {str(e)}",
                "status": "error"
            }

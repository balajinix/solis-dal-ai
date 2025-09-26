import logging
import json
import os
from a2a.server.agent_execution import AgentExecutor, RequestContext
from a2a.server.events import EventQueue
from a2a.server.tasks import TaskUpdater
from a2a.types import (
    InternalError,
    Part,
    TaskState,
    TextPart,
    UnsupportedOperationError,
)
from a2a.utils.errors import ServerError
from app.agent import DashboardVisualizationAgent

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class DashboardVisualizationAgentExecutor(AgentExecutor):
    """Dashboard Visualization Agent Executor for A2A protocol."""

    def __init__(self):
        self.agent = DashboardVisualizationAgent(
            results_dir="./data/results"
        )

    async def execute(self, context: RequestContext, event_queue: EventQueue) -> None:
        if not context.task_id or not context.context_id:
            raise ValueError("RequestContext must have task_id and context_id")
        if not context.message:
            raise ValueError("RequestContext must have a message")

        updater = TaskUpdater(event_queue, context.task_id, context.context_id)
        if not context.current_task:
            await updater.submit()
        await updater.start_work()

        query = context.get_user_input()
        
        try:
            async for item in self.agent.stream(query, context.context_id):
                is_task_complete = item.get("is_task_complete", False)
                require_user_input = item.get("require_user_input", False)
                content = item.get("content", "")
                
                # Create parts for the content
                parts = [Part(root=TextPart(text=content))]

                if not is_task_complete and not require_user_input:
                    await updater.update_status(
                        TaskState.working,
                        message=updater.new_agent_message(parts),
                    )
                elif require_user_input:
                    await updater.update_status(
                        TaskState.input_required,
                        message=updater.new_agent_message(parts),
                    )
                    break
                else:
                    # Task complete - add artifacts if available
                    try:
                        # Add the main result first
                        await updater.add_artifact(
                            parts,
                            name="visualization_result",
                        )
                        
                        # Add specific artifacts if they exist
                        if "output_dir" in item and item["output_dir"]:
                            output_dir = item["output_dir"]
                            
                            # Add data schema if exists
                            schema_path = os.path.join(output_dir, "data_schema.json")
                            if os.path.exists(schema_path):
                                with open(schema_path, 'r') as f:
                                    schema_content = f.read()
                                schema_parts = [Part(root=TextPart(text=schema_content))]
                                await updater.add_artifact(
                                    schema_parts,
                                    name="data_schema",
                                )
                            
                            # Add visualization specs if exists
                            specs_path = os.path.join(output_dir, "spec_list.json")
                            if os.path.exists(specs_path):
                                with open(specs_path, 'r') as f:
                                    specs_content = f.read()
                                specs_parts = [Part(root=TextPart(text=specs_content))]
                                await updater.add_artifact(
                                    specs_parts,
                                    name="visualization_specs",
                                )
                        
                        # Add summary data if available
                        if "data" in item and item["data"]:
                            data_summary = {
                                "charts_generated": item.get("charts_generated", 0),
                                "output_directory": item.get("output_dir", ""),
                                "important_columns": item["data"].get("important_columns", []),
                                "chart_files": item["data"].get("chart_files", [])
                            }
                            summary_parts = [Part(root=TextPart(text=json.dumps(data_summary, indent=2)))]
                            await updater.add_artifact(
                                summary_parts,
                                name="generation_summary",
                            )
                        
                        # Add charts generated count
                        if "charts_generated" in item:
                            count_parts = [Part(root=TextPart(text=str(item["charts_generated"])))]
                            await updater.add_artifact(
                                count_parts,
                                name="charts_count",
                            )
                        
                        await updater.complete()
                        break
                        
                    except Exception as artifact_error:
                        logger.warning(f"Error adding artifacts: {artifact_error}")
                        # Still complete the task even if artifacts fail
                        await updater.complete()
                        break

        except Exception as e:
            logger.error(f"Error during dashboard visualization generation: {e}")
            # Provide more detailed error information
            error_message = f"An error occurred while generating visualizations: {str(e)}"
            error_parts = [Part(root=TextPart(text=error_message))]
            
            try:
                await updater.update_status(
                    TaskState.failed,
                    message=updater.new_agent_message(error_parts),
                )
            except Exception as update_error:
                logger.error(f"Failed to update task status: {update_error}")
            
            raise ServerError(error=InternalError()) from e

    async def cancel(self, context: RequestContext, event_queue: EventQueue) -> None:
        # Log the cancellation attempt
        logger.info(f"Cancel requested for task {context.task_id}")
        raise ServerError(error=UnsupportedOperationError())

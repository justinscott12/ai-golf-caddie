"""LangGraph StateGraph definition for Golf Caddie strategy workflow."""

import os

from langgraph.graph import StateGraph, END

# Try to import PostgresSaver, fallback to None if not available
try:
    from langgraph.checkpoint.postgres import PostgresSaver
except ImportError:
    try:
        from langgraph.checkpoint.postgres.aio import PostgresSaverAsync as PostgresSaver
    except ImportError:
        PostgresSaver = None

from sqlalchemy import create_engine

from backend.agents.nodes import (
    analyze_user_profile_node,
    fetch_course_data_node,
    generate_pre_round_strategy_node,
    analyze_shot_photo_node,
    adjust_for_handicap_node,
    incorporate_conditions_node,
    update_shot_strategy_node,
    validate_strategy_node,
    should_continue_after_validation,
)
from backend.agents.state import StrategyState


def create_pre_round_strategy_graph():
    """
    Create and compile the pre-round strategy StateGraph.
    
    Flow: analyze_profile → fetch_course → generate_strategy → END
    """
    checkpointer = None
    if PostgresSaver is not None:
        try:
            checkpoint_db_url = os.getenv(
                "CHECKPOINT_DB_URL",
                os.getenv("DATABASE_URL", "postgresql://golfcaddie_user:golfcaddie_pass@localhost:5433/golfcaddie_db"),
            )
            sync_engine = create_engine(checkpoint_db_url)
            checkpointer = PostgresSaver(sync_engine)
        except Exception as e:
            print(f"Warning: Could not initialize PostgresSaver: {e}. Continuing without checkpointing.")
    
    workflow = StateGraph(StrategyState)
    
    # Add nodes
    workflow.add_node("analyze_profile", analyze_user_profile_node)
    workflow.add_node("fetch_course", fetch_course_data_node)
    workflow.add_node("generate_strategy", generate_pre_round_strategy_node)
    
    # Set entry point
    workflow.set_entry_point("analyze_profile")
    
    # Add edges
    workflow.add_edge("analyze_profile", "fetch_course")
    workflow.add_edge("fetch_course", "generate_strategy")
    workflow.add_edge("generate_strategy", END)
    
    # Compile
    app = workflow.compile(checkpointer=checkpointer)
    return app


def create_in_round_strategy_graph():
    """
    Create and compile the in-round strategy update StateGraph.
    
    Flow: analyze_photo → adjust_for_handicap → incorporate_conditions → update_shot_strategy → validate_strategy → END
    """
    checkpointer = None
    if PostgresSaver is not None:
        try:
            checkpoint_db_url = os.getenv(
                "CHECKPOINT_DB_URL",
                os.getenv("DATABASE_URL", "postgresql://golfcaddie_user:golfcaddie_pass@localhost:5433/golfcaddie_db"),
            )
            sync_engine = create_engine(checkpoint_db_url)
            checkpointer = PostgresSaver(sync_engine)
        except Exception as e:
            print(f"Warning: Could not initialize PostgresSaver: {e}. Continuing without checkpointing.")
    
    workflow = StateGraph(StrategyState)
    
    # Add nodes
    workflow.add_node("analyze_photo", analyze_shot_photo_node)
    workflow.add_node("adjust_for_handicap", adjust_for_handicap_node)
    workflow.add_node("incorporate_conditions", incorporate_conditions_node)
    workflow.add_node("update_shot_strategy", update_shot_strategy_node)
    workflow.add_node("validate_strategy", validate_strategy_node)
    
    # Set entry point
    workflow.set_entry_point("analyze_photo")
    
    # Add edges
    workflow.add_edge("analyze_photo", "adjust_for_handicap")
    workflow.add_edge("adjust_for_handicap", "incorporate_conditions")
    workflow.add_edge("incorporate_conditions", "update_shot_strategy")
    workflow.add_edge("update_shot_strategy", "validate_strategy")
    
    # Conditional edge from validate_strategy
    workflow.add_conditional_edges(
        "validate_strategy",
        should_continue_after_validation,
        {
            "retry": "update_shot_strategy",
            "end": END,
        },
    )
    
    # Compile
    app = workflow.compile(checkpointer=checkpointer)
    return app


# Create graph instances
pre_round_strategy_graph = create_pre_round_strategy_graph()
in_round_strategy_graph = create_in_round_strategy_graph()


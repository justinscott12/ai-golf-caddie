"""SQLAlchemy models for Golf Caddie database."""

from datetime import datetime
from typing import Optional, Dict, Any

from pgvector.sqlalchemy import Vector
from sqlalchemy import (
    Column,
    DateTime,
    Integer,
    String,
    Text,
    ForeignKey,
    JSON,
    Index,
    func,
)
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func as sql_func

Base = declarative_base()


class User(Base):
    """User model for authentication."""

    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), nullable=False, unique=True, index=True)
    password_hash = Column(String(255), nullable=False)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow, server_default=sql_func.now())

    # Relationships
    profile = relationship("UserProfile", back_populates="user", uselist=False)
    rounds = relationship("Round", back_populates="user")

    def __repr__(self) -> str:
        return f"<User(id={self.id}, email='{self.email}')>"


class UserProfile(Base):
    """User profile with golf-specific data."""

    __tablename__ = "user_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, unique=True, index=True)
    handicap = Column(Integer, nullable=True)
    club_ranges = Column(JSON, nullable=True)  # {"driver": 250, "7-iron": 157, ...} - single yardage values
    club_confidence = Column(JSON, nullable=True)  # {"driver": 4, "7-iron": 5, ...} - confidence scores 0-5
    playstyle_preferences = Column(JSON, nullable=True)  # {"aggressive": false, "preferred_shot_shape": "draw", ...}
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow, server_default=sql_func.now())
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow, server_default=sql_func.now())

    # Relationships
    user = relationship("User", back_populates="profile")

    def __repr__(self) -> str:
        return f"<UserProfile(user_id={self.user_id}, handicap={self.handicap})>"


class Course(Base):
    """Golf course model."""

    __tablename__ = "courses"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, index=True)
    location = Column(String(255), nullable=True, index=True)
    course_data = Column(JSON, nullable=False)  # Hole details, par, yardage, etc.
    source = Column(String(50), nullable=False, default="manual")  # "api" or "manual"
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow, server_default=sql_func.now())

    # Relationships
    rounds = relationship("Round", back_populates="course")

    def __repr__(self) -> str:
        return f"<Course(id={self.id}, name='{self.name}')>"


class Round(Base):
    """Golf round model."""

    __tablename__ = "rounds"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    course_id = Column(Integer, ForeignKey("courses.id"), nullable=False, index=True)
    round_date = Column(DateTime, nullable=False)
    pre_round_strategy = Column(JSON, nullable=True)  # Initial strategies for all 18 holes
    status = Column(String(50), nullable=False, default="planned", index=True)  # "planned", "active", "completed"
    round_feedback_text = Column(Text, nullable=True)  # End-of-round text feedback
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow, server_default=sql_func.now())
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow, server_default=sql_func.now())

    # Relationships
    user = relationship("User", back_populates="rounds")
    course = relationship("Course", back_populates="rounds")
    holes = relationship("RoundHole", back_populates="round", cascade="all, delete-orphan")
    shots = relationship("RoundShot", back_populates="round", cascade="all, delete-orphan")

    def __repr__(self) -> str:
        return f"<Round(id={self.id}, user_id={self.user_id}, course_id={self.course_id}, status='{self.status}')>"


class RoundHole(Base):
    """Round hole model - tracks strategies per hole."""

    __tablename__ = "round_holes"

    id = Column(Integer, primary_key=True, index=True)
    round_id = Column(Integer, ForeignKey("rounds.id"), nullable=False, index=True)
    hole_number = Column(Integer, nullable=False, index=True)
    initial_strategy = Column(JSON, nullable=True)  # Pre-round strategy (teebox/fairway/chip)
    updated_strategy = Column(JSON, nullable=True)  # Updated strategy after in-round inputs
    feedback_rating = Column(Integer, nullable=True)  # User feedback rating 1-5 for this hole
    feedback_text = Column(Text, nullable=True)  # User text feedback for this hole
    photo_url = Column(String(500), nullable=True)
    conditions = Column(JSON, nullable=True)  # Weather, distances, etc.
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow, server_default=sql_func.now())

    # Relationships
    round = relationship("Round", back_populates="holes")

    # Composite index for round + hole lookup
    __table_args__ = (
        Index("idx_round_hole", "round_id", "hole_number"),
    )

    def __repr__(self) -> str:
        return f"<RoundHole(round_id={self.round_id}, hole_number={self.hole_number})>"


class RoundShot(Base):
    """Round shot model - tracks individual shots per hole."""

    __tablename__ = "round_shots"

    id = Column(Integer, primary_key=True, index=True)
    round_id = Column(Integer, ForeignKey("rounds.id"), nullable=False, index=True)
    hole_number = Column(Integer, nullable=False, index=True)
    shot_type = Column(String(50), nullable=False, index=True)  # "teebox", "fairway", "chip", "putt"
    shot_number = Column(Integer, nullable=False)  # 1st, 2nd, 3rd shot
    strategy = Column(JSON, nullable=True)  # Strategy for this specific shot
    photo_url = Column(String(500), nullable=True)
    lie_conditions = Column(JSON, nullable=True)  # Ball lie (fairway/rough/sand) and quality
    distances = Column(JSON, nullable=True)  # Distances to pin, hazards, etc.
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow, server_default=sql_func.now())

    # Relationships
    round = relationship("Round", back_populates="shots")

    # Composite indexes
    __table_args__ = (
        Index("idx_round_hole_shot", "round_id", "hole_number", "shot_type"),
    )

    def __repr__(self) -> str:
        return f"<RoundShot(round_id={self.round_id}, hole_number={self.hole_number}, shot_type='{self.shot_type}')>"


class AgentMemory(Base):
    """Agent memory for episodic learning."""

    __tablename__ = "agent_memory"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    round_id = Column(Integer, ForeignKey("rounds.id"), nullable=True, index=True)
    hole_number = Column(Integer, nullable=True)
    memory_embedding = Column(Vector(1536), nullable=True)  # OpenAI embedding dimension
    context = Column(JSON, nullable=False)  # Strategy decisions, outcomes, etc.
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow, server_default=sql_func.now())

    # Index for vector search
    __table_args__ = (
        Index("idx_memory_vector", "memory_embedding", postgresql_using="hnsw", postgresql_ops={"memory_embedding": "vector_cosine_ops"}),
        Index("idx_memory_user_round", "user_id", "round_id"),
    )

    def __repr__(self) -> str:
        return f"<AgentMemory(id={self.id}, user_id={self.user_id}, round_id={self.round_id})>"


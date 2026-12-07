from datetime import date, datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.schemas import Location


class AIRequest(BaseModel):
    question: str = Field(min_length=2, max_length=2_000)
    conversation_id: UUID | None = None
    locations: list[Location] = Field(min_length=1, max_length=5)
    start_date: date | None = None
    end_date: date | None = None
    activity: str | None = Field(default=None, max_length=40)
    preferences: dict[str, str | int | float | bool] = Field(default_factory=dict)
    language: Literal["auto", "en", "bn", "banglish"] = "auto"

    @model_validator(mode="after")
    def validate_dates(self) -> "AIRequest":
        if self.start_date and self.end_date and self.start_date > self.end_date:
            raise ValueError("start_date must be on or before end_date")
        return self


class Evidence(BaseModel):
    id: str
    location: str
    latitude: float
    longitude: float
    provider: str
    timestamp: str | None = None
    retrieved_at: str
    measurement: str
    value: float | int | str | None
    unit: str
    data_type: str
    cached: bool


class StructuredBlock(BaseModel):
    type: Literal[
        "weather_summary",
        "comparison",
        "activity_score",
        "travel_itinerary",
        "packing_checklist",
        "chart",
        "clarification",
        "error",
    ]
    title: str
    data: dict[str, Any]


class ToolExecution(BaseModel):
    name: str
    status: Literal["completed", "failed", "rejected"]
    duration_ms: int
    error: str | None = None


class Usage(BaseModel):
    input_tokens: int | None = None
    output_tokens: int | None = None
    total_tokens: int | None = None
    estimated_cost_usd: float | None = None


class AgentResponse(BaseModel):
    request_id: str
    conversation_id: UUID
    message_id: UUID
    mode: Literal["llm_grounded", "deterministic_fallback", "provider_unavailable", "unsupported"]
    answer: str
    language: str
    resolved_dates: dict[str, str] = Field(default_factory=dict)
    blocks: list[StructuredBlock] = Field(default_factory=list)
    evidence: list[Evidence] = Field(default_factory=list)
    tools: list[ToolExecution] = Field(default_factory=list)
    provider: str | None = None
    model: str | None = None
    usage: Usage = Field(default_factory=Usage)
    limitations: str
    grounding_valid: bool


class ConversationCreate(BaseModel):
    title: str = Field(default="New weather conversation", min_length=1, max_length=120)


class ConversationMessageRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    role: str
    content: str
    mode: str | None
    structured_content: dict[str, Any] | None
    created_at: datetime


class ConversationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    title: str
    summary: str | None
    recent_context: dict[str, Any]
    created_at: datetime
    updated_at: datetime
    messages: list[ConversationMessageRead] = Field(default_factory=list)


class ConversationSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    title: str
    summary: str | None
    updated_at: datetime


class ProviderStatus(BaseModel):
    enabled: bool
    provider: str
    model: str | None
    streaming: bool = True
    provider_token_streaming: bool
    tool_calling: bool
    structured_outputs: bool
    fallback_configured: bool
    deterministic_fallback: bool = True
    disclosure: str


class StreamEvent(BaseModel):
    event: Literal[
        "accepted",
        "tool_started",
        "tool_completed",
        "partial",
        "structured",
        "evidence",
        "complete",
        "error",
        "cancelled",
    ]
    data: dict[str, Any]

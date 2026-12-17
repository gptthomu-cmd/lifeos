"""Stage 6 Pydantic schemas for AI Gateway, Agents, Memory, and Tool Permissions."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field

MemoryCategory = Literal[
    "preferences",
    "project_context",
    "goals",
    "work_context",
    "approved_facts",
    "business_context",
    "summaries",
]


class AiGatewayStatusOut(BaseModel):
    local_provider: str
    ollama_base_url: str
    ollama_online: bool
    configured_model: str
    available_models: list[str]
    cloud_provider_enabled: bool
    privacy_notice: str


class AgentDefinitionOut(BaseModel):
    key: str
    name: str
    purpose: str
    max_permission: str
    supported_tools: list[str]


class ConversationCreate(BaseModel):
    title: str = Field(default="New Conversation", min_length=1, max_length=200)
    agent_key: str = Field(default="life", max_length=64)
    model_name: str = Field(default="qwen2.5:7b", max_length=100)


class ConversationUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    archived: bool | None = None


class ConversationOut(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    title: str
    agent_key: str
    provider: str
    model_name: str
    archived_at: datetime | None
    created_at: datetime
    updated_at: datetime


class ChatMessageCreate(BaseModel):
    content: str = Field(min_length=1, max_length=8000)
    use_memory: bool = True


class AiMessageOut(BaseModel):
    id: uuid.UUID
    conversation_id: uuid.UUID
    role: str
    content: str
    provider_used: str | None
    model_used: str | None
    created_at: datetime


class ToolRunOut(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    conversation_id: uuid.UUID | None
    agent_key: str
    tool_name: str
    permission_level: str
    status: str
    input_payload: dict[str, Any]
    output_payload: dict[str, Any] | None
    created_at: datetime
    executed_at: datetime | None


class ChatTurnResponse(BaseModel):
    user_message: AiMessageOut
    assistant_message: AiMessageOut
    proposed_tool_run: ToolRunOut | None = None


class ToolExecutionRequest(BaseModel):
    agent_key: str = "life"
    tool_name: str
    input_payload: dict[str, Any] = Field(default_factory=dict)


class MemoryCreate(BaseModel):
    category: MemoryCategory = "preferences"
    title: str = Field(min_length=1, max_length=180)
    content: str = Field(min_length=1, max_length=4000)
    is_enabled: bool = True


class MemoryUpdate(BaseModel):
    category: MemoryCategory | None = None
    title: str | None = Field(default=None, min_length=1, max_length=180)
    content: str | None = Field(default=None, min_length=1, max_length=4000)
    is_enabled: bool | None = None


class MemoryOut(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    category: str
    title: str
    content: str
    is_enabled: bool
    source: str
    created_at: datetime
    updated_at: datetime

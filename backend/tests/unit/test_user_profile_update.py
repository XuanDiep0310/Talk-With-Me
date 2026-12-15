"""Unit tests for updating user profile preferences via UserService and UpdateMeRequest."""

from __future__ import annotations

import json
import uuid
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock

import pytest
from pydantic import ValidationError

from app.core.config import Settings
from app.models.schemas import UpdateMeRequest
from app.services.user import UserService


def test_update_me_request_accepts_valid_preferences() -> None:
    req = UpdateMeRequest.model_validate(
        {
            "fullName": "Test Learner",
            "interests": ["travel", "technology"],
            "goals": ["daily_conversation"],
            "weakPoints": ["pronunciation", "grammar"],
        }
    )

    assert req.full_name == "Test Learner"
    assert req.interests == ["travel", "technology"]
    assert req.goals == ["daily_conversation"]
    assert req.weak_points == ["pronunciation", "grammar"]


@pytest.mark.parametrize(
    "payload",
    [
        {"interests": ["invalid_interest"]},
        {"goals": ["invalid_goal"]},
        {"weakPoints": ["invalid_weak_point"]},
    ],
)
def test_update_me_request_rejects_invalid_preference_keys(payload: dict[str, object]) -> None:
    with pytest.raises(ValidationError):
        UpdateMeRequest.model_validate(payload)


@pytest.mark.asyncio
async def test_user_service_update_me_persists_deduplicated_preferences() -> None:
    user_id = uuid.uuid4()
    fake_user = SimpleNamespace(id=user_id, full_name="Learner", profile=SimpleNamespace())

    mock_repo = MagicMock()
    mock_repo.get_by_id = AsyncMock(return_value=fake_user)
    mock_repo.update = AsyncMock(return_value=fake_user)
    mock_repo.upsert_profile_fields = AsyncMock()
    mock_repo.get_by_id_with_relations = AsyncMock(return_value=fake_user)

    service = UserService(
        session=AsyncMock(),
        settings=Settings(),
        storage_provider=MagicMock(),
    )
    service._user_repo = mock_repo  # type: ignore[assignment]

    result = await service.update_me(
        user_id=user_id,
        interests=["travel", "food", "travel"],
        goals=["job_interview"],
        weak_points=["pronunciation", "listening"],
    )

    assert result is fake_user
    mock_repo.upsert_profile_fields.assert_awaited_once_with(
        user_id,
        interests=json.dumps(["travel", "food"]),
        goals=json.dumps(["job_interview"]),
        weak_points=json.dumps(["pronunciation", "listening"]),
    )

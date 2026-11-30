import json
from unittest.mock import patch

import httpx
import pytest

from app.core.providers.llm_provider import GeminiLlmProvider


async def test_editor_provider_requests_json_without_putting_credentials_in_the_url() -> None:
    expected = {"titleVi": "Đặt phòng"}
    provider = GeminiLlmProvider("test-key")

    def respond(request: httpx.Request) -> httpx.Response:
        body = json.loads(request.content)
        assert "test-key" not in str(request.url)
        assert request.headers["x-goog-api-key"] == "test-key"
        assert body["generationConfig"]["responseMimeType"] == "application/json"
        assert body["systemInstruction"]["parts"][0]["text"] == "Generate JSON."
        assert json.loads(body["contents"][0]["parts"][0]["text"]) == {"topic": "Đặt phòng"}
        return httpx.Response(
            200,
            json={"candidates": [{"content": {"parts": [{"text": json.dumps(expected)}]}}]},
        )

    client = httpx.AsyncClient(transport=httpx.MockTransport(respond))
    with patch("app.core.providers.llm_provider.httpx.AsyncClient", return_value=client):
        assert (
            await provider.generate_editor_json("Generate JSON.", {"topic": "Đặt phòng"})
            == expected
        )


async def test_groq_openai_compatible_and_fallback_provider() -> None:
    from app.core.providers.llm_provider import (
        FallbackLlmProvider,
        OpenAiCompatibleLlmProvider,
        _build_single_llm_provider,
    )

    provider = _build_single_llm_provider("groq", "gsk_test", "")
    assert isinstance(provider, OpenAiCompatibleLlmProvider)
    assert "api.groq.com" in provider.endpoint
    assert provider.model == "llama-3.3-70b-versatile"

    def respond_ok(request: httpx.Request) -> httpx.Response:
        assert request.headers["Authorization"] == "Bearer gsk_test"
        body = json.loads(request.content)
        assert body["model"] == "llama-3.3-70b-versatile"
        return httpx.Response(
            200,
            json={
                "choices": [
                    {
                        "message": {
                            "content": json.dumps(
                                {"suggestions": [{"text": "Yes, please!", "translation": "Vâng!"}]}
                            )
                        }
                    }
                ]
            },
        )

    client = httpx.AsyncClient(transport=httpx.MockTransport(respond_ok))
    with patch("app.core.providers.llm_provider.httpx.AsyncClient", return_value=client):
        suggs = await provider.generate_suggested_replies([], "Hi!", "A2", "Travel")
        assert suggs == [{"text": "Yes, please!", "translation": "Vâng!"}]

    class FailingLlm:
        async def translate_text(self, text: str, target_lang: str = "vi") -> str:  # noqa: ARG002
            raise RuntimeError("429 Quota exceeded")

    class BackupLlm:
        async def translate_text(self, text: str, target_lang: str = "vi") -> str:  # noqa: ARG002
            return f"translated:{text}"

    fb = FallbackLlmProvider(primary=FailingLlm(), fallback=BackupLlm())  # type: ignore[arg-type]
    assert await fb.translate_text("Hello") == "translated:Hello"


async def test_groq_retries_without_response_format_on_400_json_validate_failed() -> None:
    from app.core.providers.llm_provider import _build_single_llm_provider

    provider = _build_single_llm_provider("groq", "gsk_test", "")
    seen_bodies: list[dict] = []

    def respond(request: httpx.Request) -> httpx.Response:
        body = json.loads(request.content)
        seen_bodies.append(body)
        if len(seen_bodies) == 1:
            assert body.get("response_format") == {"type": "json_object"}
            return httpx.Response(
                400,
                json={
                    "error": {
                        "message": "Failed to validate JSON.",
                        "type": "invalid_request_error",
                        "code": "json_validate_failed",
                    }
                },
            )
        assert "response_format" not in body
        return httpx.Response(
            200,
            json={
                "choices": [
                    {
                        "message": {
                            "content": '```json\n{"suggested_level": "B1", "confidence": 0.85, "vocabulary_score": 66, "grammar_score": 65, "interaction_score": 68, "reasoning": "Tạm ổn"}\n```'
                        }
                    }
                ]
            },
        )

    fake_client = httpx.AsyncClient(transport=httpx.MockTransport(respond))
    with patch(
        "app.core.providers.llm_provider._get_llm_http_client",
        return_value=(fake_client, False),
    ):
        result = await provider.evaluate_placement(
            ["Q: How do you spend your weekend?\nA: I stay home."]
        )

    assert len(seen_bodies) == 2
    assert result.suggested_level == "B1"
    assert result.grammar_score == 65.0


async def test_gpt_oss_uses_strict_english_to_vietnamese_suggestion_schema() -> None:
    from app.core.providers.llm_provider import _build_single_llm_provider

    def respond(request: httpx.Request) -> httpx.Response:
        body = json.loads(request.content)
        assert body["reasoning_effort"] == "low"
        assert "tiếng Việt" in body["messages"][0]["content"]
        fmt = body["response_format"]
        assert fmt["type"] == "json_schema" and fmt["json_schema"]["strict"] is True
        item = fmt["json_schema"]["schema"]["properties"]["suggestions"]["items"]
        assert item["required"] == ["text", "translation"] and not item["additionalProperties"]
        payload = {"suggestions": [{"text": "I walk to work.", "translation": "Tôi đi bộ đi làm."}]}
        return httpx.Response(
            200, json={"choices": [{"message": {"content": json.dumps(payload)}}]}
        )

    provider = _build_single_llm_provider("groq", "gsk_test", "openai/gpt-oss-120b")
    async with httpx.AsyncClient(transport=httpx.MockTransport(respond)) as client:
        with patch(
            "app.core.providers.llm_provider._get_llm_http_client", return_value=(client, False)
        ):
            items = await provider.generate_suggested_replies(
                [], "How do you commute?", "A2", "Travel"
            )
    assert items[0]["translation"] == "Tôi đi bộ đi làm."


async def test_superseded_coach_reply_allows_the_inflight_groq_request_to_finish() -> None:
    import asyncio

    from app.core.providers.llm_provider import _build_single_llm_provider

    received, release, finished = asyncio.Event(), asyncio.Event(), asyncio.Event()

    async def respond(_request: httpx.Request) -> httpx.Response:
        received.set()
        await release.wait()
        finished.set()
        return httpx.Response(200, json={"choices": [{"message": {"content": "How about you?"}}]})

    provider = _build_single_llm_provider("groq", "gsk_test", "openai/gpt-oss-120b")
    async with httpx.AsyncClient(transport=httpx.MockTransport(respond)) as client:
        with patch(
            "app.core.providers.llm_provider._get_llm_http_client",
            return_value=(client, False),
        ):
            reply = asyncio.create_task(
                provider.generate_coach_reply([], "Hello", "A2", "Daily life")
            )
            await asyncio.wait_for(received.wait(), timeout=2)
            reply.cancel()
            with pytest.raises(asyncio.CancelledError):
                await reply
            assert not finished.is_set()
            release.set()
            await asyncio.wait_for(finished.wait(), timeout=2)


async def test_roleplay_rewrites_vietnamese_reply_in_english_before_returning_it() -> None:
    from app.core.providers.llm_provider import _build_single_llm_provider

    responses = iter(["Xin chào bạn, tôi có thể giúp gì?", "Hello! How can I help?"])
    contents: list[str] = []

    def respond(request: httpx.Request) -> httpx.Response:
        contents.append(request.content.decode())
        return httpx.Response(200, json={"choices": [{"message": {"content": next(responses)}}]})

    provider = _build_single_llm_provider("groq", "gsk_test", "openai/gpt-oss-120b")
    async with httpx.AsyncClient(transport=httpx.MockTransport(respond)) as client:
        with patch(
            "app.core.providers.llm_provider._get_llm_http_client", return_value=(client, False)
        ):
            result = await provider.generate_roleplay_reply(
                [], "Cần phòng", "A2", "Khách sạn", "Lễ tân", "Khách", [], []
            )
    assert result == "Hello! How can I help?"
    assert "exclusively in English" in contents[0]
    assert "natural spoken English" in contents[1]

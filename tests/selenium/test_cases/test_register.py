"""Selenium UI tests for M1 Registration (/register).

Extracted from tests/selenium/test_01_public_auth_onboarding_profile.py (SCRUM-63) using POM.
"""

from __future__ import annotations

import uuid

import pytest

from tests.selenium.conftest import DEFAULT_LEARNER_PASSWORD, UiHelper
from tests.selenium.pages.register_page import RegisterPage

pytestmark = pytest.mark.selenium


class TestRegistration:
    def test_b01_register_page_ui_and_required_fields(
        self, ensure_app_running: None, ui: UiHelper
    ) -> None:
        page = RegisterPage(ui)
        page.open_register()
        assert page.is_visible(*RegisterPage.NAME_INPUT)
        assert page.is_visible(*RegisterPage.EMAIL_INPUT)
        assert page.is_visible(*RegisterPage.PASSWORD_INPUT)
        assert page.is_visible(*RegisterPage.TERMS_CHECKBOX)
        assert page.is_visible(*RegisterPage.SUBMIT_BUTTON)

    def test_b02_register_invalid_email_and_short_password_validation(
        self, ensure_app_running: None, ui: UiHelper
    ) -> None:
        page = RegisterPage(ui)
        page.open_register()
        page.fill_form(
            full_name="Test User",
            email="invalid-email-format",
            password="123",
            accept_terms=True,
        )
        submit_btn = page.wait_visible(*RegisterPage.SUBMIT_BUTTON)
        assert not submit_btn.is_enabled()
        assert "/register" in page.current_url

    def test_b03_register_requires_terms_checkbox(
        self, ensure_app_running: None, ui: UiHelper
    ) -> None:
        page = RegisterPage(ui)
        page.open_register()
        page.fill_form(
            full_name="Terms Required User",
            email=f"terms_{uuid.uuid4().hex[:8]}@example.com",
            password=DEFAULT_LEARNER_PASSWORD,
            accept_terms=False,
        )
        submit_btn = page.wait_visible(*RegisterPage.SUBMIT_BUTTON)
        assert not submit_btn.is_enabled()
        assert "/register" in page.current_url

    def test_b04_register_success_redirects_to_onboarding(
        self, ensure_app_running: None, ui: UiHelper
    ) -> None:
        page = RegisterPage(ui)
        email = page.register_fresh_user(full_name="Selenium Registered")
        assert "@" in email
        assert "/onboarding" in page.current_url

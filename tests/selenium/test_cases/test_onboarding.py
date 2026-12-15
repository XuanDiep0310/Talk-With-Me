"""Selenium UI tests for M2 Onboarding & Placement Test (/onboarding).

Extracted from tests/selenium/test_01_public_auth_onboarding_profile.py (SCRUM-63) using POM.
"""

from __future__ import annotations

import pytest
from selenium.webdriver.common.by import By
from selenium.webdriver.remote.webdriver import WebDriver

from tests.selenium.conftest import UiHelper
from tests.selenium.pages.onboarding_page import OnboardingPage
from tests.selenium.pages.register_page import RegisterPage

pytestmark = pytest.mark.selenium


class TestOnboardingAndPlacement:
    def test_d01_onboarding_mic_denied_shows_error_and_blocks_voice_test(
        self, ensure_app_running: None, denied_mic_driver: WebDriver, base_url: str
    ) -> None:
        ui = UiHelper(denied_mic_driver, base_url)
        RegisterPage(ui).register_fresh_user(full_name="Mic Denied User")
        page = OnboardingPage(ui)
        page.start_voice_test_mic_check()

        assert page.is_visible(
            By.XPATH,
            "//*[contains(normalize-space(.), 'Không thể truy cập microphone') or contains(normalize-space(.), 'cấp quyền micro')]",
            timeout=8,
        )
        assert not page.is_visible(*OnboardingPage.COACH_MIC_BTN, timeout=2)

    def test_d02_onboarding_mic_allowed_starts_placement_test(
        self, ensure_app_running: None, ui: UiHelper
    ) -> None:
        RegisterPage(ui).register_fresh_user(full_name="Mic Allowed User")
        page = OnboardingPage(ui)
        page.start_voice_test_mic_check()
        page.start_voice_test_after_mic_ready()

        assert page.is_visible(*OnboardingPage.COACH_MIC_BTN, timeout=10)

    def test_d03_onboarding_self_level_preferences_and_complete(
        self, ensure_app_running: None, ui: UiHelper
    ) -> None:
        RegisterPage(ui).register_fresh_user(full_name="Self Level User")
        page = OnboardingPage(ui)
        page.complete_self_level_onboarding()
        assert "/dashboard" in page.current_url

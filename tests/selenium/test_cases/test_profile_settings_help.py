"""Selenium UI tests for M1 Profile (/profile), Settings (/settings), Help (/help) & Health (/health).

Extracted from tests/selenium/test_01_public_auth_onboarding_profile.py (SCRUM-63) using POM.
"""

from __future__ import annotations

import uuid

import pytest
import requests
from selenium.webdriver.common.by import By

from tests.selenium.conftest import AccountCredentials, UiHelper
from tests.selenium.pages.dashboard_page import DashboardPage
from tests.selenium.pages.login_page import LoginPage

pytestmark = pytest.mark.selenium


class TestProfileAndSettings:
    def test_e01_profile_ui_and_update_display_name(
        self, ensure_app_running: None, ui: UiHelper, learner_account: AccountCredentials
    ) -> None:
        LoginPage(ui).login(learner_account.email, learner_account.password)
        page = DashboardPage(ui)
        page.open_profile()

        new_name = f"Updated Name {uuid.uuid4().hex[:5]}"
        page.update_display_name(new_name)
        page.refresh()
        page.wait_text_present(new_name, timeout=10)

    def test_e02_profile_change_password_and_relogin(
        self, ensure_app_running: None, ui: UiHelper, learner_account: AccountCredentials
    ) -> None:
        login_page = LoginPage(ui)
        login_page.login(learner_account.email, learner_account.password)
        page = DashboardPage(ui)
        page.open_profile()

        new_pwd = "UpdatedPass123!"
        page.change_password(learner_account.password, new_pwd)
        page.wait_visible(
            By.XPATH,
            "//*[contains(normalize-space(.), 'thành công') or contains(normalize-space(.), 'đã được thay đổi')]",
            timeout=10,
        )

        page.driver.execute_script("window.localStorage.clear();")
        login_page.login(learner_account.email, new_pwd)
        assert "/dashboard" in page.current_url

    def test_e03_settings_ui_toggles_and_persistence(
        self, ensure_app_running: None, ui: UiHelper, learner_account: AccountCredentials
    ) -> None:
        LoginPage(ui).login(learner_account.email, learner_account.password)
        page = DashboardPage(ui)
        page.open_settings()

        notif_switch = page.wait_clickable(
            By.CSS_SELECTOR, "button[role='switch'][aria-label='Notifications']"
        )
        initial_checked = notif_switch.get_attribute("aria-checked")
        notif_switch.click()

        expected_checked = "false" if initial_checked == "true" else "true"
        ui.wait(10).until(
            lambda d: (
                d.find_element(
                    By.CSS_SELECTOR, "button[role='switch'][aria-label='Notifications']"
                ).get_attribute("aria-checked")
                == expected_checked
            )
        )

        page.refresh()
        reloaded_switch = page.wait_visible(
            By.CSS_SELECTOR, "button[role='switch'][aria-label='Notifications']"
        )
        assert reloaded_switch.get_attribute("aria-checked") == expected_checked


class TestHelpAndHealth:
    def test_f01_help_page_renders_and_faq_toggles(
        self, ensure_app_running: None, ui: UiHelper, learner_account: AccountCredentials
    ) -> None:
        LoginPage(ui).login(learner_account.email, learner_account.password)
        page = DashboardPage(ui)
        page.open_help()
        assert page.is_visible(
            By.XPATH, "//*[contains(normalize-space(.), 'Hướng dẫn nhanh')]"
        )
        assert page.is_visible(
            By.XPATH, "//*[contains(normalize-space(.), 'Câu hỏi thường gặp')]"
        )

    def test_f02_health_page_displays_operational_status(
        self,
        ensure_app_running: None,
        ui: UiHelper,
        learner_account: AccountCredentials,
        api_url: str,
    ) -> None:
        LoginPage(ui).login(learner_account.email, learner_account.password)
        page = DashboardPage(ui)
        page.open_health()
        page.wait_text_present("FastAPI Backend")
        page.wait_visible(
            By.XPATH,
            "//*[contains(normalize-space(.), 'All Systems Operational') or contains(normalize-space(.), 'healthy')]",
            timeout=15,
        )

        resp = requests.get(f"{api_url}/health", timeout=10)
        assert resp.status_code == 200
        assert resp.json().get("status") == "healthy"

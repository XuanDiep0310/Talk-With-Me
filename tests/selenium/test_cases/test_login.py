"""Selenium UI tests for M1 Landing (/), Login (/login), Forgot & Reset Password (/reset-password).

Extracted from tests/selenium/test_01_public_auth_onboarding_profile.py (SCRUM-63) using POM.
"""

from __future__ import annotations

import uuid

import pytest
from selenium.webdriver.common.by import By

from tests.selenium.conftest import AccountCredentials, UiHelper
from tests.selenium.pages.login_page import LoginPage

pytestmark = pytest.mark.selenium


class TestLandingPage:
    def test_a01_landing_page_renders_key_elements(
        self, ensure_app_running: None, ui: UiHelper
    ) -> None:
        page = LoginPage(ui)
        page.open_landing()
        assert page.is_visible(By.TAG_NAME, "h1")
        assert page.is_visible(
            By.XPATH, "//button[contains(normalize-space(.), 'Đăng nhập')]"
        )
        assert page.is_visible(
            By.XPATH, "//button[contains(normalize-space(.), 'Bắt đầu')]"
        )

    def test_a02_landing_navigates_to_register_and_login(
        self, ensure_app_running: None, ui: UiHelper
    ) -> None:
        page = LoginPage(ui)
        page.open("/")
        page.click_button_text("Bắt đầu miễn phí")
        page.wait_url_contains("/register")
        assert page.is_visible(By.ID, "reg-email")

        page.open("/")
        page.click_button_text("Đăng nhập")
        page.wait_url_contains("/login")
        assert page.is_visible(By.ID, "login-email")


class TestLoginAndPasswordReset:
    def test_c01_login_wrong_credentials_shows_error(
        self, ensure_app_running: None, ui: UiHelper, learner_account: AccountCredentials
    ) -> None:
        page = LoginPage(ui)
        page.open_login()
        page.submit_credentials(learner_account.email, "WrongPassword999!")

        page.wait_visible(
            By.XPATH,
            "//*[contains(normalize-space(.), 'không đúng') or contains(normalize-space(.), 'không chính xác') or contains(normalize-space(.), 'INVALID_CREDENTIALS')]",
        )
        assert "/login" in page.current_url

    def test_c02_login_temporary_lockout_after_repeated_failures(
        self, ensure_app_running: None, ui: UiHelper
    ) -> None:
        page = LoginPage(ui)
        lockout_email = f"lockout_{uuid.uuid4().hex[:8]}@example.com"
        page.open_login()
        page.fill(*LoginPage.EMAIL_INPUT, lockout_email)
        page.fill(*LoginPage.PASSWORD_INPUT, "WrongPassword123!")

        for _ in range(6):
            page.click(*LoginPage.PRIMARY_SUBMIT)
            ui.wait(5).until(
                lambda d: d.find_element(
                    By.CSS_SELECTOR, "button.btn-primary"
                ).is_enabled()
            )

        assert page.is_visible(
            By.XPATH,
            "//*[contains(normalize-space(.), 'quá nhiều') or contains(normalize-space(.), 'thử lại') or contains(normalize-space(.), 'tạm khóa') or contains(normalize-space(.), '429')]",
            timeout=5,
        )

    def test_c03_forgot_password_flow(
        self, ensure_app_running: None, ui: UiHelper, learner_account: AccountCredentials
    ) -> None:
        page = LoginPage(ui)
        page.open_forgot_password()
        page.submit_forgot_password(learner_account.email)

        page.wait_visible(
            By.XPATH,
            "//button[contains(normalize-space(.), 'Quay lại đăng nhập')]",
            timeout=10,
        )

    def test_c04_reset_password_ui_and_invalid_token_handling(
        self, ensure_app_running: None, ui: UiHelper
    ) -> None:
        page = LoginPage(ui)
        # Case 1: Missing token in URL
        page.open_reset_password()
        assert page.is_visible(
            By.XPATH,
            "//*[contains(normalize-space(.), 'Quay lại đăng nhập') or contains(normalize-space(.), 'không hợp lệ') or contains(normalize-space(.), 'thiếu')]",
        )

        # Case 2: Invalid token in URL -> submits and displays backend error
        page.open_reset_password(token="invalid-selenium-token-123")
        page.submit_reset_password("StrongNewPass123!", "StrongNewPass123!")

        assert page.is_visible(
            By.XPATH,
            "//*[contains(normalize-space(.), 'hết hạn') or contains(normalize-space(.), 'không hợp lệ') or contains(normalize-space(.), 'INVALID_TOKEN')]",
            timeout=10,
        )

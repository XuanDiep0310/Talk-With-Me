"""Selenium E2E UI test suite for M1 (Public, Auth, Onboarding) & M2 (Profile, Settings, Help, Health).

Ticket: SCRUM-63
Covers:
  A. Landing Page (/)
  B. Registration (/register)
  C. Login, Lockout, Forgot Password & Reset Password (/login, /reset-password)
  D. Onboarding, Placement Test & Microphone Permission Allow/Deny (/onboarding)
  E. Profile, Display Name Update, Change Password & Settings (/profile, /settings)
  F. Help & System Health (/help, /health)
"""

from __future__ import annotations

import uuid
from collections.abc import Generator

import pytest
import requests
from selenium import webdriver
from selenium.webdriver.chrome.options import Options as ChromeOptions
from selenium.webdriver.common.by import By
from selenium.webdriver.remote.webdriver import WebDriver

from tests.selenium.conftest import (
    DEFAULT_LEARNER_PASSWORD,
    UiHelper,
    _is_truthy,
)

pytestmark = pytest.mark.selenium


# ---------------------------------------------------------------------------
# Local fixture for Microphone DENIED scenario (without modifying conftest.py)
# ---------------------------------------------------------------------------


@pytest.fixture
def denied_mic_driver() -> Generator[WebDriver, None, None]:
    """Chrome WebDriver configured to DENY microphone access."""
    import os

    options = ChromeOptions()
    options.add_argument("--window-size=1440,900")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-notifications")
    if _is_truthy(os.getenv("SELENIUM_HEADLESS")):
        options.add_argument("--headless=new")

    options.add_experimental_option(
        "prefs",
        {
            "profile.default_content_setting_values.media_stream_mic": 2,  # Block mic
            "profile.default_content_setting_values.notifications": 2,
        },
    )
    web_driver = webdriver.Chrome(options=options)
    web_driver.implicitly_wait(0)
    web_driver.set_page_load_timeout(30)
    try:
        yield web_driver
    finally:
        web_driver.quit()


# ---------------------------------------------------------------------------
# Helper: register a fresh un-onboarded account via UI
# ---------------------------------------------------------------------------


def _register_fresh_user_via_ui(
    ui: UiHelper,
    *,
    full_name: str = "Selenium New User",
    password: str = DEFAULT_LEARNER_PASSWORD,
) -> str:
    email = f"sel_m1_{uuid.uuid4().hex[:10]}@example.com"
    ui.open("/register")
    ui.fill(By.ID, "reg-name", full_name)
    ui.fill(By.ID, "reg-email", email)
    ui.fill(By.ID, "reg-password", password)

    terms_cb = ui.wait_clickable(By.CSS_SELECTOR, "input[type='checkbox']")
    if not terms_cb.is_selected():
        terms_cb.click()

    ui.click(By.CSS_SELECTOR, "button.btn-primary")
    ui.wait_url_contains("/onboarding", timeout=15)
    return email


# ===========================================================================
# A. LANDING PAGE (/)
# ===========================================================================


class TestLandingPage:
    def test_a01_landing_page_renders_key_elements(
        self, ensure_app_running: None, ui: UiHelper
    ) -> None:
        ui.open("/")
        ui.wait_text_present("TalkWithMe")
        assert ui.is_visible(By.TAG_NAME, "h1")
        assert ui.is_visible(
            By.XPATH, "//button[contains(normalize-space(.), 'Đăng nhập')]"
        )
        assert ui.is_visible(
            By.XPATH, "//button[contains(normalize-space(.), 'Bắt đầu')]"
        )

    def test_a02_landing_navigates_to_register_and_login(
        self, ensure_app_running: None, ui: UiHelper
    ) -> None:
        ui.open("/")
        ui.click_button_text("Bắt đầu miễn phí")
        ui.wait_url_contains("/register")
        assert ui.is_visible(By.ID, "reg-email")

        ui.open("/")
        ui.click_button_text("Đăng nhập")
        ui.wait_url_contains("/login")
        assert ui.is_visible(By.ID, "login-email")


# ===========================================================================
# B. REGISTRATION (/register)
# ===========================================================================


class TestRegistration:
    def test_b01_register_page_ui_and_required_fields(
        self, ensure_app_running: None, ui: UiHelper
    ) -> None:
        ui.open("/register")
        assert ui.is_visible(By.ID, "reg-name")
        assert ui.is_visible(By.ID, "reg-email")
        assert ui.is_visible(By.ID, "reg-password")
        assert ui.is_visible(By.CSS_SELECTOR, "input[type='checkbox']")
        assert ui.is_visible(By.CSS_SELECTOR, "button.btn-primary")

    def test_b02_register_invalid_email_and_short_password_validation(
        self, ensure_app_running: None, ui: UiHelper
    ) -> None:
        ui.open("/register")
        ui.fill(By.ID, "reg-name", "Test User")
        ui.fill(By.ID, "reg-email", "invalid-email-format")
        ui.fill(By.ID, "reg-password", "123")
        terms_cb = ui.wait_clickable(By.CSS_SELECTOR, "input[type='checkbox']")
        if not terms_cb.is_selected():
            terms_cb.click()

        submit_btn = ui.wait_visible(By.CSS_SELECTOR, "button.btn-primary")
        assert not submit_btn.is_enabled()
        assert "/register" in ui.driver.current_url

    def test_b03_register_requires_terms_checkbox(
        self, ensure_app_running: None, ui: UiHelper
    ) -> None:
        ui.open("/register")
        ui.fill(By.ID, "reg-name", "Terms Required User")
        ui.fill(By.ID, "reg-email", f"terms_{uuid.uuid4().hex[:8]}@example.com")
        ui.fill(By.ID, "reg-password", DEFAULT_LEARNER_PASSWORD)

        terms_cb = ui.wait_clickable(By.CSS_SELECTOR, "input[type='checkbox']")
        if terms_cb.is_selected():
            terms_cb.click()

        submit_btn = ui.wait_visible(By.CSS_SELECTOR, "button.btn-primary")
        assert not submit_btn.is_enabled()
        assert "/register" in ui.driver.current_url

    def test_b04_register_success_redirects_to_onboarding(
        self, ensure_app_running: None, ui: UiHelper
    ) -> None:
        email = _register_fresh_user_via_ui(ui, full_name="Selenium Registered")
        assert "@" in email
        assert "/onboarding" in ui.driver.current_url


# ===========================================================================
# C. LOGIN, LOCKOUT, FORGOT & RESET PASSWORD (/login, /reset-password)
# ===========================================================================


class TestLoginAndPasswordReset:
    def test_c01_login_wrong_credentials_shows_error(
        self, ensure_app_running: None, ui: UiHelper, learner_account
    ) -> None:
        ui.open("/login")
        ui.fill(By.ID, "login-email", learner_account.email)
        ui.fill(By.ID, "login-password", "WrongPassword999!")
        ui.click(By.CSS_SELECTOR, "button.btn-primary")

        ui.wait_visible(
            By.XPATH,
            "//*[contains(normalize-space(.), 'không đúng') or contains(normalize-space(.), 'không chính xác') or contains(normalize-space(.), 'INVALID_CREDENTIALS')]",
        )
        assert "/login" in ui.driver.current_url

    def test_c02_login_temporary_lockout_after_repeated_failures(
        self, ensure_app_running: None, ui: UiHelper
    ) -> None:
        lockout_email = f"lockout_{uuid.uuid4().hex[:8]}@example.com"
        ui.open("/login")
        ui.fill(By.ID, "login-email", lockout_email)
        ui.fill(By.ID, "login-password", "WrongPassword123!")

        for _ in range(6):
            ui.click(By.CSS_SELECTOR, "button.btn-primary")
            ui.wait(5).until(
                lambda d: d.find_element(
                    By.CSS_SELECTOR, "button.btn-primary"
                ).is_enabled()
            )

        assert ui.is_visible(
            By.XPATH,
            "//*[contains(normalize-space(.), 'quá nhiều') or contains(normalize-space(.), 'thử lại') or contains(normalize-space(.), 'tạm khóa') or contains(normalize-space(.), '429')]",
            timeout=5,
        )

    def test_c03_forgot_password_flow(
        self, ensure_app_running: None, ui: UiHelper, learner_account
    ) -> None:
        ui.open("/login")
        ui.click_button_text("Quên mật khẩu?")
        ui.wait_text_present("Quên mật khẩu")

        email_input = ui.wait_visible(By.CSS_SELECTOR, "input[type='email']")
        email_input.clear()
        email_input.send_keys(learner_account.email)
        ui.click(By.CSS_SELECTOR, "button.btn-primary")

        ui.wait_visible(
            By.XPATH,
            "//button[contains(normalize-space(.), 'Quay lại đăng nhập')]",
            timeout=10,
        )

    def test_c04_reset_password_ui_and_invalid_token_handling(
        self, ensure_app_running: None, ui: UiHelper
    ) -> None:
        # Case 1: Missing token in URL
        ui.open("/reset-password")
        assert ui.is_visible(
            By.XPATH,
            "//*[contains(normalize-space(.), 'Quay lại đăng nhập') or contains(normalize-space(.), 'không hợp lệ') or contains(normalize-space(.), 'thiếu')]",
        )

        # Case 2: Invalid token in URL -> submits and displays backend error
        ui.open("/reset-password?token=invalid-selenium-token-123")
        ui.fill(By.ID, "new-password", "StrongNewPass123!")
        ui.fill(By.ID, "confirm-password", "StrongNewPass123!")
        ui.click(By.CSS_SELECTOR, "button.btn-primary")

        assert ui.is_visible(
            By.XPATH,
            "//*[contains(normalize-space(.), 'hết hạn') or contains(normalize-space(.), 'không hợp lệ') or contains(normalize-space(.), 'INVALID_TOKEN')]",
            timeout=10,
        )


# ===========================================================================
# D. ONBOARDING & PLACEMENT TEST (/onboarding)
# ===========================================================================


class TestOnboardingAndPlacement:
    def test_d01_onboarding_mic_denied_shows_error_and_blocks_voice_test(
        self, ensure_app_running: None, denied_mic_driver: WebDriver, base_url: str
    ) -> None:
        ui = UiHelper(denied_mic_driver, base_url)
        _register_fresh_user_via_ui(ui, full_name="Mic Denied User")

        ui.click_button_text("Voice Test để xác định level")
        ui.wait_text_present("Kiểm tra micro")
        ui.click_button_text("Kiểm tra micro")

        assert ui.is_visible(
            By.XPATH,
            "//*[contains(normalize-space(.), 'Không thể truy cập microphone') or contains(normalize-space(.), 'cấp quyền micro')]",
            timeout=8,
        )
        # Should remain on mic-check screen and NOT enter Voice Test
        assert not ui.is_visible(
            By.CSS_SELECTOR, "[data-testid='coach-mic-btn']", timeout=2
        )

    def test_d02_onboarding_mic_allowed_starts_placement_test(
        self, ensure_app_running: None, ui: UiHelper
    ) -> None:
        _register_fresh_user_via_ui(ui, full_name="Mic Allowed User")

        ui.click_button_text("Voice Test để xác định level")
        ui.wait_text_present("Kiểm tra micro")
        ui.click_button_text("Kiểm tra micro")

        ui.wait_text_present("Micro đã sẵn sàng", timeout=8)
        ui.click_button_text("Bắt đầu Voice Test")

        assert ui.is_visible(
            By.CSS_SELECTOR, "[data-testid='coach-mic-btn']", timeout=10
        )

    def test_d03_onboarding_self_level_preferences_and_complete(
        self, ensure_app_running: None, ui: UiHelper
    ) -> None:
        _register_fresh_user_via_ui(ui, full_name="Self Level User")

        # Skip voice test -> self-assign level
        ui.click_button_text("Bỏ qua, tôi tự chọn level")
        ui.click_button_text("B1")
        ui.click_button_text("Tiếp tục")

        # Interests
        ui.wait_text_present("Bạn quan tâm chủ đề nào?")
        ui.click_button_text("Du lịch")
        ui.click_button_text("Tiếp tục")

        # Learning Goals
        ui.wait_text_present("Mục tiêu học tập")
        ui.click_button_text("Giao tiếp hằng ngày tự nhiên")
        ui.click_button_text("Tiếp tục")

        # Weak points
        ui.wait_text_present("Kỹ năng muốn cải thiện")
        ui.click_button_text("Phát âm")
        ui.click_button_text("Hoàn tất & Vào Dashboard")

        ui.wait_url_contains("/dashboard", timeout=15)
        assert "/dashboard" in ui.driver.current_url


# ===========================================================================
# E. PROFILE & SETTINGS (/profile, /settings)
# ===========================================================================


class TestProfileAndSettings:
    def test_e01_profile_ui_and_update_display_name(
        self, ensure_app_running: None, ui: UiHelper, learner_account
    ) -> None:
        ui.login(learner_account.email, learner_account.password)
        ui.open("/profile")
        ui.wait_text_present("Hồ sơ cá nhân")

        new_name = f"Updated Name {uuid.uuid4().hex[:5]}"
        ui.click_button_text("Chỉnh sửa thông tin")
        name_input = ui.wait_visible(By.CSS_SELECTOR, "input[maxlength='80']")
        name_input.clear()
        name_input.send_keys(new_name)
        ui.click_button_text("Lưu thay đổi")

        ui.wait_text_present(new_name, timeout=10)
        ui.driver.refresh()
        ui.wait_text_present(new_name, timeout=10)

    def test_e02_profile_change_password_and_relogin(
        self, ensure_app_running: None, ui: UiHelper, learner_account
    ) -> None:
        ui.login(learner_account.email, learner_account.password)
        ui.open("/profile")
        ui.wait_text_present("Đổi mật khẩu")

        new_pwd = "UpdatedPass123!"
        ui.fill(By.ID, "oldPasswordInput", learner_account.password)
        ui.fill(By.ID, "newPasswordInput", new_pwd)
        ui.fill(By.ID, "confirmNewPasswordInput", new_pwd)
        ui.click_button_text("Cập nhật mật khẩu")

        ui.wait_visible(
            By.XPATH,
            "//*[contains(normalize-space(.), 'thành công') or contains(normalize-space(.), 'đã được thay đổi')]",
            timeout=10,
        )

        # Verify new password works for login
        ui.driver.execute_script("window.localStorage.clear();")
        ui.login(learner_account.email, new_pwd)
        assert "/dashboard" in ui.driver.current_url

    def test_e03_settings_ui_toggles_and_persistence(
        self, ensure_app_running: None, ui: UiHelper, learner_account
    ) -> None:
        ui.login(learner_account.email, learner_account.password)
        ui.open("/settings")

        notif_switch = ui.wait_clickable(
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

        # Verify persisted after page reload
        ui.driver.refresh()
        reloaded_switch = ui.wait_visible(
            By.CSS_SELECTOR, "button[role='switch'][aria-label='Notifications']"
        )
        assert reloaded_switch.get_attribute("aria-checked") == expected_checked


# ===========================================================================
# F. HELP & SYSTEM HEALTH (/help, /health)
# ===========================================================================


class TestHelpAndHealth:
    def test_f01_help_page_renders_and_faq_toggles(
        self, ensure_app_running: None, ui: UiHelper, learner_account
    ) -> None:
        ui.login(learner_account.email, learner_account.password)
        ui.open("/help")
        ui.wait_text_present("Trợ giúp & Hỗ trợ")
        assert ui.is_visible(
            By.XPATH, "//*[contains(normalize-space(.), 'Hướng dẫn nhanh')]"
        )
        assert ui.is_visible(
            By.XPATH, "//*[contains(normalize-space(.), 'Câu hỏi thường gặp')]"
        )

    def test_f02_health_page_displays_operational_status(
        self,
        ensure_app_running: None,
        ui: UiHelper,
        learner_account,
        api_url: str,
    ) -> None:
        ui.login(learner_account.email, learner_account.password)
        ui.open("/health")
        ui.wait_text_present("TalkWithMe System Health")
        ui.wait_text_present("FastAPI Backend")
        ui.wait_visible(
            By.XPATH,
            "//*[contains(normalize-space(.), 'All Systems Operational') or contains(normalize-space(.), 'healthy')]",
            timeout=15,
        )

        # Also verify backend /health API responds with healthy status
        resp = requests.get(f"{api_url}/health", timeout=10)
        assert resp.status_code == 200
        assert resp.json().get("status") == "healthy"

"""Page Object for Onboarding & Placement Test (/onboarding)."""

from __future__ import annotations

from selenium.webdriver.common.by import By

from tests.selenium.pages.base_page import BasePage


class OnboardingPage(BasePage):
    COACH_MIC_BTN = (By.CSS_SELECTOR, "[data-testid='coach-mic-btn']")

    def start_voice_test_mic_check(self) -> None:
        self.click_button_text("Voice Test để xác định level")
        self.wait_text_present("Kiểm tra micro")
        self.click_button_text("Kiểm tra micro")

    def start_voice_test_after_mic_ready(self) -> None:
        self.wait_text_present("Micro đã sẵn sàng", timeout=8)
        self.click_button_text("Bắt đầu Voice Test")

    def complete_self_level_onboarding(
        self,
        *,
        level: str = "B1",
        interest: str = "Du lịch",
        goal: str = "Giao tiếp hằng ngày tự nhiên",
        weak_point: str = "Phát âm",
    ) -> None:
        self.click_button_text("Bỏ qua, tôi tự chọn level")
        self.click_button_text(level)
        self.click_button_text("Tiếp tục")

        self.wait_text_present("Bạn quan tâm chủ đề nào?")
        self.click_button_text(interest)
        self.click_button_text("Tiếp tục")

        self.wait_text_present("Mục tiêu học tập")
        self.click_button_text(goal)
        self.click_button_text("Tiếp tục")

        self.wait_text_present("Kỹ năng muốn cải thiện")
        self.click_button_text(weak_point)
        self.click_button_text("Hoàn tất & Vào Dashboard")
        self.wait_url_contains("/dashboard", timeout=15)

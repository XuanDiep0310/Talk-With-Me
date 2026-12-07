"""Page Object for AI Coach (/ai-coach, /ai-coach-session, /ai-coach-report)."""

from __future__ import annotations

import re

from selenium.webdriver.common.by import By

from tests.selenium.pages.base_page import BasePage


class CoachPage(BasePage):
    SEARCH_INPUT = (By.CSS_SELECTOR, 'input[aria-label="Tìm chủ đề luyện nói"]')
    TOPIC_BUTTONS = (By.CSS_SELECTOR, "button[aria-pressed]")
    FIRST_TOPIC_XPATH = (
        By.XPATH,
        "//section[.//h2[contains(., 'Gợi ý cho bạn') or contains(., 'Giao tiếp')]]//button[@aria-pressed][1]",
    )
    SELECTED_SECTION = (By.CSS_SELECTOR, 'section[aria-label="Chủ đề đã chọn"]')
    START_SPEAKING_BTN = (
        By.XPATH,
        "//section[@aria-label='Chủ đề đã chọn']//button[contains(normalize-space(.), 'Bắt đầu nói')]",
    )
    LIVE_SCRIPT_SECTION = (By.CSS_SELECTOR, 'section[aria-label="Hội thoại Live Script"]')
    AI_SPEAKER_ARTICLE = (By.CSS_SELECTOR, "article.speaker-ai")
    HINTS_BTN = (By.XPATH, "//button[contains(normalize-space(.), 'Gợi ý câu')]")
    HINTS_ASIDE = (By.CSS_SELECTOR, 'aside[aria-label="Khung gợi ý câu trả lời"]')
    PAUSE_BTN = (By.CSS_SELECTOR, '[data-testid="coach-pause-btn"]')
    MIC_MUTE_BTN = (By.CSS_SELECTOR, '[data-testid="coach-mic-mute-btn"]')

    def open_topics(self) -> None:
        self.open("/ai-coach")
        self.wait_url_contains("/ai-coach")

    def select_first_topic_and_start(self) -> None:
        first_topic = self.wait_visible(*self.FIRST_TOPIC_XPATH)
        self.driver.execute_script(
            "arguments[0].scrollIntoView({block: 'center'});", first_topic
        )
        first_topic.click()
        self.wait_visible(*self.SELECTED_SECTION)
        self.wait_clickable(*self.START_SPEAKING_BTN).click()
        self.wait_url_contains("/ai-coach-session", timeout=20)
        self.wait_visible(*self.LIVE_SCRIPT_SECTION)

    def end_session_and_wait_report(self) -> str | None:
        self.click_button_text("Kết thúc")
        self.wait_text_present("Kết thúc phiên luyện nói?")
        self.click_button_text("Xác nhận kết thúc")
        self.wait_url_matches(
            r"/ai-coach/sessions/[^/]+/feedback|/ai-coach-report", timeout=20
        )
        match = re.search(r"/ai-coach/sessions/([^/]+)/feedback", self.current_url)
        return match.group(1) if match else None

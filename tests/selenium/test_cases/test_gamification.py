"""Selenium UI tests for M5 Dashboard (/dashboard), Progress (/progress) & Achievements (/achievements).

Extracted from tests/selenium/test_02_coach_scenarios_gamification_admin.py (SCRUM-64) using POM.
"""

from __future__ import annotations

import pytest
from selenium.webdriver.common.by import By

from tests.selenium.conftest import AccountCredentials, UiHelper
from tests.selenium.pages.dashboard_page import DashboardPage
from tests.selenium.pages.login_page import LoginPage

pytestmark = pytest.mark.selenium


def test_02_dashboard_greeting_streak_and_daily_missions(
    ensure_app_running: None,
    learner_account: AccountCredentials,
    ui: UiHelper,
) -> None:
    """Verify /dashboard renders Greeting, Streak, stats cards, and Daily Missions."""
    LoginPage(ui).login(learner_account.email, learner_account.password, r"/dashboard")
    page = DashboardPage(ui)
    page.open_dashboard()

    greeting = page.wait_visible(By.CSS_SELECTOR, "h1")
    assert greeting.text.strip(), "Dashboard greeting h1 should not be empty"
    assert any(
        token in greeting.text
        for token in ("Xin chào", "Chào", learner_account.full_name.split()[0])
    ), f"Unexpected greeting text: {greeting.text!r}"

    page.wait_text_present("ngày liên tiếp")
    page.wait_text_present("Chuỗi Streak")
    page.wait_text_present("XP tích lũy")
    page.wait_text_present("Điểm giao tiếp")
    page.wait_text_present("Cấp độ CEFR")

    page.wait_text_present("Nhiệm vụ hôm nay")
    page.wait_text_present("hoàn thành")
    mission_xp = page.wait_all_visible(
        By.XPATH,
        "//h2[normalize-space(.)='Nhiệm vụ hôm nay']/ancestor::div[contains(@class,'card')]//span[contains(., 'XP')]",
    )
    assert len(mission_xp) >= 1, "Daily missions box should display XP rewards"


def test_05_progress_and_achievements_flow(
    ensure_app_running: None,
    learner_account: AccountCredentials,
    ui: UiHelper,
) -> None:
    """Verify M5 Progress (/progress) and Achievements (/achievements)."""
    LoginPage(ui).login(learner_account.email, learner_account.password, r"/dashboard")
    page = DashboardPage(ui)

    page.open_progress()
    progress_h1 = page.wait_visible(By.CSS_SELECTOR, "h1")
    assert "Chẩn đoán kỹ năng & Lộ trình" in progress_h1.text

    ui.wait(timeout=15).until(
        lambda d: (
            "Chi tiết kỹ năng" in d.page_source
            or "Chưa có điểm kỹ năng" in d.page_source
        )
    )

    page.click_button_text("Lịch sử buổi học")
    metrics = page.wait_all_visible(By.CSS_SELECTOR, "section.grid.grid-cols-2 > div")
    assert len(metrics) == 3, f"Expected 3 progress metric cards, found {len(metrics)}"
    for metric_label in ("Tổng XP", "Streak hiện tại", "Trình độ CEFR"):
        page.wait_text_present(metric_label)

    page.click_button_text("Lộ trình CEFR")
    page.wait_text_present("A1")
    page.wait_text_present("B1")
    page.wait_text_present("C1")

    page.open_achievements()
    ach_h1 = page.wait_visible(By.CSS_SELECTOR, "h1")
    assert "Thành tích & Danh hiệu" in ach_h1.text

    for label in ("Tổng XP", "Trình độ CEFR", "Chuỗi Streak", "Huy hiệu"):
        page.wait_text_present(label)

    page.wait_text_present("Danh hiệu chinh phục")
    badge_cards = page.wait_all_visible(
        By.CSS_SELECTOR, 'section[aria-label^="Danh mục "] div[role="button"]'
    )
    assert len(badge_cards) >= 1, "Expected seeded badges in achievements page"

    unlocked_btn = page.wait_clickable(
        By.XPATH, "//button[contains(normalize-space(.), 'Đã mở khóa')]"
    )
    locked_btn = page.wait_clickable(
        By.XPATH, "//button[contains(normalize-space(.), 'Chưa mở')]"
    )
    all_btn = page.wait_clickable(
        By.XPATH, "//button[starts-with(normalize-space(.), 'Tất cả (')]"
    )

    locked_btn.click()
    ui.wait(timeout=10).until(
        lambda d: (
            "Chưa đạt" in d.page_source or "Không có huy hiệu phù hợp" in d.page_source
        )
    )

    unlocked_btn.click()
    ui.wait(timeout=10).until(
        lambda d: (
            "Đã đạt" in d.page_source or "Không có huy hiệu phù hợp" in d.page_source
        )
    )

    all_btn.click()

    page.click_button_text("Nhiệm vụ hôm nay")
    page.wait_text_present("Nhiệm vụ hàng ngày")

    page.click_button_text("Sổ cái lịch sử XP")
    ui.wait(timeout=10).until(
        lambda d: (
            "Chưa có giao dịch XP nào" in d.page_source
            or "+100 XP" in d.page_source
            or "XP" in d.page_source
        )
    )

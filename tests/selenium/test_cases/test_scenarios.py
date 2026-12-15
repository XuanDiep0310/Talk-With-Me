"""Selenium UI tests for M4 Scenarios & Roleplay (/scenarios -> /scenario-detail -> /scenario-roleplay -> /scenario-result).

Extracted from tests/selenium/test_02_coach_scenarios_gamification_admin.py (SCRUM-64) using POM.
"""

from __future__ import annotations

import pytest
from selenium.webdriver.common.by import By

from tests.selenium.conftest import AccountCredentials, UiHelper
from tests.selenium.pages.login_page import LoginPage
from tests.selenium.pages.scenarios_page import ScenariosPage

pytestmark = pytest.mark.selenium


def test_04_scenarios_filter_detail_and_roleplay_flow(
    ensure_app_running: None,
    learner_account: AccountCredentials,
    ui: UiHelper,
) -> None:
    """Verify M4 Scenario flow: /scenarios filter -> /scenario-detail/:id -> /scenario-roleplay/:id."""
    LoginPage(ui).login(learner_account.email, learner_account.password, r"/dashboard")
    page = ScenariosPage(ui)

    page.open_library()
    h1 = page.wait_visible(By.CSS_SELECTOR, "h1")
    assert "Thư viện tình huống" in h1.text

    page.filter_category("Đời sống hằng ngày")
    scenario_id = page.search_and_open_scenario("siêu thị", "Mua sắm tại siêu thị")
    page.wait_text_present("Mua sắm tại siêu thị")
    page.wait_text_present("Bạn cần nhớ các cụm sau:")

    page.open(f"/scenario-detail/{scenario_id}")
    page.wait_url_contains(f"/scenario-detail/{scenario_id}")
    page.wait_text_present("Mua sắm tại siêu thị")

    page.complete_chunk_drills_to_roleplay()

    page.wait_text_present("Bối cảnh tình huống:")
    page.wait_visible(*ScenariosPage.ROLEPLAY_MIC_BTN)
    page.wait_text_present("Mẫu câu gợi ý")

    roleplay_mic = page.wait_clickable(*ScenariosPage.ROLEPLAY_MIC_BTN)
    roleplay_mic.click()
    page.wait_text_present("Đang lắng nghe", timeout=10)
    roleplay_mic.click()

    page.click_button_text("Hoàn thành")
    page.wait_text_present("Kết thúc phiên Roleplay?")
    page.click_button_text("Xác nhận hoàn thành")

    page.wait_url_contains("/scenario-result/", timeout=20)
    page.wait_text_present("Đánh giá từng tiêu chí nhiệm vụ", timeout=20)
    page.wait_text_present("Điểm giao tiếp")

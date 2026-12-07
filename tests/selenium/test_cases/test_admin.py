"""Selenium UI tests for M6 Admin Portal (/admin CRUD Scenarios + RBAC Guard).

Extracted from tests/selenium/test_02_coach_scenarios_gamification_admin.py (SCRUM-64) using POM.
"""

from __future__ import annotations

import uuid

import pytest
import requests
from selenium.webdriver.common.by import By

from tests.selenium.conftest import AccountCredentials, UiHelper
from tests.selenium.pages.admin_page import AdminPage
from tests.selenium.pages.login_page import LoginPage

pytestmark = pytest.mark.selenium


def test_06_admin_crud_scenarios_and_rbac_guard(
    ensure_app_running: None,
    admin_account: AccountCredentials,
    learner_account: AccountCredentials,
    api_url: str,
    ui: UiHelper,
) -> None:
    """Verify M6 Admin CRUD Scenarios (Create/Update/Delete) and non-admin RBAC blocking."""
    suffix = uuid.uuid4().hex[:8]
    slug = f"selenium-e2e-{suffix}"
    title_vi = f"Kịch bản Selenium {suffix}"
    updated_title_vi = f"Kịch bản Selenium {suffix} Updated"

    login_page = LoginPage(ui)
    page = AdminPage(ui)

    # 1. Login as Admin & access /admin
    login_page.login(admin_account.email, admin_account.password, r"/(admin|dashboard)")
    page.open_overview()
    admin_h1 = page.wait_visible(By.CSS_SELECTOR, "h1")
    assert "Tổng quan quản trị" in admin_h1.text
    page.wait_text_present("Bài học tình huống")

    # 2. Create Draft Scenario
    page.create_draft_scenario(
        slug=slug,
        title_vi=title_vi,
        title_en=f"Selenium Scenario {suffix}",
    )

    # 3. Update Scenario
    page.fill(*AdminPage.TITLE_VI_INPUT, updated_title_vi)
    page.click_button_text("Lưu bản nháp")
    page.wait_text_present("Đã lưu bản nháp.")

    page.refresh()
    persisted_title = page.wait_visible(*AdminPage.TITLE_VI_INPUT).get_attribute("value")
    assert persisted_title == updated_title_vi

    # 4. Delete Scenario
    confirm_msg = page.delete_scenario_by_slug(slug, updated_title_vi)
    assert confirm_msg is not None, (
        "Expected confirmation dialog before deleting scenario"
    )

    # 5. Logout Admin & Login as regular Learner
    ui.logout_from_admin_ui()
    login_page.login(learner_account.email, learner_account.password, r"/dashboard")

    assert len(page.driver.find_elements(By.CSS_SELECTOR, 'a[href="/admin"]')) == 0

    # 6. Attempt to access /admin routes as regular Learner -> blocked by adminGuard
    for restricted_route in ("/admin", "/admin/scenarios", "/admin/scenarios/new"):
        page.open(restricted_route)
        page.wait_url_contains("/dashboard", timeout=15)
        assert "/admin" not in page.current_url, (
            f"Regular learner should not access {restricted_route}"
        )

    # 7. Verify backend API also rejects unauthorized Admin operations (HTTP 403)
    assert learner_account.access_token
    headers = {"Authorization": f"Bearer {learner_account.access_token}"}
    list_resp = requests.get(f"{api_url}/admin/scenarios", headers=headers, timeout=10)
    assert list_resp.status_code == 403

    create_resp = requests.post(
        f"{api_url}/admin/scenarios",
        headers=headers,
        json={"slug": f"unauth-{suffix}", "category": "DAILY_LIFE", "level": "A1"},
        timeout=10,
    )
    assert create_resp.status_code == 403

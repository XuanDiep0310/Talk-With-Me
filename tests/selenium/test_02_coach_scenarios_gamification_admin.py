"""Selenium WebDriver UI tests for Talk-With-Me M3-M6 (SCRUM-64).

Covers:
- Chrome fake microphone & auto-permission configuration
- Dashboard (Greeting, Streak, Daily Missions)
- M3: AI Coach (/ai-coach -> /ai-coach-session -> /ai-coach-report)
- M4: Scenarios (/scenarios filter -> /scenario-detail/:id -> /scenario-roleplay/:id)
- M5: Progress (/progress) & Achievements (/achievements)
- M6: Admin Portal (/admin CRUD Scenarios + Learner RBAC guard)
"""

from __future__ import annotations

import re
import threading
import uuid
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

import pytest
import requests
from conftest import AccountCredentials, UiHelper, _check_http_reachable
from selenium.webdriver.chrome.options import Options as ChromeOptions
from selenium.webdriver.common.by import By


def _xp_xpath_literal(value: str) -> str:
    return UiHelper._xpath_literal(value)


class _QuietHtmlHandler(SimpleHTTPRequestHandler):
    def do_GET(self) -> None:
        body = b"<!doctype html><html><body><p>Selenium mic check</p></body></html>"
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, format: str, *args: object) -> None:
        return


@pytest.mark.selenium
def test_01_chrome_fake_mic_device_and_permission(
    chrome_options: ChromeOptions,
    base_url: str,
    ui: UiHelper,
) -> None:
    """Verify Chrome launches with fake mic flags and grants microphone access without prompt."""
    assert "--use-fake-device-for-media-stream" in chrome_options.arguments
    assert "--use-fake-ui-for-media-stream" in chrome_options.arguments

    fe_ok, _ = _check_http_reachable(base_url)
    server: ThreadingHTTPServer | None = None
    thread: threading.Thread | None = None
    if fe_ok:
        ui.open("/")
    else:
        # Use localhost (secure context) so getUserMedia works even when app stack is offline
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(_QuietHtmlHandler))
        port = server.server_address[1]
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        ui.driver.get(f"http://localhost:{port}/")

    try:
        ui.wait_visible(By.TAG_NAME, "body")
        mic_check = ui.driver.execute_async_script(
            """
            const callback = arguments[arguments.length - 1];
            (async () => {
              try {
                const perm = await navigator.permissions.query({ name: 'microphone' });
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                const tracks = stream.getAudioTracks();
                const label = tracks.length > 0 ? tracks[0].label : '';
                tracks.forEach((t) => t.stop());
                callback({ ok: true, state: perm.state, trackCount: tracks.length, label });
              } catch (err) {
                callback({ ok: false, error: String(err) });
              }
            })();
            """
        )
    finally:
        if server is not None:
            server.shutdown()
            server.server_close()
        if thread is not None:
            thread.join(timeout=2)

    assert mic_check["ok"] is True, f"Fake microphone failed: {mic_check}"
    assert mic_check["state"] == "granted"
    assert mic_check["trackCount"] >= 1


@pytest.mark.selenium
def test_02_dashboard_greeting_streak_and_daily_missions(
    ensure_app_running: None,
    learner_account: AccountCredentials,
    ui: UiHelper,
) -> None:
    """Verify /dashboard renders Greeting, Streak, stats cards, and Daily Missions."""
    ui.login(learner_account.email, learner_account.password, r"/dashboard")
    ui.open("/dashboard")
    ui.wait_url_contains("/dashboard")

    # 1. Greeting
    greeting = ui.wait_visible(By.CSS_SELECTOR, "h1")
    assert greeting.text.strip(), "Dashboard greeting h1 should not be empty"
    assert any(
        token in greeting.text
        for token in ("Xin chào", "Chào", learner_account.full_name.split()[0])
    ), f"Unexpected greeting text: {greeting.text!r}"

    # 2. Streak (top header pill + stats grid card)
    ui.wait_text_present("ngày liên tiếp")
    ui.wait_text_present("Chuỗi Streak")
    ui.wait_text_present("XP tích lũy")
    ui.wait_text_present("Điểm giao tiếp")
    ui.wait_text_present("Cấp độ CEFR")

    # 3. Daily Missions
    ui.wait_text_present("Nhiệm vụ hôm nay")
    ui.wait_text_present("hoàn thành")
    mission_xp = ui.wait_all_visible(
        By.XPATH,
        "//h2[normalize-space(.)='Nhiệm vụ hôm nay']/ancestor::div[contains(@class,'card')]//span[contains(., 'XP')]",
    )
    assert len(mission_xp) >= 1, "Daily missions box should display XP rewards"


@pytest.mark.selenium
def test_03_ai_coach_session_to_report_flow(
    ensure_app_running: None,
    learner_account: AccountCredentials,
    ui: UiHelper,
) -> None:
    """Verify M3 AI Coach flow: /ai-coach -> /ai-coach-session -> /ai-coach-report."""
    ui.login(learner_account.email, learner_account.password, r"/dashboard")

    # 1. Navigate to /ai-coach
    ui.open("/ai-coach")
    ui.wait_url_contains("/ai-coach")
    heading = ui.wait_visible(By.CSS_SELECTOR, "h1")
    assert "AI Coach 1-1" in heading.text

    # Verify search input and at least one topic button exist
    ui.wait_visible(By.CSS_SELECTOR, 'input[aria-label="Tìm chủ đề luyện nói"]')
    topic_buttons = ui.wait_all_visible(By.CSS_SELECTOR, "button[aria-pressed]")
    assert len(topic_buttons) >= 1, "Expected at least one AI Coach topic card"

    # Select a topic card (scroll & click) and verify active selection panel
    first_topic = ui.wait_visible(
        By.XPATH,
        "//section[.//h2[contains(., 'Gợi ý cho bạn') or contains(., 'Giao tiếp')]]//button[@aria-pressed][1]",
    )
    ui.driver.execute_script(
        "arguments[0].scrollIntoView({block: 'center'});", first_topic
    )
    first_topic.click()

    ui.wait_visible(By.CSS_SELECTOR, 'section[aria-label="Chủ đề đã chọn"]')
    start_btn = ui.wait_clickable(
        By.XPATH,
        "//section[@aria-label='Chủ đề đã chọn']//button[contains(normalize-space(.), 'Bắt đầu nói')]",
    )
    start_btn.click()

    # 2. /ai-coach-session
    ui.wait_url_contains("/ai-coach-session", timeout=20)
    ui.wait_visible(By.CSS_SELECTOR, 'section[aria-label="Hội thoại Live Script"]')

    # Ensure fake mic did not trigger mic_error alert
    assert not ui.is_visible(
        By.XPATH,
        "//*[contains(normalize-space(.), 'Không thể truy cập Micro')]",
        timeout=2,
    ), "Fake mic should prevent browser microphone permission error"

    # Wait for initial AI Coach greeting or ready state in Live Script
    ui.wait_visible(By.CSS_SELECTOR, "article.speaker-ai", timeout=20)

    # Test interactive controls: hints toggle, pause/resume, mute/unmute
    hints_btn = ui.wait_clickable(
        By.XPATH,
        "//button[contains(normalize-space(.), 'Gợi ý câu')]",
    )
    hints_btn.click()
    ui.wait_visible(By.CSS_SELECTOR, 'aside[aria-label="Khung gợi ý câu trả lời"]')

    pause_btn = ui.wait_clickable(By.CSS_SELECTOR, '[data-testid="coach-pause-btn"]')
    pause_btn.click()
    ui.wait_text_present("Phiên đang tạm dừng")
    pause_btn.click()

    mic_btn = ui.wait_clickable(By.CSS_SELECTOR, '[data-testid="coach-mic-mute-btn"]')
    mic_btn.click()
    ui.wait_text_present("Micro đang tắt tiếng")
    mic_btn.click()

    # 3. End Session -> Redirect to Feedback / Report
    ui.click_button_text("Kết thúc")
    ui.wait_text_present("Kết thúc phiên luyện nói?")
    ui.click_button_text("Xác nhận kết thúc")

    ui.wait_url_matches(
        r"/ai-coach/sessions/[^/]+/feedback|/ai-coach-report", timeout=20
    )
    match = re.search(r"/ai-coach/sessions/([^/]+)/feedback", ui.driver.current_url)
    session_id = match.group(1) if match else None

    # Wait for report heading & evaluation terminal state
    report_h1 = ui.wait_visible(By.CSS_SELECTOR, "h1")
    assert "Báo cáo sau phiên luyện nói" in report_h1.text

    ui.wait(timeout=25).until(
        lambda d: any(
            txt in d.page_source
            for txt in (
                "Điểm giao tiếp tổng thể",
                "Chưa thể chấm điểm phiên hội thoại này",
                "Chưa thể hoàn tất đánh giá",
            )
        )
    )

    # 4. Also verify direct navigation to /ai-coach-report (and /ai-coach-report/:id)
    target_report_url = (
        f"/ai-coach-report/{session_id}" if session_id else "/ai-coach-report"
    )
    ui.open(target_report_url)
    ui.wait_url_contains("/ai-coach-report")
    report_h1_direct = ui.wait_visible(By.CSS_SELECTOR, "h1")
    assert "Báo cáo sau phiên luyện nói" in report_h1_direct.text


@pytest.mark.selenium
def test_04_scenarios_filter_detail_and_roleplay_flow(
    ensure_app_running: None,
    learner_account: AccountCredentials,
    ui: UiHelper,
) -> None:
    """Verify M4 Scenario flow: /scenarios filter -> /scenario-detail/:id -> /scenario-roleplay/:id."""
    ui.login(learner_account.email, learner_account.password, r"/dashboard")

    # 1. Navigate to /scenarios
    ui.open("/scenarios")
    ui.wait_url_contains("/scenarios")
    h1 = ui.wait_visible(By.CSS_SELECTOR, "h1")
    assert "Thư viện tình huống" in h1.text

    # Verify category tabs exist and filter by "Đời sống hằng ngày"
    daily_life_xpath = "//button[contains(normalize-space(.), 'Đời sống hằng ngày')]"
    ui.click(By.XPATH, daily_life_xpath)
    ui.wait().until(
        lambda d: (
            d.find_element(By.XPATH, daily_life_xpath).get_attribute("aria-pressed")
            == "true"
        )
    )

    # Search for "siêu thị" and open "Mua sắm tại siêu thị"
    ui.fill(By.CSS_SELECTOR, 'input[aria-label="Search scenarios"]', "siêu thị")
    card = ui.wait_clickable(
        By.XPATH,
        "//button[contains(normalize-space(.), 'Mua sắm tại siêu thị')]",
    )
    card.click()

    # 2. Verify Scenario Detail (/scenarios/:id and /scenario-detail/:id)
    ui.wait_url_matches(r"/(scenarios|scenario-detail)/[^/]+")
    scenario_id = ui.driver.current_url.rstrip("/").split("/")[-1]
    ui.wait_text_present("Mua sắm tại siêu thị")
    ui.wait_text_present("Bạn cần nhớ các cụm sau:")

    # Explicitly verify /scenario-detail/:id route works
    ui.open(f"/scenario-detail/{scenario_id}")
    ui.wait_url_contains(f"/scenario-detail/{scenario_id}")
    ui.wait_text_present("Mua sắm tại siêu thị")

    # Start chunk drill -> walk through phases to reach roleplay
    ui.click(
        By.XPATH,
        "//button[contains(normalize-space(.), 'Bắt đầu nạp cụm') or contains(normalize-space(.), 'Tiếp tục học') or contains(normalize-space(.), 'Tiếp tục vào Roleplay')]",
    )

    for _ in range(40):
        if ui.is_visible(
            By.XPATH,
            "//button[contains(normalize-space(.), 'Vào hội thoại thực hành')]",
            timeout=1,
        ):
            break

        # Voice drill phase has "Bỏ qua câu này"
        skip_btns = ui.driver.find_elements(
            By.XPATH, "//button[contains(normalize-space(.), 'Bỏ qua câu này')]"
        )
        if skip_btns and skip_btns[0].is_displayed():
            ui.driver.execute_script("arguments[0].click();", skip_btns[0])
            continue

        # MCQ phase: pick first available answer option, then click Tiếp tục
        option_btns = ui.driver.find_elements(
            By.XPATH,
            "//div[contains(@class, 'space-y-3')]/button[not(@disabled)]",
        )
        if option_btns and option_btns[0].is_displayed():
            ui.driver.execute_script("arguments[0].click();", option_btns[0])
            continue_btn = ui.wait_clickable(
                By.XPATH, "//button[normalize-space(.)='Tiếp tục']"
            )
            ui.driver.execute_script("arguments[0].click();", continue_btn)
            continue

    # Enter Roleplay
    ui.click_button_text("Vào hội thoại thực hành")
    ui.wait_url_contains("/scenario-roleplay/", timeout=20)

    # 3. Verify /scenario-roleplay/:id interface & interaction
    ui.wait_text_present("Bối cảnh tình huống:")
    ui.wait_visible(By.CSS_SELECTOR, '[data-testid="roleplay-mic-btn"]')
    ui.wait_text_present("Mẫu câu gợi ý")

    # Wait for initial AI roleplay greeting or ready state
    roleplay_mic = ui.wait_clickable(
        By.CSS_SELECTOR, '[data-testid="roleplay-mic-btn"]'
    )
    roleplay_mic.click()
    ui.wait_text_present("Đang lắng nghe", timeout=10)
    roleplay_mic.click()

    # Complete Roleplay -> Result report
    ui.click_button_text("Hoàn thành")
    ui.wait_text_present("Kết thúc phiên Roleplay?")
    ui.click_button_text("Xác nhận hoàn thành")

    ui.wait_url_contains("/scenario-result/", timeout=20)
    ui.wait_text_present("Đánh giá từng tiêu chí nhiệm vụ", timeout=20)
    ui.wait_text_present("Điểm giao tiếp")


@pytest.mark.selenium
def test_05_progress_and_achievements_flow(
    ensure_app_running: None,
    learner_account: AccountCredentials,
    ui: UiHelper,
) -> None:
    """Verify M5 Progress (/progress) and Achievements (/achievements)."""
    ui.login(learner_account.email, learner_account.password, r"/dashboard")

    # 1. /progress
    ui.open("/progress")
    ui.wait_url_contains("/progress")
    progress_h1 = ui.wait_visible(By.CSS_SELECTOR, "h1")
    assert "Chẩn đoán kỹ năng & Lộ trình" in progress_h1.text

    # Verify Skills tab renders either diagnostic scores or empty state cleanly
    ui.wait(timeout=15).until(
        lambda d: (
            "Chi tiết kỹ năng" in d.page_source
            or "Chưa có điểm kỹ năng" in d.page_source
        )
    )

    # Switch to Session History tab & verify metric cards (Tổng XP, Streak hiện tại, Trình độ CEFR)
    ui.click_button_text("Lịch sử buổi học")
    metrics = ui.wait_all_visible(By.CSS_SELECTOR, "section.grid.grid-cols-2 > div")
    assert len(metrics) == 3, f"Expected 3 progress metric cards, found {len(metrics)}"
    for metric_label in ("Tổng XP", "Streak hiện tại", "Trình độ CEFR"):
        ui.wait_text_present(metric_label)

    # Switch to CEFR Roadmap tab & verify CEFR levels
    ui.click_button_text("Lộ trình CEFR")
    ui.wait_text_present("A1")
    ui.wait_text_present("B1")
    ui.wait_text_present("C1")

    # 2. /achievements
    ui.open("/achievements")
    ui.wait_url_contains("/achievements")
    ach_h1 = ui.wait_visible(By.CSS_SELECTOR, "h1")
    assert "Thành tích & Danh hiệu" in ach_h1.text

    # Verify 4 overview stat cards
    for label in ("Tổng XP", "Trình độ CEFR", "Chuỗi Streak", "Huy hiệu"):
        ui.wait_text_present(label)

    # Verify Badges list + earned/locked filters & states
    ui.wait_text_present("Danh hiệu chinh phục")
    badge_cards = ui.wait_all_visible(
        By.CSS_SELECTOR, 'section[aria-label^="Danh mục "] div[role="button"]'
    )
    assert len(badge_cards) >= 1, "Expected seeded badges in achievements page"

    # Verify filter buttons show counts and work for unlocked & locked badges
    unlocked_btn = ui.wait_clickable(
        By.XPATH, "//button[contains(normalize-space(.), 'Đã mở khóa')]"
    )
    locked_btn = ui.wait_clickable(
        By.XPATH, "//button[contains(normalize-space(.), 'Chưa mở')]"
    )
    all_btn = ui.wait_clickable(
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

    # Check Daily Missions and XP Ledger tabs
    ui.click_button_text("Nhiệm vụ hôm nay")
    ui.wait_text_present("Nhiệm vụ hàng ngày")

    ui.click_button_text("Sổ cái lịch sử XP")
    ui.wait(timeout=10).until(
        lambda d: (
            "Chưa có giao dịch XP nào" in d.page_source
            or "+100 XP" in d.page_source
            or "XP" in d.page_source
        )
    )


@pytest.mark.selenium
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

    # 1. Login as Admin & access /admin
    ui.login(admin_account.email, admin_account.password, r"/(admin|dashboard)")
    ui.open("/admin")
    ui.wait_url_contains("/admin")
    admin_h1 = ui.wait_visible(By.CSS_SELECTOR, "h1")
    assert "Tổng quan quản trị" in admin_h1.text
    ui.wait_text_present("Bài học tình huống")

    # 2. Navigate to /admin/scenarios -> Create new Scenario (DRAFT)
    ui.open("/admin/scenarios/new")
    ui.wait_url_contains("/admin/scenarios/new")

    ui.fill(By.CSS_SELECTOR, 'input[name="titleVi"]', title_vi)
    ui.fill(By.CSS_SELECTOR, 'input[name="titleEn"]', f"Selenium Scenario {suffix}")
    ui.fill(By.CSS_SELECTOR, 'input[name="userRole"]', "Khách hàng")
    ui.fill(By.CSS_SELECTOR, 'input[name="aiRole"]', "Nhân viên")
    ui.fill(
        By.CSS_SELECTOR,
        'textarea[name="context"]',
        "Bối cảnh kiểm thử CRUD bằng Selenium.",
    )

    # Open Advanced settings and ensure deterministic slug
    advanced_summary = ui.wait_clickable(
        By.XPATH,
        "//details[.//summary[normalize-space(.)='Thiết lập nâng cao']]/summary",
    )
    advanced_summary.click()
    ui.fill(By.CSS_SELECTOR, 'input[name="slug"]', slug)

    ui.click_button_text("Thêm mục tiêu")
    ui.fill(
        By.CSS_SELECTOR, 'input[aria-label="Mục tiêu 1"]', "Hoàn thành kiểm thử CRUD"
    )

    ui.click_button_text("Lưu bản nháp")
    ui.wait_url_matches(r"/admin/scenarios/[0-9a-f-]{36}$", timeout=15)
    ui.wait(timeout=10).until(
        lambda d: (
            "Đã lưu" in d.find_element(By.CSS_SELECTOR, ".editor-footer-meta").text
        )
    )

    # 3. Update Scenario
    ui.fill(By.CSS_SELECTOR, 'input[name="titleVi"]', updated_title_vi)
    ui.click_button_text("Lưu bản nháp")
    ui.wait_text_present("Đã lưu bản nháp.")

    # Reload to confirm update persisted in DB
    ui.driver.refresh()
    persisted_title = ui.wait_visible(
        By.CSS_SELECTOR, 'input[name="titleVi"]'
    ).get_attribute("value")
    assert persisted_title == updated_title_vi

    # 4. Delete Scenario from /admin/scenarios list
    ui.open("/admin/scenarios")
    ui.wait_url_contains("/admin/scenarios")
    ui.fill(By.CSS_SELECTOR, 'input[name="q"]', slug)

    row_xpath = f"//tr[.//a[contains(normalize-space(.), {_xp_xpath_literal(updated_title_vi)})]]"
    # Wait for the 300ms debounced search to settle down to the single matching row
    ui.wait(timeout=10).until(
        lambda d: (
            len(d.find_elements(By.XPATH, "//tbody/tr")) == 1
            and len(d.find_elements(By.XPATH, row_xpath)) == 1
        )
    )

    ui.click(By.XPATH, f"{row_xpath}//button[normalize-space(.)='Xóa']")
    confirm_msg = ui.accept_confirm_if_present(timeout=5)
    assert confirm_msg is not None, (
        "Expected confirmation dialog before deleting scenario"
    )
    ui.wait_text_present("Đã xóa bài học.")

    # Confirm deleted row no longer exists
    ui.wait(timeout=10).until(lambda d: len(d.find_elements(By.XPATH, row_xpath)) == 0)

    # 5. Logout Admin & Login as regular Learner
    ui.logout_from_admin_ui()
    ui.login(learner_account.email, learner_account.password, r"/dashboard")

    # Verify Admin navigation link is hidden from regular learner sidebar
    assert len(ui.driver.find_elements(By.CSS_SELECTOR, 'a[href="/admin"]')) == 0

    # 6. Attempt to access /admin routes as regular Learner -> blocked by adminGuard
    for restricted_route in ("/admin", "/admin/scenarios", "/admin/scenarios/new"):
        ui.open(restricted_route)
        ui.wait_url_contains("/dashboard", timeout=15)
        assert "/admin" not in ui.driver.current_url, (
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

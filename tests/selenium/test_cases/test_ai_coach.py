"""Selenium UI tests for M3 AI Coach & Fake Microphone (/ai-coach -> /ai-coach-session -> /ai-coach-report).

Extracted from tests/selenium/test_02_coach_scenarios_gamification_admin.py (SCRUM-64) using POM.
"""

from __future__ import annotations

import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

import pytest
from selenium.webdriver.chrome.options import Options as ChromeOptions
from selenium.webdriver.common.by import By

from tests.selenium.conftest import AccountCredentials, UiHelper, _check_http_reachable
from tests.selenium.pages.coach_page import CoachPage
from tests.selenium.pages.login_page import LoginPage

pytestmark = pytest.mark.selenium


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


def test_03_ai_coach_session_to_report_flow(
    ensure_app_running: None,
    learner_account: AccountCredentials,
    ui: UiHelper,
) -> None:
    """Verify M3 AI Coach flow: /ai-coach -> /ai-coach-session -> /ai-coach-report."""
    LoginPage(ui).login(learner_account.email, learner_account.password, r"/dashboard")
    page = CoachPage(ui)

    page.open_topics()
    heading = page.wait_visible(By.CSS_SELECTOR, "h1")
    assert "AI Coach 1-1" in heading.text

    page.wait_visible(*CoachPage.SEARCH_INPUT)
    topic_buttons = page.wait_all_visible(*CoachPage.TOPIC_BUTTONS)
    assert len(topic_buttons) >= 1, "Expected at least one AI Coach topic card"

    page.select_first_topic_and_start()

    assert not page.is_visible(
        By.XPATH,
        "//*[contains(normalize-space(.), 'Không thể truy cập Micro')]",
        timeout=2,
    ), "Fake mic should prevent browser microphone permission error"

    page.wait_visible(*CoachPage.AI_SPEAKER_ARTICLE, timeout=20)

    page.wait_clickable(*CoachPage.HINTS_BTN).click()
    page.wait_visible(*CoachPage.HINTS_ASIDE)

    pause_btn = page.wait_clickable(*CoachPage.PAUSE_BTN)
    pause_btn.click()
    page.wait_text_present("Phiên đang tạm dừng")
    pause_btn.click()

    mic_btn = page.wait_clickable(*CoachPage.MIC_MUTE_BTN)
    mic_btn.click()
    page.wait_text_present("Micro đang tắt tiếng")
    mic_btn.click()

    session_id = page.end_session_and_wait_report()

    report_h1 = page.wait_visible(By.CSS_SELECTOR, "h1")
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

    target_report_url = (
        f"/ai-coach-report/{session_id}" if session_id else "/ai-coach-report"
    )
    page.open(target_report_url)
    page.wait_url_contains("/ai-coach-report")
    report_h1_direct = page.wait_visible(By.CSS_SELECTOR, "h1")
    assert "Báo cáo sau phiên luyện nói" in report_h1_direct.text

"""Shared Selenium WebDriver configuration, Chrome fake-mic setup, and fixtures."""

from __future__ import annotations

import os
import re
import time
import uuid
from collections.abc import Generator
from dataclasses import dataclass
from pathlib import Path
from typing import Any
from urllib.parse import urljoin

import pytest
import requests
from selenium import webdriver
from selenium.common.exceptions import (
    ElementClickInterceptedException,
    NoAlertPresentException,
    StaleElementReferenceException,
    TimeoutException,
)
from selenium.webdriver.chrome.options import Options as ChromeOptions
from selenium.webdriver.common.by import By
from selenium.webdriver.remote.webdriver import WebDriver
from selenium.webdriver.remote.webelement import WebElement
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait


def _resolve_default_base_url() -> str:
    explicit = os.getenv("SELENIUM_BASE_URL") or os.getenv("PLAYWRIGHT_BASE_URL")
    if explicit:
        return explicit.rstrip("/")
    for candidate in ("http://localhost:4200", "http://localhost"):
        ok, _ = _check_http_reachable(candidate, timeout=1.5)
        if ok:
            return candidate
    return "http://localhost:4200"


DEFAULT_API_URL = (
    os.getenv("SELENIUM_API_URL")
    or os.getenv("PLAYWRIGHT_API_URL")
    or "http://localhost:8000/api/v1"
).rstrip("/")

DEFAULT_WAIT_SECONDS = int(os.getenv("SELENIUM_TIMEOUT", "15"))
DEFAULT_ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "admin@talkwithme.vn")
DEFAULT_ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "Admin123!")
DEFAULT_LEARNER_PASSWORD = os.getenv("USER_PASSWORD", "Learner123!")


def pytest_configure(config: pytest.Config) -> None:
    config.addinivalue_line(
        "markers",
        "selenium: Selenium WebDriver browser UI tests",
    )


def _is_truthy(value: str | None) -> bool:
    return (value or "").strip().lower() in {"1", "true", "yes", "on"}


@dataclass(frozen=True)
class AccountCredentials:
    email: str
    password: str
    user_id: str | None = None
    access_token: str | None = None
    full_name: str = ""


class UiHelper:
    """Explicit-wait UI interaction helpers for Angular standalone pages."""

    def __init__(
        self, driver: WebDriver, base_url: str, timeout: int = DEFAULT_WAIT_SECONDS
    ) -> None:
        self.driver = driver
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout

    def wait(self, timeout: int | None = None) -> WebDriverWait:
        return WebDriverWait(
            self.driver,
            timeout or self.timeout,
            ignored_exceptions=(StaleElementReferenceException,),
        )

    def open(self, path: str) -> None:
        target = (
            path
            if path.startswith(("http://", "https://"))
            else urljoin(f"{self.base_url}/", path.lstrip("/"))
        )
        self.driver.get(target)

    def wait_url_contains(self, fragment: str, timeout: int | None = None) -> None:
        self.wait(timeout).until(EC.url_contains(fragment))

    def wait_url_matches(self, pattern: str, timeout: int | None = None) -> None:
        regex = re.compile(pattern)
        self.wait(timeout).until(lambda d: bool(regex.search(d.current_url)))

    def wait_visible(
        self, by: str, locator: str, timeout: int | None = None
    ) -> WebElement:
        return self.wait(timeout).until(EC.visibility_of_element_located((by, locator)))

    def wait_all_visible(
        self, by: str, locator: str, timeout: int | None = None
    ) -> list[WebElement]:
        return self.wait(timeout).until(
            EC.visibility_of_all_elements_located((by, locator))
        )

    def wait_clickable(
        self, by: str, locator: str, timeout: int | None = None
    ) -> WebElement:
        return self.wait(timeout).until(EC.element_to_be_clickable((by, locator)))

    def wait_present(
        self, by: str, locator: str, timeout: int | None = None
    ) -> WebElement:
        return self.wait(timeout).until(EC.presence_of_element_located((by, locator)))

    def is_visible(self, by: str, locator: str, timeout: int = 3) -> bool:
        try:
            self.wait_visible(by, locator, timeout=timeout)
            return True
        except TimeoutException:
            return False

    def wait_text_present(self, text: str, timeout: int | None = None) -> WebElement:
        xpath = f"//*[contains(normalize-space(.), {self._xpath_literal(text)})]"
        return self.wait_visible(By.XPATH, xpath, timeout=timeout)

    def click(self, by: str, locator: str, timeout: int | None = None) -> WebElement:
        elem = self.wait_clickable(by, locator, timeout=timeout)
        self.driver.execute_script(
            "arguments[0].scrollIntoView({block: 'center'});", elem
        )
        try:
            elem.click()
        except (ElementClickInterceptedException, StaleElementReferenceException):
            elem = self.wait_clickable(by, locator, timeout=timeout)
            self.driver.execute_script("arguments[0].click();", elem)
        return elem

    def click_button_text(
        self, text: str, exact: bool = False, timeout: int | None = None
    ) -> WebElement:
        literal = self._xpath_literal(text)
        if exact:
            xpath = f"//button[normalize-space(.) = {literal}]"
        else:
            xpath = f"//button[contains(normalize-space(.), {literal})]"
        return self.click(By.XPATH, xpath, timeout=timeout)

    def fill(
        self,
        by: str,
        locator: str,
        value: str,
        clear: bool = True,
        timeout: int | None = None,
    ) -> WebElement:
        elem = self.wait_visible(by, locator, timeout=timeout)
        self.driver.execute_script(
            "arguments[0].scrollIntoView({block: 'center'});", elem
        )
        if clear:
            elem.clear()
        elem.send_keys(value)
        return elem

    def login(
        self,
        email: str,
        password: str,
        expected_url_regex: str = r"/(dashboard|onboarding|admin)",
    ) -> None:
        self.open("/login")
        self.wait_visible(By.CSS_SELECTOR, "#login-email")
        self.fill(By.CSS_SELECTOR, "#login-email", email)
        self.fill(By.CSS_SELECTOR, "#login-password", password)
        self.click_button_text("Đăng nhập", exact=True)
        self.wait_url_matches(expected_url_regex, timeout=20)

    def logout_from_learner_ui(self) -> None:
        self.open("/settings")
        self.click_button_text("Đăng xuất tài khoản")
        self.wait_url_contains("/login", timeout=15)

    def logout_from_admin_ui(self) -> None:
        self.click_button_text("Đăng xuất", exact=True)
        self.wait_url_contains("/login", timeout=15)

    def accept_confirm_if_present(self, timeout: int = 5) -> str | None:
        try:
            alert = self.wait(timeout).until(EC.alert_is_present())
            text = alert.text
            alert.accept()
            return text
        except (TimeoutException, NoAlertPresentException):
            return None

    @staticmethod
    def _xpath_literal(value: str) -> str:
        if "'" not in value:
            return f"'{value}'"
        if '"' not in value:
            return f'"{value}"'
        parts = value.split("'")
        return "concat(" + ', "\'", '.join(f"'{part}'" for part in parts) + ")"


def build_chrome_options(*, headless: bool | None = None) -> ChromeOptions:
    """Create ChromeOptions matching playwright.config.ts fake microphone configuration."""
    options = ChromeOptions()
    # Required by SCRUM-64: simulate audio device & auto-grant microphone permissions
    options.add_argument("--use-fake-device-for-media-stream")
    options.add_argument("--use-fake-ui-for-media-stream")
    options.add_argument("--window-size=1440,900")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-notifications")

    use_headless = (
        _is_truthy(os.getenv("SELENIUM_HEADLESS")) if headless is None else headless
    )
    if use_headless:
        options.add_argument("--headless=new")

    options.add_experimental_option(
        "prefs",
        {
            "profile.default_content_setting_values.media_stream_mic": 1,
            "profile.default_content_setting_values.notifications": 2,
        },
    )
    return options


def create_chrome_driver(*, headless: bool | None = None) -> WebDriver:
    """Instantiate a Chrome WebDriver with Explicit Wait semantics (implicit wait = 0)."""
    options = build_chrome_options(headless=headless)
    driver = webdriver.Chrome(options=options)
    driver.implicitly_wait(0)
    driver.set_page_load_timeout(30)
    return driver


@pytest.fixture(scope="session")
def base_url() -> str:
    return _resolve_default_base_url()


@pytest.fixture(scope="session")
def api_url() -> str:
    return DEFAULT_API_URL


@pytest.fixture(scope="session")
def wait_timeout() -> int:
    return DEFAULT_WAIT_SECONDS


@pytest.fixture(scope="session")
def chrome_options() -> ChromeOptions:
    return build_chrome_options()


SCREENSHOT_DIR = Path(
    os.getenv("SELENIUM_SCREENSHOT_DIR")
    or Path(__file__).resolve().parents[2] / "testing" / "test-reports" / "ui" / "screenshots" / "selenium"
)


@pytest.hookimpl(hookwrapper=True)
def pytest_runtest_makereport(item: pytest.Item, call: pytest.CallInfo[None]):  # type: ignore[no-untyped-def]
    outcome = yield
    report = outcome.get_result()
    setattr(item, f"rep_{report.when}", report)


def _save_evidence_screenshot(web_driver: WebDriver, request: pytest.FixtureRequest) -> None:
    """Save the final browser state of every test as PASSED_/FAILED_ evidence."""
    if not _is_truthy(os.getenv("SELENIUM_SCREENSHOTS", "true")):
        return
    call_report = getattr(request.node, "rep_call", None)
    status = "NORUN" if call_report is None else ("PASSED" if call_report.passed else "FAILED")
    safe_name = re.sub(r"[^A-Za-z0-9_.-]+", "_", request.node.name)
    try:
        SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)
        web_driver.save_screenshot(str(SCREENSHOT_DIR / f"{status}_{safe_name}.png"))
    except Exception:  # noqa: BLE001 - evidence capture must never fail a test
        pass


@pytest.fixture
def driver(request: pytest.FixtureRequest) -> Generator[WebDriver, None, None]:
    """Per-test isolated Chrome WebDriver instance."""
    web_driver = create_chrome_driver()
    try:
        yield web_driver
    finally:
        _save_evidence_screenshot(web_driver, request)
        web_driver.quit()


@pytest.fixture
def denied_mic_driver(request: pytest.FixtureRequest) -> Generator[WebDriver, None, None]:
    """Chrome WebDriver configured to DENY microphone access (used by Onboarding negative test)."""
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
            "profile.default_content_setting_values.media_stream_mic": 2,
            "profile.default_content_setting_values.notifications": 2,
        },
    )
    web_driver = webdriver.Chrome(options=options)
    web_driver.implicitly_wait(0)
    web_driver.set_page_load_timeout(30)
    try:
        yield web_driver
    finally:
        _save_evidence_screenshot(web_driver, request)
        web_driver.quit()


@pytest.fixture
def wait(driver: WebDriver, wait_timeout: int) -> WebDriverWait:
    return WebDriverWait(
        driver,
        wait_timeout,
        ignored_exceptions=(StaleElementReferenceException,),
    )


@pytest.fixture
def ui(driver: WebDriver, base_url: str, wait_timeout: int) -> UiHelper:
    return UiHelper(driver, base_url, timeout=wait_timeout)


def _check_http_reachable(url: str, timeout: float = 3.0) -> tuple[bool, str]:
    try:
        resp = requests.get(url, timeout=timeout)
        return resp.status_code < 500, f"HTTP {resp.status_code}"
    except requests.RequestException as exc:
        return False, str(exc)


@pytest.fixture(scope="session")
def ensure_app_running(base_url: str, api_url: str) -> None:
    """Fail fast with a clear BLOCKED diagnostic when Frontend or Backend is offline."""
    fe_ok, fe_detail = _check_http_reachable(base_url)
    if not fe_ok:
        pytest.skip(f"BLOCKED: Frontend is not reachable at {base_url} ({fe_detail})")
    be_ok, be_detail = _check_http_reachable(f"{api_url}/health")
    if not be_ok:
        pytest.skip(
            f"BLOCKED: Backend API is not reachable at {api_url}/health ({be_detail})"
        )


def register_and_onboard_learner(
    api_url: str,
    *,
    prefix: str = "selenium_learner",
    password: str = DEFAULT_LEARNER_PASSWORD,
    level: str = "B1",
) -> AccountCredentials:
    """Create a fresh, isolated learner account and complete onboarding via REST API."""
    unique_id = uuid.uuid4().hex[:10]
    email = f"{prefix}_{unique_id}@example.com"
    full_name = f"Selenium Learner {unique_id[:6]}"

    reg_resp = requests.post(
        f"{api_url}/auth/register",
        json={
            "email": email,
            "fullName": full_name,
            "password": password,
            "termsAccepted": True,
        },
        timeout=10,
    )
    reg_resp.raise_for_status()
    tokens: dict[str, Any] = reg_resp.json()
    access_token = tokens["accessToken"]
    headers = {"Authorization": f"Bearer {access_token}"}

    # Wait briefly if backend BaseHTTPMiddleware yields response before get_db commit finishes
    user_id = ""
    for attempt in range(5):
        me_resp = requests.get(f"{api_url}/me", headers=headers, timeout=10)
        if me_resp.status_code == 200:
            user_id = me_resp.json()["id"]
            break
        if me_resp.status_code == 401 and attempt < 4:
            time.sleep(0.15)
            continue
        me_resp.raise_for_status()

    options_resp = requests.get(f"{api_url}/onboarding/options", timeout=10)
    options_resp.raise_for_status()
    options = options_resp.json()

    for attempt in range(5):
        level_resp = requests.put(
            f"{api_url}/me/level",
            headers=headers,
            json={"level": level, "source": "SELF"},
            timeout=10,
        )
        level_resp.raise_for_status()

        pref_resp = requests.put(
            f"{api_url}/me/preferences",
            headers=headers,
            json={
                "interests": [options["interests"][0]["key"]],
                "goals": [options["goals"][0]["key"]],
                "weakPoints": [options["weakPoints"][0]["key"]],
            },
            timeout=10,
        )
        pref_resp.raise_for_status()

        time.sleep(0.1)
        complete_resp = requests.post(
            f"{api_url}/me/onboarding/complete",
            headers=headers,
            timeout=10,
        )
        if complete_resp.status_code == 200:
            break
        if complete_resp.status_code == 422 and attempt < 4:
            time.sleep(0.15)
            continue
        complete_resp.raise_for_status()

    return AccountCredentials(
        email=email,
        password=password,
        user_id=user_id,
        access_token=access_token,
        full_name=full_name,
    )


@pytest.fixture
def learner_account(ensure_app_running: None, api_url: str) -> AccountCredentials:
    """Provide an independent onboarded learner account per test."""
    return register_and_onboard_learner(api_url)


@pytest.fixture(scope="session")
def admin_account(ensure_app_running: None, api_url: str) -> AccountCredentials:
    """Verify and provide an Admin account for M6 governance tests."""
    email = DEFAULT_ADMIN_EMAIL
    password = DEFAULT_ADMIN_PASSWORD
    try:
        login_resp = requests.post(
            f"{api_url}/auth/login",
            json={"email": email, "password": password, "rememberMe": False},
            timeout=10,
        )
    except requests.RequestException as exc:
        pytest.skip(f"BLOCKED: Cannot authenticate admin account at {api_url}: {exc}")

    if login_resp.status_code != 200:
        pytest.skip(
            f"BLOCKED: Admin credentials ({email}) failed login with HTTP {login_resp.status_code}. "
            "Seed/grant admin role or set ADMIN_EMAIL & ADMIN_PASSWORD."
        )

    access_token = login_resp.json()["accessToken"]
    headers = {"Authorization": f"Bearer {access_token}"}
    me_resp = requests.get(f"{api_url}/me", headers=headers, timeout=10)
    me_resp.raise_for_status()
    me_data = me_resp.json()
    if me_data.get("role") != "ADMIN":
        pytest.skip(
            f"BLOCKED: Account {email} does not have ADMIN role (current role: {me_data.get('role')})."
        )

    if not me_data.get("onboardingCompleted"):
        options_resp = requests.get(f"{api_url}/onboarding/options", headers=headers, timeout=10)
        options_resp.raise_for_status()
        options = options_resp.json()
        requests.put(
            f"{api_url}/me/level",
            headers=headers,
            json={"level": "B1", "source": "SELF"},
            timeout=10,
        ).raise_for_status()
        requests.put(
            f"{api_url}/me/preferences",
            headers=headers,
            json={
                "interests": [options["interests"][0]["key"]],
                "goals": [options["goals"][0]["key"]],
                "weakPoints": [options["weakPoints"][0]["key"]],
            },
            timeout=10,
        ).raise_for_status()
        requests.post(
            f"{api_url}/me/onboarding/complete",
            headers=headers,
            timeout=10,
        ).raise_for_status()

    return AccountCredentials(
        email=email,
        password=password,
        user_id=me_data.get("id"),
        access_token=access_token,
        full_name=me_data.get("fullName", "Admin"),
    )

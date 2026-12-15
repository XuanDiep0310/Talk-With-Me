"""Base Page Object wrapping shared UiHelper explicit-wait primitives."""

from __future__ import annotations

from selenium.webdriver.remote.webdriver import WebDriver
from selenium.webdriver.remote.webelement import WebElement

from tests.selenium.conftest import UiHelper


class BasePage:
    """Common base class for Talk-With-Me Page Objects."""

    def __init__(self, ui: UiHelper) -> None:
        self.ui = ui

    @property
    def driver(self) -> WebDriver:
        return self.ui.driver

    @property
    def current_url(self) -> str:
        return self.ui.driver.current_url

    def open(self, path: str) -> None:
        self.ui.open(path)

    def refresh(self) -> None:
        self.ui.driver.refresh()

    def wait_url_contains(self, fragment: str, timeout: int | None = None) -> None:
        self.ui.wait_url_contains(fragment, timeout=timeout)

    def wait_url_matches(self, pattern: str, timeout: int | None = None) -> None:
        self.ui.wait_url_matches(pattern, timeout=timeout)

    def wait_visible(self, by: str, locator: str, timeout: int | None = None) -> WebElement:
        return self.ui.wait_visible(by, locator, timeout=timeout)

    def wait_all_visible(
        self, by: str, locator: str, timeout: int | None = None
    ) -> list[WebElement]:
        return self.ui.wait_all_visible(by, locator, timeout=timeout)

    def wait_clickable(self, by: str, locator: str, timeout: int | None = None) -> WebElement:
        return self.ui.wait_clickable(by, locator, timeout=timeout)

    def is_visible(self, by: str, locator: str, timeout: int = 3) -> bool:
        return self.ui.is_visible(by, locator, timeout=timeout)

    def wait_text_present(self, text: str, timeout: int | None = None) -> WebElement:
        return self.ui.wait_text_present(text, timeout=timeout)

    def click(self, by: str, locator: str, timeout: int | None = None) -> WebElement:
        return self.ui.click(by, locator, timeout=timeout)

    def click_button_text(
        self, text: str, exact: bool = False, timeout: int | None = None
    ) -> WebElement:
        return self.ui.click_button_text(text, exact=exact, timeout=timeout)

    def fill(
        self,
        by: str,
        locator: str,
        value: str,
        clear: bool = True,
        timeout: int | None = None,
    ) -> WebElement:
        return self.ui.fill(by, locator, value, clear=clear, timeout=timeout)

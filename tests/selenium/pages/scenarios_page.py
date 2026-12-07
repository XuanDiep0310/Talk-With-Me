"""Page Object for Scenarios (/scenarios, /scenario-detail/:id, /scenario-roleplay/:id, /scenario-result/:id)."""

from __future__ import annotations

from selenium.webdriver.common.by import By

from tests.selenium.pages.base_page import BasePage


class ScenariosPage(BasePage):
    SEARCH_INPUT = (By.CSS_SELECTOR, 'input[aria-label="Search scenarios"]')
    ROLEPLAY_MIC_BTN = (By.CSS_SELECTOR, '[data-testid="roleplay-mic-btn"]')

    def open_library(self) -> None:
        self.open("/scenarios")
        self.wait_url_contains("/scenarios")

    def filter_category(self, category_label: str) -> None:
        xpath = f"//button[contains(normalize-space(.), {self.ui._xpath_literal(category_label)})]"
        self.click(By.XPATH, xpath)
        self.ui.wait().until(
            lambda d: d.find_element(By.XPATH, xpath).get_attribute("aria-pressed") == "true"
        )

    def search_and_open_scenario(self, query: str, card_title: str) -> str:
        self.fill(*self.SEARCH_INPUT, query)
        card = self.wait_clickable(
            By.XPATH,
            f"//button[contains(normalize-space(.), {self.ui._xpath_literal(card_title)})]",
        )
        card.click()
        self.wait_url_matches(r"/(scenarios|scenario-detail)/[^/]+")
        return self.current_url.rstrip("/").split("/")[-1]

    def complete_chunk_drills_to_roleplay(self, max_steps: int = 40) -> None:
        self.click(
            By.XPATH,
            "//button[contains(normalize-space(.), 'Bắt đầu nạp cụm') or contains(normalize-space(.), 'Tiếp tục học') or contains(normalize-space(.), 'Tiếp tục vào Roleplay')]",
        )
        for _ in range(max_steps):
            if self.is_visible(
                By.XPATH,
                "//button[contains(normalize-space(.), 'Vào hội thoại thực hành')]",
                timeout=1,
            ):
                break

            skip_btns = self.driver.find_elements(
                By.XPATH, "//button[contains(normalize-space(.), 'Bỏ qua câu này')]"
            )
            if skip_btns and skip_btns[0].is_displayed():
                self.driver.execute_script("arguments[0].click();", skip_btns[0])
                continue

            option_btns = self.driver.find_elements(
                By.XPATH,
                "//div[contains(@class, 'space-y-3')]/button[not(@disabled)]",
            )
            if option_btns and option_btns[0].is_displayed():
                self.driver.execute_script("arguments[0].click();", option_btns[0])
                continue_btn = self.wait_clickable(
                    By.XPATH, "//button[normalize-space(.)='Tiếp tục']"
                )
                self.driver.execute_script("arguments[0].click();", continue_btn)
                continue

        self.click_button_text("Vào hội thoại thực hành")
        self.wait_url_contains("/scenario-roleplay/", timeout=20)

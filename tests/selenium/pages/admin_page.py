"""Page Object for Admin Portal (/admin, /admin/scenarios, /admin/scenarios/new)."""

from __future__ import annotations

from selenium.webdriver.common.by import By

from tests.selenium.pages.base_page import BasePage


class AdminPage(BasePage):
    TITLE_VI_INPUT = (By.CSS_SELECTOR, 'input[name="titleVi"]')
    TITLE_EN_INPUT = (By.CSS_SELECTOR, 'input[name="titleEn"]')
    USER_ROLE_INPUT = (By.CSS_SELECTOR, 'input[name="userRole"]')
    AI_ROLE_INPUT = (By.CSS_SELECTOR, 'input[name="aiRole"]')
    CONTEXT_TEXTAREA = (By.CSS_SELECTOR, 'textarea[name="context"]')
    SLUG_INPUT = (By.CSS_SELECTOR, 'input[name="slug"]')
    SEARCH_INPUT = (By.CSS_SELECTOR, 'input[name="q"]')

    def open_overview(self) -> None:
        self.open("/admin")
        self.wait_url_contains("/admin")

    def open_new_scenario(self) -> None:
        self.open("/admin/scenarios/new")
        self.wait_url_contains("/admin/scenarios/new")

    def open_scenarios_list(self) -> None:
        self.open("/admin/scenarios")
        self.wait_url_contains("/admin/scenarios")

    def create_draft_scenario(
        self,
        *,
        slug: str,
        title_vi: str,
        title_en: str,
        user_role: str = "Khách hàng",
        ai_role: str = "Nhân viên",
        context: str = "Bối cảnh kiểm thử CRUD bằng Selenium.",
        objective: str = "Hoàn thành kiểm thử CRUD",
    ) -> None:
        self.open_new_scenario()
        self.fill(*self.TITLE_VI_INPUT, title_vi)
        self.fill(*self.TITLE_EN_INPUT, title_en)
        self.fill(*self.USER_ROLE_INPUT, user_role)
        self.fill(*self.AI_ROLE_INPUT, ai_role)
        self.fill(*self.CONTEXT_TEXTAREA, context)

        advanced_summary = self.wait_clickable(
            By.XPATH,
            "//details[.//summary[normalize-space(.)='Thiết lập nâng cao']]/summary",
        )
        advanced_summary.click()
        self.fill(*self.SLUG_INPUT, slug)

        self.click_button_text("Thêm mục tiêu")
        self.fill(By.CSS_SELECTOR, 'input[aria-label="Mục tiêu 1"]', objective)

        self.click_button_text("Lưu bản nháp")
        self.wait_url_matches(r"/admin/scenarios/[0-9a-f-]{36}$", timeout=15)
        self.ui.wait(timeout=10).until(
            lambda d: "Đã lưu"
            in d.find_element(By.CSS_SELECTOR, ".editor-footer-meta").text
        )

    def delete_scenario_by_slug(self, slug: str, title_vi: str) -> str | None:
        self.open_scenarios_list()
        self.fill(*self.SEARCH_INPUT, slug)
        row_xpath = (
            f"//tr[.//a[contains(normalize-space(.), {self.ui._xpath_literal(title_vi)})]]"
        )
        self.ui.wait(timeout=10).until(
            lambda d: (
                len(d.find_elements(By.XPATH, "//tbody/tr")) == 1
                and len(d.find_elements(By.XPATH, row_xpath)) == 1
            )
        )
        self.click(By.XPATH, f"{row_xpath}//button[normalize-space(.)='Xóa']")
        confirm_msg = self.ui.accept_confirm_if_present(timeout=5)
        self.wait_text_present("Đã xóa bài học.")
        self.ui.wait(timeout=10).until(
            lambda d: len(d.find_elements(By.XPATH, row_xpath)) == 0
        )
        return confirm_msg

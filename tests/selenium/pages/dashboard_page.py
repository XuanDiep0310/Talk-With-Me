"""Page Object for Dashboard (/dashboard), Progress (/progress), Achievements (/achievements), Profile, Settings, Help & Health."""

from __future__ import annotations

from selenium.webdriver.common.by import By

from tests.selenium.pages.base_page import BasePage


class DashboardPage(BasePage):
    def open_dashboard(self) -> None:
        self.open("/dashboard")
        self.wait_url_contains("/dashboard")

    def open_progress(self) -> None:
        self.open("/progress")
        self.wait_url_contains("/progress")

    def open_achievements(self) -> None:
        self.open("/achievements")
        self.wait_url_contains("/achievements")

    def open_profile(self) -> None:
        self.open("/profile")
        self.wait_text_present("Hồ sơ cá nhân")

    def open_settings(self) -> None:
        self.open("/settings")

    def open_help(self) -> None:
        self.open("/help")
        self.wait_text_present("Trợ giúp & Hỗ trợ")

    def open_health(self) -> None:
        self.open("/health")
        self.wait_text_present("TalkWithMe System Health")

    def update_display_name(self, new_name: str) -> None:
        self.click_button_text("Chỉnh sửa thông tin")
        name_input = self.wait_visible(By.CSS_SELECTOR, "input[maxlength='80']")
        name_input.clear()
        name_input.send_keys(new_name)
        self.click_button_text("Lưu thay đổi")
        self.wait_text_present(new_name, timeout=10)

    def change_password(self, old_password: str, new_password: str) -> None:
        self.wait_text_present("Đổi mật khẩu")
        self.fill(By.ID, "oldPasswordInput", old_password)
        self.fill(By.ID, "newPasswordInput", new_password)
        self.fill(By.ID, "confirmNewPasswordInput", new_password)
        self.click_button_text("Cập nhật mật khẩu")

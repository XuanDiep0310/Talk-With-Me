"""Page Object for Landing (/), Login (/login), Forgot & Reset Password (/reset-password)."""

from __future__ import annotations

from selenium.webdriver.common.by import By

from tests.selenium.pages.base_page import BasePage


class LoginPage(BasePage):
    EMAIL_INPUT = (By.ID, "login-email")
    PASSWORD_INPUT = (By.ID, "login-password")
    PRIMARY_SUBMIT = (By.CSS_SELECTOR, "button.btn-primary")
    NEW_PASSWORD_INPUT = (By.ID, "new-password")
    CONFIRM_PASSWORD_INPUT = (By.ID, "confirm-password")

    def open_landing(self) -> None:
        self.open("/")
        self.wait_text_present("TalkWithMe")

    def open_login(self) -> None:
        self.open("/login")
        self.wait_visible(*self.EMAIL_INPUT)

    def login(
        self,
        email: str,
        password: str,
        expected_url_regex: str = r"/(dashboard|onboarding|admin)",
    ) -> None:
        self.ui.login(email, password, expected_url_regex=expected_url_regex)

    def submit_credentials(self, email: str, password: str) -> None:
        self.fill(*self.EMAIL_INPUT, email)
        self.fill(*self.PASSWORD_INPUT, password)
        self.click(*self.PRIMARY_SUBMIT)

    def open_forgot_password(self) -> None:
        self.open_login()
        self.click_button_text("Quên mật khẩu?")
        self.wait_text_present("Quên mật khẩu")

    def submit_forgot_password(self, email: str) -> None:
        email_input = self.wait_visible(By.CSS_SELECTOR, "input[type='email']")
        email_input.clear()
        email_input.send_keys(email)
        self.click(*self.PRIMARY_SUBMIT)

    def open_reset_password(self, token: str | None = None) -> None:
        path = f"/reset-password?token={token}" if token else "/reset-password"
        self.open(path)

    def submit_reset_password(self, new_password: str, confirm_password: str) -> None:
        self.fill(*self.NEW_PASSWORD_INPUT, new_password)
        self.fill(*self.CONFIRM_PASSWORD_INPUT, confirm_password)
        self.click(*self.PRIMARY_SUBMIT)

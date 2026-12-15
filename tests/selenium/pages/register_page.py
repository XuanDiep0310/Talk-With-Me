"""Page Object for User Registration (/register)."""

from __future__ import annotations

import uuid

from selenium.webdriver.common.by import By

from tests.selenium.conftest import DEFAULT_LEARNER_PASSWORD
from tests.selenium.pages.base_page import BasePage


class RegisterPage(BasePage):
    NAME_INPUT = (By.ID, "reg-name")
    EMAIL_INPUT = (By.ID, "reg-email")
    PASSWORD_INPUT = (By.ID, "reg-password")
    TERMS_CHECKBOX = (By.CSS_SELECTOR, "input[type='checkbox']")
    SUBMIT_BUTTON = (By.CSS_SELECTOR, "button.btn-primary")

    def open_register(self) -> None:
        self.open("/register")

    def fill_form(
        self,
        *,
        full_name: str,
        email: str,
        password: str,
        accept_terms: bool = True,
    ) -> None:
        self.fill(*self.NAME_INPUT, full_name)
        self.fill(*self.EMAIL_INPUT, email)
        self.fill(*self.PASSWORD_INPUT, password)
        terms_cb = self.wait_clickable(*self.TERMS_CHECKBOX)
        if accept_terms != terms_cb.is_selected():
            terms_cb.click()

    def register_fresh_user(
        self,
        *,
        full_name: str = "Selenium New User",
        password: str = DEFAULT_LEARNER_PASSWORD,
    ) -> str:
        email = f"sel_m1_{uuid.uuid4().hex[:10]}@example.com"
        self.open_register()
        self.fill_form(
            full_name=full_name,
            email=email,
            password=password,
            accept_terms=True,
        )
        self.click(*self.SUBMIT_BUTTON)
        self.wait_url_contains("/onboarding", timeout=15)
        return email

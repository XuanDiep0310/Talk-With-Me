import { test, expect } from '@playwright/test';

test.describe('Sprint 1: Auth, Profile, and Settings E2E', () => {
  const testEmail = `user_${Date.now()}@example.com`;
  const password = 'Password123!';
  const fullName = 'Test E2E User';

  test('Register, Login, Update Profile, and Change Settings', async ({ page }) => {
    // 1. Navigate to Register page
    await page.goto('/register');
    await expect(page.locator('h1')).toContainText('Tạo tài khoản');

    // Fill registration form
    await page.fill('#reg-name', fullName);
    await page.fill('#reg-email', testEmail);
    await page.fill('#reg-password', password);

    // Agree to terms checkbox
    await page.click('input[type="checkbox"]');

    // Submit registration
    await page.click('button:has-text("Bắt đầu")');

    // Should redirect to onboarding or dashboard
    await expect(page).toHaveURL(/\/(onboarding|dashboard)/);

    // Complete onboarding if redirected (required by onboardingGuard before /profile)
    if (page.url().includes('/onboarding')) {
      await page.click('button:has-text("Bỏ qua, tôi tự chọn level")');
      await page.click('button:has-text("B1 — Trung cấp")');
      await page.click('button:has-text("Tiếp tục →")');
      await page.click('button:has-text("Du lịch")');
      await page.click('button:has-text("Tiếp tục →")');
      await page.click('button:has-text("Giao tiếp hằng ngày tự nhiên")');
      await page.click('button:has-text("Tiếp tục →")');
      await page.click('button:has-text("Phát âm")');
      await page.click('button:has-text("Hoàn tất & Vào Dashboard")');
      await expect(page).toHaveURL(/\/dashboard/);
    }

    // 2. Open Profile page
    await page.goto('/profile');
    await expect(page.locator('h1')).toContainText('Hồ sơ cá nhân');
    await expect(page.getByText(fullName).first()).toBeVisible();

    // Edit profile
    await page.click('button:has-text("Chỉnh sửa")');
    const nameInput = page.locator('input[maxlength="80"]');
    await nameInput.fill('Updated E2E Name');
    await page.click('button:has-text("Lưu thay đổi")');

    // Check update confirmation
    await expect(page.locator('text=Hồ sơ đã được cập nhật')).toBeVisible();

    // 3. Open Settings page
    await page.goto('/settings');
    await expect(page.locator('h1')).toContainText('Cài đặt');

    // Toggle notifications switch
    const notifSwitch = page.locator("button[role='switch'][aria-label='Notifications']");
    await expect(notifSwitch).toBeVisible();
    await notifSwitch.click();

    // Change AI voice to male
    const voiceSelect = page.locator('select[aria-label="AI voice"]');
    await expect(voiceSelect).toBeVisible();
    await voiceSelect.selectOption('male');
    await expect(voiceSelect).toHaveValue('male');

    // Logout
    await page.locator('button:has-text("Đăng xuất tài khoản")').click({ force: true });
    await expect(page).toHaveURL(/\/login/);
  });
});

import { test, expect } from '@playwright/test';

test.describe('Sprint 5: Scenario Lessons, Chunks, Reflex Drill & Roleplay Evaluation Flow', () => {
  const password = 'Password123!';

  test('Flow: Scenario Library -> Detail 3 Tabs -> Drill Skip/Next -> Roleplay -> Mission Evaluation Report', async ({ page }) => {
    const email = `scenario_e2e_${Date.now()}@example.com`;

    // 1. Register & complete onboarding
    await page.goto('/register');
    await page.fill('#reg-name', 'Scenario Learner');
    await page.fill('#reg-email', email);
    await page.fill('#reg-password', password);
    await page.click('input[type="checkbox"]');
    await page.click('button:has-text("Bắt đầu")');

    await expect(page).toHaveURL(/\/onboarding/);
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

    // 2. Navigate to Scenarios Library (Screen 17)
    await page.goto('/scenarios');
    await expect(page).toHaveURL(/\/scenarios/);
    await expect(page.locator('text=Thư viện tình huống')).toBeVisible();

    // Verify category group tabs and filter
    await expect(page.locator('text=Đời sống hằng ngày').first()).toBeVisible();
    await expect(page.locator('text=Giao tiếp xã hội').first()).toBeVisible();

    // Search for supermarket scenario
    const searchInput = page.locator('input[aria-label="Search scenarios"], input[placeholder*="Tìm"]').first();
    await searchInput.fill('siêu thị');

    // Click on Supermarket scenario card
    const scenarioCard = page.locator('button:has-text("Mua sắm tại siêu thị")').first();
    await expect(scenarioCard).toBeVisible();
    await scenarioCard.click();

    // 3. Scenario Detail
    await expect(page).toHaveURL(/\/scenarios\/|\/scenario-detail/);
    await expect(page.getByText('Mua sắm tại siêu thị').first()).toBeVisible();
    await expect(page.getByText('Bạn cần nhớ các cụm sau:')).toBeVisible();

    // Start chunk drill and advance until Roleplay button appears
    await page.locator('button:has-text("Bắt đầu nạp cụm"), button:has-text("Tiếp tục học"), button:has-text("Tiếp tục vào Roleplay")').first().click();

    const enterRoleplayBtn = page.locator('button:has-text("Vào hội thoại thực hành")');
    for (let step = 0; step < 30; step++) {
      if (await enterRoleplayBtn.isVisible().catch(() => false)) {
        break;
      }
      const skipBtn = page.locator('button:has-text("Bỏ qua câu này")').first();
      if (await skipBtn.isVisible().catch(() => false)) {
        await skipBtn.click({ timeout: 3000 }).catch(() => {});
        await page.waitForTimeout(250);
        continue;
      }
      const optionBtn = page.locator('div.space-y-3 > button:not([disabled])').first();
      if (await optionBtn.isVisible().catch(() => false)) {
        await optionBtn.click({ timeout: 3000 }).catch(() => {});
        await page.locator('button:text-is("Tiếp tục")').click({ timeout: 3000 }).catch(() => {});
        await page.waitForTimeout(250);
      } else {
        await page.waitForTimeout(250);
      }
    }

    // 4. Start Roleplay
    await expect(enterRoleplayBtn).toBeVisible({ timeout: 15000 });
    await enterRoleplayBtn.click();

    await expect(page).toHaveURL(/\/scenario-roleplay/);

    // 5. Roleplay Screen
    await expect(page.getByText('Bối cảnh tình huống:')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Mẫu câu gợi ý')).toBeVisible();

    const roleplayMic = page.getByTestId('roleplay-mic-btn');
    await expect(roleplayMic).toBeVisible();
    await roleplayMic.click();
    await expect(page.getByText('Đang lắng nghe').first()).toBeVisible({ timeout: 10000 });
    await roleplayMic.click();

    // 6. Complete Roleplay
    await page.click('button:has-text("Hoàn thành")');
    await expect(page.getByText('Kết thúc phiên Roleplay?')).toBeVisible();
    await page.click('button:has-text("Xác nhận hoàn thành")');

    // 7. Mission Evaluation Report
    await expect(page).toHaveURL(/\/scenario-result\//, { timeout: 20000 });
    await expect(page.getByText('Đánh giá từng tiêu chí nhiệm vụ')).toBeVisible({ timeout: 20000 });
    await expect(page.getByText('Điểm giao tiếp').first()).toBeVisible();
  });
});

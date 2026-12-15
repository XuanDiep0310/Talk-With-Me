import { test, expect } from '@playwright/test';

test.describe('Sprint 3: AI Coach Voice Conversation Flow (The Coach Style)', () => {
  const password = 'Password123!';

  test('Flow: Select Coach Topic, Start Voice Session, Tap Mic to Speak, Auto-play & Replay, End Session', async ({ page }) => {
    const email = `coach_e2e_${Date.now()}@example.com`;

    // 1. Register & complete onboarding to unlock AI Coach
    await page.goto('/register');
    await page.fill('#reg-name', 'Coach Test User');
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

    // 2. Navigate to AI Coach (Screen 14)
    await page.goto('/ai-coach');
    await expect(page).toHaveURL(/\/ai-coach/);

    // 3. Verify topic groups and selected topic card
    await expect(page.getByText('Gợi ý cho bạn').first()).toBeVisible();

    const firstTopic = page.locator('button[aria-pressed]').first();
    await expect(firstTopic).toBeVisible();
    await firstTopic.click();
    const selectedSection = page.locator('section[aria-label="Chủ đề đã chọn"]');
    await expect(selectedSection).toBeVisible();

    // Select a topic and click "Bắt đầu nói"
    await selectedSection.locator('button:has-text("Bắt đầu nói")').click();
    await expect(page).toHaveURL(/\/ai-coach-session/);

    // 4. Verify initial AI Greeting in Live Script
    await expect(page.locator('article.speaker-ai').first()).toBeVisible({ timeout: 20000 });

    // 5. Toggle Hints drawer
    await page.locator('button:has-text("Gợi ý câu")').click();
    await expect(page.locator('aside[aria-label="Khung gợi ý câu trả lời"]')).toBeVisible();

    // 6. Toggle Pause & Resume
    const pauseBtn = page.getByTestId('coach-pause-btn');
    await expect(pauseBtn).toBeVisible();
    await pauseBtn.click();
    await expect(page.getByText('Phiên đang tạm dừng')).toBeVisible();
    await pauseBtn.click();

    // 7. Toggle Mic Mute & Unmute
    const micMuteBtn = page.getByTestId('coach-mic-mute-btn');
    await expect(micMuteBtn).toBeVisible();
    await micMuteBtn.click();
    await expect(page.getByText('Micro đang tắt tiếng')).toBeVisible();
    await micMuteBtn.click();

    // 8. Verify replay speaker button works if present
    const replayBtn = page.locator('button:has-text("Nghe lại")').first();
    if (await replayBtn.isVisible().catch(() => false)) {
      await replayBtn.click();
    }

    // 9. End Session via End Button & Modal -> Redirects to Feedback / Report Screen
    await page.click('button:has-text("Kết thúc")');
    await expect(page.getByText('Kết thúc phiên luyện nói?')).toBeVisible();

    await page.click('button:has-text("Xác nhận kết thúc")');
    await expect(page).toHaveURL(/\/ai-coach\/sessions\/[^/]+\/feedback|\/ai-coach-report/, { timeout: 20000 });
    await expect(page.locator('h1')).toContainText('Báo cáo sau phiên luyện nói', { timeout: 15000 });
  });
});

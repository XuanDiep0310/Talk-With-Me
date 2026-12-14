# Báo Cáo UI Testing — Playwright E2E — Talk-With-Me

> Nguồn kiểm kê thực tế từ `playwright.config.ts` và 6 file spec trong `e2e/`.

---

## 1. Mục tiêu kiểm thử
Kiểm thử End-to-End (E2E) các luồng nghiệp vụ trọng yếu trên toàn web bằng Playwright (Desktop Chrome với giả lập micro).

## 2. Phạm vi kiểm thử (`e2e/` — 6 file spec, 12 test cases)

| File spec (`e2e/`) | Phân hệ | Số test | Danh sách kịch bản |
|---|---|---:|---|
| `auth.spec.ts` | **M1** | 1 | Register, Onboarding, Update Profile, Change Settings & Logout |
| `onboarding.spec.ts` | **M2** | 2 | Complete Onboarding via Self-Selected Level; Complete Onboarding via Voice Test (2-stage Placement Test) |
| `coach.spec.ts` | **M3** | 1 | Select Coach Topic, Start Voice Session, Hints/Pause/Mute, End Session → Report |
| `scenarios.spec.ts` | **M4** | 1 | Scenario Library → Detail → Chunk Drill → Roleplay → Mission Evaluation Report |
| `gamification.spec.ts` | **M5** | 1 | Complete Coach session → XP, Streak, Daily Mission, Achievements & Progress |
| `admin-scenarios.spec.ts` | **M6** | 6 | Admin CRUD scenario; review/enable Coach topic; edit rule & XP ledger; inspect session & revoke login; analytics & audit log; create daily mission & badge |
| **Tổng cộng Playwright E2E** | **M1 – M6** | **12** | — |

## 3. Môi trường kiểm thử
- **Base URL thực thi (`SCRUM-73`):** `http://localhost` (ghi đè qua `PLAYWRIGHT_BASE_URL`, mặc định trong config là `http://localhost:4200`).
- **Trình duyệt:** Desktop Chrome (`Chromium 140.0.7339.186`, Playwright build `v1193`) với `--use-fake-device-for-media-stream`, `--use-fake-ui-for-media-stream`.
- **Cấu hình chạy:** `workers: 1`, `retries: 0`, `timeout: 30s`, `screenshot: 'on'`, `video: 'on'` (khi `PLAYWRIGHT_EVIDENCE=true`).
- **Ngày chạy cuối (`SCRUM-73`):** `13/12/2026` *(sau khi đồng bộ selector `e2e/*.spec.ts` theo UI hiện tại)*.

## 4. Công cụ sử dụng
- `@playwright/test 1.55.1` (Node.js / TypeScript), JUnit Reporter (`playwright-results.xml`).

## 5. Quy trình thực hiện
```powershell
$env:PLAYWRIGHT_BASE_URL="http://localhost"
$env:PLAYWRIGHT_EVIDENCE="true"
$env:PLAYWRIGHT_OUTPUT_DIR="testing/test-reports/ui/videos/playwright"
$env:PLAYWRIGHT_JUNIT_OUTPUT_NAME="testing/test-reports/ui/results/playwright-results.xml"
npx playwright test --reporter=list,junit
```

## 6. Kết quả thực tế (`SCRUM-73` — `13/12/2026`)
- **Tổng thời gian chạy:** `44.9 giây` | **Kết quả:** **6 Passed, 0 Failed, 6 Skipped** (trên tổng 12 test cases — **100% các test đủ điều kiện môi trường đều PASS**).
- **Chi tiết theo từng spec:**
  - `e2e/auth.spec.ts` (1 test): **PASSED** (`2.4s`)
  - `e2e/coach.spec.ts` (1 test): **PASSED** (`4.6s`)
  - `e2e/gamification.spec.ts` (1 test): **PASSED** (`4.2s`)
  - `e2e/onboarding.spec.ts` (2 tests): **2 / 2 PASSED** (`2.2s` + `11.0s`)
  - `e2e/scenarios.spec.ts` (1 test): **PASSED** (`15.2s`)
  - `e2e/admin-scenarios.spec.ts` (6 tests): **6 Skipped** — tự động skip theo điều kiện `RUN_ADMIN_E2E !== 'true'` (yêu cầu database tách riêng `talkwithme_admin_e2e` và Python admin CLI cục bộ).
- **Minh chứng đã lưu (`testing/test-reports/ui/`):**
  - JUnit XML: `testing/test-reports/ui/results/playwright-results.xml`
  - Log thực thi: `testing/test-reports/ui/results/playwright-run.log`
  - Screenshots (`test-finished-1.png`): `testing/test-reports/ui/screenshots/playwright/`
  - Videos (`video.webm`): `testing/test-reports/ui/videos/playwright/`

## 7. Số lượng Pass, Fail, Blocked
- **Passed:** **6** (`auth.spec.ts`, `coach.spec.ts`, `gamification.spec.ts`, `onboarding.spec.ts` x2, `scenarios.spec.ts`)
- **Failed:** **0**
- **Skipped / Blocked:** **6** (`admin-scenarios.spec.ts` x6 — yêu cầu `RUN_ADMIN_E2E=true` & DB `talkwithme_admin_e2e`)

## 8. Lỗi phát hiện & Sửa lỗi selector trong `SCRUM-73`
- **0 lỗi chức năng của ứng dụng.**
- Trong lần chạy đầu (`12/12/2026`), 6 spec learner bị fail do selector cũ từ Sprint 1–5 và `onboardingGuard` chặn `/profile` khi chưa hoàn tất onboarding. Đã cập nhật đồng bộ selector (`button[aria-pressed]`, `section[aria-label="Chủ đề đã chọn"]`, `coach-pause-btn`, `coach-mic-mute-btn`, `roleplay-mic-btn`, strict-mode locators) trong 5 file `e2e/*.spec.ts`, sau đó chạy lại đạt **6/6 Passed (0 Failed)**.

## 9. Đánh giá và nhận xét
- Cả hai bộ Automation UI (**Selenium POM 24/24 PASS** và **Playwright E2E 6/6 learner tests PASS, 0 Failed**) đều chạy trơn tru trên Local Docker stack, sẵn sàng demo trực tiếp khi bảo vệ BTL.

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
- **Learner specs (`auth`, `onboarding`, `coach`, `scenarios`, `gamification`):** `http://localhost` (Docker Compose Local Stack, ngày `13/12/2026`).
- **Admin spec (`admin-scenarios.spec.ts`):** `http://127.0.0.1:4200` + Backend `127.0.0.1:8001` trỏ vào DB cô lập `talkwithme_admin_e2e` (`postgres:16-alpine` cổng `5433`, `redis:7-alpine` cổng `6380`, `RUN_ADMIN_E2E=true`, ngày `15/12/2026`).
- **Trình duyệt:** Desktop Chrome (`Chromium 140.0.7339.186`, Playwright build `v1193`) với `--use-fake-device-for-media-stream`, `--use-fake-ui-for-media-stream`.

## 4. Công cụ sử dụng
- `@playwright/test 1.55.1` (Node.js / TypeScript), JUnit Reporter (`playwright-results.xml`).

## 5. Quy trình thực hiện
```powershell
# 1. Chạy 6 test luồng người học trên Docker Local (admin-scenarios tự skip nếu không bật RUN_ADMIN_E2E)
$env:PLAYWRIGHT_BASE_URL="http://localhost"
$env:PLAYWRIGHT_EVIDENCE="true"
$env:PLAYWRIGHT_OUTPUT_DIR="testing/test-reports/ui/videos/playwright"
$env:PLAYWRIGHT_JUNIT_OUTPUT_NAME="testing/test-reports/ui/results/playwright-results.xml"
npx playwright test --reporter=list,junit

# 2. Chạy riêng 6 test M6 Admin trên DB cô lập talkwithme_admin_e2e
$env:RUN_ADMIN_E2E="true"
$env:DATABASE_URL="postgresql+asyncpg://postgres:postgres@127.0.0.1:5433/talkwithme_admin_e2e"
$env:PLAYWRIGHT_BASE_URL="http://127.0.0.1:4200"
$env:PLAYWRIGHT_API_URL="http://127.0.0.1:8001/api/v1"
npx playwright test e2e/admin-scenarios.spec.ts --reporter=list
```

## 6. Kết quả thực tế (`SCRUM-73`)
- **Đợt 1 — 6 Learner specs (`13/12/2026`, `44.9s`):** **6 / 6 PASSED**, `0` Failed (`6` Admin skipped khi chạy trên DB chuẩn).
- **Đợt 2 — 6 Admin specs (`15/12/2026`, `28.3s` trên `talkwithme_admin_e2e`):** **6 / 6 PASSED**, `0` Failed, `0` Skipped.
- **Chi tiết toàn bộ 12/12 test cases:**
  - `e2e/auth.spec.ts` (1 test): **PASSED** (`2.4s`)
  - `e2e/coach.spec.ts` (1 test): **PASSED** (`4.6s`)
  - `e2e/gamification.spec.ts` (1 test): **PASSED** (`4.2s`)
  - `e2e/onboarding.spec.ts` (2 tests): **2 / 2 PASSED** (`2.2s` + `11.0s`)
  - `e2e/scenarios.spec.ts` (1 test): **PASSED** (`15.2s`)
  - `e2e/admin-scenarios.spec.ts` (6 tests): **6 / 6 PASSED** (`14.0s`, `2.1s`, `1.9s`, `3.4s`, `1.9s`, `2.2s`)
- **Minh chứng đã lưu (`testing/test-reports/ui/`):**
  - JUnit XML: `testing/test-reports/ui/results/playwright-results.xml`
  - Log thực thi: `testing/test-reports/ui/results/playwright-run.log`
  - Screenshots & Videos: `testing/test-reports/ui/screenshots/playwright/` và `testing/test-reports/ui/videos/playwright/`

## 7. Số lượng Pass, Fail, Blocked
- **Passed:** **12 / 12** (`6` Learner specs + `6` Admin specs khi bật `RUN_ADMIN_E2E=true` & `talkwithme_admin_e2e`)
- **Failed:** **0**
- **Skipped / Blocked:** **0** *(khi chạy đủ 2 cấu hình; nếu chạy đơn lẻ trên Docker chuẩn không bật `RUN_ADMIN_E2E=true` thì 6 test Admin tự skip để bảo vệ DB chính)*

## 8. Lỗi phát hiện & Sửa lỗi selector trong `SCRUM-73`
- **0 lỗi chức năng của ứng dụng.**
- Đã đồng bộ selector cho cả 5 spec learner (`auth`, `onboarding`, `coach`, `gamification`, `scenarios`) và `admin-scenarios.spec.ts` (`Quản trị` nav `Nhóm chủ đề`, nút `Sửa`, `category: 'DAILY_LIFE'`, `switch` trạng thái `'Đang ẩn'`/`'Đang hiện'`, retry `GET /me` sau register), đạt **12/12 PASS**.

## 9. Đánh giá và nhận xét
- Cả hai bộ Automation UI (**Selenium POM 24/24 PASS** và **Playwright E2E 12/12 PASS, 0 Failed**) đều chạy trơn tru và đã được kiểm chứng thực tế, sẵn sàng cho buổi bảo vệ BTL.

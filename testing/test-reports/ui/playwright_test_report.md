# Báo Cáo UI Testing — Playwright E2E — Talk-With-Me

> Nguồn kiểm kê thực tế từ `playwright.config.ts` và 6 file spec trong `e2e/`.

---

## 1. Mục tiêu kiểm thử
Kiểm thử End-to-End (E2E) các luồng nghiệp vụ trọng yếu trên toàn web bằng Playwright (Desktop Chrome với giả lập micro).

## 2. Phạm vi kiểm thử (`e2e/` — 6 file spec, 12 test cases)

| File spec (`e2e/`) | Phân hệ | Số test | Danh sách kịch bản |
|---|---|---:|---|
| `auth.spec.ts` | **M1** | 1 | Register, Login, Update Profile, and Change Settings |
| `onboarding.spec.ts` | **M2** | 2 | Complete Onboarding via Self-Selected Level; Complete Onboarding via Voice Test (Dev Mock / Fake STT) |
| `coach.spec.ts` | **M3** | 1 | Select Coach Topic, Start Voice Session, Tap Mic to Speak, Auto-play & Replay, End Session |
| `scenarios.spec.ts` | **M4** | 1 | Scenario Library → Detail 3 Tabs → Drill Skip/Next → Roleplay → Mission Evaluation Report |
| `gamification.spec.ts` | **M5** | 1 | Complete Coach session → XP, Streak, Daily Mission & Dashboard updated |
| `admin-scenarios.spec.ts` | **M6** | 6 | Admin CRUD scenario; review/enable Coach topic; edit rule & XP ledger; inspect session & revoke login; analytics & audit log; create daily mission & badge |
| **Tổng cộng Playwright E2E** | **M1 – M6** | **12** | — |

## 3. Môi trường kiểm thử
- **Base URL thực thi (`SCRUM-73`):** `http://localhost` (ghi đè qua `PLAYWRIGHT_BASE_URL`, mặc định trong config là `http://localhost:4200`).
- **Trình duyệt:** Desktop Chrome (`Chromium 140.0.7339.186`, Playwright build `v1193`) với `--use-fake-device-for-media-stream`, `--use-fake-ui-for-media-stream`.
- **Cấu hình chạy:** `workers: 1`, `retries: 0`, `timeout: 30s`, `screenshot: 'on'`, `video: 'on'` (khi `PLAYWRIGHT_EVIDENCE=true`).
- **Ngày chạy thực tế (`SCRUM-73`):** `12/12/2026`.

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

## 6. Kết quả thực tế (`SCRUM-73` — `12/12/2026`)
- **Tổng thời gian chạy:** `53 giây` | **Kết quả:** **0 Passed, 6 Failed, 6 Skipped** (trên tổng 12 test cases).
- **Chi tiết theo từng spec:**
  - `e2e/admin-scenarios.spec.ts` (6 tests): **6 Skipped** — bị skip theo điều kiện `RUN_ADMIN_E2E !== 'true'` (yêu cầu database tách riêng `talkwithme_admin_e2e` và admin CLI cục bộ).
  - `e2e/auth.spec.ts` (1 test): **Failed** (`13.6s`) — sau `/register`, truy cập `/profile` bị `onboardingGuard` chuyển về `/onboarding` (`"Bắt đầu hành trình tiếng Anh"` thay vì `"Hồ sơ cá nhân"`).
  - `e2e/coach.spec.ts` (1 test): **Failed** (`7.2s`) — timeout tại `locator('text=Chủ đề đang chọn')` do giao diện `/coach` hiện tại khác selector spec gốc Sprint 3.
  - `e2e/gamification.spec.ts` (1 test): **Failed** (`4.6s`) — lỗi strict mode của Playwright: `locator('text=Streak')` khớp 2 phần tử (`Chuỗi Streak` và `Duy trì streak`).
  - `e2e/onboarding.spec.ts` (2 tests):
    - Flow 1 (`2.9s`): **Failed** — lỗi strict mode: `locator('text=B2')` khớp 3 phần tử (`Level B2`, nút header và `B2`).
    - Flow 2 (`1.8s`): **Failed** — lỗi strict mode: `locator('text=Micro đã sẵn sàng')` khớp 2 phần tử (`Micro đã sẵn sàng` và `Micro đã sẵn sàng!`).
  - `e2e/scenarios.spec.ts` (1 test): **Failed** (`7.6s`) — timeout tại `locator('text=Bối cảnh & Mục tiêu')` do giao diện chi tiết tình huống khác selector spec gốc Sprint 5.
- **Minh chứng đã lưu (`testing/test-reports/ui/`):**
  - JUnit XML: `testing/test-reports/ui/results/playwright-results.xml`
  - Log thực thi: `testing/test-reports/ui/results/playwright-run.log`
  - Screenshots (6 ảnh `*-chromium.png`): `testing/test-reports/ui/screenshots/playwright/`
  - Videos & Error Context (`video.webm`, `error-context.md`): `testing/test-reports/ui/videos/playwright/`

## 7. Số lượng Pass, Fail, Blocked
- **Passed:** **0**
- **Failed:** **6** (`auth.spec.ts`, `coach.spec.ts`, `gamification.spec.ts`, `onboarding.spec.ts` x2, `scenarios.spec.ts`)
- **Skipped / Blocked:** **6** (`admin-scenarios.spec.ts` x6 — yêu cầu `RUN_ADMIN_E2E=true` & DB `talkwithme_admin_e2e`)

## 8. Lỗi / Độ lệch phát hiện
1. **Lệch luồng điều hướng sau đăng ký (`auth.spec.ts`):** Spec Sprint 1 giả định sau `/register` có thể mở thẳng `/profile`, nhưng ứng dụng hiện tại áp dụng `onboardingGuard` bắt buộc hoàn tất onboarding trước khi vào `/profile`.
2. **Locator chưa chặt theo Strict Mode (`gamification.spec.ts`, `onboarding.spec.ts`):** Các selector `text=Streak`, `text=B2`, `text=Micro đã sẵn sàng` khớp nhiều phần tử trên DOM hiện tại; cần dùng `exact: true` hoặc `.first()` nếu cập nhật spec.
3. **Selector UI cũ không còn khớp (`coach.spec.ts`, `scenarios.spec.ts`):** Nhãn `Chủ đề đang chọn` và `Bối cảnh & Mục tiêu` từ Sprint 3/5 đã thay đổi trên UI hiện tại (đã được kiểm chứng luồng tương ứng pass ở bộ Selenium POM mới nhất).
4. **Điều kiện môi trường Admin E2E (`admin-scenarios.spec.ts`):** Cả 6 test yêu cầu DB tách riêng `talkwithme_admin_e2e` và Python CLI nên tự động skip trên môi trường Docker chuẩn.

## 9. Đánh giá và nhận xét
- Đã hoàn tất thực thi bộ Playwright E2E trên Docker Local stack và lưu đầy đủ JUnit XML, log, screenshot và video minh chứng vào `testing/test-reports/ui/`.
- Trong khi bộ **Selenium POM** (được cập nhật đồng bộ theo UI hiện tại) đạt **24/24 PASS**, bộ `e2e/*.spec.ts` nguyên bản từ các sprint trước đang bị lệch selector/strict-mode/guard so với UI hiện tại (6 Failed) và tách điều kiện DB riêng cho Admin (6 Skipped). Việc giữ nguyên kết quả thực thi trung thực giúp phản ánh đúng tình trạng bảo trì bộ Playwright E2E của dự án.

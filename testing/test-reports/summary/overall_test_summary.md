# Báo Cáo Tổng Hợp Kết Quả Kiểm Thử Toàn Dự Án — Talk-With-Me

> Tài liệu tổng hợp trung thực 100% từ các nguồn bằng chứng kiểm thử thực tế có trong repository `Talk-With-Me`. **Không tự tạo số liệu Pass/Fail, không tự bịa bug, không cộng gộp trùng lặp giữa các đợt kiểm thử khác nhau.**

---

## 1. Tổng quan phạm vi 6 phân hệ (Full Web)

| Mã | Phân hệ | Black-Box Excel (`testing/test-cases/blackbox/`) | Backend Unit | Backend Integration | Frontend Specs | Postman (`tests/postman/collections/`) | Selenium POM (`tests/selenium/test_cases/`) | Playwright (`e2e/`) | k6 Load |
|---|---|---|---|---|---|---|---|---|---|
| **M1** | Public, Auth, Profile & Settings | 6 file `test_case_M1_*(...).xlsx` *(giữ nguyên bản gốc)* | 10 files (61 hàm) | 4 files (48 hàm) | 11 files | `01_M1` (43 req) | `test_login`, `test_register`, `test_profile_settings_help` (15 tests) | `auth.spec.ts` (1) | Có (`/health`, `/auth/login`, `/me`) |
| **M2** | Onboarding & Placement Test | 2 file `test_case_M2_*(...).xlsx` *(giữ nguyên bản gốc)* | 1 file (14 hàm) | 1 file (8 hàm) | — | `02_M2` (16 req) | `test_onboarding` (3 tests) | `onboarding.spec.ts` (2) | — |
| **M3** | AI Coach, Voice, WS & Scoring | 3 file `test_case_M3_*(...).xlsx` *(giữ nguyên bản gốc)* | 8 files (145 hàm) | 3 files (20 hàm) | 3 files | `03_M3` (21 req) | `test_ai_coach` (2 tests) | `coach.spec.ts` (1) | Có (`/coach/topics`) |
| **M4** | Scenarios & Roleplay | `test_case_M4_scenarios_roleplay(functional_blackbox).xlsx` | 1 file (8 hàm → 12 items) | 1 file (25+2 items) | 1 file | `04_M4` (22 req) | `test_scenarios` (1 test) | `scenarios.spec.ts` (1) | Có (`/scenarios`) |
| **M5** | Dashboard, Progress & Gamification | `test_case_M5_dashboard_gamification(functional_blackbox).xlsx` | 2 files (12 hàm) | 2 files (9 items) | 1 file | `05_M5` (32 req) | `test_gamification` (2 tests) | `gamification.spec.ts` (1) | Có (`/dashboard`, `/progress/summary`, `/gamification/summary`) |
| **M6** | Admin Portal | `test_case_M6_admin_portal(functional_blackbox).xlsx` | 1 file (6 hàm) | 9 ca `[postgresql]` trong `test_scenario_api.py` | 2 files | `06_M6` (39 req) | `test_admin` (1 test) | `admin-scenarios.spec.ts` (6) | — |

---

## 2. Bảng tổng hợp kết quả thực thi thực tế (Tách theo từng đợt — tránh đếm trùng)

| STT | Đợt kiểm thử / Ticket | Module | Loại kiểm thử | Môi trường | Thời điểm | Công cụ & Phiên bản | Tổng | Passed | Failed | Blocked / Skipped | Pass Rate | Ghi chú / Nguồn |
|---:|---|---|---|---|---|---|---:|---:|---:|---:|---:|---|
| 1 | **M1 API Targeted Suite** | M1 | API / Integration | Local | Ghi nhận trong Excel | Targeted API Suite | 45 | 45 | 0 | 0 | 100.00% | `API_Test_Cases_Auth_Profile_Settings.xlsx` |
| 2 | **SCRUM-36** | M1 | UI / Screen (87 Auto + 44 Manual) | Local (Chrome) | Ghi nhận trong báo cáo | Chrome, Angular 19, Jasmine, Karma | 131 | 131 | 0 | 0 | 100.00% | `SCREEN_TEST_REPORT_SCRUM-36.md` & `Testcase_Screen_Auth_Profile_Settings.xlsx` |
| 3 | **SCRUM-40** | M1 | Functional / Security / UX QA | Local (Win 11, FastAPI 0.143, Angular 19.1) | 2026-11-17 | Manual UX, API, Node.js | 38 *(Dashboard ghi 36)* | 34 *(32)* | 2 | 2 | 94.44% *(94.12%)* | `Test_Report_Authentication_Flow_SCRUM-40.xlsx` — **BUG-001, BUG-002**; 2 Blocked (Sandbox network) |
| 4 | **SCRUM-41** | M1 | Functional / Security QA (Forgot & Reset) | Local (Win 11, Node 20+, Py 3.12, PG16, Redis 7) | 2026-11-24 | Manual + `test_auth_password_reset.js` | 20 | 18 *(Dashboard ghi 17)* | 2 *(3)* | 0 | 90.00% *(85.0%)* | `Test_Report_Forgot_Reset_Password_SCRUM-41.xlsx` — **BUG-003, BUG-004, BUG-005** |
| 5 | **SCRUM-42** | M1 | Functional / UI-UX QA (Profile & Settings) | Local (Chrome 157, Py 3.14/3.12, Angular 19) | 2026-11-24 | Pytest, Jasmine, Karma, HTTPX | 34 | 34 | 0 | 0 | 100.00% | `Test_Report_Profile_System_Settings_SCRUM-42.xlsx` — 0 Bug, 3 Observations |
| 6 | **SCRUM-43** | M2 | Functional / Hardware / UX QA (Onboarding & Mic) | Production (`talkwithmee.vercel.app`) & Local | 2026-11-24 | Chrome 157, Edge, Real Mic, Web Audio API | 22 | 20 | 2 | 0 | 90.91% | `Test_Report_Onboarding_Survey_Mic_Permission_SCRUM-43.xlsx` — **DEF-01, DEF-02** |
| 7 | **SCRUM-44** | M2 | Logic / Flow QA (Placement Test & Level) | Local (Chrome 157, Py 3.14/3.12, Angular 19) | 2026-11-25 | Pytest, HTTPX, Jasmine, Karma | 24 | 24 | 0 | 0 | 100.00% | `Test_Report_Placement_Test_SCRUM-44.xlsx` — 0 Bug, 3 Observations |
| 8 | **SCRUM-45** | M3 | Unit Test (Session State Machine) | Local (Win, Py 3.14.7) | Ghi nhận trong báo cáo | Pytest 9.1.1, pytest-asyncio 1.4.0 | 70 | 70 | 0 | 0 | 100.00% | `SESSION_STATE_MACHINE_TEST_REPORT_SCRUM-45.md` *(Regression kèm Coach+Scoring: 160/160 Pass)* |
| 9 | **SCRUM-46** | M3 | Unit (20) + Integration (5) + Manual (4) | Local (Win 11, PG16, Redis 7, Chrome v131) | 2026-11-24 | Pytest 9.1.1, DevTools WS, pgAdmin 4 | 25 *(+4 manual)* | 25 *(+4)* | 0 | 0 | 100.00% | `WEBSOCKET_REALTIME_STT_TEST_REPORT_SCRUM-46.md` |
| 10 | **SCRUM-47** | M3 | Unit (18) + Manual Web UI (4) | Local (Win 11, Chrome v131, PG16) | 2026-11-24 | Pytest 9.1.1, Ruff 0.17.0, DevTools | 22 | 22 | 0 | 0 | 100.00% | `AI_COACH_BEHAVIOUR_TEST_REPORT_SCRUM-47.md` |
| 11 | **SCRUM-63** | M1–M2 | UI Automation (Selenium WebDriver) | Local (`http://localhost`) | 2026-12-06 | Selenium 4.54.0, Chrome Headless, Pytest 9.1.1 | 18 | 18 | 0 | 0 | 100.00% | `SELENIUM_M1_M2_TEST_REPORT_SCRUM-63.md` (82.38s) |
| 12 | **SCRUM-65** | M1, M3–M5 | Performance / Load Test | Local Docker (`http://localhost:8000/api/v1`) | 2026-12-03 | Grafana k6 `v2.3.0` | 1,917 checks / 1,199 reqs | 1,917 checks | 0 | 0 | 100.00% | `performance_test_report.md` — `p(95) = 183.36 ms < 500 ms`, `error = 0.00%` |
| 13 | **SCRUM-70 (Backend Unit)** | M1–M6 | Unit Test (23 files, 246 hàm → 347 items) | Local (Win 11, Py 3.14.7) | 2026-12-10 | Pytest 9.1.1, pytest-cov 7.1.0 | 347 | 347 | 0 | 0 | 100.00% | `unit_test_report.md` (`unit-results.xml`, Stmt 56%, Branch 26%) |
| 14 | **SCRUM-70 (Frontend Unit)** | M1, M3–M6, Shared | Unit + Component Spec (21 `*.spec.ts`) | Local (Win 11, Angular 19.2.25) | 2026-12-10 | Karma 6.4.4, Jasmine 5.5.0, ChromeHeadless 158 | 132 | 132 | 0 | 0 | 100.00% | `unit_test_report.md` (`frontend-unit-results.txt`, 0.571s) |
| 15 | **SCRUM-71 (Integration)** | M1–M6 | Integration Test (11 files, PG16 + Redis 7) | Local Docker (`postgres:16-alpine`, `redis:7-alpine`) | 2026-12-10 | Pytest 9.1.1, httpx 0.28.1, TestClient | 115 | 115 | 0 | 0 | 100.00% | `integration_test_report.md` (`integration-results.xml`, 43.47s) |
| 16 | **SCRUM-72 (Postman / Newman)** | M1–M6 | API Automation (6 collections, 173 items) | Local Docker (`http://localhost/api/v1`) | 2026-12-11 | Newman `v6.2.3`, Node.js `v24.15.0` | 173 *(429 assert)* | 172 *(428)* | 1 *(1)* | 0 | 99.42% | `api_test_report.md` (`01_M1..06_M6-results.xml`) — **BUG-006** |
| 17 | **SCRUM-73 (Selenium POM)** | M1–M6 | UI Automation POM (8 files, 24 tests) | Local Docker (`http://localhost`) | 2026-12-12 | Selenium 4.54.0, Chrome Headless, Pytest 9.1.1 | 24 | 24 | 0 | 0 | 100.00% | `selenium_test_report.md` (`selenium-results.xml`, 155.47s, 24 PNG) |
| 18 | **SCRUM-73 (Playwright E2E)** | M1–M6 | E2E UI Automation (6 specs, 12 tests) | Local Docker (`http://localhost`) | 2026-12-12 | `@playwright/test 1.55.1`, Chromium 140 | 12 | 0 | 6 | 6 *(Skipped)* | 0.00% | `playwright_test_report.md` (`playwright-results.xml`, 53s, 6 PNG + WebM) |

> **Lưu ý tránh đếm trùng:** Các đợt `API M1`, `SCRUM-36`, `SCRUM-40`, `SCRUM-41`, `SCRUM-42`, `SCRUM-63` và các suite toàn cục `SCRUM-70..73` kiểm thử ở các tầng / thời điểm khác nhau (API, Screen, QA flow, Unit, Integration, Postman, Selenium POM, Playwright). Bảng trên tách biệt từng đợt và **không cộng dồn đơn thuần thành một con số duy nhất gây sai lệch**.

---

## 3. Các hạng mục CÒN THIẾU / BỊ SKIP (tính đến 12/12/2026)

| Hạng mục | Trạng thái | Chi tiết thực tế |
|---|---|---|
| **White-Box Branch Coverage & CFG Report (`T-07`)** | **PENDING (Unblocked by `T-08`)** | `CFG_analysis.xlsx` và 7 sơ đồ `CFG_diagrams/*.png` đã hoàn tất (`SCRUM-69`), `coverage_report/index.html` đã xuất (`SCRUM-70`); chờ Ngân tổng hợp `branch_coverage.xlsx` và `cfg_report.md`. |
| **Playwright Admin E2E (`admin-scenarios.spec.ts`)** | **SKIPPED (6/6)** | Yêu cầu `RUN_ADMIN_E2E=true`, DB tách riêng `talkwithme_admin_e2e` và Python admin CLI cục bộ. |
| **Playwright E2E Selector Maintenance (`e2e/*.spec.ts`)** | **NEEDS UPDATE (6/12 Failed)** | Bị lệch `onboardingGuard` sau register (`auth.spec.ts`), strict mode (`gamification.spec.ts`, `onboarding.spec.ts`) và selector cũ từ Sprint 3/5 (`coach.spec.ts`, `scenarios.spec.ts`), trong khi Selenium POM đã đồng bộ và Pass 24/24. |
| **Kiểm thử trên môi trường Staging** | **CHƯA CÓ DỮ LIỆU** | `TalkWithMe_Staging.postman_environment.json` đang là placeholder; toàn bộ suite `T-08`–`T-14` chạy trên **Local Docker Stack**. |

---

## 4. Tổng hợp lỗi thực tế đã ghi nhận & Xác minh lại trạng thái (8 Defects — xem chi tiết `bug_summary.xlsx`)

| Bug ID | Ticket | Module | Severity | Priority | Status (Xác minh 12/12/2026) | Tóm tắt lỗi |
|---|---|---|---|---|---|---|
| `BUG-001` | SCRUM-40 | M1 — Register | Medium | P2 | **Fixed / Verified** | Chênh lệch validation độ dài Họ và Tên (`schemas.py` đã sửa `min_length=2`) |
| `BUG-002` | SCRUM-40 | M1 — Login / Rate Limit | High | P1 | **Fixed / Verified** | Lệch mã lỗi khóa tài khoản (`auth.service.ts` đã map `TOO_MANY_REQUESTS` sang tiếng Việt) |
| `BUG-003` | SCRUM-41 | M1 — Forgot Password (FE) | Medium | High | **Fixed / Verified** | Thiếu regex validate email (`login.component.ts` `handleForgot()` đã thêm `EMAIL_REGEX.test(email)`) |
| `BUG-004` | SCRUM-41 | M1 — Reset Password (FE) | Low / UX | Medium | **Fixed / Verified** | `mapApiError()` thiếu mapping Reset Password (`auth.service.ts` đã map đủ 4 mã lỗi) |
| `BUG-005` | SCRUM-41 | M1 — Forgot Password (BE) | High | High | **Open** | Endpoint `POST /api/v1/auth/forgot-password` vẫn chưa có Rate Limiting chống spam email |
| `BUG-006` | SCRUM-72 | M1 — Forgot Password (BE) | High | P1 | **Open** | `POST /api/v1/auth/forgot-password` trả `500 Internal Server Error` (`SMTPServerDisconnected` trong `email_sender.py`) khi SMTP thất bại |
| `DEF-01` | SCRUM-43 | M2 — Onboarding Mic Check | High | — *(High)* | **Open** | Thiếu Thanh đo âm lượng (Volume Meter / dB) hiển thị sóng âm thực tế khi kiểm tra mic (`onboarding.component.ts`) |
| `DEF-02` | SCRUM-43 | M2 — Onboarding Mic Check | Medium | — *(Medium)* | **Open** | Thiếu hướng dẫn khôi phục quyền micro trên trình duyệt khi người dùng đã bấm Chặn (Block) |

*(Ngoài 8 defects trên, có 8 ghi nhận cải tiến UI/UX/kỹ thuật `OBS-*` từ SCRUM-42, SCRUM-43, SCRUM-44 và SCRUM-73 được tổng hợp riêng tại sheet `QA_Observations` trong `bug_summary.xlsx`.)*

---

## 5. Tài liệu tổng hợp chi tiết đi kèm
- Bảng thống kê thực thi Excel: [`test_execution_summary.xlsx`](./test_execution_summary.xlsx)
- Bảng tổng hợp lỗi thực tế Excel: [`bug_summary.xlsx`](./bug_summary.xlsx)

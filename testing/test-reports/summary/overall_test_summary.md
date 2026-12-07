# Báo Cáo Tổng Hợp Kết Quả Kiểm Thử Toàn Dự Án — Talk-With-Me

> Tài liệu tổng hợp trung thực 100% từ các nguồn bằng chứng kiểm thử thực tế có trong repository `Talk-With-Me`. **Không tự tạo số liệu Pass/Fail, không tự bịa bug, không cộng gộp trùng lặp giữa các đợt kiểm thử khác nhau.**

---

## 1. Tổng quan phạm vi 6 phân hệ (Full Web)

| Mã | Phân hệ | Black-Box Excel (`testing/test-cases/blackbox/`) | Backend Unit | Backend Integration | Frontend Specs | Postman (`tests/postman/collections/`) | Selenium POM (`tests/selenium/test_cases/`) | Playwright (`e2e/`) | k6 Load |
|---|---|---|---|---|---|---|---|---|---|
| **M1** | Public, Auth, Profile & Settings | 6 file `test_case_M1_*(...).xlsx` *(giữ nguyên bản gốc)* | 10 files (61 hàm) | 4 files (48 hàm) | 11 files | `01_M1` (43 req) | `test_login`, `test_register`, `test_profile_settings_help` (15 tests) | `auth.spec.ts` (1) | Có (`/health`, `/auth/login`, `/me`) |
| **M2** | Onboarding & Placement Test | 2 file `test_case_M2_*(...).xlsx` *(giữ nguyên bản gốc)* | 1 file (14 hàm) | 1 file (8 hàm) | — | `02_M2` (16 req) | `test_onboarding` (3 tests) | `onboarding.spec.ts` (2) | — |
| **M3** | AI Coach, Voice, WS & Scoring | 3 file `test_case_M3_*(...).xlsx` *(giữ nguyên bản gốc)* | 8 files (145 hàm) | 3 files (20 hàm) | 3 files | `03_M3` (21 req) | `test_ai_coach` (2 tests) | `coach.spec.ts` (1) | Có (`/coach/topics`) |
| **M4** | Scenarios & Roleplay | **CHƯA CÓ FILE EXCEL** | 1 file (8 hàm) | 1 file (25 hàm) | 1 file | `04_M4` (22 req) | `test_scenarios` (1 test) | `scenarios.spec.ts` (1) | Có (`/scenarios`) |
| **M5** | Dashboard, Progress & Gamification | **CHƯA CÓ FILE EXCEL** | 2 files (12 hàm) | 2 files (9 hàm) | 1 file | `05_M5` (25 req) | `test_gamification` (2 tests) | `gamification.spec.ts` (1) | Có (`/dashboard`, `/progress/summary`, `/gamification/summary`) |
| **M6** | Admin Portal | **CHƯA CÓ FILE EXCEL** | 1 file (6 hàm) | *(Chưa có file riêng)* | 2 files | `06_M6` (39 req) | `test_admin` (1 test) | `admin-scenarios.spec.ts` (6) | — |

---

## 2. Bảng tổng hợp kết quả thực thi thực tế (Tách theo từng đợt — tránh đếm trùng)

| STT | Đợt kiểm thử / Ticket | Module | Loại kiểm thử | Môi trường | Thời điểm | Công cụ & Phiên bản | Tổng | Passed | Failed | Blocked | Pass Rate | Ghi chú / Nguồn |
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

> **Lưu ý tránh đếm trùng:** Các đợt `API M1`, `SCRUM-36`, `SCRUM-40`, `SCRUM-41`, `SCRUM-42`, `SCRUM-63` đều kiểm thử phân hệ **M1** ở các góc độ / thời điểm khác nhau (API, Screen, QA flow, Selenium). Vì vậy bảng trên trình bày tách biệt từng đợt và **không cộng dồn đơn thuần thành một con số duy nhất gây sai lệch**.

---

## 3. Các bộ kiểm thử CHƯA CÓ KẾT QUẢ THỰC THI LƯU TRONG REPO (hoặc bị Blocked)

| Hạng mục | Trạng thái | Chi tiết thực tế |
|---|---|---|
| **SCRUM-40 (`AUTO-01`, `AUTO-02`)** | **BLOCKED (2 cases)** | Selenium & Live Google OAuth popup bị chặn kết nối ra internet do chính sách sandbox tại thời điểm chạy `17/11/2026` *(lưu ý: sau đó Selenium Local đã chạy pass 18/18 ở SCRUM-63 ngày `06/12/2026`)*. |
| **Backend Unit Full Run (`unit-results.xml`)** | **CHƯA CÓ DỮ LIỆU** | 23 files (246 hàm `test_*`) đã có mã nguồn; chưa có JUnit XML kết quả chạy toàn suite lưu trong repo. |
| **Backend Integration Full Run (`integration-results.xml`)** | **CHƯA CÓ DỮ LIỆU** | 11 files (110 hàm `test_*`) đã có mã nguồn; chưa có JUnit XML từ `make test-integration` lưu trong repo. |
| **Postman / Newman Run (`newman-results.xml`)** | **CHƯA CÓ DỮ LIỆU** | 6 collections M1–M6 (138 requests gốc) đã sẵn sàng; chưa có log XML kết quả chạy Newman (cả Local và Staging). |
| **Selenium M3–M6 (`SCRUM-64`)** | **CHƯA CÓ DỮ LIỆU** | 6 test cases M3–M6 đã có mã nguồn (`test_02...` và POM `test_cases/`); chưa có báo cáo thực thi lưu trong repo. |
| **Playwright E2E (`e2e/*.spec.ts`)** | **CHƯA CÓ DỮ LIỆU** | 6 files (12 tests M1–M6) đã có mã nguồn; chưa có báo cáo kết quả chạy lưu trong repo. |
| **White-Box CFG & Branch Coverage** | **CHƯA CÓ DỮ LIỆU** | Chưa có `CFG_analysis.xlsx`, `branch_coverage.xlsx`, `CFG_diagrams/*.png`, `coverage_report/`. |
| **Black-Box Excel M4, M5, M6** | **CHƯA CÓ DỮ LIỆU** | Chưa có file Excel test case chức năng cho M4, M5, M6. |
| **Kiểm thử trên môi trường Staging** | **CHƯA CÓ DỮ LIỆU** | Ngoại trừ SCRUM-43 có kiểm thử một phần trên `talkwithmee.vercel.app`, toàn bộ kết quả còn lại đều chạy trên **Local**. |

---

## 4. Tổng hợp lỗi thực tế đã ghi nhận (7 Defects — xem chi tiết `bug_summary.xlsx`)

| Bug ID | Ticket | Module | Severity | Priority | Status | Tóm tắt lỗi |
|---|---|---|---|---|---|---|
| `BUG-001` | SCRUM-40 | M1 — Register | Medium | P2 | New / Open | Chênh lệch validation độ dài Họ và Tên giữa Frontend (`>= 2`) và Backend (`min_length=1`) |
| `BUG-002` | SCRUM-40 | M1 — Login / Rate Limit | High | P1 | New / Open | Lệch mã lỗi khóa tài khoản (`TOO_MANY_REQUESTS` vs `ACCOUNT_LOCKED`) khiến UI hiện tiếng Anh |
| `BUG-003` | SCRUM-41 | M1 — Forgot Password (FE) | Medium | High | Open | Thiếu regex validate định dạng email trong `handleForgot()` ở Frontend |
| `BUG-004` | SCRUM-41 | M1 — Reset Password (FE) | Low / UX | Medium | Open | `mapApiError()` thiếu mapping các mã lỗi Reset Password (`INVALID_TOKEN`, `TOKEN_EXPIRED`, `TOKEN_ALREADY_USED`, `PASSWORD_TOO_WEAK`) |
| `BUG-005` | SCRUM-41 | M1 — Forgot Password (BE) | High | High | Open | Endpoint `POST /api/v1/auth/forgot-password` thiếu cơ chế Rate Limiting chống spam email |
| `DEF-01` | SCRUM-43 | M2 — Onboarding Mic Check | High | — *(High)* | Open | Thiếu Thanh đo âm lượng (Volume Meter / dB) hiển thị sóng âm thực tế khi kiểm tra mic |
| `DEF-02` | SCRUM-43 | M2 — Onboarding Mic Check | Medium | — *(Medium)* | Open | Thiếu hướng dẫn khôi phục quyền micro trên trình duyệt khi người dùng đã bấm Chặn (Block) |

*(Ngoài 7 defects trên, có 7 ghi nhận cải tiến UI/UX/kỹ thuật `OBS-*` từ SCRUM-42, SCRUM-43, SCRUM-44 được tổng hợp riêng tại sheet `QA_Observations` trong `bug_summary.xlsx`.)*

---

## 5. Tài liệu tổng hợp chi tiết đi kèm
- Bảng thống kê thực thi Excel: [`test_execution_summary.xlsx`](./test_execution_summary.xlsx)
- Bảng tổng hợp lỗi thực tế Excel: [`bug_summary.xlsx`](./bug_summary.xlsx)

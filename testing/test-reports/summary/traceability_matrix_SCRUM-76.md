# Ma Trận Truy Vết & Đối Chiếu Nhất Quán Kiểm Thử (T-16 & T-17 — SCRUM-76)

- **Ngày đối chiếu:** `2026-12-13`
- **Phạm vi:** Đối chiếu bộ Black-box Excel (`M1`–`M6`, 15 file test cases + 1 file audit) và White-box (`CFG_analysis.xlsx`, 7 sơ đồ CFG) với toàn bộ các tầng thực thi tự động (`SCRUM-70..73`), báo cáo tải (`SCRUM-65`), báo cáo tổng hợp (`SCRUM-74`) và danh sách lỗi (`bug_summary.xlsx`).

---

## 1. Đối chiếu độ phủ Black-Box Test Cases M1–M6 với Automation Suites (`T-16`)

| Phân hệ | Tài liệu Black-Box (`testing/test-cases/blackbox/`) | White-Box (`whitebox/`) | Phủ bởi Backend Unit (`SCRUM-70`) | Phủ bởi Integration (`SCRUM-71`) | Phủ bởi Postman/Newman (`SCRUM-72`) | Phủ bởi Selenium POM (`SCRUM-73`) | Phủ bởi Playwright (`SCRUM-73`) & k6 (`SCRUM-65`) | Đánh giá độ phủ |
|---|---|---|---|---|---|---|---|---|
| **M1 — Public, Auth, Profile & Settings** | 6 file gốc (`API`, `Screen UI`, `Viewpoint`, `Auth Flow`, `Forgot/Reset`, `Profile/Settings`) | `M1_login_cfg.png` + `CFG_analysis.xlsx` | 10 files (`61` hàm → `69` items) | 4 files (`52` items) | `01_M1` (`43` items, `73` assertions) | `test_login` (6), `test_register` (4), `test_profile_settings_help` (5) | `auth.spec.ts` (1); k6 (`/health`, `/auth/login`, `/me`) | **Phủ đầy đủ đa tầng** (còn `BUG-005`, `BUG-006` Open ở `/auth/forgot-password`) |
| **M2 — Onboarding & Placement Test** | `onboarding_survey_mic`, `placement_test` (`46` TCs) | `M2_placement_cfg.png` + `CFG_analysis.xlsx` | `test_onboarding_unit.py` (`14` hàm → `22` items) | `test_onboarding_api.py` (`8` items) | `02_M2` (`16` items, `29` assertions) | `test_onboarding.py` (`3` tests, gồm Mic Allow/Deny) | `onboarding.spec.ts` (`2` tests) | **Phủ đầy đủ** (còn `DEF-01`, `DEF-02` Open ở UI Mic Check) |
| **M3 — AI Coach, Voice, WS & Scoring** | `session_state_machine`, `ws_realtime_stt`, `ai_coach_behaviour`, `scoring_engine` (`TC-SC-001..036`, `36` TCs) | `M3_scoring_cfg.png`, `M3_session_cfg.png` | 8 files (`145` hàm → `226` items, Scoring `91%`, State Machine `100%`) | 3 files (`19` items, gồm WS single-use ticket & IDOR `404`) | `03_M3` (`21` items, `62` assertions) | `test_ai_coach.py` (`2` tests với Chrome fake mic) | `coach.spec.ts` (1); k6 (`/coach/topics`) | **Phủ sâu nhất hệ thống** (`coach.spec.ts` cần cập nhật selector UI mới) |
| **M4 — Scenarios & Roleplay** | `test_case_M4_scenarios_roleplay(functional_blackbox).xlsx` (`M4-BB-001..074`, `74` TCs) | `M4_scenario_cfg.png` + `CFG_analysis.xlsx` | `test_scenario_unit.py` (`8` hàm → `12` items) | `test_scenario_api.py` (`18` ca M4) | `04_M4` (`22` items, `63` assertions) | `test_scenarios.py` (`1` test E2E full flow) | `scenarios.spec.ts` (1); k6 (`/scenarios`) | **Phủ đầy đủ** qua Integration + Newman + Selenium POM |
| **M5 — Dashboard, Progress & Gamification** | `test_case_M5_dashboard_gamification(functional_blackbox).xlsx` (`M5-BB-001..084`, `84` TCs) | `M5_gamification_cfg.png` + `CFG_analysis.xlsx` | 2 files (`12` hàm → `12` items) | 2 files (`9` items, gồm mission claim `409` idempotent) | `05_M5` (`32` items, `96` assertions, đã fix setup Roleplay qua REST) | `test_gamification.py` (`2` tests) | `gamification.spec.ts` (1); k6 (3 endpoints) | **Phủ đầy đủ** (`gamification.spec.ts` cần thêm `exact: true` cho strict mode) |
| **M6 — Admin Portal & RBAC** | `test_case_M6_admin_portal(functional_blackbox).xlsx` (`M6-BB-001..094`, `94` TCs) | `M6_admin_cfg.png` + `CFG_analysis.xlsx` | `test_editor_llm_providers.py` (`6` hàm → `6` items) | `9` ca `[postgresql]` trong `test_scenario_api.py` | `06_M6` (`39` items, `106` assertions) | `test_admin.py` (`1` test CRUD + RBAC UI/API `403`) | `admin-scenarios.spec.ts` (`6` tests skip khi thiếu `RUN_ADMIN_E2E`) | **Phủ đầy đủ** qua Postgres `[postgresql]`, Newman `06_M6` và Selenium POM |

---

## 2. Đối chiếu nhất quán số liệu `Component Reports ↔ Summary` (`T-17`)

| Đợt kiểm thử | Nguồn báo cáo thành phần | Tệp bằng chứng XML / Log | Số liệu trên báo cáo thành phần | Số liệu trên `overall_test_summary.md` & `test_execution_summary.xlsx` | Khớp 100% |
|---|---|---|---|---|---|
| **SCRUM-70 (BE Unit)** | `testing/test-reports/unit/unit_test_report.md` | `unit-results.xml`, `coverage_report/` | `347` Passed, `0` Failed, `0` Skipped (`6.36s`) | `347 / 347` Passed (`100.00%`) | **Có** |
| **SCRUM-70 (FE Unit)** | `testing/test-reports/unit/unit_test_report.md` | `frontend-unit-results.txt` | `132` Passed, `0` Failed, `0` Skipped (`0.571s`) | `132 / 132` Passed (`100.00%`) | **Có** |
| **SCRUM-71 (Integration)** | `testing/test-reports/integration/integration_test_report.md` | `integration-results.xml` | `115` Passed, `0` Failed, `0` Skipped (`43.47s`) | `115 / 115` Passed (`100.00%`) | **Có** |
| **SCRUM-72 (Postman/Newman)** | `testing/test-reports/api/api_test_report.md` | `01_M1..06_M6-results.xml` | `172/173` items (`428/429` assertions), `1` Fail (`BUG-006`) | `172/173` items (`99.42%`), `1` Fail (`BUG-006`) | **Có** |
| **SCRUM-73 (Selenium POM)** | `testing/test-reports/ui/selenium_test_report.md` | `selenium-results.xml`, 24 PNG | `24` Passed, `0` Failed, `0` Blocked (`155.47s`) | `24 / 24` Passed (`100.00%`) | **Có** |
| **SCRUM-73 (Playwright E2E)** | `testing/test-reports/ui/playwright_test_report.md` | `playwright-results.xml`, 6 PNG, WebM | `0` Passed, `6` Failed, `6` Skipped (`53s`) | `0` Passed, `6` Failed, `6` Skipped (`0.00%`) | **Có** |
| **SCRUM-65 (k6 Load)** | `testing/test-reports/performance/performance_test_report.md` | `k6-summary.json`, PNG | `1,917` checks (`1,199` reqs), `p(95)=183.36ms`, `0.00%` error | `1,917 / 1,917` checks (`100.00%`) | **Có** |

- **Kiểm tra đếm trùng:** Toàn bộ 18 dòng trong `overall_test_summary.md` và `test_execution_summary.xlsx` tách biệt theo từng đợt chạy và tầng kiểm thử (`SCRUM-36`, `SCRUM-40..47`, `SCRUM-63`, `SCRUM-65`, `SCRUM-70..73`), không cộng gộp trùng lặp.

---

## 3. Truy vết Bug ID (`Test Case / Wave ↔ Bug Summary ↔ Mã nguồn`)

| Bug ID | Nguồn phát hiện (TC / Request / Wave) | Module | Trạng thái (`12/12/2026`) | Vị trí xác minh trong mã nguồn |
|---|---|---|---|---|
| `BUG-001` | `SCRUM-40` (Register Full Name length) | M1 — Register | **Fixed / Verified** | `backend/app/models/schemas.py` (`RegisterRequest.full_name` đặt `min_length=2`) |
| `BUG-002` | `SCRUM-40` (Login Rate Limit error message) | M1 — Login | **Fixed / Verified** | `frontend/src/app/core/services/auth.service.ts` (`mapApiError` đã map `TOO_MANY_REQUESTS`) |
| `BUG-003` | `SCRUM-41` (`handleForgot` email validation) | M1 — Forgot Password (FE) | **Fixed / Verified** | `frontend/src/app/features/auth/login.component.ts` (`handleForgot()` đã check `EMAIL_REGEX.test(email)`) |
| `BUG-004` | `SCRUM-41` (`mapApiError` Reset Password codes) | M1 — Reset Password (FE) | **Fixed / Verified** | `frontend/src/app/core/services/auth.service.ts` (đã map `INVALID_TOKEN`, `TOKEN_EXPIRED`, `TOKEN_ALREADY_USED`, `PASSWORD_TOO_WEAK`) |
| `BUG-005` | `SCRUM-41` (`/auth/forgot-password` Rate Limit) | M1 — Forgot Password (BE) | **Open** | `backend/app/api/v1/endpoints/auth.py` & `backend/app/services/auth.py` (chưa gắn rate limiter) |
| `BUG-006` | `SCRUM-72` (`01_M1` Request `#18`) | M1 — Forgot Password (BE) | **Open** | `backend/app/core/providers/email_sender.py` (dòng 53, `finally: server.quit()` gây `SMTPServerDisconnected` HTTP 500) |
| `DEF-01` | `SCRUM-43` (Mic Check Volume Meter) | M2 — Onboarding | **Open** | `frontend/src/app/features/onboarding/onboarding.component.ts` (`checkMic()` chưa có Volume Meter / dB) |
| `DEF-02` | `SCRUM-43` (Blocked Mic recovery guide) | M2 — Onboarding | **Open** | `frontend/src/app/features/onboarding/onboarding.component.ts` (`checkMic()` `.catch()` chưa hướng dẫn mở quyền trình duyệt) |

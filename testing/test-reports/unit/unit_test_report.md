# Báo Cáo Unit Testing — Talk-With-Me

> Báo cáo ghi nhận trực tiếp từ đợt thực thi toàn bộ suite Unit Test Backend & Frontend ngày **10/12/2026**, có đầy đủ tệp bằng chứng tại [`results/unit-results.xml`](./results/unit-results.xml), [`results/frontend-unit-results.txt`](./results/frontend-unit-results.txt) và báo cáo HTML Branch Coverage tại [`../whitebox/coverage_report/index.html`](../whitebox/coverage_report/index.html).

---

## 1. Mục tiêu kiểm thử
Kiểm chứng tính đúng đắn của các đơn vị logic độc lập (pure functions, domain services, session state machine, scoring metrics, CEFR/level estimator, chunk matcher, gamification rules, security/JWT, turn-taking policy, Angular guards/interceptors/services/components) ở mức cô lập không phụ thuộc mạng ngoài hay cơ sở dữ liệu thật.

---

## 2. Phạm vi kiểm thử (Phủ 6/6 phân hệ M1–M6)

### A. Backend Unit Tests (`backend/tests/unit/` — 23 file test, 246 hàm `test_*` → 347 test items thực thi)
| Phân hệ | Danh sách file test (số test items thực thi sau parametrize) | Số hàm `test_*` | Số items thực thi |
|---|---|---:|---:|
| **M1 — Public, Auth, Profile & Settings** | `test_health_endpoints.py` (5), `test_health_service.py` (5), `test_security.py` (8), `test_auth_service.py` (16), `test_auth_password_reset.py` (14), `test_rate_limiter.py` (3), `test_user_profile_update.py` (5), `test_core.py` (8), `test_deps.py` (2), `test_repositories.py` (3) | 61 | 69 |
| **M2 — Onboarding & Placement Test** | `test_onboarding_unit.py` (22) | 14 | 22 |
| **M3 — AI Coach, Voice, State Machine & Scoring** | `test_session_state_machine.py` (70), `test_scoring_unit.py` (48), `test_coach_unit.py` (38), `test_ws_realtime_stt.py` (20), `test_cefr_and_pronunciation.py` (19), `test_ai_coach_behaviour.py` (18), `test_voice_endpoints.py` (8), `test_tts_service.py` (5) *(+ `test_scoring_fixtures.py`)* | 145 | 226 |
| **M4 — Scenarios & Roleplay** | `test_scenario_unit.py` (12) | 8 | 12 |
| **M5 — Dashboard, Progress & Gamification** | `test_gamification_unit.py` (9), `test_progress_unit.py` (3) | 12 | 12 |
| **M6 — Admin Portal** | `test_editor_llm_providers.py` (6) | 6 | 6 |
| **Tổng cộng Backend Unit** | **23 file test (+1 file fixture)** | **246 hàm** | **347 items** |

### B. Frontend Unit Specs (`frontend/src/app/**/*.spec.ts` — 21 file spec, 132 `it()` cases)
- **20 file Angular Unit Specs (130 `it()` cases):** `app.component.spec.ts` (2), `admin.guard.spec.ts` (5), `auth.guard.spec.ts` (6), `token.interceptor.spec.ts` (3), `audio-capture.service.spec.ts` (2), `auth.service.spec.ts` (17), `coach-voice.service.spec.ts` (6), `gamification.service.spec.ts` (7), `health-api.service.spec.ts` (4), `pcm-vad-stream.service.spec.ts` (2), `scenario.service.spec.ts` (8), `user.service.spec.ts` (6), `avatar.utils.spec.ts` (4), `admin-scenario.service.spec.ts` (3), `login.component.spec.ts` (13), `register.component.spec.ts` (9), `reset-password.component.spec.ts` (9), `health-check.component.spec.ts` (2), `profile.component.spec.ts` (14), `settings.component.spec.ts` (8).
- **1 file Component Integration Spec chạy chung trong Karma runner (2 `it()` cases):** `health-check.integration.spec.ts` (2) → Tổng cộng Karma thực thi **21 file `*.spec.ts` (132 `it()` cases)**.
- **Script kiểm thử bổ trợ (SCRUM-41):** `frontend/tests/test_auth_password_reset.js`.

---

## 3. Môi trường kiểm thử
- **Môi trường:** Local Development — Windows 11 x64 (`hostname: LAPTOP-PHY2512`).
- **Backend Runtime:** Python `3.14.7`, FastAPI `0.143.0`, Pydantic `2.14.1`, SQLAlchemy `2.1.4`, `pronouncing 0.3.0`.
- **Frontend Runtime:** Node.js `v24.15.0`, Angular `19.2.25`, Angular CLI `19.2.27`, TypeScript `5.7.3`, Chrome Headless `158.0.0.0`.

---

## 4. Công cụ và phiên bản sử dụng
- **Backend Unit & Coverage:** `pytest 9.1.1`, `pytest-asyncio 1.4.0`, `pytest-cov 7.1.0`, `coverage.py 7.16.2`, `hypothesis 6.170.40`, `schemathesis 4.35.3`.
- **Frontend Unit:** `Karma 6.4.4`, `Jasmine 5.5.0`, `karma-chrome-launcher 3.2.0` (`ChromeHeadless`).

---

## 5. Quy trình thực hiện
```powershell
# 1. Cài đặt đầy đủ dependencies Backend
pip install -r backend/requirements-dev.txt

# 2. Chạy toàn bộ Backend Unit Tests + xuất JUnit XML & HTML Branch Coverage
cd backend
python -m pytest tests/unit -v `
  --junitxml=../testing/test-reports/unit/results/unit-results.xml `
  --cov=app --cov-branch `
  --cov-report=html:../testing/test-reports/whitebox/coverage_report `
  --cov-report=term-missing

# 3. Chạy toàn bộ Frontend Unit Tests bằng Karma + ChromeHeadless và lưu log
cd ../frontend
npm run test -- --watch=false --browsers=ChromeHeadless 2>&1 | `
  Tee-Object -FilePath ../testing/test-reports/unit/results/frontend-unit-results.txt
```

---

## 6. Kết quả thực tế

### A. Kết quả chạy toàn bộ Suite hiện tại (10/12/2026)

| Hạng mục | Thời điểm chạy (UTC+7) | Môi trường | Tổng thực thi | Passed | Failed | Skipped / Blocked | Tỷ lệ Pass | Thời gian chạy | Tệp bằng chứng |
|---|---|---|---:|---:|---:|---:|---:|---:|---|
| **Full Backend Unit Suite (23 files)** | `2026-12-10 21:59:14` | Local (Python 3.14.7, Pytest 9.1.1) | **347** | **347** | **0** | **0** | **100.00%** | `6.36s` | [`results/unit-results.xml`](./results/unit-results.xml) |
| **Full Frontend Unit Suite (21 specs)** | `2026-12-10 22:01:58` | Local (Angular 19.2.25, ChromeHeadless 158) | **132** | **132** | **0** | **0** | **100.00%** | `0.571s` | [`results/frontend-unit-results.txt`](./results/frontend-unit-results.txt) |
| **Tổng cộng đợt chạy Full Unit (BE + FE)** | `2026-12-10` | Local Development | **479** | **479** | **0** | **0** | **100.00%** | `~6.93s` | `results/` |

### B. Tóm tắt độ phủ mã nguồn & nhánh Backend từ đợt chạy Unit (`coverage.py v7.16.2`)
- **Báo cáo HTML chi tiết:** [`../whitebox/coverage_report/index.html`](../whitebox/coverage_report/index.html)
- **Tổng quan toàn `backend/app/` (chỉ tính riêng tầng Unit Test cô lập, chưa gộp Integration Test):**
  - **Statement Coverage:** `4,843 / 8,635` câu lệnh (**`56%`**, `3,792` missed, `113` excluded).
  - **Branch Coverage:** `473 / 1,806` nhánh (**`26%`**, `127` partial branches).
  - **Combined Coverage (Statements + Branches):** `5,316 / 10,441` (**`51%`**).
- **Độ phủ trên các module logic thuần (Pure Domain Logic — mục tiêu trọng tâm của Unit Test):**
  - `app/services/session_state_machine.py`: **100%** (43 stmts, 4 branches)
  - `app/services/tts.py`: **100%** (17 stmts, 4 branches)
  - `app/services/health.py`: **100%** (15 stmts, 0 branches)
  - `app/services/topic_ranking.py`: **93%** (40 stmts, 18 branches)
  - `app/services/scoring/metrics.py`: **91%** (208 stmts, 78 branches)
  - `app/services/turn_taking_policy.py`: **90%** (34 stmts, 16 branches)
  - `app/services/level_estimator.py`: **87%** (101 stmts, 40 branches)
  - `app/services/cefr_estimator.py`: **86%** (120 stmts, 66 branches)
  - `app/services/chunk_matcher.py`: **84%** (112 stmts, 44 branches)

### B.2. Tóm tắt độ phủ mã nguồn Frontend (`ng test --code-coverage`, Karma + Istanbul — `13/12/2026`)
- **Kết quả chạy:** `132 / 132 SUCCESS` (`0.538s`, lưu trong [`results/frontend-unit-results.txt`](./results/frontend-unit-results.txt)).
- **Coverage Summary toàn `frontend/src/app/`:**
  - **Statements:** `51.46%` (`1,001 / 1,945`)
  - **Branches:** `31.40%` (`271 / 863`)
  - **Functions:** `43.33%` (`169 / 390`)
  - **Lines:** `52.56%` (`921 / 1,752`)
  *(Theo `AGENTS.md §10`, Frontend tập trung Unit Test cho guards, interceptors, services và form logic; các component UI thuần trình bày được kiểm thử bằng Selenium POM và Playwright E2E.)*

### C. Đối chiếu các đợt chạy Unit riêng lẻ trước đây *(tham chiếu lịch sử, không cộng gộp trùng với mục A)*
- **SCRUM-45:** `test_session_state_machine.py` — 70/70 Passed (`0.12s`); Regression kèm Coach + Scoring — 160/160 Passed (`0.23s`).
- **SCRUM-46:** `test_ws_realtime_stt.py` — 20/20 Passed (`0.04s`).
- **SCRUM-47:** `test_ai_coach_behaviour.py` — 18/18 Passed (`0.06s`).

---

## 7. Số lượng Pass, Fail, Blocked
- **Backend Unit Tests:** `347 Passed`, `0 Failed`, `0 Errors`, `0 Skipped / Blocked`.
- **Frontend Unit Tests:** `132 Passed`, `0 Failed`, `0 Skipped / Blocked`.
- **Tổng hợp toàn tầng Unit (không trùng lặp):** **`479 Passed` / `479 Executed` (`100.00%`), `0 Failed`, `0 Blocked`.**

---

## 8. Lỗi phát hiện
- **0 lỗi chức năng (0 Failures / 0 Errors)** trên toàn bộ 479 unit test items thực thi ở phiên bản code hiện tại.
- **Ghi nhận kỹ thuật nhỏ (Warning không ảnh hưởng kết quả):**
  - `DeprecationWarning` từ thư viện `passlib/handlers/argon2.py` khi truy cập `argon2.__version__` trên Python `3.14.7` (1 warning ở `test_reset_password_service_success`).

---

## 9. Đánh giá và nhận xét
- Toàn bộ **23 file Backend Unit** (347 test items) và **21 file Frontend Spec** (132 `it()` cases) đều vận hành ổn định, tốc độ thực thi nhanh (`6.36s` cho Backend và `0.571s` cho Frontend) và đạt tỷ lệ **Pass 100%**.
- Các module nghiệp vụ cốt lõi đòi hỏi độ tin cậy cao theo `AGENTS.md §10` (State Machine `100%`, Scoring Metrics `91%`, Turn-Taking `90%`, Topic Ranking `93%`, Level/CEFR Estimator `86%–87%`) đều đạt độ phủ câu lệnh và phủ nhánh rất tốt.
- Thư mục [`testing/test-reports/whitebox/coverage_report/`](../whitebox/coverage_report/) đã được xuất đầy đủ từ `pytest-cov --cov-branch`, sẵn sàng bàn giao trực tiếp cho nhiệm vụ tổng hợp White-box Branch Coverage (`T-07`).

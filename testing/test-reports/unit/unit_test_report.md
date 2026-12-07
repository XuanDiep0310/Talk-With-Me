# Báo Cáo Unit Testing — Talk-With-Me

> Nguồn tổng hợp thực tế từ mã nguồn `backend/tests/unit/`, `frontend/src/app/**/*.spec.ts`, `frontend/tests/test_auth_password_reset.js` và các báo cáo đã ghi nhận (`docs/SESSION_STATE_MACHINE_TEST_REPORT_SCRUM-45.md`, `docs/WEBSOCKET_REALTIME_STT_TEST_REPORT_SCRUM-46.md`, `docs/AI_COACH_BEHAVIOUR_TEST_REPORT_SCRUM-47.md`, `docs/SCREEN_TEST_REPORT_SCRUM-36.md`).

---

## 1. Mục tiêu kiểm thử
Kiểm chứng tính đúng đắn của các đơn vị logic độc lập (pure functions, service, state machine, scoring engine, gamification rules, security/JWT, turn-taking policy, Angular guards/interceptors/services/components) ở mức cô lập không phụ thuộc mạng ngoài.

## 2. Phạm vi kiểm thử (Phủ 6/6 phân hệ M1–M6)

### A. Backend Unit Tests (`backend/tests/unit/` — 23 file test, 246 hàm `test_*`)
| Phân hệ | Danh sách file test | Số hàm `test_*` |
|---|---|---:|
| **M1 — Public, Auth, Profile & Settings** | `test_health_endpoints.py` (5), `test_health_service.py` (5), `test_security.py` (8), `test_auth_service.py` (9), `test_auth_password_reset.py` (14), `test_rate_limiter.py` (4), `test_user_profile_update.py` (3), `test_core.py` (8), `test_deps.py` (2), `test_repositories.py` (3) | 61 |
| **M2 — Onboarding & Placement Test** | `test_onboarding_unit.py` (14) | 14 |
| **M3 — AI Coach, Voice, State Machine & Scoring** | `test_session_state_machine.py` (40 hàm / 70 cases parametrized), `test_ws_realtime_stt.py` (20), `test_ai_coach_behaviour.py` (18), `test_coach_unit.py` (12), `test_scoring_unit.py` (25), `test_cefr_and_pronunciation.py` (19), `test_tts_service.py` (5), `test_voice_endpoints.py` (6), `test_scoring_fixtures.py` (fixtures) | 145 |
| **M4 — Scenarios & Roleplay** | `test_scenario_unit.py` (8) | 8 |
| **M5 — Dashboard, Progress & Gamification** | `test_gamification_unit.py` (9), `test_progress_unit.py` (3) | 12 |
| **M6 — Admin Portal** | `test_editor_llm_providers.py` (6) | 6 |
| **Tổng cộng Backend Unit** | **23 file test (+1 fixture file)** | **246 hàm** |

### B. Frontend Unit Tests (`frontend/src/app/**/*.spec.ts` — 20 file unit spec + 1 script Node.js)
- **20 file Angular Unit Specs (130 `it()` cases):** `app.component.spec.ts` (2), `admin.guard.spec.ts` (5), `auth.guard.spec.ts` (6), `token.interceptor.spec.ts` (3), `audio-capture.service.spec.ts` (2), `auth.service.spec.ts` (17), `coach-voice.service.spec.ts` (6), `gamification.service.spec.ts` (7), `health-api.service.spec.ts` (4), `pcm-vad-stream.service.spec.ts` (2), `scenario.service.spec.ts` (8), `user.service.spec.ts` (6), `avatar.utils.spec.ts` (4), `admin-scenario.service.spec.ts` (3), `login.component.spec.ts` (13), `register.component.spec.ts` (9), `reset-password.component.spec.ts` (9), `health-check.component.spec.ts` (2), `profile.component.spec.ts` (14), `settings.component.spec.ts` (8). *(Lưu ý: `health-check.integration.spec.ts` gồm 2 `it()` cases được phân loại sang Integration Test).*
- **Script kiểm thử logic Forgot/Reset Frontend:** `frontend/tests/test_auth_password_reset.js` (dùng trong đợt kiểm thử SCRUM-41).

## 3. Môi trường kiểm thử
- **Môi trường:** Local Development (Windows 11 x64).
- **Backend Runtime (theo log thực thi đã ghi nhận):** Python `3.14.7` / `3.12`, Pytest `9.1.1`, `pytest-asyncio 1.4.0`, `pytest-cov 7.1.0`, `ruff`.
- **Frontend Runtime:** Node.js `22`, Angular `19`, Jasmine, Karma (`ChromeHeadless`).

## 4. Công cụ sử dụng
- Backend: `pytest`, `pytest-asyncio`, `pytest-cov`, `ruff`, `mypy`.
- Frontend: `Karma`, `Jasmine`, `Node.js` (cho `test_auth_password_reset.js`).

## 5. Quy trình thực hiện
```powershell
# Backend full unit test + JUnit XML
cd backend
pytest tests/unit -v --junitxml=../testing/test-reports/unit/results/unit-results.xml

# Frontend unit test
cd frontend
npm run test -- --watch=false --browsers=ChromeHeadless
```

## 6. Kết quả thực tế đã ghi nhận trong repository

| Đợt chạy / Ticket | Phạm vi Unit Test | Ngày chạy | Môi trường | Tổng | Passed | Failed | Blocked | Thời gian | Nguồn minh chứng |
|---|---|---|---:|---:|---:|---:|---:|---:|---|
| **SCRUM-45** | `test_session_state_machine.py` (M3) | Ghi nhận tại báo cáo SCRUM-45 | Local (Pytest 9.1.1) | 70 | 70 | 0 | 0 | 0.12s | `docs/SESSION_STATE_MACHINE_TEST_REPORT_SCRUM-45.md` |
| **SCRUM-45 (Regression)** | `test_session_state_machine.py` (70) + `test_coach_unit.py` (38) + `test_scoring_unit.py` (52) | Ghi nhận tại báo cáo SCRUM-45 | Local (Pytest 9.1.1) | 160 | 160 | 0 | 0 | 0.23s | `docs/SESSION_STATE_MACHINE_TEST_REPORT_SCRUM-45.md` |
| **SCRUM-46** | `test_ws_realtime_stt.py` (M3) | 2026-11-24 | Local (Pytest 9.1.1) | 20 | 20 | 0 | 0 | 0.04s | `docs/WEBSOCKET_REALTIME_STT_TEST_REPORT_SCRUM-46.md` |
| **SCRUM-47** | `test_ai_coach_behaviour.py` (M3) | 2026-11-24 | Local (Pytest 9.1.1) | 18 | 18 | 0 | 0 | 0.06s | `docs/AI_COACH_BEHAVIOUR_TEST_REPORT_SCRUM-47.md` |
| **Full Backend Suite (`results/unit-results.xml`)** | Toàn bộ 23 file `backend/tests/unit/` | **CHƯA CÓ DỮ LIỆU** | — | — | — | — | — | — | Chưa có file XML kết quả chạy toàn bộ suite trên repo *(trên máy hiện tại thiếu package `pronouncing` trong Python toàn cục khi thử chạy)* |
| **Frontend Suite (Karma/Jasmine)** | 20 file `*.spec.ts` (130 `it()`) | **CHƯA CÓ FILE LOG XML/JSON** | — | — | — | — | — | — | Có tham chiếu trong `docs/SCREEN_TEST_REPORT_SCRUM-36.md` (các case Automation pass) nhưng chưa lưu file XML kết quả |

## 7. Số lượng Pass, Fail, Blocked
- Chỉ thống kê từ các đợt chạy có log thực tế trong repo (không tự cộng gộp phần chưa xuất log):
  - Các đợt chạy Unit Test đã có log (`SCRUM-45` Regression 160 + `SCRUM-46` 20 + `SCRUM-47` 18 = **198 cases riêng lẻ không trùng**): **198 Passed, 0 Failed, 0 Blocked**.
  - Toàn bộ 23 file Backend Unit Tests và 20 file Frontend Unit Specs: **CHƯA CÓ FILE KẾT QUẢ TỔNG HỢP (`unit-results.xml`)**.

## 8. Lỗi phát hiện
- **0 lỗi** trong các đợt chạy Unit Test tự động đã ghi nhận (`SCRUM-45`, `SCRUM-46`, `SCRUM-47`).
- Lưu ý: Script `frontend/tests/test_auth_password_reset.js` (SCRUM-41) được viết để kiểm tra và xác nhận thực tế các lỗi `BUG-003`, `BUG-004` ở `LoginComponent.handleForgot()` và `AuthService.mapApiError()`.

## 9. Đánh giá và nhận xét
- Bộ mã nguồn Unit Test đã phủ rộng cả 6 phân hệ Backend (246 hàm `test_*`) và Frontend (130 `it()` cases), đặc biệt dày dặn ở M3 (State Machine, Realtime STT, AI Coach Behaviour, Scoring).
- **Việc cần làm tiếp:** Cài đặt đầy đủ `backend/requirements-dev.txt` (trong virtualenv/Docker) và chạy toàn bộ `pytest tests/unit --junitxml=...` để xuất file `testing/test-reports/unit/results/unit-results.xml` làm minh chứng đầy đủ cho báo cáo BTL.

# Báo Cáo Integration Testing — Talk-With-Me

> Nguồn tổng hợp thực tế từ mã nguồn `backend/tests/integration/`, `frontend/src/app/features/health/health-check.integration.spec.ts`, `docs/WEBSOCKET_REALTIME_STT_TEST_REPORT_SCRUM-46.md` và `docs/testing/test-cases/API_Test_Cases_Auth_Profile_Settings.xlsx`.

---

## 1. Mục tiêu kiểm thử
Kiểm chứng sự phối hợp giữa các tầng API router → service → repository → cơ sở dữ liệu PostgreSQL 16 / Redis 7 thật (cùng WebSocket `TestClient` và provider Fake), xác minh phân quyền, tính idempotent, transaction và hợp đồng API.

## 2. Phạm vi kiểm thử

### A. Backend Integration Tests (`backend/tests/integration/` — 11 file test, 110 hàm `test_*`)
| Phân hệ | File Integration Test | Số hàm `test_*` |
|---|---|---:|
| **M1 — Public, Auth, Profile & Settings** | `test_health_api.py` (4), `test_auth_api.py` (22), `test_profile_api.py` (12), `test_settings_api.py` (10) | 48 |
| **M2 — Onboarding & Placement Test** | `test_onboarding_api.py` (8) | 8 |
| **M3 — AI Coach, WebSocket & Scoring** | `test_coach_api.py` (8), `test_scoring_api.py` (7), `test_ws_session_integration.py` (5) | 20 |
| **M4 — Scenarios & Roleplay** | `test_scenario_api.py` (25) | 25 |
| **M5 — Dashboard, Progress & Gamification** | `test_gamification_api.py` (5), `test_upgrade_flows_api.py` (4) | 9 |
| **M6 — Admin Portal** | *(Chưa có file integration test riêng trong `backend/tests/integration/`)* | 0 |
| **Tổng cộng Backend Integration** | **11 file test** | **110 hàm** |

### B. Frontend Integration Spec
- `frontend/src/app/features/health/health-check.integration.spec.ts` (2 `it()` cases — kiểm tra tích hợp component với API health).

## 3. Môi trường kiểm thử
- **Môi trường:** Local Development (Docker Compose Test: `docker-compose.test.yml` với PostgreSQL 16 & Redis 7, hoặc SQLite Async cho một số test Auth/WS).
- **CI Pipeline:** `.github/workflows/ci.yml` job `integration-tests-backend` (chạy trên Ubuntu `ubuntu-latest` với `postgres:16-alpine` & `redis:7-alpine`).

## 4. Công cụ sử dụng
- `pytest`, `pytest-asyncio`, `httpx.AsyncClient`, FastAPI `TestClient` (WebSocket), Docker Compose (`docker-compose.test.yml`), PostgreSQL 16, Redis 7.

## 5. Quy trình thực hiện
```powershell
# Chạy toàn bộ Backend Integration Tests trong Docker
make test-integration

# Hoặc chạy trực tiếp với Postgres + Redis test đang bật và xuất JUnit XML
cd backend
$env:RUN_INTEGRATION_TESTS="true"
pytest tests/integration -v --junitxml=../testing/test-reports/integration/results/integration-results.xml
```

## 6. Kết quả thực tế đã ghi nhận trong repository

| Đợt chạy / Ticket | Phạm vi | Ngày chạy | Môi trường | Tổng | Passed | Failed | Blocked | Thời gian | Nguồn minh chứng |
|---|---|---|---:|---:|---:|---:|---:|---:|---|
| **SCRUM-46** | `backend/tests/integration/test_ws_session_integration.py` (M3 WebSocket + Ticket + IDOR + Rule 3) | 2026-11-24 | Local (Pytest 9.1.1, Windows 11) | 5 | 5 | 0 | 0 | 0.05s – 0.08s | `docs/WEBSOCKET_REALTIME_STT_TEST_REPORT_SCRUM-46.md` |
| **M1 API Integration Matrix** | 5 nhóm API Auth/Token/Password/Profile/Settings (`API001`–`API005`) | Ghi nhận trong Excel | Local (Targeted API suite) | 45 | 45 | 0 | 0 | — | `docs/testing/test-cases/API_Test_Cases_Auth_Profile_Settings.xlsx` |
| **Full Docker Integration Suite (`results/integration-results.xml`)** | Toàn bộ 11 file `backend/tests/integration/` (110 hàm) | **CHƯA CÓ DỮ LIỆU** | — | — | — | — | — | — | Chưa có file `integration-results.xml` lưu trong repo |

## 7. Số lượng Pass, Fail, Blocked
- Kết quả có bằng chứng lưu trong repo:
  - `SCRUM-46` (`test_ws_session_integration.py`): **5 Passed, 0 Failed, 0 Blocked**.
  - M1 API Targeted Suite (`API_Test_Cases_Auth_Profile_Settings.xlsx`): **45 Passed, 0 Failed, 0 Blocked**.
- Toàn bộ 11 file Integration Suite (`results/integration-results.xml`): **CHƯA CÓ DỮ LIỆU**.

## 8. Lỗi phát hiện
- **0 lỗi** trong 5 Integration TCs của `SCRUM-46` và 45 API cases của M1.

## 9. Đánh giá và nhận xét
- Bộ Integration Test đã phủ tốt M1–M5 (110 hàm test) và đã được tích hợp sẵn trong `.github/workflows/ci.yml`.
- **Điểm cần bổ sung:** (1) Chưa có file integration test riêng cho M6 Admin Portal (`admin_accounts`, `admin_categories`, `admin_scenarios`) trong `backend/tests/integration/`; (2) Cần chạy `make test-integration` và lưu `testing/test-reports/integration/results/integration-results.xml`.

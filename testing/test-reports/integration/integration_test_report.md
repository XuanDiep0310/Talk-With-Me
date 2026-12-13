# Báo Cáo Integration Testing — Talk-With-Me

> Báo cáo ghi nhận trực tiếp từ đợt thực thi toàn bộ suite Backend Integration Tests trên **PostgreSQL 16 + Redis 7 thật (Docker Compose)** ngày **10/12/2026**, có tệp bằng chứng JUnit XML tại [`results/integration-results.xml`](./results/integration-results.xml).

---

## 1. Mục tiêu kiểm thử
Kiểm chứng sự phối hợp đầu-cuối giữa các tầng `API Router → Service → Repository → Cơ sở dữ liệu PostgreSQL 16 / Redis 7` (kèm WebSocket `TestClient` và Fake external providers cho LLM/STT/TTS/Email/Google OAuth), xác minh phân quyền RBAC/IDOR (`401`/`403`/`404`), tính idempotent của sổ cái XP & nhiệm vụ, optimistic locking, transaction rollback và hợp đồng dữ liệu JSON camelCase.

---

## 2. Phạm vi kiểm thử

### A. Backend Integration Tests (`backend/tests/integration/` — 11 file test, 115 test items thực thi)
| Phân hệ | File Integration Test (số items thực thi) | Số items thực thi | Ghi chú phạm vi |
|---|---|---:|---|
| **M1 — Public, Auth, Profile & Settings** | `test_health_api.py` (4), `test_auth_api.py` (22), `test_profile_api.py` (13), `test_settings_api.py` (13) | 52 | Health DB/Redis thật, Register/Login/Refresh/Logout/Reset, Profile, Avatar, Settings |
| **M2 — Onboarding & Placement Test** | `test_onboarding_api.py` (8) | 8 | Onboarding catalog, Preferences, 2-stage Placement Test, Self-level, Complete |
| **M3 — AI Coach, WebSocket & Scoring** | `test_coach_api.py` (8), `test_scoring_api.py` (6), `test_ws_session_integration.py` (5) | 19 | Coach topics/sessions, WS single-use ticket, IDOR 404, Rule 3 no raw audio, Scoring pipeline |
| **M4 — Scenarios & Roleplay *(kèm kịch bản M6 Admin)*** | `test_scenario_api.py` (27) | 27 | Thư viện tình huống, Chunk drill, Roleplay evaluation + **9 ca `[postgresql]` kiểm thử tích hợp M6 Admin** trên schema Postgres 16 thật |
| **M5 — Dashboard, Progress & Gamification** | `test_gamification_api.py` (5), `test_upgrade_flows_api.py` (4) | 9 | Dashboard, Streak theo timezone, Daily Mission claim idempotency, XP ledger, Level upgrade |
| **M6 — Admin Portal** | *(Chưa tách file `test_admin_*.py` riêng)* | *(Gộp trong `test_scenario_api.py`)* | Đã có các bài test tích hợp Admin (optimistic locking, coach topic publish, admin missions/badges, XP/level adjust, analytics, audit cursor, accounts) đặt chung trong `test_scenario_api.py` |
| **Tổng cộng Backend Integration** | **11 file test** | **115 items** | **0 Skipped** khi bật `RUN_INTEGRATION_TESTS=true` |

### B. Frontend Component Integration Spec
- `frontend/src/app/features/health/health-check.integration.spec.ts` (2 `it()` cases — kiểm tra tích hợp component với API `/health`, đã thực thi cùng Karma runner và Pass 2/2, xem thêm tại [`../unit/results/frontend-unit-results.txt`](../unit/results/frontend-unit-results.txt)).

---

## 3. Môi trường kiểm thử
- **Môi trường:** Local Development kết hợp Docker Compose Test (`docker-compose.test.yml`) trên Windows 11 x64 (`hostname: LAPTOP-PHY2512`).
- **Hạ tầng Container thật:**
  - **Database:** `postgres:16-alpine` (`talkwithme_test`, ánh xạ cổng `127.0.0.1:5433 -> 5432`, trạng thái `Healthy`).
  - **Cache / Rate-limit / WS Ticket Store:** `redis:7-alpine` (ánh xạ cổng `127.0.0.1:6380 -> 6379`, DB `1`, trạng thái `Healthy`).
- **Runtime thực thi:** Python `3.14.7`, FastAPI `0.143.0`, SQLAlchemy `2.1.4` + `asyncpg 0.32.0`, `aiosqlite 0.22.1`, `redis-py 8.1.0`.

---

## 4. Công cụ và phiên bản sử dụng
- **Test Runner & HTTP/WS Client:** `pytest 9.1.1`, `pytest-asyncio 1.4.0`, `httpx 0.28.1` (`ASGITransport` + `AsyncClient`), FastAPI/Starlette `TestClient` (WebSocket).
- **Hạ tầng:** Docker Desktop & Docker Compose (`docker-compose.test.yml`).

---

## 5. Quy trình thực hiện
```powershell
# 1. Khởi động PostgreSQL 16 và Redis 7 cô lập cho môi trường test
docker compose -f docker-compose.test.yml up -d --wait postgres-test redis-test

# 2. Thiết lập biến môi trường trỏ vào Postgres 16 (5433) & Redis 7 (6380) và chạy toàn bộ 11 file
cd backend
$env:DATABASE_URL=""; $env:REDIS_URL=""
$env:POSTGRES_HOST="127.0.0.1"; $env:POSTGRES_PORT="5433"
$env:POSTGRES_USER="postgres"; $env:POSTGRES_PASSWORD="postgres"; $env:POSTGRES_DB="talkwithme_test"
$env:REDIS_HOST="127.0.0.1"; $env:REDIS_PORT="6380"; $env:REDIS_DB="1"
$env:RUN_INTEGRATION_TESTS="true"
python -m pytest tests/integration -v `
  --junitxml=../testing/test-reports/integration/results/integration-results.xml

# 3. Dọn dẹp container & volume test sau khi hoàn tất
cd ..
docker compose -f docker-compose.test.yml down -v --remove-orphans
```

---

## 6. Kết quả thực tế

### A. Kết quả chạy toàn bộ Suite hiện tại (10/12/2026)

| Hạng mục | Thời điểm chạy (UTC+7) | Môi trường | Tổng thực thi | Passed | Failed | Skipped / Blocked | Tỷ lệ Pass | Thời gian chạy | Tệp bằng chứng |
|---|---|---|---:|---:|---:|---:|---:|---:|---|
| **Full Backend Integration Suite (11 files)** | `2026-12-10 22:49:00` | Local + Docker (`postgres:16-alpine` & `redis:7-alpine`) | **115** | **115** | **0** | **0** | **100.00%** | `43.47s` | [`results/integration-results.xml`](./results/integration-results.xml) |

### B. Chi tiết kết quả theo từng file test trong `integration-results.xml`

| STT | File Integration Test | Phân hệ | Số items | Passed | Failed | Skipped | Kết quả |
|---:|---|---|---:|---:|---:|---:|---|
| 1 | `test_health_api.py` | M1 | 4 | 4 | 0 | 0 | **100% PASS** *(gồm cả `test_real_database_and_redis_integration`)* |
| 2 | `test_auth_api.py` | M1 | 22 | 22 | 0 | 0 | **100% PASS** |
| 3 | `test_profile_api.py` | M1 | 13 | 13 | 0 | 0 | **100% PASS** |
| 4 | `test_settings_api.py` | M1 | 13 | 13 | 0 | 0 | **100% PASS** |
| 5 | `test_onboarding_api.py` | M2 | 8 | 8 | 0 | 0 | **100% PASS** |
| 6 | `test_coach_api.py` | M3 | 8 | 8 | 0 | 0 | **100% PASS** |
| 7 | `test_scoring_api.py` | M3 | 6 | 6 | 0 | 0 | **100% PASS** |
| 8 | `test_ws_session_integration.py` | M3 | 5 | 5 | 0 | 0 | **100% PASS** |
| 9 | `test_scenario_api.py` | M4 & M6 | 27 | 27 | 0 | 0 | **100% PASS** *(gồm 9 ca `[postgresql]` schema thật)* |
| 10 | `test_gamification_api.py` | M5 | 5 | 5 | 0 | 0 | **100% PASS** |
| 11 | `test_upgrade_flows_api.py` | M5 | 4 | 4 | 0 | 0 | **100% PASS** |
| — | **Tổng cộng** | **M1 – M6** | **115** | **115** | **0** | **0** | **100.00% PASS** |

### C. Đối chiếu các đợt chạy trước đây *(tham chiếu lịch sử, không cộng gộp trùng với mục A)*
- **SCRUM-46 (`24/11/2026`):** `test_ws_session_integration.py` — 5/5 Passed (`0.05s – 0.08s`).
- **M1 API Targeted Matrix:** `test_case_M1_auth_profile_settings(api).xlsx` — 45/45 Passed.

---

## 7. Số lượng Pass, Fail, Blocked
- **Passed:** `115` / `115` (`100.00%`)
- **Failed / Errors:** `0`
- **Skipped / Blocked:** `0` *(cờ `RUN_INTEGRATION_TESTS=true` được bật nên toàn bộ các bài test phụ thuộc PostgreSQL 16 và Redis 7 thật đều được thực thi đầy đủ, không có bài nào bị skip).*

---

## 8. Lỗi phát hiện
- **0 lỗi chức năng hay lỗi tích hợp DB/Redis** trên toàn bộ 115 integration test items thực thi.
- **Lưu ý cấu hình môi trường rút ra khi chạy trên máy Local có sẵn file `backend/.env`:**
  - Nếu trong `backend/.env` có khai báo sẵn `DATABASE_URL` hoặc `REDIS_URL` (ví dụ trỏ tới cloud DB hoặc cổng mặc định `5432`/`6379`), bộ validator `_assemble_database_and_redis_urls` trong `app/core/config.py` sẽ ưu tiên đọc biến URL đó thay vì `POSTGRES_PORT=5433` / `REDIS_PORT=6380`. Vì vậy khi chạy Integration Test từ máy host kết nối vào `docker-compose.test.yml`, cần đặt `$env:DATABASE_URL=""` và `$env:REDIS_URL=""` để đảm bảo kết nối đi đúng vào container test cô lập.

---

## 9. Đánh giá và nhận xét
- Bộ Backend Integration Tests đạt **115/115 Passed (100%)** trên PostgreSQL 16 và Redis 7 thật trong `43.47s`, xác nhận tính toàn vẹn của schema, khóa ngoại, unique constraint idempotency, cô lập dữ liệu theo `user_id` (chống IDOR) và cơ chế optimistic locking.
- **Ghi chú cấu trúc mã nguồn M6:** Mặc dù thư mục `backend/tests/integration/` chưa tách file `test_admin_api.py` riêng lẻ, các luồng tích hợp trọng yếu của **M6 Admin Portal** (CRUD & chống ghi đè đồng thời scenario, xuất bản chủ đề Coach, quản lý điều kiện Mission/Badge, điều chỉnh XP/Level idempotent, thống kê theo ngày địa phương và phân trang cursor Audit/Accounts) đã được kiểm thử đầy đủ trên schema PostgreSQL 16 thật bên trong `test_scenario_api.py`.

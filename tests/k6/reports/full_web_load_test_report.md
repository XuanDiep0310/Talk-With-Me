# Báo cáo Kiểm thử Hiệu năng Toàn Hệ thống Web bằng k6 (SCRUM-65)

- **Dự án:** Talk-With-Me Backend API (`/api/v1`)
- **Công cụ:** Grafana k6 `v2.3.0`
- **Kịch bản kiểm thử:** [`tests/k6/full_web_load_test.js`](../full_web_load_test.js)
- **Dữ liệu kết quả JSON:** [`tests/k6/reports/full_web_load_test.json`](./full_web_load_test.json)
- **Ảnh chụp kết quả k6:** [`tests/k6/reports/k6_result_screenshot.png`](./k6_result_screenshot.png)
- **Ngày thực hiện:** 2026-12-03

---

## 1. Mục tiêu & Môi trường kiểm thử

Đánh giá khả năng phản hồi, độ ổn định và xử lý đồng thời của Backend API Talk-With-Me khi chạy song song hai nhóm người dùng:
1. **Guest (`guest_scenario`)**: Người dùng chưa đăng nhập truy cập `GET /health`.
2. **Learner (`learner_scenario`)**: Người dùng đăng nhập qua `POST /auth/login`, lấy `accessToken` và gọi tuần tự 6 API nghiệp vụ cốt lõi (`/me`, `/dashboard`, `/scenarios`, `/coach/topics`, `/progress/summary`, `/gamification/summary`).

### Cấu hình môi trường chạy thử
- **Backend Base URL (`BASE_URL`):** `http://localhost:8000/api/v1` (Docker container `talkwithme-backend`, Uvicorn + FastAPI)
- **Cơ sở dữ liệu & Cache:** PostgreSQL 16 (`talkwithme-postgres`) & Redis 7 (`talkwithme-redis`)
- **Tài khoản Learner kiểm thử (`LEARNER_EMAIL`):** `k6_learner@talkwithme.vn` (đã hoàn tất onboarding, CEFR `B1`)
- **Lệnh thực thi:**
  ```bash
  k6 run --summary-export=tests/k6/reports/full_web_load_test.json tests/k6/full_web_load_test.js
  ```

### Lưu ý ánh xạ route API (SCRUM-65 vs OpenAPI thực tế)
Theo [`openapi/openapi.json`](../../../openapi/openapi.json) và [`backend/app/api/v1/router.py`](../../../backend/app/api/v1/router.py), toàn bộ endpoint được gắn tiền tố `/api/v1`. Hai endpoint viết gọn trong mô tả ticket được ánh xạ đúng sang endpoint thực tế đang triển khai:
- `/progress` → `/api/v1/progress/summary` (nhóm Progress gồm `/progress/summary`, `/progress/skills`, `/progress/history`, `/progress/learner-model`)
- `/gamification` → `/api/v1/gamification/summary` (nhóm Gamification gồm `/gamification/summary`, `/missions/today`, `/badges`, `/xp-history`)

---

## 2. Cấu hình kịch bản & Ngưỡng đánh giá (Thresholds)

| Kịch bản | Executor | Ramp-up | Steady State | Ramp-down | Peak VUs | API kiểm thử |
|---|---|---:|---:|---:|---:|---|
| `guest_scenario` | `ramping-vus` | 10s | 20s | 5s | 10 | `GET /api/v1/health` |
| `learner_scenario` | `ramping-vus` | 10s | 20s | 5s | 5 | `POST /auth/login` → `GET /me`, `/dashboard`, `/scenarios`, `/coach/topics`, `/progress/summary`, `/gamification/summary` |

- **Ngưỡng thời gian phản hồi:** `http_req_duration: ['p(95)<500']`
- **Ngưỡng tỷ lệ lỗi HTTP:** `http_req_failed: ['rate<0.01']`

---

## 3. Kết quả tổng hợp

| Chỉ số | Giá trị đo được | Ngưỡng yêu cầu | Kết luận |
|---|---:|---:|---|
| **`http_req_duration` (p95)** | **183.36 ms** | `< 500 ms` | **ĐẠT (PASS)** |
| `http_req_duration` (avg / med / p90 / p99 / max) | 43.62 ms / 23.38 ms / 89.75 ms / 292.54 ms / 486.46 ms | — | Tốt |
| **`http_req_failed` (Error Rate)** | **0.00% (0 / 1199)** | `< 1.00%` | **ĐẠT (PASS)** |
| `checks_succeeded` | **100.00% (1917 / 1917)** | 100% | **ĐẠT (PASS)** |
| Tổng số HTTP requests (`http_reqs`) | 1,199 requests (33.71 req/s) | — | — |
| Tổng số vòng lặp (`iterations`) | 622 (526 Guest + 96 Learner), 0 interrupted | — | Ổn định |
| Băng thông (`data_received` / `data_sent`) | 2.4 MB (68 kB/s) / 231 kB (6.5 kB/s) | — | — |

---

## 4. Chi tiết hiệu năng theo từng API

| STT | Endpoint | Metric k6 | Min (ms) | Med (ms) | Avg (ms) | p(90) (ms) | p(95) (ms) | p(99) (ms) | Max (ms) | Tỷ lệ lỗi |
|---:|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | `POST /api/v1/auth/login` | `api_auth_login_duration` | 54.62 | 188.64 | 176.32 | 294.92 | **303.53** | 426.47 | 486.46 | 0.00% |
| 2 | `GET /api/v1/dashboard` | `api_dashboard_duration` | 13.74 | 80.86 | 80.89 | 137.07 | **185.95** | 252.67 | 284.32 | 0.00% |
| 3 | `GET /api/v1/me` | `api_me_duration` | 4.27 | 22.37 | 34.06 | 76.09 | **111.25** | 159.24 | 162.92 | 0.00% |
| 4 | `GET /api/v1/scenarios` | `api_scenarios_duration` | 11.00 | 60.33 | 57.81 | 76.07 | **82.78** | 124.73 | 486.01 | 0.00% |
| 5 | `GET /api/v1/progress/summary` | `api_progress_duration` | 7.18 | 29.46 | 31.23 | 55.04 | **66.99** | 71.44 | 118.31 | 0.00% |
| 6 | `GET /api/v1/coach/topics` | `api_coach_topics_duration` | 9.43 | 37.88 | 35.87 | 58.29 | **60.75** | 71.59 | 88.36 | 0.00% |
| 7 | `GET /api/v1/health` | `api_health_duration` | 0.54 | 10.01 | 19.45 | 39.37 | **56.77** | 130.89 | 303.22 | 0.00% |
| 8 | `GET /api/v1/gamification/summary` | `api_gamification_duration` | 2.78 | 21.61 | 21.98 | 37.60 | **42.88** | 49.51 | 49.54 | 0.00% |

---

## 5. Phân tích các API có thời gian phản hồi cao & Khuyến nghị

Trong lần chạy kiểm thử với tối đa 15 VUs đồng thời (10 Guest + 5 Learner), **không có API nào vi phạm ngưỡng `p(95) < 500ms` hoặc phát sinh lỗi HTTP**. Tuy nhiên, phân tích sâu cho thấy 3 điểm cần lưu ý khi mở rộng tải cao hơn:

1. **`POST /api/v1/auth/login` (`p(95) = 303.53 ms`, `max = 486.46 ms`) — Cao nhất hệ thống**
   - **Nguyên nhân:** Hàm xác thực mật khẩu sử dụng Argon2 (`passlib`) tiêu tốn CPU và phương thức `UserRepository.lock_for_auth` thực hiện `SELECT ... FOR UPDATE` trên bản ghi người dùng trong PostgreSQL, gây tuần tự hóa khi nhiều VU đăng nhập cùng một tài khoản đồng thời trên 1 worker Uvicorn.
   - **Khuyến nghị:** Khi chạy production, cấu hình nhiều Uvicorn worker (`--workers`), tái sử dụng `accessToken`/`refreshToken` ở phía client thay vì đăng nhập lại liên tục, và khi kiểm thử tải đăng nhập ở mức VU cao hơn nên dùng danh sách nhiều tài khoản Learner phân tán.
2. **`GET /api/v1/dashboard` (`p(95) = 185.95 ms`, `max = 284.32 ms`) — Cao thứ hai**
   - **Nguyên nhân:** Tổng hợp dữ liệu từ nhiều bảng (`gamification_profiles`, `sessions`, `session_feedback`, `session_skill_scores`, `user_scenario_progress`).
   - **Khuyến nghị:** Giữ nguyên chỉ mục truy vấn theo `(user_id, created_at)` và cân nhắc cache ngắn hạn trên Redis nếu lưu lượng truy cập dashboard tăng mạnh.
3. **`GET /api/v1/scenarios` (`p(95) = 82.78 ms`, `max = 486.01 ms`)**
   - **Nguyên nhân:** `p(95)` rất tốt nhưng xuất hiện spike `max = 486.01 ms` ở một vài request đồng thời với tác vụ Argon2 login trên cùng tiến trình event-loop đơn của Uvicorn.
   - **Khuyến nghị:** Có thể cache danh mục scenario công khai theo level/category trên Redis và tách tiến độ riêng theo user.

---

## 6. Kết luận nghiệm thu (Acceptance Criteria)

- [x] Tạo file [`tests/k6/full_web_load_test.js`](../full_web_load_test.js) cấu hình linh hoạt qua biến môi trường (`BASE_URL`, `LEARNER_EMAIL`, `LEARNER_PASSWORD`, `GUEST_TARGET_VUS`, `LEARNER_TARGET_VUS`).
- [x] Kịch bản Guest kiểm tra `GET /api/v1/health` và Learner đăng nhập `POST /api/v1/auth/login`, trích xuất `accessToken` và kiểm thử tuần tự 6 API (`/me`, `/dashboard`, `/scenarios`, `/coach/topics`, `/progress/summary`, `/gamification/summary`) chạy song song đồng thời.
- [x] Thiết lập đủ 2 thresholds: `http_req_duration: ['p(95)<500']` và `http_req_failed: ['rate<0.01']`.
- [x] Thực thi bằng `k6 run`, đạt **`p(95) = 183.36 ms`** (< 500 ms) và **`http_req_failed = 0.00%`** (< 1%), **1917/1917 checks passed**.
- [x] Xuất đầy đủ báo cáo JSON (`full_web_load_test.json`), báo cáo đánh giá (`full_web_load_test_report.md`) và ảnh chụp kết quả (`k6_result_screenshot.png`).

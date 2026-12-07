# Báo Cáo Kiểm Thử Hiệu Năng (Performance Testing — k6) — Talk-With-Me

> **Nguồn gốc:** Tổng hợp trực tiếp từ kết quả thực thi thật `SCRUM-65` tại `tests/k6/reports/full_web_load_test_report.md` và `tests/k6/reports/full_web_load_test.json` (đã sao lưu bản sao kết quả sang `testing/test-reports/performance/results/k6-summary.json` và `k6_result_screenshot.png`).

---

## 1. Mục tiêu kiểm thử
Đánh giá khả năng phản hồi, độ ổn định và năng lực xử lý đồng thời của Backend REST API Talk-With-Me (`/api/v1`) khi vận hành song song hai nhóm người dùng thực tế (`guest_scenario` và `learner_scenario`), đối chiếu với các ngưỡng hiệu năng bắt buộc (`p(95) < 500 ms` và tỷ lệ lỗi `< 1%`).

## 2. Phạm vi kiểm thử
- **Kịch bản kiểm thử:** [`tests/k6/full_web_load_test.js`](../../../tests/k6/full_web_load_test.js) *(giữ nguyên hoàn toàn logic tải, số VU, duration và threshold gốc)*.
- **Các nhóm API kiểm thử (8 endpoints phủ M1, M3, M4, M5):**
  1. **Guest (`guest_scenario`, peak 10 VUs):** `GET /api/v1/health`.
  2. **Learner (`learner_scenario`, peak 5 VUs):** `POST /api/v1/auth/login` → `GET /api/v1/me`, `GET /api/v1/dashboard`, `GET /api/v1/scenarios`, `GET /api/v1/coach/topics`, `GET /api/v1/progress/summary`, `GET /api/v1/gamification/summary`.

## 3. Môi trường kiểm thử
- **Môi trường:** Local Docker Compose (`http://localhost:8000/api/v1`).
- **Thành phần hệ thống:** Backend container `talkwithme-backend` (Uvicorn + FastAPI), PostgreSQL 16 (`talkwithme-postgres`), Redis 7 (`talkwithme-redis`).
- **Tài khoản Learner kiểm thử:** `k6_learner@talkwithme.vn` (đã hoàn tất onboarding, CEFR `B1`).
- **Ngày thực hiện:** `2026-12-03`.

## 4. Công cụ sử dụng
- **Grafana k6 `v2.3.0`**.
- **Tệp kết quả gốc:** `testing/test-reports/performance/results/k6-summary.json` và ảnh chụp `testing/test-reports/performance/results/k6_result_screenshot.png`.

## 5. Quy trình thực hiện
```bash
k6 run --summary-export=testing/test-reports/performance/results/k6-summary.json tests/k6/full_web_load_test.js
```

### Cấu hình tải & Ngưỡng (Thresholds)
| Kịch bản | Executor | Ramp-up | Steady State | Ramp-down | Peak VUs |
|---|---|---:|---:|---:|---:|
| `guest_scenario` | `ramping-vus` | 10s | 20s | 5s | 10 |
| `learner_scenario` | `ramping-vus` | 10s | 20s | 5s | 5 |

- **Thresholds:** `http_req_duration: ['p(95)<500']` và `http_req_failed: ['rate<0.01']`.

## 6. Kết quả thực tế

### Tổng hợp toàn hệ thống
| Chỉ số | Giá trị đo được | Ngưỡng yêu cầu | Kết luận |
|---|---:|---:|---|
| **`http_req_duration` (p95)** | **183.36 ms** | `< 500 ms` | **ĐẠT (PASS)** |
| `http_req_duration` (avg / med / p90 / p99 / max) | 43.62 / 23.38 / 89.75 / 292.54 / 486.46 ms | — | Tốt |
| **`http_req_failed` (Error Rate)** | **0.00% (0 / 1,199)** | `< 1.00%` | **ĐẠT (PASS)** |
| **`checks_succeeded`** | **100.00% (1,917 / 1,917)** | `100%` | **ĐẠT (PASS)** |
| Tổng HTTP requests (`http_reqs`) | 1,199 requests (33.71 req/s) | — | Ổn định |
| Tổng vòng lặp (`iterations`) | 622 (526 Guest + 96 Learner), 0 interrupted | — | Ổn định |
| Lưu lượng (`data_received` / `data_sent`) | 2.4 MB (68 kB/s) / 231 kB (6.5 kB/s) | — | — |

### Chi tiết hiệu năng theo từng API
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

## 7. Số lượng Pass, Fail, Blocked
- **Thresholds:** **2 / 2 PASSED** (`http_req_duration p(95) < 500`, `http_req_failed rate < 0.01`).
- **Assertions (`checks`):** **1,917 / 1,917 PASSED** (`0 Failed`, `0 Blocked`).
- **HTTP Requests:** **1,199 thành công**, `0 lỗi`.

## 8. Lỗi phát hiện
- **0 lỗi chức năng / 0 lỗi HTTP** ở mức tải thử nghiệm 15 VUs đồng thời (10 Guest + 5 Learner).

## 9. Đánh giá và nhận xét
- Toàn bộ 8 API đều đạt chuẩn hiệu năng rất tốt (`p(95) = 183.36 ms`, chỉ bằng ~36.7% ngưỡng 500 ms).
- **3 điểm cần chú ý khi tăng tải cao hơn (Production):**
  1. `POST /api/v1/auth/login` (`p95 = 303.53 ms`, `max = 486.46 ms`) cao nhất do băm mật khẩu Argon2 tiêu tốn CPU và khóa `SELECT ... FOR UPDATE` khi nhiều VU đăng nhập cùng 1 tài khoản trên 1 worker Uvicorn. Khuyến nghị chạy nhiều Uvicorn workers và dùng nhiều tài khoản test phân tán.
  2. `GET /api/v1/dashboard` (`p95 = 185.95 ms`) tổng hợp nhiều bảng — nên cân nhắc cache ngắn hạn trên Redis khi lưu lượng tăng.
  3. `GET /api/v1/scenarios` có spike `max = 486.01 ms` khi chạy đồng thời với tác vụ CPU-bound Argon2 trên event-loop đơn — có thể cache danh mục scenario công khai trên Redis.

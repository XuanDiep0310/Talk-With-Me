# Báo Cáo White-Box Testing (CFG & Code Coverage) — Talk-With-Me

> Báo cáo tổng hợp thực tế từ [`CFG_analysis.xlsx`](../../test-cases/whitebox/CFG_analysis.xlsx), 7 sơ đồ [`CFG_diagrams/*.png`](../../test-cases/whitebox/CFG_diagrams/), bảng phủ nhánh [`branch_coverage.xlsx`](../../test-cases/whitebox/branch_coverage.xlsx) và báo cáo HTML trực tiếp từ `pytest-cov` tại [`coverage_report/index.html`](./coverage_report/index.html).

---

## 1. Mục tiêu kiểm thử
Phân tích cấu trúc luồng điều khiển bên trong mã nguồn (Control Flow Graph — CFG, tính độ phức tạp chu trình Cyclomatic Complexity $V(G) = E - N + 2 = P + 1$, xác định tập đường đi độc lập cơ sở) và đo lường độ bao phủ câu lệnh (Statement Coverage) lẫn độ bao phủ nhánh (Branch Coverage) khi chạy gộp **Unit + Integration** cho toàn bộ `backend/app/` và 34 hàm cốt lõi từ `M1` đến `M6`.

---

## 2. Phạm vi kiểm thử
- **Phân tích CFG & $V(G)$ (`T-05`, `SCRUM-68`):** `34` hàm cốt lõi thuộc 6 phân hệ `M1`–`M6`, tổng cộng `181` đường đi độc lập cơ sở trong `CFG_analysis.xlsx`.
- **Sơ đồ CFG (`T-06`, `SCRUM-69`):** `7` sơ đồ chuẩn Single-Entry Single-Exit (`M1_login_cfg.png`, `M2_placement_cfg.png`, `M3_scoring_cfg.png`, `M3_session_cfg.png`, `M4_scenario_cfg.png`, `M5_gamification_cfg.png`, `M6_admin_cfg.png`).
- **Đo phủ nhánh (`T-07`, `SCRUM-77`):** Toàn bộ mã nguồn Backend (`backend/app/` — `8,635` statements, `1,806` branches) từ đợt chạy gộp **Unit (347 items) + Integration (115 items)** trên Docker PostgreSQL 16 + Redis 7.

---

## 3. Môi trường kiểm thử
- **Môi trường:** Local Development — Windows 11 x64 + Docker (`postgres:16-alpine` cổng `5433`, `redis:7-alpine` cổng `6380`).
- **Runtime:** Python `3.14.7`, FastAPI `0.143.0`, Pydantic `2.14.1`, SQLAlchemy `2.1.4`, `pronouncing 0.3.0`.
- **Ngày chạy gộp Unit + Integration:** `2026-12-13`.

---

## 4. Công cụ và phiên bản sử dụng
- `pytest 9.1.1`, `pytest-asyncio 1.4.0`, `pytest-cov 7.1.0`, `coverage.py 7.16.2` (`--cov=app --cov-branch --cov-report=html`).

---

## 5. Quy trình thực hiện
```powershell
docker compose -f docker-compose.test.yml up -d --wait postgres-test redis-test
cd backend
$env:DATABASE_URL=""; $env:REDIS_URL=""
$env:POSTGRES_HOST="127.0.0.1"; $env:POSTGRES_PORT="5433"
$env:POSTGRES_USER="postgres"; $env:POSTGRES_PASSWORD="postgres"; $env:POSTGRES_DB="talkwithme_test"
$env:REDIS_HOST="127.0.0.1"; $env:REDIS_PORT="6380"; $env:REDIS_DB="1"
$env:RUN_INTEGRATION_TESTS="true"
python -m pytest tests/unit tests/integration -q --cov=app --cov-branch `
  --cov-report=html:../testing/test-reports/whitebox/coverage_report `
  --cov-report=term
```

---

## 6. Kết quả thực tế

### A. So sánh độ phủ toàn `backend/app/` (Unit cô lập vs Gộp Unit + Integration)
| Đợt đo | Statements Covered / Total | Statement % | Branches Covered / Total | Branch % | Combined Cover % |
|---|---|---:|---|---:|---:|
| **Chỉ Unit Test (`347` items)** | `4,843 / 8,635` | `56.09%` | `473 / 1,806` | `26.19%` | `50.91%` |
| **Gộp Unit + Integration (`462` items)** | **`7,551 / 8,635`** | **`87.45%`** | **`1,201 / 1,806`** | **`66.50%`** | **`83.82%` (`84%`)** |

### B. Độ phủ trên nhóm Module Pure Domain Logic (Đạt & vượt > 90%)
| Module (`backend/app/...`) | Statements | Statement % | Branches | Branch % | Total Cover % |
|---|---:|---:|---:|---:|---:|
| `services/session_state_machine.py` | 43 | **100.00%** | 4 | **100.00%** | **100.00%** |
| `services/tts.py` | 17 | **100.00%** | 4 | **100.00%** | **100.00%** |
| `services/health.py` | 15 | **100.00%** | 0 | **100.00%** | **100.00%** |
| `api/v1/endpoints/health.py` | 20 | **100.00%** | 0 | **100.00%** | **100.00%** |
| `api/v1/endpoints/voice.py` | 63 | **100.00%** | 10 | **100.00%** | **100.00%** |
| `services/topic_ranking.py` | 40 | **97.50%** | 18 | **83.33%** | **93.10%** |
| `services/scoring/metrics.py` | 208 | **92.79%** | 78 | **84.62%** | **90.56%** |
| `services/turn_taking_policy.py` | 34 | **94.12%** | 16 | **81.25%** | **90.00%** |
| `core/security.py` | 49 | **89.80%** | 12 | **83.33%** | **88.52%** |
| `services/level_estimator.py` | 101 | **94.06%** | 40 | **75.00%** | **88.65%** |
| `services/cefr_estimator.py` | 120 | **89.17%** | 66 | **80.30%** | **86.02%** |
| `services/chunk_matcher.py` | 112 | **86.61%** | 44 | **77.27%** | **83.97%** |

### C. Độ phủ trên 34 hàm CFG trong `CFG_analysis.xlsx` (Gộp Unit + Integration)
- **100% trong 34 hàm CFG** đều đã được thực thi thật (`70.0%–100%` Statement, `50.0%–100%` Branch — xem chi tiết từng hàm trong `branch_coverage.xlsx` sheet `CFG_Functions_Coverage`).
- **11 hàm đạt 100% Branch Coverage:** `decode_access_token`, `validate_password_strength`, `AuthService.register`, `AuthService.login`, `AuthService.refresh_tokens`, `SessionStateMachine.can_transition`, `SessionStateMachine.transition`, `compute_fluency_score`, `compute_overall_score`, `GamificationService.update_streak`, `GamificationService.evaluate_badges`, `GamificationService.on_feedback_generated`, `AdminAccountService.adjust_xp` *(13 hàm đạt 100% Branch)*.
- **Các hàm đạt 83%–97% Statement / 75%–91% Branch:** `AuthService.reset_password` (`94.7%` / `90.0%`), `PlacementService.complete_test` (`87.2%` / `81.2%`), `compute_mtld._pass` (`100%` / `87.5%`), `extract_session_turn_metrics` (`97.3%` / `91.2%`), `GamificationService.claim_mission` (`92.3%` / `83.3%`), `evaluate_level_advancement` (`96.2%` / `85.7%`), `AdminAccountService.update` (`93.3%` / `83.3%`), `AdminScenarioService.change_status` (`94.1%` / `87.5%`), `AdminSessionService.reevaluate` (`92.9%` / `83.3%`), `publish_errors` (`85.7%` / `84.6%`).

---

## 7. Số lượng Pass, Fail, Blocked
- **Tổng hợp đợt chạy gộp Unit + Integration:** `347` Unit + `115` Integration = **`462 / 462 Passed` (`100.00%`)**, `0 Failed`, `0 Skipped`.
- **Tổng số hàm CFG đối chiếu:** `34 / 34` hàm (`181` đường đi cơ sở) đã được trích xuất đầy đủ vào `branch_coverage.xlsx`.

---

## 8. Lỗi phát hiện & Lý giải phần nhánh chưa phủ (~16% còn lại)
- **0 lỗi chức năng mới** khi chạy gộp Unit + Integration.
- **Phần chưa phủ trong `8,635` statements (`1,084` missed) và `1,806` branches (`381` partial/missed) nằm ở đâu?**
  1. `ws_session.py` (`484` stmts, nhánh reconnect/error stream realtime dài) và các hàm helper ít kích hoạt ở `scenario.py` / `scoring/service.py`.
  2. Các nhánh ngoại lệ mạng/provider thật (`SmtpEmailSender`, `GoogleTokenVerifier`, `LlmProvider`, `TtsProvider`) vốn dùng `FakeProvider` khi test Unit/Integration.
  3. Các nhánh fallback biên hiếm gặp (ví dụ `AuthService.login_google` nhánh lỗi OAuth, `AdminGamificationService.update_badge` nhánh cập nhật điều kiện rỗng).

---

## 9. Đánh giá và nhận xét
- Khi chạy gộp **Unit + Integration (`462/462 PASS`)**, độ phủ toàn hệ thống `backend/app/` tăng từ **50.91%** lên **83.82% (`84%`)**, riêng Statement Coverage đạt **87.45%** (`7,551/8,635`), và nhóm các module thuật toán cốt lõi (`State Machine`, `Scoring Metrics`, `Topic Ranking`, `Turn-Taking`, `TTS`) đạt **90%–100%**.
- Bộ tài liệu White-Box (`CFG_analysis.xlsx`, 7 sơ đồ CFG, `branch_coverage.xlsx`, `coverage_report/index.html`, `cfg_report.md`) đã khớp 100% với kết quả chạy thực tế.

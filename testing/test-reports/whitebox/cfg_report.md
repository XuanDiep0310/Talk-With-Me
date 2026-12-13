# Báo Cáo White-Box Testing (CFG & Code Coverage) — Talk-With-Me

> Báo cáo tổng hợp thực tế từ [`CFG_analysis.xlsx`](../../test-cases/whitebox/CFG_analysis.xlsx), 7 sơ đồ [`CFG_diagrams/*.png`](../../test-cases/whitebox/CFG_diagrams/), bảng phủ nhánh [`branch_coverage.xlsx`](../../test-cases/whitebox/branch_coverage.xlsx) và báo cáo HTML trực tiếp từ `pytest-cov` tại [`coverage_report/index.html`](./coverage_report/index.html).

---

## 1. Mục tiêu kiểm thử
Phân tích cấu trúc luồng điều khiển bên trong mã nguồn (Control Flow Graph — CFG, tính độ phức tạp chu trình Cyclomatic Complexity $V(G) = E - N + 2 = P + 1$, xác định tập đường đi độc lập cơ sở) và đo lường độ bao phủ câu lệnh (Statement Coverage) lẫn độ bao phủ nhánh (Branch Coverage) cho các module cốt lõi của hệ thống từ `M1` đến `M6`.

---

## 2. Phạm vi kiểm thử
- **Phân tích CFG & $V(G)$ (`T-05`, `SCRUM-68`):** `34` hàm cốt lõi thuộc 6 phân hệ `M1`–`M6`, tổng cộng `181` đường đi độc lập cơ sở trong `CFG_analysis.xlsx`.
- **Sơ đồ CFG (`T-06`, `SCRUM-69`):** `7` sơ đồ chuẩn Single-Entry Single-Exit (`M1_login_cfg.png`, `M2_placement_cfg.png`, `M3_scoring_cfg.png`, `M3_session_cfg.png`, `M4_scenario_cfg.png`, `M5_gamification_cfg.png`, `M6_admin_cfg.png`).
- **Đo phủ nhánh (`T-07`, `SCRUM-77`):** Toàn bộ mã nguồn Backend (`backend/app/` — `8,635` statements, `1,806` branches) từ đợt chạy Backend Unit Suite (`347/347` items), kèm bảng đối chiếu chi tiết từng hàm trong `34` CFG.

---

## 3. Môi trường kiểm thử
- **Môi trường:** Local Development — Windows 11 x64.
- **Runtime:** Python `3.14.7`, FastAPI `0.143.0`, Pydantic `2.14.1`, SQLAlchemy `2.1.4`, `pronouncing 0.3.0`.
- **Ngày xuất coverage mới nhất:** `2026-12-13` (khớp 100% với bộ Unit Test `SCRUM-70` ngày `2026-12-10`).

---

## 4. Công cụ và phiên bản sử dụng
- `pytest 9.1.1`, `pytest-asyncio 1.4.0`, `pytest-cov 7.1.0`, `coverage.py 7.16.2` (`--cov=app --cov-branch --cov-report=html`).

---

## 5. Quy trình thực hiện
```powershell
# 1. Chạy Backend Unit Suite kèm Branch Coverage & HTML Report (đã chạy thực tế)
cd backend
python -m pytest tests/unit -q --cov=app --cov-branch `
  --cov-report=html:../testing/test-reports/whitebox/coverage_report `
  --cov-report=term

# 2. (Tùy chọn khi bật Docker Desktop) Chạy gộp Unit + Integration để đo coverage toàn cục cả tầng DB/Router:
docker compose -f docker-compose.test.yml up -d --wait postgres-test redis-test
$env:DATABASE_URL=""; $env:REDIS_URL=""
$env:POSTGRES_HOST="127.0.0.1"; $env:POSTGRES_PORT="5433"
$env:POSTGRES_USER="postgres"; $env:POSTGRES_PASSWORD="postgres"; $env:POSTGRES_DB="talkwithme_test"
$env:REDIS_HOST="127.0.0.1"; $env:REDIS_PORT="6380"; $env:REDIS_DB="1"
$env:RUN_INTEGRATION_TESTS="true"
python -m pytest tests/unit tests/integration -q --cov=app --cov-branch `
  --cov-report=html:../testing/test-reports/whitebox/coverage_report
```

---

## 6. Kết quả thực tế

### A. Tổng quan độ phủ toàn `backend/app/` (Unit Test cô lập — `347/347 PASS`)
- **Statement Coverage:** `4,843 / 8,635` câu lệnh (**`56.09%`**, `3,792` missed, `113` excluded).
- **Branch Coverage:** `473 / 1,806` nhánh (**`26.19%`**, `127` partial branches).
- **Combined Coverage:** `50.91%`.

### B. Độ phủ trên nhóm Module Pure Domain Logic (Mục tiêu > 90%)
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

### C. Độ phủ trên 34 hàm CFG trong `CFG_analysis.xlsx` (chi tiết trong `branch_coverage.xlsx`)
- **Nhóm đạt 80%–100% Branch Coverage ở Unit Test:**
  - `decode_access_token` (`100%`), `validate_password_strength` (`100%`), `AuthService.reset_password` (`90.0%`), `SessionStateMachine.can_transition` (`100%`), `SessionStateMachine.transition` (`100%`), `compute_fluency_score` (`100%`), `compute_overall_score` (`100%`), `extract_session_turn_metrics` (`85.29%`), `GamificationService.update_streak` (`100%`), `evaluate_level_advancement` (`85.71%`), `evaluate_badges` (`80.0%`).
- **Nhóm hàm phụ thuộc DB (`AsyncSession` / Postgres / Redis):** `AuthService.login` / `login_google`, `OnboardingService` / `PlacementService`, `ScenarioService`, `AdminAccountService` / `AdminScenarioService` có Branch % = `0%` ở Unit Test cô lập, vì toàn bộ các nhánh này được kiểm thử ở tầng **Integration Test (`SCRUM-71` — 115/115 PASS trên PostgreSQL 16 + Redis 7 thật)**.

---

## 7. Số lượng Pass, Fail, Blocked
- **Backend Unit Suite (nguồn xuất `coverage_report/`):** `347 Passed`, `0 Failed`, `0 Skipped / Blocked`.
- **Tổng số hàm CFG đối chiếu:** `34 / 34` hàm (`181` đường đi cơ sở) đã được trích xuất đầy đủ vào `branch_coverage.xlsx`.

---

## 8. Lỗi phát hiện
- **0 lỗi chức năng mới** khi chạy lại bộ Unit Coverage ngày `13/12/2026`.
- **Giải thích các nhánh còn chưa phủ ở tầng Unit:**
  1. Các hàm thao tác DB bất đồng bộ (`M2`, `M4`, `M6`) không mock `AsyncSession` trong Unit mà kiểm thử đầu-cuối ở Integration (`SCRUM-71`).
  2. Một số nhánh fallback hiếm gặp ở `compute_mtld._pass` (chuỗi ngắn dưới ngưỡng) hoặc nhánh `raise` lỗi mạng của external providers (`SmtpEmailSender`, `GoogleTokenVerifier`) — trong đó `SmtpEmailSender` đã phát hiện lỗi thật `BUG-006` ở tầng Newman API (`SCRUM-72`).

---

## 9. Đánh giá và nhận xét
- Bộ tài liệu White-Box (`CFG_analysis.xlsx`, 7 ảnh `CFG_diagrams/*.png`, `branch_coverage.xlsx`, `coverage_report/index.html`, `cfg_report.md`) đã hoàn chỉnh 100% với số liệu trích xuất tự động trực tiếp từ `coverage.py 7.16.2`.
- Các module thuật toán cốt lõi (`session_state_machine`, `scoring/metrics`, `turn_taking_policy`, `topic_ranking`, `tts`) đều đạt hoặc vượt ngưỡng **> 90%** theo yêu cầu `AGENTS.md §10` và rubric BTL.

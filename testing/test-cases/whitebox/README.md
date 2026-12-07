# White-Box Testing Artifacts — Talk-With-Me

> **Trạng thái hiện tại: CHƯA CÓ DỮ LIỆU**

Qua rà soát toàn bộ dự án `Talk-With-Me`, hiện tại **chưa có** các tài liệu phân tích hộp trắng (White-Box) chính thức trong repository:

| Tệp mục tiêu | Trạng thái | Ghi chú thực tế |
|---|---|---|
| `CFG_analysis.xlsx` | **CHƯA CÓ DỮ LIỆU** | Chưa có bảng phân tích Control Flow Graph (CFG), độ phức tạp Cyclomatic Complexity $V(G)$ và tập đường đi độc lập. |
| `branch_coverage.xlsx` | **CHƯA CÓ DỮ LIỆU** | Chưa có file tổng hợp Branch Coverage; cần chạy `pytest --cov=app --cov-branch` trong môi trường đủ dependency (`backend/requirements-dev.txt`). |
| `CFG_diagrams/` (`M1_login_cfg.png`, `M2_placement_cfg.png`, `M3_scoring_cfg.png`, `M3_session_cfg.png`, `M4_scenario_cfg.png`, `M5_gamification_cfg.png`, `M6_admin_cfg.png`) | **CHƯA CÓ DỮ LIỆU** | Chưa có hình vẽ sơ đồ CFG. |

## Nguồn mã nguồn & Unit Test nền tảng hiện có (tham chiếu để thực hiện White-Box sau)
- **M1 (`backend/app/core/security.py`, `backend/app/services/auth.py`):** Đã có `backend/tests/unit/test_security.py`, `test_auth_service.py`, `test_auth_password_reset.py`.
- **M2 (`backend/app/services/onboarding.py`):** Đã có `backend/tests/unit/test_onboarding_unit.py`.
- **M3 (`backend/app/services/session_state_machine.py`, `backend/app/services/scoring/metrics.py`):** Đã có `backend/tests/unit/test_session_state_machine.py` (70 TCs trong SCRUM-45), `test_scoring_unit.py`, `test_cefr_and_pronunciation.py`.
- **M4 (`backend/app/services/scenario.py`):** Đã có `backend/tests/unit/test_scenario_unit.py`.
- **M5 (`backend/app/services/gamification.py`, `progress.py`):** Đã có `backend/tests/unit/test_gamification_unit.py`, `test_progress_unit.py`.
- **M6 (`backend/app/api/v1/endpoints/admin_*.py`):** Đã có `backend/tests/unit/test_editor_llm_providers.py`, `frontend/src/app/core/guards/admin.guard.spec.ts`.

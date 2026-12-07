# Báo Cáo White-Box Testing (CFG & Code Coverage) — Talk-With-Me

> **Trạng thái hiện tại: CHƯA CÓ DỮ LIỆU**

---

## 1. Mục tiêu kiểm thử
Phân tích cấu trúc bên trong mã nguồn (Control Flow Graph — CFG, tính độ phức tạp chu trình Cyclomatic Complexity $V(G)$, xác định tập đường đi độc lập cơ sở) và đo lường độ bao phủ mã nguồn (Statement & Branch Coverage) cho các hàm logic cốt lõi của Backend (`backend/app/`) và Frontend (`frontend/src/app/`).

## 2. Phạm vi kiểm thử (dự kiến theo cấu trúc mục tiêu)
- Sơ đồ CFG & bảng phân tích đường đi cho 6 phân hệ (`M1_login_cfg.png`, `M2_placement_cfg.png`, `M3_scoring_cfg.png`, `M3_session_cfg.png`, `M4_scenario_cfg.png`, `M5_gamification_cfg.png`, `M6_admin_cfg.png`).
- Báo cáo Branch Coverage (`testing/test-cases/whitebox/branch_coverage.xlsx`) và HTML coverage (`testing/test-reports/whitebox/coverage_report/`).

## 3. Môi trường kiểm thử
- **CHƯA CÓ DỮ LIỆU** *(chưa có lần chạy xuất báo cáo HTML/XML coverage lưu trong repository; trên máy hiện tại Python toàn cục chưa cài đủ `backend/requirements-dev.txt`, cụ thể thiếu `pronouncing`).*

## 4. Công cụ sử dụng (dự kiến)
- `pytest-cov` (`--cov=app --cov-branch --cov-report=html`), `Karma/Istanbul` (Frontend).

## 5. Quy trình thực hiện (khi chạy thu thập dữ liệu thật)
```powershell
# Cài đủ dependency trong môi trường test / Docker
pip install -r backend/requirements-dev.txt

# Chạy Unit + Integration kèm đo Branch Coverage và xuất HTML report
cd backend
pytest tests/unit tests/integration --cov=app --cov-branch --cov-report=html:../testing/test-reports/whitebox/coverage_report --cov-report=term-missing
```

## 6. Kết quả thực tế
- **CFG Analysis (`testing/test-cases/whitebox/CFG_analysis.xlsx`):** **CHƯA CÓ DỮ LIỆU.**
- **CFG Diagrams (`testing/test-cases/whitebox/CFG_diagrams/*.png`):** **CHƯA CÓ DỮ LIỆU.**
- **Branch Coverage (`testing/test-cases/whitebox/branch_coverage.xlsx` & `coverage_report/`):** **CHƯA CÓ DỮ LIỆU.**

## 7. Số lượng Pass, Fail, Blocked
- **CHƯA CÓ DỮ LIỆU.** *(Lưu ý: Các unit test bảo vệ logic cốt lõi như `test_session_state_machine.py` [70/70 Passed], `test_scoring_unit.py` [52/52 Passed], `test_ws_realtime_stt.py` [20/20 Passed], `test_ai_coach_behaviour.py` [18/18 Passed] đã tồn tại và ghi nhận tại `testing/test-reports/unit/unit_test_report.md`, nhưng số liệu phủ nhánh `% Branch Coverage` cụ thể chưa được xuất lưu.)*

## 8. Lỗi phát hiện
- **CHƯA CÓ DỮ LIỆU.**

## 9. Đánh giá và nhận xét
- Tài liệu White-box (CFG, $V(G)$, Branch Coverage HTML/Excel) là hạng mục còn thiếu dữ liệu thực tế trong repository hiện tại.
- Không tự bịa số liệu % coverage hoặc sơ đồ giả; cần chạy thực tế `pytest --cov=app --cov-branch` trong môi trường Docker/virtualenv đủ thư viện rồi cập nhật vào thư mục này.

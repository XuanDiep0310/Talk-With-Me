# Biên Bản Nghiệm Thu Hồ Sơ Kiểm Thử (T-18 — SCRUM-75)

- **Ngày kiểm tra:** `2026-12-12`
- **Phạm vi:** Toàn bộ thư mục `testing/` và `tests/` trên `origin/develop` cùng các nhánh thực thi `test/SCRUM-70` đến `test/SCRUM-74`.
- **Trạng thái nghiệm thu tổng thể:** **ĐẠT ĐIỀU KIỆN BÀN GIAO (CONDITIONAL PASS — chỉ còn `T-07` của Ngân cần hoàn tất sau khi merge `SCRUM-70..74`).**

---

## 1. Kiểm tra tính toàn vẹn tệp tin (`testing/` & `tests/`)

| Hạng mục kiểm tra | Phạm vi | Kết quả | Chi tiết |
|---|---|---|---|
| **File tạm Office (`~$*.xlsx`)** | Toàn repository | **0 file** | Sạch sẽ, không còn file lock/tạm |
| **Excel Workbooks (`.xlsx`)** | `testing/` (19 files trên `develop`, gồm `test_execution_summary.xlsx`, `bug_summary.xlsx`, Black-box M1–M6, `CFG_analysis.xlsx`) | **19/19 hợp lệ** | Đọc mở thành công bằng `openpyxl` |
| **JSON Files (`.json`)** | `testing/` & `tests/` (9 files: k6 summary, 6 Postman collections, 2 Postman environments) | **9/9 hợp lệ** | Parse chuẩn `json.loads()` |
| **JUnit XML (`*.xml`)** | `test/SCRUM-70` (1), `test/SCRUM-71` (1), `test/SCRUM-72` (6), `test/SCRUM-73` (2) | **10/10 hợp lệ** | Parse chuẩn `xml.etree.ElementTree` |
| **PNG Images (`*.png`)** | `testing/` & `tests/` (7 CFG diagrams + 1 k6 screenshot + 1 `sample_avatar.png` 70B + 30 UI screenshots trên `test/SCRUM-73`) | **100% hợp lệ** | Đều có PNG header `\x89PNG\r\n\x1a\n` |
| **Markdown Reports (`*.md`)** | `testing/` & `tests/` (10 files trên `develop` + các báo cáo cập nhật ở `SCRUM-70..74`) | **100% hợp lệ** | UTF-8 hợp lệ, đủ 9 mục chuẩn |

---

## 2. Đối chiếu tiến độ các Ticket thực thi & báo cáo (`SCRUM-70` – `SCRUM-75`)

| Ticket | Mã nhiệm vụ | Nhánh Git | Trạng thái | Tóm tắt kết quả đã xác minh |
|---|---|---|---|---|
| **SCRUM-70** | `T-08` + `T-09` | `test/SCRUM-70` | **DONE (Chờ merge PR)** | Backend Unit `347/347` PASS (`unit-results.xml`, HTML Branch Coverage `coverage_report/`); Frontend Unit `132/132` PASS (`frontend-unit-results.txt`). |
| **SCRUM-71** | `T-10` | `test/SCRUM-71` | **DONE (Chờ merge PR)** | Backend Integration `115/115` PASS trên PostgreSQL 16 + Redis 7 Docker (`integration-results.xml`, `0` skipped). |
| **SCRUM-72** | `T-11` | `test/SCRUM-72` | **DONE (Chờ merge PR)** | Newman M1–M6: `172/173` items PASS (`428/429` assertions), `1` Fail (`M1 #18` → `BUG-006`). |
| **SCRUM-73** | `T-12` + `T-13` | `test/SCRUM-73` | **DONE (Chờ merge PR)** | Selenium POM: `24/24` PASS (`selenium-results.xml`, 24 PNG). Playwright E2E: `0` Pass, `6` Fail (selector/guard drift), `6` Skip (`admin-scenarios`). |
| **SCRUM-74** | `T-15` | `test/SCRUM-74` | **DONE (Chờ merge PR)** | Cập nhật `overall_test_summary.md`, `test_execution_summary.xlsx`, `bug_summary.xlsx`; xác minh 4/7 bug cũ đã Fixed, giữ 4 Open (gồm `BUG-006`). |
| **SCRUM-75** | `T-18` | `test/SCRUM-75` | **DONE** | Cập nhật `testing/test-reports/README.md` khớp cấu trúc mới và hoàn tất kiểm tra toàn vẹn tệp tin. |

---

## 3. Lưu ý tích hợp & việc còn lại khi chốt BTL
1. **Merge PR theo thứ tự vào `develop`:** Merge `test/SCRUM-70` → `test/SCRUM-71` → `test/SCRUM-72` → `test/SCRUM-73` → `test/SCRUM-74` → `test/SCRUM-75` (các nhánh chạm các file tách biệt nên không xung đột).
2. **Nhiệm vụ phụ thuộc của Ngân (`T-07`):** Sau khi merge `test/SCRUM-70`, lấy `testing/test-reports/whitebox/coverage_report/index.html` để hoàn thiện `testing/test-cases/whitebox/branch_coverage.xlsx` và `testing/test-reports/whitebox/cfg_report.md`, rồi đối chiếu chéo cuối cùng (`T-17`).
3. **Không đếm trùng:** Toàn bộ báo cáo tổng hợp (`SCRUM-74`) đã tách riêng từng đợt kiểm thử (`API M1`, `SCRUM-36`, `SCRUM-40..47`, `SCRUM-63`, `SCRUM-65`, `SCRUM-70..73`).

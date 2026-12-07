# Báo Cáo UI Testing — Selenium WebDriver — Talk-With-Me

> Nguồn tổng hợp thực tế từ `docs/SELENIUM_M1_M2_TEST_REPORT_SCRUM-63.md`, mã nguồn `tests/selenium/test_01_public_auth_onboarding_profile.py`, `tests/selenium/test_02_coach_scenarios_gamification_admin.py` (đã tổ chức lại theo mô hình POM tại `tests/selenium/pages/` và `tests/selenium/test_cases/`), và tham chiếu bổ sung báo cáo màn hình `docs/SCREEN_TEST_REPORT_SCRUM-36.md`.

---

## 1. Mục tiêu kiểm thử
Kiểm thử giao diện người dùng (UI) và luồng tương tác End-to-End trực tiếp trên trình duyệt Google Chrome thật bằng Selenium WebDriver, xác minh điều hướng, validation form, quyền micro (allow/deny với fake media stream), luồng luyện nói AI Coach, Roleplay, Gamification và phân quyền Admin Portal.

## 2. Phạm vi kiểm thử (24 Selenium test cases phủ M1–M6)

| File POM (`tests/selenium/test_cases/`) | File gốc tương ứng | Phân hệ | Số test cases |
|---|---|---|---:|
| `test_login.py` | `test_01_public_auth_onboarding_profile.py` (A, C) | **M1** — Landing, Login, Lockout, Forgot & Reset | 6 |
| `test_register.py` | `test_01_public_auth_onboarding_profile.py` (B) | **M1** — Registration | 4 |
| `test_onboarding.py` | `test_01_public_auth_onboarding_profile.py` (D) | **M2** — Onboarding, Mic Allow/Deny, Placement | 3 |
| `test_profile_settings_help.py` | `test_01_public_auth_onboarding_profile.py` (E, F) | **M1** — Profile, Change Password, Settings, Help, Health | 5 |
| `test_ai_coach.py` | `test_02_coach_scenarios_gamification_admin.py` (01, 03) | **M3** — Chrome Fake Mic & AI Coach Session → Report | 2 |
| `test_scenarios.py` | `test_02_coach_scenarios_gamification_admin.py` (04) | **M4** — Scenarios Filter → Detail → Drill → Roleplay → Result | 1 |
| `test_gamification.py` | `test_02_coach_scenarios_gamification_admin.py` (02, 05) | **M5** — Dashboard, Progress & Achievements | 2 |
| `test_admin.py` | `test_02_coach_scenarios_gamification_admin.py` (06) | **M6** — Admin CRUD Scenarios & Learner RBAC Guard | 1 |
| **Tổng cộng mã nguồn Selenium** | **2 file gốc → 8 file POM** | **M1 – M6** | **24** |

## 3. Môi trường kiểm thử (đợt chạy SCRUM-63 đã ghi nhận)
- **Môi trường:** Local (`Frontend http://localhost` | `Backend API http://localhost/api/v1`).
- **Hệ điều hành & Trình duyệt:** Windows 11 | Google Chrome (`--headless=new`, `--use-fake-device-for-media-stream`, `--use-fake-ui-for-media-stream`).
- **Runtime:** Python `3.14.7`, Pytest `9.1.1`, Selenium WebDriver `4.54.0`.
- **Ngày chạy đã ghi nhận (SCRUM-63):** `06/12/2026`.

## 4. Công cụ sử dụng
- `Selenium WebDriver 4.54.0`, `Pytest 9.1.1`, `Google Chrome`, `requests` (tạo tài khoản learner & xác thực admin fixture).

## 5. Quy trình thực hiện
```powershell
# Chạy toàn bộ 24 Selenium POM test cases
pytest tests/selenium/test_cases -v

# Chạy chế độ headless và xuất JUnit XML
$env:SELENIUM_HEADLESS="true"
pytest tests/selenium/test_cases -v --junitxml=testing/test-reports/ui/selenium-results.xml
```

## 6. Kết quả thực tế

### A. Đợt chạy SCRUM-63 (M1 & M2 — `test_01_public_auth_onboarding_profile.py`) — ĐÃ CÓ KẾT QUẢ THỰC TẾ
- **Ngày thực hiện:** `06/12/2026` | **Môi trường:** Local (`http://localhost`) | **Thời gian chạy:** `82.38 giây` (`01 phút 22 giây`).
- **Kết quả:** **18 / 18 Passed (100.0%)**, `0 Failed`, `0 Blocked`.
- **Chi tiết theo nhóm:**
  - A. Landing Page (`test_a01`, `test_a02`): **2/2 PASSED**
  - B. Đăng ký (`test_b01`..`test_b04`): **4/4 PASSED**
  - C. Đăng nhập & Reset (`test_c01`..`test_c04`): **4/4 PASSED**
  - D. Onboarding & Mic Allow/Deny (`test_d01`..`test_d03`): **3/3 PASSED**
  - E. Hồ sơ & Cài đặt (`test_e01`..`test_e03`): **3/3 PASSED**
  - F. Trợ giúp & Health (`test_f01`, `test_f02`): **2/2 PASSED**

### B. Đợt chạy SCRUM-64 (M3 – M6 — `test_02_coach_scenarios_gamification_admin.py` / 6 test cases)
- **Trạng thái kết quả thực thi trong repo:** **CHƯA CÓ DỮ LIỆU KẾT QUẢ THỰC THI** *(mã nguồn 6 test cases đã hoàn chỉnh và kiểm tra collect hợp lệ qua `pytest --collect-only`, nhưng chưa có báo cáo log chạy thực tế lưu trong repository).*

### C. Kiểm thử màn hình UI M1 bổ sung (SCRUM-36 — `docs/SCREEN_TEST_REPORT_SCRUM-36.md`)
- Tham chiếu kiểm thử màn hình trên Chrome (`SR_001`–`SR_005`): **131 / 131 Passed (100%)** gồm **87 Automation** + **44 Manual**, `0 Failed`, `0 Blocked`.

### D. Screenshots & Videos (`testing/test-reports/ui/screenshots/`, `videos/`)
- **CHƯA CÓ DỮ LIỆU** *(hiện không có file ảnh chụp màn hình hoặc video quay quá trình chạy Selenium/Playwright nào trong repository).*

## 7. Số lượng Pass, Fail, Blocked
- **Selenium M1–M2 (SCRUM-63):** **18 Passed, 0 Failed, 0 Blocked** (tổng 18/18).
- **Selenium M3–M6 (SCRUM-64 — 6 tests):** **CHƯA CÓ DỮ LIỆU** (chưa lưu kết quả thực thi trong repo).

## 8. Lỗi phát hiện
- **0 lỗi chức năng mới** trong đợt chạy Selenium M1–M2 (`06/12/2026`).
- Đã xác minh hành vi bảo mật: đổi mật khẩu tại `/profile` thu hồi toàn bộ refresh token cũ; từ chối quyền mic tại `/onboarding` hiển thị cảnh báo và chặn vào Voice Test.

## 9. Đánh giá và nhận xét
- Bộ Selenium đã phủ toàn bộ 6 phân hệ `M1`–`M6` (24 test cases) và đã được tái cấu trúc gọn gàng sang **Page Object Model** (`tests/selenium/pages/` + `tests/selenium/test_cases/`) trong khi vẫn giữ nguyên toàn bộ logic kiểm thử gốc.
- **Việc cần làm tiếp:** Chạy toàn bộ `pytest tests/selenium/test_cases -v` trên môi trường Local đang bật Docker Compose để ghi nhận kết quả thực tế cho 6 test cases M3–M6 (SCRUM-64) và lưu screenshot minh chứng vào `testing/test-reports/ui/screenshots/`.

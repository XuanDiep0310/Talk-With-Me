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

## 3. Môi trường kiểm thử
- **Môi trường:** Local (`Frontend http://localhost` | `Backend API http://localhost/api/v1` qua Docker Compose).
- **Hệ điều hành & Trình duyệt:** Windows 11 | Google Chrome (`--headless=new`, `--use-fake-device-for-media-stream`, `--use-fake-ui-for-media-stream`).
- **Runtime:** Python `3.14.7`, Pytest `9.1.1`, Selenium WebDriver `4.54.0`.
- **Các đợt chạy đã ghi nhận:**
  - `SCRUM-63` (M1–M2 bản gốc): `06/12/2026`.
  - `SCRUM-73` (Full POM M1–M6): `12/12/2026`.

## 4. Công cụ sử dụng
- `Selenium WebDriver 4.54.0`, `Pytest 9.1.1`, `Google Chrome`, `requests` (tạo tài khoản learner & xác thực admin fixture).

## 5. Quy trình thực hiện
```powershell
$env:SELENIUM_HEADLESS="true"
$env:SELENIUM_BASE_URL="http://localhost"
$env:SELENIUM_API_URL="http://localhost/api/v1"
python -m pytest tests/selenium/test_cases -v --junitxml=testing/test-reports/ui/results/selenium-results.xml
```

## 6. Kết quả thực tế

### A. Đợt chạy SCRUM-63 (M1 & M2 — `test_01_public_auth_onboarding_profile.py`)
- **Ngày thực hiện:** `06/12/2026` | **Môi trường:** Local (`http://localhost`) | **Thời gian chạy:** `82.38 giây` (`01 phút 22 giây`).
- **Kết quả:** **18 / 18 Passed (100.0%)**, `0 Failed`, `0 Blocked`.
- **Chi tiết theo nhóm:**
  - A. Landing Page (`test_a01`, `test_a02`): **2/2 PASSED**
  - B. Đăng ký (`test_b01`..`test_b04`): **4/4 PASSED**
  - C. Đăng nhập & Reset (`test_c01`..`test_c04`): **4/4 PASSED**
  - D. Onboarding & Mic Allow/Deny (`test_d01`..`test_d03`): **3/3 PASSED**
  - E. Hồ sơ & Cài đặt (`test_e01`..`test_e03`): **3/3 PASSED**
  - F. Trợ giúp & Health (`test_f01`, `test_f02`): **2/2 PASSED**

### B. Đợt chạy SCRUM-73 (Full Selenium POM M1–M6 — `tests/selenium/test_cases/`)
- **Ngày thực hiện:** `12/12/2026` | **Môi trường:** Local (`http://localhost`) | **Thời gian chạy:** `155.47 giây` (`02 phút 35 giây`).
- **Kết quả:** **24 / 24 Passed (100.0%)**, `0 Failed`, `0 Blocked`.
- **Chi tiết theo từng file POM:**
  - `test_login.py` (M1 — Landing, Login, Lockout, Forgot & Reset): **6/6 PASSED**
  - `test_register.py` (M1 — Registration): **4/4 PASSED**
  - `test_onboarding.py` (M2 — Onboarding, Mic Allow/Deny, Placement): **3/3 PASSED**
  - `test_profile_settings_help.py` (M1 — Profile, Change Password, Settings, Help, Health): **5/5 PASSED**
  - `test_ai_coach.py` (M3 — Chrome Fake Mic & AI Coach Session → Report): **2/2 PASSED**
  - `test_scenarios.py` (M4 — Scenarios Filter → Detail → Roleplay): **1/1 PASSED**
  - `test_gamification.py` (M5 — Dashboard, Progress & Achievements): **2/2 PASSED**
  - `test_admin.py` (M6 — Admin CRUD Scenarios & Learner RBAC Guard): **1/1 PASSED**

### C. Kiểm thử màn hình UI M1 bổ sung (SCRUM-36 — `docs/SCREEN_TEST_REPORT_SCRUM-36.md`)
- Tham chiếu kiểm thử màn hình trên Chrome (`SR_001`–`SR_005`): **131 / 131 Passed (100%)** gồm **87 Automation** + **44 Manual**, `0 Failed`, `0 Blocked`.

### D. Minh chứng thực thi (`testing/test-reports/ui/`)
- **JUnit XML:** `testing/test-reports/ui/results/selenium-results.xml`
- **Log chạy thực tế:** `testing/test-reports/ui/results/selenium-run.log`
- **Screenshots (24 ảnh `PASSED_*.png`):** `testing/test-reports/ui/screenshots/selenium/`

## 7. Số lượng Pass, Fail, Blocked
- **Đợt chạy Full POM mới nhất (`SCRUM-73`, `12/12/2026` — M1–M6):** **24 Passed, 0 Failed, 0 Blocked** (tổng **24/24** — `100.0%`).
- **Đợt chạy cũ trước tái cấu trúc POM (`SCRUM-63`, `06/12/2026` — M1–M2):** **18 Passed, 0 Failed, 0 Blocked** (tổng **18/18**, tách riêng để không cộng trùng).

## 8. Lỗi phát hiện
- **0 lỗi chức năng mới** trên cả 24 test cases Selenium POM trong lần chạy cuối ngày `12/12/2026`.
- **Vấn đề fixture phát hiện và đã xử lý trong `SCRUM-73`:** ở lần chạy thử đầu tiên, `test_06_admin_crud_scenarios_and_rbac_guard` bị timeout tại bước đăng nhập vì tài khoản seed `admin@talkwithme.vn` chưa hoàn tất onboarding (`onboardingCompleted=false`), khiến frontend điều hướng sang `/onboarding` thay vì `/(admin|dashboard)`. Đã cập nhật fixture `admin_account` trong `tests/selenium/conftest.py` để tự động hoàn tất onboarding qua API nếu thiếu trước khi chạy test M6.
- Đã xác minh hành vi bảo mật: đổi mật khẩu tại `/profile` thu hồi toàn bộ refresh token cũ; từ chối quyền mic tại `/onboarding` hiển thị cảnh báo và chặn vào Voice Test; tài khoản learner bị chặn khỏi `/admin` cả ở UI (`adminGuard`) và API (`403`).

## 9. Đánh giá và nhận xét
- Bộ Selenium POM đã bao phủ toàn bộ 6 phân hệ `M1`–`M6` (24/24 test cases PASS trên Docker Local stack) kèm đầy đủ JUnit XML, log thực thi và 24 ảnh chụp màn hình minh chứng tại `testing/test-reports/ui/screenshots/selenium/`.

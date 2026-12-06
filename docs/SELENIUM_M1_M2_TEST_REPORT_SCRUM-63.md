# BÁO CÁO NGHIỆM THU KIỂM THỬ TỰ ĐỘNG SELENIUM — M1 & M2
## TASK: SCRUM-63 — Kiểm thử tự động giao diện Selenium cho M1 & M2

---

### 1. THÔNG TIN TỔNG QUAN

| Mục | Chi tiết |
|---|---|
| **Mã Jira** | **SCRUM-63** |
| **Phạm vi** | M1 (Public, Auth, Onboarding) & M2 (Profile, Settings, Help, Health) |
| **Công cụ & Môi trường** | Selenium WebDriver 4.54.0 \| Google Chrome (Headless) \| Pytest 9.1.1 \| Python 3.14.7 \| Windows 11 |
| **URL kiểm thử** | Frontend `http://localhost` \| Backend API `http://localhost/api/v1` |
| **File kiểm thử** | [`tests/selenium/test_01_public_auth_onboarding_profile.py`](file:///d:/newcode/Nam4/Project1/Talk-With-Me/tests/selenium/test_01_public_auth_onboarding_profile.py) |
| **Fixture dùng chung** | [`tests/selenium/conftest.py`](file:///d:/newcode/Nam4/Project1/Talk-With-Me/tests/selenium/conftest.py) |
| **Ngày thực hiện** | 06/12/2026 |
| **Thời gian chạy** | 82.38 giây (01 phút 22 giây) |

---

### 2. TỔNG HỢP KẾT QUẢ PHÂN LOẠI (PASSED / FAILED / BLOCKED)

| Phân loại | Số lượng | Tỷ lệ |
|---|---:|---:|
| **Passed** | **18** | **100.0%** |
| **Failed** | **0** | **0.0%** |
| **Blocked** | **0** | **0.0%** |
| **Tổng cộng** | **18** | **100.0%** |

---

### 3. CHI TIẾT KẾT QUẢ THEO PHẠM VI (A – F)

| Nhóm | Test Case ID | Mô tả kiểm thử | Trạng thái |
|---|---|---|---|
| **A. Landing Page** | `test_a01_landing_page_renders_key_elements` | Trang `/` hiển thị tiêu đề hero, nút Đăng nhập & Bắt đầu | **PASSED** |
| **A. Landing Page** | `test_a02_landing_navigates_to_register_and_login` | Điều hướng từ `/` sang `/register` và `/login` | **PASSED** |
| **B. Đăng ký** | `test_b01_register_page_ui_and_required_fields` | Giao diện `/register` hiển thị đủ họ tên, email, mật khẩu, điều khoản | **PASSED** |
| **B. Đăng ký** | `test_b02_register_invalid_email_and_short_password_validation` | Email sai định dạng & mật khẩu < 6 ký tự bị chặn submit | **PASSED** |
| **B. Đăng ký** | `test_b03_register_requires_terms_checkbox` | Không tích chọn điều khoản thì nút đăng ký bị vô hiệu hóa | **PASSED** |
| **B. Đăng ký** | `test_b04_register_success_redirects_to_onboarding` | Đăng ký hợp lệ thành công và chuyển hướng sang `/onboarding` | **PASSED** |
| **C. Đăng nhập & Reset** | `test_c01_login_wrong_credentials_shows_error` | Đăng nhập sai mật khẩu hiển thị thông báo lỗi tại `/login` | **PASSED** |
| **C. Đăng nhập & Reset** | `test_c02_login_temporary_lockout_after_repeated_failures` | Đăng nhập sai 6 lần kích hoạt khóa tạm thời (429 Rate Limit) | **PASSED** |
| **C. Đăng nhập & Reset** | `test_c03_forgot_password_flow` | Luồng Quên mật khẩu gửi yêu cầu và hiển thị xác nhận | **PASSED** |
| **C. Đăng nhập & Reset** | `test_c04_reset_password_ui_and_invalid_token_handling` | `/reset-password` xử lý thiếu token và token không hợp lệ | **PASSED** |
| **D. Onboarding** | `test_d01_onboarding_mic_denied_shows_error_and_blocks_voice_test` | Từ chối quyền micro hiển thị cảnh báo và chặn vào Voice Test | **PASSED** |
| **D. Onboarding** | `test_d02_onboarding_mic_allowed_starts_placement_test` | Cấp quyền micro sẵn sàng và mở giao diện Placement Test | **PASSED** |
| **D. Onboarding** | `test_d03_onboarding_self_level_preferences_and_complete` | Tự chọn level B1, sở thích, mục tiêu, kỹ năng yếu và vào `/dashboard` | **PASSED** |
| **E. Hồ sơ & Cài đặt** | `test_e01_profile_ui_and_update_display_name` | Cập nhật tên hiển thị tại `/profile` và lưu bền vững sau F5 | **PASSED** |
| **E. Hồ sơ & Cài đặt** | `test_e02_profile_change_password_and_relogin` | Đổi mật khẩu tại `/profile` và đăng nhập lại bằng mật khẩu mới | **PASSED** |
| **E. Hồ sơ & Cài đặt** | `test_e03_settings_ui_toggles_and_persistence` | Bật/tắt công tắc thông báo tại `/settings` và giữ nguyên sau F5 | **PASSED** |
| **F. Trợ giúp & Health** | `test_f01_help_page_renders_and_faq_toggles` | Trang `/help` hiển thị Hướng dẫn nhanh & Câu hỏi thường gặp | **PASSED** |
| **F. Trợ giúp & Health** | `test_f02_health_page_displays_operational_status` | Trang `/health` và API `/api/v1/health` báo trạng thái `healthy` | **PASSED** |

---

### 4. DANH SÁCH LỖI PHÁT HIỆN & GHI NHẬN

- **Không phát hiện lỗi chức năng mới (0 Failed / 0 Blocked)** trong quá trình chạy kiểm thử tự động trên phiên bản `origin/develop` hiện tại.
- **Ghi nhận hành vi bảo mật đã xác minh**:
  - Sau khi đổi mật khẩu thành công tại `/profile`, backend thu hồi toàn bộ refresh token cũ (`revoke_all_user_tokens`), đảm bảo phiên đăng nhập cũ không thể tiếp tục làm mới token.
  - Khi người dùng từ chối quyền micro tại `/onboarding`, giao diện hiển thị thông báo lỗi rõ ràng và chặn chuyển sang màn hình Voice Test.

---

### 5. LOG THỰC THI PYTEST

```text
======================== 18 passed in 82.38s (0:01:22) ========================
```

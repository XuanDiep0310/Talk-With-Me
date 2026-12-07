# Báo Cáo API Testing (Postman / Newman) — Talk-With-Me

> Nguồn tổng hợp thực tế từ các bộ Postman Collection tại `tests/postman/`, file Excel `docs/testing/test-cases/API_Test_Cases_Auth_Profile_Settings.xlsx` và cấu trúc tách mới tại `tests/postman/collections/`.

---

## 1. Mục tiêu kiểm thử
Kiểm thử hộp đen ở tầng REST API (`/api/v1`) cho toàn bộ 6 phân hệ `M1`–`M6`: mã trạng thái HTTP, cấu trúc JSON phản hồi, xác thực Bearer JWT, vòng đời token, validation biên, xử lý lỗi thống nhất, idempotency và phân quyền RBAC Admin (`401`/`403`/`404`).

## 2. Phạm vi kiểm thử (6 Collection tách theo module)

Toàn bộ các request, `pm.test()` scripts, variables và authentication từ 2 collection gốc (`01_M1_M2_Auth_User_Onboarding.postman_collection.json` — 58 requests; `02_M3_M6_Learning_Gamification_Admin.postman_collection.json` — 80 requests) đã được giữ nguyên và tách thành 6 collection độc lập theo phân hệ:

| File Collection (`tests/postman/collections/`) | Phân hệ | Số Folder | Số Request (gồm Setup) | Nguồn tách |
|---|---|---:|---:|---|
| `01_M1_Auth_Profile_Settings.json` | **M1** — Health, Auth, Profile, Avatar, Settings, Logout | 3 | 43 | `01_M1_M2...` |
| `02_M2_Onboarding_Placement.json` | **M2** — Onboarding Options, Preferences, Placement Test, Level | 2 | 16 *(1 setup + 15 M2)* | `01_M1_M2...` |
| `03_M3_AI_Coach_Voice.json` | **M3** — Coach Topics, Session, WS Ticket, Voices, Feedback, IDOR | 2 | 21 *(8 setup + 13 M3)* | `02_M3_M6...` |
| `04_M4_Scenarios_Roleplay.json` | **M4** — Scenarios, Chunks, Drill, Roleplay, Evaluation, Chunk Bank | 2 | 22 *(8 setup + 14 M4)* | `02_M3_M6...` |
| `05_M5_Dashboard_Gamification.json` | **M5** — Dashboard, Progress, Gamification, Missions, Badges, XP | 2 | 25 *(11 setup + 14 M5)* | `02_M3_M6...` |
| `06_M6_Admin_Portal.json` | **M6** — Admin RBAC (401/403), CRUD Categories/Scenarios/Users | 2 | 39 *(8 setup + 31 M6)* | `02_M3_M6...` |
| **Tổng cộng (theo bộ gốc không trùng setup)** | **M1 – M6 (Full Web)** | — | **138 requests gốc** | 2 file gốc vẫn được giữ nguyên |

### Phân biệt môi trường (`tests/postman/environments/`)
- **Local:** `TalkWithMe_Local.postman_environment.json` (`baseUrl = http://localhost/api/v1`, tổng hợp 36 biến dùng chung cho cả M1–M6).
- **Staging:** `TalkWithMe_Staging.postman_environment.json` (mẫu cấu hình tách riêng với placeholder `https://<STAGING_API_HOST>/api/v1` — cần điền URL và thông tin tài khoản staging trước khi chạy).

## 3. Môi trường kiểm thử
- **Local:** Docker Compose (`http://localhost/api/v1` hoặc `http://localhost:8000/api/v1`), PostgreSQL 16 + Redis 7 đã chạy `scripts.seed` và cấp quyền Admin (`scripts.admin_role`).
- **Staging:** **CHƯA CHẠY** (chưa có URL/tài khoản backend staging thực tế trong repo).

## 4. Công cụ sử dụng
- Postman Collection Schema `v2.1.0`, Newman CLI (`newman`), `newman-reporter-junitfull`.

## 5. Quy trình thực hiện
```powershell
# Chạy từng collection độc lập và xuất kết quả JUnit XML
newman run tests/postman/collections/01_M1_Auth_Profile_Settings.json `
  -e tests/postman/environments/TalkWithMe_Local.postman_environment.json `
  -r cli,junit --reporter-junit-export testing/test-reports/api/results/01_M1-results.xml
```
*(Lặp lại cho `02_M2` đến `06_M6`, hoặc chạy qua workflow thủ công `.github/workflows/api-tests.yml`.)*

## 6. Kết quả thực tế

| Nguồn kiểm thử API | Phạm vi | Môi trường | Tổng | Passed | Failed | Blocked | Trạng thái dữ liệu |
|---|---|---|---:|---:|---:|---:|---|
| `API_Test_Cases_Auth_Profile_Settings.xlsx` | M1 (`API001`–`API005`) | Local (Targeted API suite) | 45 | 45 | 0 | 0 | Đã có kết quả trong Excel |
| Newman CLI Run (`results/newman-results.xml`) | M1–M6 (6 Collections) | Local / Staging | — | — | — | — | **CHƯA CÓ DỮ LIỆU** *(chưa có file XML kết quả Newman lưu trong repo)* |

## 7. Số lượng Pass, Fail, Blocked
- Từ bảng kiểm thử API M1 đã ghi nhận: **45 Passed, 0 Failed, 0 Blocked**.
- Từ kết quả chạy Newman M1–M6 (`results/newman-results.xml`): **CHƯA CÓ DỮ LIỆU**.

## 8. Lỗi phát hiện
- Trong bộ 45 API cases M1 (`API_Test_Cases_Auth_Profile_Settings.xlsx`): **0 lỗi** (tuy nhiên trong đợt kiểm thử QA SCRUM-40 và SCRUM-41 phát hiện 2 lỗi liên quan API Backend: `BUG-001` — lệch `min_length` của `fullName` khi đăng ký, và `BUG-005` — thiếu Rate Limiting cho `POST /api/v1/auth/forgot-password`; xem chi tiết tại `testing/test-reports/summary/bug_summary.xlsx`).

## 9. Đánh giá và nhận xét
- Bộ Postman Collection của nhóm đã bao phủ rất đầy đủ cả 6 phân hệ (138 requests gốc, kiểm tra cả happy path, validation 422, auth 401, RBAC 403, IDOR 404, conflict 409 và idempotency).
- Việc tách thành 6 file trong `tests/postman/collections/` kèm bước setup độc lập giúp chạy linh hoạt từng module qua Newman hoặc CI.
- **Việc cần làm tiếp:** Khởi động hệ thống Local (Docker Compose), chạy Newman trên cả 6 collection và lưu file `newman-results.xml` vào `testing/test-reports/api/results/`.

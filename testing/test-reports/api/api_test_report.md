# Báo Cáo API Testing (Postman / Newman) — Talk-With-Me

> Báo cáo ghi nhận trực tiếp từ đợt thực thi tự động toàn bộ **6 Postman Collections (`01_M1` – `06_M6`)** qua **Newman CLI** trên môi trường **Local Docker Stack** ngày **11/12/2026**, có đầy đủ 6 tệp bằng chứng JUnit XML tại [`results/01_M1-results.xml`](./results/01_M1-results.xml) đến [`results/06_M6-results.xml`](./results/06_M6-results.xml).

---

## 1. Mục tiêu kiểm thử
Kiểm thử hộp đen tự động ở tầng REST API (`/api/v1`) cho toàn bộ 6 phân hệ `M1`–`M6`: mã trạng thái HTTP, cấu trúc JSON phản hồi camelCase, xác thực Bearer JWT, xoay vòng và thu hồi Refresh Token, Rate Limiting, validation biên (`400`/`422`), xử lý lỗi thống nhất, idempotency, chống IDOR (`404`) và phân quyền RBAC Admin (`401`/`403`/`409`).

---

## 2. Phạm vi kiểm thử (6 Collection tách theo module)

Toàn bộ các request, `pm.test()` scripts, variables và authentication của dự án được tổ chức thành 6 collection độc lập theo phân hệ tại `tests/postman/collections/`:

| File Collection (`tests/postman/collections/`) | Phân hệ | Số Folder | Số Request Items (gồm Setup) | Số `pm.test()` Assertions |
|---|---|---:|---:|---:|
| `01_M1_Auth_Profile_Settings.json` | **M1** — Health, Auth, Profile, Avatar, Settings, Logout | 3 | 43 *(47 HTTP calls gồm 4 pre-request)* | 73 |
| `02_M2_Onboarding_Placement.json` | **M2** — Onboarding Options, Preferences, Placement Test, Level | 2 | 16 *(1 setup + 15 M2)* | 29 |
| `03_M3_AI_Coach_Voice.json` | **M3** — Coach Topics, Session, WS Ticket, Voices, Feedback, IDOR | 2 | 21 *(8 setup + 13 M3)* | 62 |
| `04_M4_Scenarios_Roleplay.json` | **M4** — Scenarios, Chunks, Drill, Roleplay, Evaluation, Chunk Bank | 2 | 22 *(8 setup + 14 M4)* | 63 |
| `05_M5_Dashboard_Gamification.json` | **M5** — Dashboard, Progress, Gamification, Missions, Badges, XP | 2 | 32 *(18 setup + 14 M5)* | 96 |
| `06_M6_Admin_Portal.json` | **M6** — Admin RBAC (401/403), CRUD Categories/Scenarios/Users | 2 | 39 *(8 setup + 31 M6)* | 106 |
| **Tổng cộng thực thi độc lập 6 module** | **M1 – M6 (Full Web)** | **13** | **173 items (177 HTTP calls)** *(138 requests gốc không tính setup lặp)* | **429** |

### Phân biệt môi trường (`tests/postman/environments/`)
- **Local:** `TalkWithMe_Local.postman_environment.json` (`baseUrl = http://localhost/api/v1`, tổng hợp 36 biến dùng chung cho cả M1–M6).
- **Staging:** `TalkWithMe_Staging.postman_environment.json` (khung cấu hình placeholder `https://<STAGING_API_HOST>/api/v1` — **CHƯA CÓ DỮ LIỆU CHẠY STAGING**).

---

## 3. Môi trường kiểm thử
- **Môi trường thực thi:** Local Docker Compose Stack trên Windows 11 x64 (`http://localhost/api/v1` qua Nginx reverse proxy → `talkwithme-backend:8000`).
- **Dịch vụ hạ tầng đang chạy (`Healthy`):**
  - `talkwithme-postgres` (`postgres:16-alpine`), `talkwithme-redis` (`redis:7-alpine`), `talkwithme-backend` (Python `3.13`, FastAPI), `talkwithme-frontend` (Nginx).
- **Chuẩn bị dữ liệu trước khi chạy:**
  - Chạy `python scripts/seed.py` nạp đầy đủ 20 Scenarios, 4 Categories, AI Coach Topics, Mission Definitions, Badge Definitions và XP Rules.
  - Khởi tạo tài khoản `admin@talkwithme.vn` và cấp quyền `ADMIN` bằng `python -m scripts.admin_role grant <user_id>`.

---

## 4. Công cụ và phiên bản sử dụng
- **Postman Collection Schema:** `v2.1.0`
- **Newman CLI:** `v6.2.3` (trên Node.js `v24.15.0`)
- **Reporters:** `cli`, `junit` (xuất JUnit XML chuẩn cho từng phân hệ).

---

## 5. Quy trình thực hiện
```powershell
# 1. Khởi động Local Docker Stack, nạp seed và cấp quyền tài khoản Admin
docker compose up -d postgres redis backend frontend
docker exec talkwithme-backend python scripts/seed.py
docker exec talkwithme-backend python -m scripts.admin_role grant <ADMIN_USER_ID>

# 2. Thực thi Newman cho từng Collection 01_M1..06_M6 và xuất JUnit XML
$collections = @(
  @{ Code="01_M1"; File="01_M1_Auth_Profile_Settings.json" },
  @{ Code="02_M2"; File="02_M2_Onboarding_Placement.json" },
  @{ Code="03_M3"; File="03_M3_AI_Coach_Voice.json" },
  @{ Code="04_M4"; File="04_M4_Scenarios_Roleplay.json" },
  @{ Code="05_M5"; File="05_M5_Dashboard_Gamification.json" },
  @{ Code="06_M6"; File="06_M6_Admin_Portal.json" }
)
foreach ($c in $collections) {
  newman run "tests/postman/collections/$($c.File)" `
    -e "tests/postman/environments/TalkWithMe_Local.postman_environment.json" `
    --env-var "baseUrl=http://localhost/api/v1" `
    -r cli,junit `
    --reporter-junit-export "testing/test-reports/api/results/$($c.Code)-results.xml"
}
```

---

## 6. Kết quả thực tế

### A. Kết quả chạy Newman CLI trên 6 Collections (Local — 11/12/2026)

| Mã | Collection | Request Items | Items Passed | Items Failed | Assertions (`pm.test`) | Assertions Passed | Assertions Failed | Avg Resp (ms) | Thời gian | Tệp bằng chứng XML |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| **M1** | `01_M1_Auth_Profile_Settings.json` | 43 | 42 | **1** | 73 | 72 | **1** | 98.49 ms | 8.16s | [`results/01_M1-results.xml`](./results/01_M1-results.xml) |
| **M2** | `02_M2_Onboarding_Placement.json` | 16 | **16** | 0 | 29 | **29** | 0 | 17.06 ms | 1.65s | [`results/02_M2-results.xml`](./results/02_M2-results.xml) |
| **M3** | `03_M3_AI_Coach_Voice.json` | 21 | **21** | 0 | 62 | **62** | 0 | 24.48 ms | 2.30s | [`results/03_M3-results.xml`](./results/03_M3-results.xml) |
| **M4** | `04_M4_Scenarios_Roleplay.json` | 22 | **22** | 0 | 63 | **63** | 0 | 214.91 ms | 6.55s | [`results/04_M4-results.xml`](./results/04_M4-results.xml) |
| **M5** | `05_M5_Dashboard_Gamification.json` | 32 | **32** | 0 | 96 | **96** | 0 | 150 ms | 4.82s | [`results/05_M5-results.xml`](./results/05_M5-results.xml) |
| **M6** | `06_M6_Admin_Portal.json` | 39 | **39** | 0 | 106 | **106** | 0 | 17.41 ms | 3.96s | [`results/06_M6-results.xml`](./results/06_M6-results.xml) |
| **Tổng** | **6 Collections (`01_M1` – `06_M6`)** | **173** | **172 (99.42%)** | **1** | **429** | **428 (99.77%)** | **1** | — | **~27.4s** | `results/01_M1..06_M6-results.xml` |

*(Ghi chú: 100% trong tổng số 177 lệnh gọi HTTP — gồm 173 request items và 4 pre-request calls kiểm thử Rate Limit ở M1 — đều nhận phản hồi HTTP thành công từ server, `0` lỗi kết nối mạng/timeout).*

### B. Đối chiếu đợt kiểm thử API trước đây *(tham chiếu lịch sử, không cộng gộp trùng với mục A)*
- `test_case_M1_auth_profile_settings(api).xlsx` (`API001`–`API005`): 45/45 Passed (100%).

---

## 7. Số lượng Pass, Fail, Blocked
- **Theo cấp độ Request Items (Test Suites trong JUnit XML):**
  - **Passed:** `172 / 173` (`99.42%`)
  - **Failed:** `1 / 173` (`0.58%` — duy nhất request `18. POST /auth/forgot-password` ở `01_M1`)
  - **Blocked / Not Run:** `0` trên Local *(riêng môi trường Staging: `CHƯA CÓ DỮ LIỆU`)*.
- **Theo cấp độ Automated Assertions (`pm.test`):**
  - **Passed:** `428 / 429` (`99.77%`)
  - **Failed:** `1 / 429` (`0.23%`)
  - **Blocked:** `0`.

---

## 8. Lỗi phát hiện & Phân tích nguyên nhân kỹ thuật

Đợt chạy Newman thực tế trên Local Docker Stack phát hiện **1 lỗi Backend mới thực sự**; ngoài ra **1 lỗi kịch bản Setup của Collection M5 đã được sửa và chạy lại đạt 100%**:

### 1. Lỗi Backend mới phát hiện (Đề xuất log `BUG-006`): `POST /api/v1/auth/forgot-password` trả về `500 Internal Server Error` khi kết nối SMTP thất bại
- **Vị trí phát hiện:** `01_M1_Auth_Profile_Settings.json` → Request `18. POST /auth/forgot-password - Registered Email (200)`.
- **Hiện tượng thực tế (Actual):** Trả về `HTTP 500 Internal Server Error` sau `3.2s` đối với email đã đăng ký, trong khi email chưa đăng ký (Request `19`) trả về `HTTP 200 OK` sau `5ms`.
- **Kết quả mong đợi (Expected):** Luôn trả về `HTTP 200 OK` (hoặc xử lý ngoại lệ SMTP an toàn) mà không ném lỗi `500` và không làm lộ sự tồn tại của email qua chênh lệch mã trạng thái HTTP.
- **Nguyên nhân gốc trong mã nguồn (`talkwithme-backend` traceback):**
  - Tại `backend/app/core/providers/email_sender.py` (dòng 53, hàm `SmtpEmailSender._sync_send`), khối `finally:` gọi trực tiếp `server.quit()` ngay cả khi `smtplib.SMTP` chưa kết nối thành công tới máy chủ SMTP bên ngoài trong môi trường Docker, dẫn tới ngoại lệ chưa được bắt: `smtplib.SMTPServerDisconnected: please run connect() first`.

### 2. [ĐÃ SỬA] 2 Request Fail ở `05_M5_Dashboard_Gamification.json` (`M5.9` & `M5.10` — lỗi kịch bản Setup của Collection, không phải lỗi Backend)
- **Vị trí:** `M5.9 Claim Completed Daily Mission` (kỳ vọng `200`, nhận `409`) và `M5.10 [Negative] Re-claim Already Claimed Mission (409)` (kỳ vọng `MISSION_ALREADY_CLAIMED`, nhận `MISSION_NOT_COMPLETED`).
- **Nguyên nhân kỹ thuật:**
  - Khi tách độc lập `05_M5` khỏi bộ gộp `02_M3_M6`, phần Setup của `05_M5` (`00.10` → `00.11`) chỉ tạo phiên AI Coach qua REST rồi gọi `/end` ngay mà **không gửi lượt nói (transcript/audio) qua WebSocket**.
  - Backend thực thi đúng quy tắc bất biến **`AGENTS.md §8 Rule 1`** (`INSUFFICIENT_DATA` khi thiếu dữ liệu nói → không cộng XP, không tăng tiến độ nhiệm vụ `coach_session` / `maintain_streak`). Do đó trong `M5.8`, cả 3 nhiệm vụ ngày của user mới vẫn ở trạng thái `IN_PROGRESS`, khiến `M5.9` và `M5.10` đều bị Backend chặn đúng luật với mã `409 MISSION_NOT_COMPLETED`.
  - *(Đối chiếu: Logic hoàn thành nhiệm vụ, nhận thưởng `200 OK` và chặn nhận trùng `409 MISSION_ALREADY_CLAIMED` đã được kiểm chứng **Pass 100%** ở tầng Integration Test `SCRUM-71`).*
- **Cách khắc phục (đã áp dụng trong `05_M5_Dashboard_Gamification.json`):** Newman không hỗ trợ WebSocket nên bổ sung vào folder `00 - Setup` luồng **Roleplay hoàn toàn qua REST** (hợp lệ theo Rule 1 vì có lượt nói thật của người học): `00.12` lấy `scenarioId` → `00.13` `POST /scenarios/{id}/roleplays` → `00.13.1–00.13.3` `POST /roleplays/{id}/transcript` (3 segment USER, UUID idempotent sinh bằng `{{$guid}}`) → `00.14` `POST /roleplays/{id}/end` → `00.15` `GET /roleplays/{id}/evaluation` assert `status=COMPLETED` và `overallScore` là số. Sự kiện `RoleplayEvaluated` khi đó cộng XP/Streak và hoàn thành nhiệm vụ ngày (`SCENARIO_LESSON`) trên chính backend thật, **không sửa mã nguồn Backend, không nới lỏng assertion nào**.
- **Kết quả chạy lại `05_M5`:** `32/32` requests, `96/96` assertions **PASSED** (gồm `M5.9` → `200 OK` và `M5.10` → `409 MISSION_ALREADY_CLAIMED`); file `results/05_M5-results.xml` đã được xuất lại.

---

## 9. Đánh giá và nhận xét
- **5/6 phân hệ (`M2`, `M3`, `M4`, `M5`, `M6` — gồm toàn bộ 39 requests phân quyền & CRUD phức tạp của Admin Portal)** đạt tỷ lệ **100% Passed** ngay trên Local Docker Stack thật với thời gian phản hồi trung bình rất nhanh (`17ms – 215ms`).
- Việc chạy Newman thực tế trên container Docker đã phát hiện chính xác lỗi xử lý ngoại lệ `SMTPServerDisconnected` trong `SmtpEmailSender._sync_send` ở `M1` (cần ghi nhận thêm vào `bug_summary.xlsx` ở bước tổng hợp `T-15`), đồng thời khẳng định tính chặt chẽ của quy tắc chống cộng điểm khống `INSUFFICIENT_DATA` ở `M5` (nhiệm vụ chỉ hoàn thành khi có lượt nói thật).

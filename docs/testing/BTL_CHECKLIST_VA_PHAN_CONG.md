# Checklist & Phân Công BTL Kiểm Thử Phần Mềm — FULL WEB TalkWithMe

> Tài liệu này đối chiếu **hiện trạng thực tế** của **toàn bộ hệ thống TalkWithMe** (6 phân hệ, 15 router API, 20+ màn hình UI) với **7 đầu việc bắt buộc & 5 tầng kiểm thử** theo quy định Buổi 9 (UTC2), chỉ rõ cái nào **đã có**, cái nào **còn thiếu**, **đặt file ở đâu**, **chạy lệnh gì**, và **chia việc Full Web cho Bạn & Yến** (tối ưu để không đụng độ file khi làm song song trên Git).

---

## 1. Bản đồ Full Web TalkWithMe (Phạm vi kiểm thử toàn hệ thống)

Dựa theo [backend/app/api/v1/router.py](file:///e:/hoctap/KI1NAM4/Project/Talk-With-Me/backend/app/api/v1/router.py), [frontend/src/app/app.routes.ts](file:///e:/hoctap/KI1NAM4/Project/Talk-With-Me/frontend/src/app/app.routes.ts) và [admin.routes.ts](file:///e:/hoctap/KI1NAM4/Project/Talk-With-Me/frontend/src/app/features/admin/admin.routes.ts), hệ thống hiện có **6 phân hệ** *(lưu ý: Community Voice Room đã bị bỏ theo quyết định D-07/D-41)*:

| # | Phân hệ | Backend API (`backend/app/api/v1/endpoints/`) | Frontend Routes (`frontend/src/app/`) | Hiện trạng Test đã có |
|---|---|---|---|---|
| **M1** | **Public, Auth, Profile & Settings** | `health.py`, `auth.py`, `users.py` | `/`, `/login`, `/register`, `/reset-password`, `/profile`, `/settings`, `/help`, `/health` | Unit + Integration (`test_auth_api.py`, `test_profile_api.py`, `test_settings_api.py`, `test_health_api.py`) + Playwright (`auth.spec.ts`) + Excel SCRUM-36, 40, 41, 42 |
| **M2** | **Onboarding & Placement Test** | `onboarding.py` | `/onboarding` | Unit (`test_onboarding_unit.py`) + Integration (`test_onboarding_api.py`) + Playwright (`onboarding.spec.ts`) + Excel SCRUM-43, 44 |
| **M3** | **AI Coach, Voice & Scoring Realtime** | `coach.py`, `voice.py`, `ws_tickets.py`, `ws_session.py`, `services/scoring/` | `/ai-coach`, `/ai-coach-session`, `/ai-coach-report/:id`, `/ai-coach/sessions/:id/feedback`, `/voice` | Unit (`test_coach_unit.py`, `test_scoring_unit.py`, `test_session_state_machine.py`, `test_ws_realtime_stt.py`, `test_ai_coach_behaviour.py`, `test_tts_service.py`) + Integration (`test_coach_api.py`, `test_scoring_api.py`, `test_ws_session_integration.py`) + Playwright (`coach.spec.ts`) + Excel SCRUM-45, 46, 47 |
| **M4** | **Scenarios & Roleplay** | `scenarios.py` | `/scenarios`, `/scenarios/:id`, `/scenario-detail/:id`, `/scenario-roleplay/:id`, `/scenario-result/:id` | Unit (`test_scenario_unit.py`) + Integration (`test_scenario_api.py`) + Playwright (`scenarios.spec.ts`) |
| **M5** | **Dashboard, Progress & Gamification** | `dashboard.py`, `progress.py`, `gamification.py` | `/dashboard`, `/progress`, `/achievements` | Unit (`test_progress_unit.py`, `test_gamification_unit.py`) + Integration (`test_gamification_api.py`) + Playwright (`gamification.spec.ts`) |
| **M6** | **Admin Portal** | `admin_accounts.py`, `admin_categories.py`, `admin_scenarios.py` | `/admin`, `/admin/users`, `/admin/categories`, `/admin/scenarios`, `/admin/scenarios/new`, `/admin/scenarios/:id` | Unit (`test_editor_llm_providers.py`) + Playwright (`admin-scenarios.spec.ts`) |

---

## 2. Kiểm kê hiện trạng: ĐÃ CÓ gì & THIẾU gì? (Full Web)

### A. Đối chiếu 5 Tầng Kiểm Thử (40% điểm — phải có mã nguồn chạy demo tại chỗ)

| Tầng | Trạng thái | Nằm ở đâu? Là gì? | Cách chạy hiện tại | Thiếu gì cho Full Web? |
|---|---|---|---|---|
| **1. Unit Test** | **ĐÃ CÓ (Phủ 6/6 phân hệ)** | - Backend: **22 file** `test_*.py` trong `backend/tests/unit/` (đã chạy `pytest tests/unit -q` pass 100%).<br>- Frontend: **18 file** `*.spec.ts` (Jasmine/Karma) trong `frontend/src/app/` + `frontend/tests/test_auth_password_reset.js`. | - BE: `cd backend; pytest tests/unit -v`<br>- FE: `cd frontend; npm run test` | Cài đủ `backend/requirements-dev.txt` để bật `pytest-cov` đo branch coverage toàn `app/` (>90%), kiểm tra chỗ nào còn <90% (vd `dashboard`, `progress`, `admin_*`) để bổ sung test. |
| **2. Integration Test** | **ĐÃ CÓ (Gần đủ)** | **10 file** `test_*.py` trong `backend/tests/integration/` (`auth`, `profile`, `settings`, `health`, `onboarding`, `coach`, `scoring`, `scenario`, `gamification`, `ws_session`). | - Riêng Auth (SQLite memory): `pytest tests/integration/test_auth_api.py -v`<br>- Full Docker (Postgres+Redis): `make test-integration` | Cài `schemathesis` để chạy local không lỗi collection; kiểm tra bổ sung integration test cho **Dashboard/Progress** và **Admin API** (`admin_accounts`, `admin_categories`, `admin_scenarios`) nếu chưa có file riêng. |
| **3. Postman API Test** | **THIẾU HOÀN TOÀN** | Hiện mới chỉ có file Excel mô tả API Auth/Profile/Settings (`docs/testing/test-cases/API_Test_Cases_Auth_Profile_Settings.xlsx`). | Chưa có (`newman` đã cài sẵn trên máy). | Tạo bộ **Postman Collection** cho **Full Web (M1 → M6)** có script `pm.test` kiểm tra HTTP status, JSON schema, token auth, RBAC Admin (403/404), và chạy được bằng `newman run`. |
| **4. Selenium UI Test** | **THIẾU SELENIUM** *(mới có Playwright)* | Hiện có **6 file Playwright** trong `e2e/` (`auth`, `onboarding`, `coach`, `scenarios`, `gamification`, `admin-scenarios`). | - Playwright hiện có: `npm run test:e2e`<br>- Python đã cài sẵn `selenium 4.50.0`. | Viết bộ **Selenium WebDriver** (`pytest` + `selenium`) chạy Chrome thật phủ **toàn bộ 6 phân hệ UI (M1 → M6)**, tái sử dụng selector từ `e2e/*.spec.ts`. |
| **5. k6 Performance Test** | **THIẾU HOÀN TOÀN** | Chưa có script `.js` nào cho k6. | Chưa có (`k6 v1.0.0.0` đã cài sẵn trên máy). | Viết script k6 test tải đa kịch bản cho **Full Web** (`health`, `login`, `me`, `dashboard`, `scenarios`, `coach/topics`, `progress`, `gamification`), lấy **`p(95)`** & error rate. |

---

### B. Đối chiếu 7 Đầu Việc Bắt Buộc Nộp BTL (Full Web)

| STT | Hạng mục | Trạng thái | Nằm ở đâu? | Cần làm thêm gì cho Full Web? |
|---|---|---|---|---|
| **1** | **Test Plan & Ma trận RTM** (Mục 1.4, 1.5 Báo cáo) | **THIẾU** | Đã có SRS (`docs/SRS_TalkWithMe.md`) và viewpoint Auth (`Test_Viewpoint_Auth_Profile_Settings.xlsx`). | Viết Test Plan cho toàn bộ 6 phân hệ + lập bảng **RTM Full Web** map `Module (M1..M6) → Req ID → Test Case ID → Automation (Pytest/Postman/Selenium/k6) → Defect ID`. |
| **2** | **Test Case Hộp đen (Excel: EP, BVA, Decision Table)** | **CÓ MỘT PHẦN** | Đã có 11 file `.xlsx` trong `docs/testing/` (chủ yếu cho M1, M2, M3). | Tạo/gom thành bộ Excel Hộp đen Full Web ghi rõ kỹ thuật **EP, BVA, Decision Table** cho cả **M1→M6** (đặc biệt bổ sung M4 Scenarios, M5 Gamification/Scoring, M6 Admin). |
| **3** | **Test Case Hộp trắng (CFG, $V(G)$, 100% phủ nhánh)** | **THIẾU** | Code mẫu lý tưởng có sẵn trong repo (`security.py`, `session_state_machine.py`, `scoring/metrics.py`). | Vẽ **CFG**, tính **$V(G)$**, liệt kê đường đi độc lập & test đạt **100% phủ nhánh** cho các hàm logic xương sống (chọn 2–3 hàm đại diện của M1, M3). |
| **4** | **Mã nguồn 5 tầng kiểm thử (40% điểm)** | **CÓ 2/5 TẦNG** | Unit + Integration đã có trong `backend/tests/` & `frontend/`. | Code hoàn chỉnh **Postman** (`tests/postman/`), **Selenium** (`tests/selenium/`), **k6** (`tests/k6/`) cho **Full Web (M1→M6)** + bù integration test còn thiếu (Admin/Dashboard). |
| **5** | **Báo cáo Code Coverage (>90%)** | **CHƯA XUẤT MINH CHỨNG** | Đã cấu hình `pytest-cov` trong `Makefile` & `ci.yml`, nhưng chưa có HTML report & chưa đạt/kiểm tra >90% toàn `app/`. | Cài `requirements-dev.txt`, đo coverage toàn `backend/app` + `frontend/`, bổ sung unit/integration test ở các module còn thấp để kéo tổng coverage **>90%**, xuất `htmlcov/` chụp ảnh Chương 4. |
| **6** | **Defect Log (≥ 2 lỗi thực tế)** | **ĐÃ CÓ 5 LỖI (ở M1)** | `BUG-001`..`BUG-005` trong `Test_Report_Authentication_Flow_SCRUM-40.xlsx` và `SCRUM-41.xlsx`. | Gom 5 bug có sẵn + test khám phá thêm **M2–M6** (Onboarding, Coach, Scenarios, Gamification, Admin) để ghi nhận thêm bug thực tế toàn web nếu có, tổng hợp thành 1 sheet Defect Tracker chung. |
| **7** | **CI/CD `.github/workflows/ci.yml` & Slide** | **CI CÓ 80%, SLIDE THIẾU** | [.github/workflows/ci.yml](file:///e:/hoctap/KI1NAM4/Project/Talk-With-Me/.github/workflows/ci.yml) (6 jobs: lint, unit BE/FE, integration BE, build FE). | Nâng cấp `ci.yml` (thêm `push`, `--cov-report=html`, `--cov-fail-under=90`, upload coverage artifact, job `newman` API test) + làm **Slide bảo vệ BTL**. |

---

## 3. Cấu trúc thư mục chuẩn cho phần làm thêm (Không xung đột Git)

Mỗi người phụ trách file riêng biệt theo module để làm song song và merge cực sạch:

```text
Talk-With-Me/
├── .github/workflows/ci.yml                                  # [Bạn] Cập nhật CI Full Web
├── backend/tests/
│   ├── unit/                                                 # [Bạn] Bổ sung test kéo coverage toàn app > 90%
│   └── integration/
│       └── test_admin_and_dashboard_api.py                   # [Bạn] Bổ sung nếu coverage Dashboard/Progress/Admin thấp
├── docs/testing/
│   ├── BTL_CHECKLIST_VA_PHAN_CONG.md                         # File này
│   └── btl/                                                  # (MỚI) Tài liệu nộp BTL
│       ├── 01_Test_Plan_Va_RTM_FullWeb.md                    # [Yến] Mục 1.4, 1.5
│       ├── 02_Blackbox_FullWeb_EP_BVA_DecisionTable.xlsx     # [Yến] Hộp đen Full Web + Defect Tracker
│       ├── 03_Whitebox_CFG_Coverage.md                       # [Bạn] Mục 3.2 (CFG, V(G), phủ nhánh 100%)
│       └── 04_Slide_Bao_Cao_BTL.pptx                         # [Chung] Slide thuyết trình
└── tests/                                                    # (MỚI) 3 tầng test còn thiếu
    ├── postman/
    │   ├── TalkWithMe_Local.postman_environment.json         # [Chung] Biến baseUrl, token, ids
    │   ├── 01_M1_M2_Auth_User_Onboarding.postman_collection.json   # [Yến] M1 + M2
    │   └── 02_M3_M6_Learning_Gamification_Admin.postman_collection.json # [Bạn] M3 + M4 + M5 + M6
    ├── selenium/
    │   ├── conftest.py                                       # [Chung] Setup Chrome WebDriver + fake mic flags
    │   ├── test_01_public_auth_onboarding_profile.py         # [Yến] Selenium UI cho M1 + M2
    │   └── test_02_coach_scenarios_gamification_admin.py     # [Bạn] Selenium UI cho M3 + M4 + M5 + M6
    └── k6/
        └── full_web_load_test.js                             # [Bạn] k6 Load Test toàn hệ thống (p95)
```

---

## 4. Phân công chi tiết Full Web: BẠN (Tui) vs YẾN

Chia đôi đúng **50/50** theo cả **phân hệ nghiệp vụ** lẫn **7 đầu việc BTL**:

### Phần việc của BẠN (Tui) — M3–M6 API/UI, Full Coverage >90%, Hộp trắng, k6 & CI/CD

| Bước | Việc cần làm | File đầu ra / Vị trí | Tiêu chí xong (Done) |
|---|---|---|---|
| **B1** | **Kiểm tra & kéo Code Coverage toàn Backend > 90%** | `backend/tests/unit/`, `backend/tests/integration/` | 1. Chạy `pip install -r backend/requirements-dev.txt`.<br>2. Chạy full coverage: `pytest tests/unit tests/integration --cov=app --cov-branch --cov-report=html:htmlcov --cov-report=term-missing` (bật Postgres/Redis test hoặc `docker-compose.test.yml`).<br>3. Soi các file dưới 90% (vd `dashboard.py`, `progress.py`, `admin_*.py`, `voice.py`), viết thêm test để tổng coverage đạt **>90%**, chụp ảnh `htmlcov/index.html` dán Chương 4. |
| **B2** | **Thiết kế Hộp trắng Full Logic (Mục 3.2)** | `docs/testing/btl/03_Whitebox_CFG_Coverage.md` | Làm đầy đủ CFG, tính $V(G) = E - N + 2 = P + 1$, tập đường đi độc lập & test đạt **100% phủ nhánh** cho 2–3 hàm cốt lõi đại diện:<br>- `validate_password_strength()` (`backend/app/core/security.py`)<br>- `SessionStateMachine.transition()` (`backend/app/services/session_state_machine.py`)<br>- `compute_overall_score()` (`backend/app/services/scoring/metrics.py`) |
| **B3** | **Tầng 3 (Phần B): Postman Collection cho M3 → M6** | `tests/postman/02_M3_M6_Learning_Gamification_Admin.postman_collection.json` | Viết request + `pm.test()` cho:<br>- **M3:** `POST /coach/sessions`, `POST /ws-tickets`, `GET /voice/voices`, `GET /coach/sessions/{id}/feedback`<br>- **M4:** `GET /scenarios`, `GET /scenarios/{id}`, bắt đầu & hoàn thành roleplay<br>- **M5:** `GET /dashboard`, `GET /progress`, `GET /gamification/missions`, `GET /gamification/badges`<br>- **M6:** `GET/POST/PUT/DELETE /admin/scenarios`, `/admin/categories`, `/admin/accounts` (cả case User thường gọi Admin bị 403/404). |
| **B4** | **Tầng 4 (Phần B): Selenium UI cho M3 → M6** | `tests/selenium/conftest.py`<br>`tests/selenium/test_02_coach_scenarios_gamification_admin.py` | Dùng Chrome option giả mic (`--use-fake-device-for-media-stream`, `--use-fake-ui-for-media-stream`) giống `playwright.config.ts`. Test UI thật:<br>- `/dashboard` hiển thị greeting, streak, daily mission<br>- `/ai-coach` → `/ai-coach-session` → xem `/ai-coach-report`<br>- `/scenarios` lọc nhóm → `/scenario-detail/:id` → `/scenario-roleplay/:id`<br>- `/progress` & `/achievements`<br>- `/admin` (login tài khoản admin, tạo/sửa/xóa scenario, kiểm tra guard chặn user thường). |
| **B5** | **Tầng 5: k6 Performance Test Full Web** | `tests/k6/full_web_load_test.js` | Chạy nhiều kịch bản song song: Guest hit `/health`, Learner login (`/auth/login`) rồi gọi liên hoàn `/me`, `/dashboard`, `/scenarios`, `/coach/topics`, `/progress`, `/gamification`. Đặt threshold **`http_req_duration: ['p(95)<500']`**, `http_req_failed: ['rate<0.01']`. Chạy `k6 run` và chụp ảnh kết quả `p(95)`. |
| **B6** | **Nâng cấp CI/CD GitHub Actions** | [.github/workflows/ci.yml](file:///e:/hoctap/KI1NAM4/Project/Talk-With-Me/.github/workflows/ci.yml) | - Thêm trigger `push` trên `main`, `develop`.<br>- Cập nhật job test chạy coverage cả unit+integration, thêm `--cov-report=html` và `--cov-fail-under=90`, upload `htmlcov` bằng `actions/upload-artifact@v4`.<br>- Thêm job `api-postman-tests` (dựng backend test + chạy `newman` cả 2 collection `01_` và `02_`). |
| **B7** | **Slide + Phần kỹ thuật Báo cáo** | `docs/testing/btl/04_Slide_Bao_Cao_BTL.pptx` | Hoàn thiện Chương 3.2 (Hộp trắng), Chương 4 (Coverage >90% & k6 `p95`), Chương 5 (CI/CD) và các slide demo kỹ thuật. |

---

### Phần việc của YẾN — Test Plan & RTM Full Web, Hộp đen M1–M6, M1–M2 API/UI & Defect Tracker

| Bước | Việc cần làm | File đầu ra / Vị trí | Tiêu chí xong (Done) |
|---|---|---|---|
| **Y1** | **Viết Test Plan & Ma trận RTM Full Web (Mục 1.4, 1.5)** | `docs/testing/btl/01_Test_Plan_Va_RTM_FullWeb.md` | - **Mục 1.4 Test Plan:** Mục tiêu, phạm vi đủ **6 phân hệ M1→M6**, chiến lược 5 tầng, phân công nhân sự, môi trường Docker/Chrome/k6/Newman, tiêu chí Entry/Exit.<br>- **Mục 1.5 Ma trận RTM:** Truy vết đầy đủ mọi chức năng từ `SRS` (`M1..M6`) → `Test Case ID` → `Automation File` → `Defect ID`. |
| **Y2** | **Hoàn thiện Excel Hộp đen Full Web (EP, BVA, Decision Table)** | `docs/testing/btl/02_Blackbox_FullWeb_EP_BVA_DecisionTable.xlsx` | Kế thừa 11 file `.xlsx` sẵn có trong `docs/testing/`, chuẩn hóa thành 1 workbook nộp BTL gồm:<br>- **Sheet `EP`:** Phân hoạch tương đương cho Auth, Onboarding, Scenarios filter, Admin Scenario form.<br>- **Sheet `BVA`:** Giá trị biên (`fullName` 0/1/2/120/121, `password` 5/6, thời lượng session/timeout 29s/30s/31s, điểm số 0/100, pagination limit).<br>- **Sheet `Decision_Table`:** Bảng quyết định cho Login (email × pass × rate-limit × rememberMe), Đổi/Reset Pass, Điều kiện thăng Level (D-02), Quyền truy cập Admin vs Learner.<br>- **Sheet `Full_TestCases`:** Danh sách test case phủ M1 → M6. |
| **Y3** | **Tầng 3 (Phần A): Postman Collection cho M1 & M2** | `tests/postman/TalkWithMe_Local.postman_environment.json`<br>`tests/postman/01_M1_M2_Auth_User_Onboarding.postman_collection.json` | Tạo file environment chung + viết request + `pm.test()` cho:<br>- **M1:** `/health`, `/auth/register` (201, 400, 409, 422), `/auth/login` (200, 401, 429), `/auth/refresh`, `/auth/logout`, `/auth/forgot-password`, `/auth/reset-password`, `/me` (GET, PATCH profile, PATCH settings, POST avatar, POST change-password).<br>- **M2:** `GET /onboarding/options`, `POST /onboarding`, `POST /onboarding/placement-test`. |
| **Y4** | **Tầng 4 (Phần A): Selenium UI cho M1 & M2** | `tests/selenium/test_01_public_auth_onboarding_profile.py` | Test UI thật bằng Chrome Selenium:<br>- `/` Landing page & điều hướng<br>- `/register` (validate tên/email/pass/checkbox + đăng ký thành công)<br>- `/login` & `/reset-password` (sai pass, khóa tạm, quên mật khẩu)<br>- `/onboarding` (chọn mục tiêu, trình độ, placement test, từ chối/cấp mic)<br>- `/profile` & `/settings` (sửa tên, đổi mật khẩu, bật/tắt cài đặt)<br>- `/help` & `/health`. |
| **Y5** | **Khám phá & Tổng hợp Defect Tracker Full Web (≥ 2 lỗi thực tế)** | Sheet `Defect_Tracker` trong `docs/testing/btl/02_Blackbox_FullWeb_EP_BVA_DecisionTable.xlsx` | - Gom **5 bug thật có sẵn** (`BUG-001`..`BUG-005` từ `SCRUM-40.xlsx` & `SCRUM-41.xlsx`), kiểm tra lại trên web đang chạy xem đã fix hay còn lỗi.<br>- Test tay/Selenium các màn **M2–M6** (Onboarding, Coach, Scenarios, Progress, Achievements, Admin) để ghi nhận thêm lỗi UI/UX/Logic nếu phát hiện (mỗi lỗi ghi đủ: `Bug ID`, `Module`, `Severity`, `Steps to Reproduce`, `Expected`, `Actual`, `Screenshot`). |
| **Y6** | **Slide + Phần nghiệp vụ Báo cáo** | `docs/testing/btl/04_Slide_Bao_Cao_BTL.pptx` | Hoàn thiện phần mở đầu, Test Plan & RTM, Hộp đen (EP/BVA/Decision Table), Defect Tracker & Slide demo Postman/Selenium. |

---

## 5. Bộ lệnh Demo 5 Tầng Full Web (Chạy tại chỗ trước Giảng viên)

### Bước 0: Khởi động toàn bộ hệ thống (Backend + Frontend + Postgres + Redis)
```powershell
# 1. Cài đủ thư viện test backend (chỉ cần chạy 1 lần)
pip install -r backend/requirements-dev.txt

# 2. Chạy full stack bằng Docker Compose
docker compose up -d
# Kiểm tra: Frontend tại http://localhost:4200 | Backend API tại http://localhost:8000/docs
```

### Bước 1 → 5: Chạy lần lượt 5 tầng kiểm thử
```powershell
# Tầng 1: Unit Test (Backend + Frontend) & Xuất HTML Coverage (>90%)
cd backend
pytest tests/unit -v --cov=app --cov-branch --cov-report=html:htmlcov --cov-report=term-missing
cd ..\frontend
npm run test

# Tầng 2: Integration Test Full Stack (Postgres + Redis thật)
cd ..
make test-integration
# (Hoặc chạy kèm coverage: kết hợp tests/unit + tests/integration trên Docker/local)

# Tầng 3: Postman API Test Full Web (chạy lần lượt M1-M2 và M3-M6 qua Newman)
newman run tests/postman/01_M1_M2_Auth_User_Onboarding.postman_collection.json -e tests/postman/TalkWithMe_Local.postman_environment.json
newman run tests/postman/02_M3_M6_Learning_Gamification_Admin.postman_collection.json -e tests/postman/TalkWithMe_Local.postman_environment.json

# Tầng 4: Selenium UI Test Full Web (mở Chrome chạy từ đầu đến cuối 6 phân hệ)
pytest tests/selenium -v

# Tầng 5: k6 Performance Test Full Web (xuất bảng thống kê có p95)
k6 run tests/k6/full_web_load_test.js
```

---

## 6. Lộ trình phối hợp gợi ý (4 ngày hoàn tất gọn gàng)

- **Ngày 1 — Chuẩn hóa nền & Hộp đen + Plan:**
  - **Bạn:** Cài `requirements-dev.txt`, chạy `pytest tests/unit tests/integration --cov=app --cov-branch`, lập danh sách file còn dưới 90% coverage.
  - **Yến:** Viết `01_Test_Plan_Va_RTM_FullWeb.md` và dựng cấu trúc `02_Blackbox_FullWeb_EP_BVA_DecisionTable.xlsx` (EP, BVA, Decision Table cho M1–M6).
- **Ngày 2 — Code 3 tầng test còn thiếu (Postman + Selenium + k6):**
  - **Bạn:** Code Postman `02_M3_M6...` + Selenium `test_02_...` + k6 `full_web_load_test.js`.
  - **Yến:** Code Postman `01_M1_M2...` + Environment JSON + Selenium `test_01_...`.
- **Ngày 3 — Kéo Coverage >90%, Hộp trắng, Defect & CI/CD:**
  - **Bạn:** Bổ sung unit/integration test kéo `app/` >90% -> xuất `htmlcov/`, viết `03_Whitebox_CFG_Coverage.md`, cập nhật `.github/workflows/ci.yml` chạy full + Newman + upload artifact.
  - **Yến:** Re-test 5 bug sẵn có + test khám phá M2–M6, chụp ảnh minh chứng hoàn thiện sheet `Defect_Tracker`.
- **Ngày 4 — Ghép báo cáo, Slide & Diễn tập Demo:**
  - Hai người ghép báo cáo tổng hợp, làm `04_Slide_Bao_Cao_BTL.pptx`, chạy thử chuỗi lệnh mục 5 từ Tầng 1 → Tầng 5 trên cùng 1 máy cho mượt trước khi nộp.

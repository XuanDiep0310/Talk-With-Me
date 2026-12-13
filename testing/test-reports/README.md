# Hệ Thống Tài Liệu & Báo Cáo Kiểm Thử — Talk-With-Me

Thư mục `testing/` lưu trữ tập trung **tài liệu thiết kế test case (Black-box / White-box)** và **báo cáo kết quả kiểm thử (Test Reports)** cho toàn bộ 6 phân hệ (`M1` – `M6`) của dự án **Talk-With-Me**, tách biệt hoàn toàn với **mã nguồn thực thi kiểm thử** đặt tại `backend/tests/`, `frontend/src/**/*.spec.ts`, `e2e/` và `tests/`.

---

## 1. Cấu trúc thư mục kiểm thử chuẩn

```text
Talk-With-Me/
├── testing/                                 # Tài liệu thiết kế test case & báo cáo kết quả
│   ├── test-cases/
│   │   ├── blackbox/                        # 14 file Excel (11 file M1–M3 gốc + 3 file M4–M6 mới + audit M1–M3)
│   │   │   ├── review_M1_M3_blackbox_audit.xlsx
│   │   │   ├── test_case_M1_auth_profile_settings(api).xlsx
│   │   │   ├── test_case_M1_auth_profile_settings(screen_ui).xlsx
│   │   │   ├── test_case_M1_auth_profile_settings(viewpoint).xlsx
│   │   │   ├── test_case_M1_authentication_flow(functional_security).xlsx
│   │   │   ├── test_case_M1_forgot_reset_password(functional_security).xlsx
│   │   │   ├── test_case_M1_profile_system_settings(functional_ui).xlsx
│   │   │   ├── test_case_M2_onboarding_survey_mic(functional_ux).xlsx
│   │   │   ├── test_case_M2_placement_test(logic_flow).xlsx
│   │   │   ├── test_case_M3_session_state_machine(unit_invariant).xlsx
│   │   │   ├── test_case_M3_websocket_realtime_stt(unit_integration).xlsx
│   │   │   ├── test_case_M3_ai_coach_behaviour(unit_ux).xlsx
│   │   │   ├── test_case_M4_scenarios_roleplay(functional_blackbox).xlsx
│   │   │   ├── test_case_M5_dashboard_gamification(functional_blackbox).xlsx
│   │   │   └── test_case_M6_admin_portal(functional_blackbox).xlsx
│   │   └── whitebox/                        # Phân tích CFG, V(G) (CFG_analysis.xlsx + 7 CFG_diagrams/*.png; chờ branch_coverage.xlsx từ T-07)
│   │       ├── README.md
│   │       ├── CFG_analysis.xlsx
│   │       └── CFG_diagrams/
│   └── test-reports/                        # Báo cáo phân loại theo cấp độ/loại kiểm thử
│       ├── README.md                        # File này
│       ├── unit/                            # Unit Test (Pytest Backend + Jasmine/Karma Frontend)
│       ├── integration/                     # Integration Test (Pytest + Postgres/Redis)
│       ├── api/                             # API Test (Postman / Newman)
│       ├── ui/                              # UI/E2E Test (Selenium WebDriver + Playwright)
│       ├── performance/                     # Performance / Load Test (Grafana k6)
│       ├── whitebox/                        # White-box CFG & Code Coverage
│       └── summary/                         # Báo cáo tổng hợp toàn dự án + Defect Tracker
│           ├── overall_test_summary.md
│           ├── test_execution_summary.xlsx
│           └── bug_summary.xlsx
├── tests/                                   # Mã nguồn & tài nguyên thực thi kiểm thử ngoài app
│   ├── postman/
│   │   ├── collections/                     # 6 collection tách theo module 01_M1..06_M6
│   │   └── environments/                    # Local & Staging environments
│   ├── selenium/
│   │   ├── pages/                           # Page Object Model (BasePage + 7 trang)
│   │   ├── test_cases/                      # 8 file pytest (24 tests phủ M1-M6)
│   │   └── conftest.py                      # Chrome fake-mic options, UiHelper & fixtures
│   └── k6/
│       └── full_web_load_test.js            # Script load test k6 (giữ nguyên logic gốc)
├── backend/tests/                           # Unit (23 files) & Integration (11 files) Backend
├── frontend/src/app/**/*.spec.ts            # Unit & Integration specs Frontend (21 files)
├── e2e/                                     # Playwright E2E specs (6 files, 12 tests)
└── .github/workflows/                       # CI/CD hiện hành (ci.yml, cd.yml) + manual workflows
```

> **Lưu ý:** Các file kiểm thử cũ nằm rải rác trong `docs/testing/`, `docs/*_TEST_REPORT_*.md`, `tests/k6/reports/`, 2 collection Postman gộp cũ và 2 file Selenium gộp cũ đã được tổng hợp/tách hoàn chỉnh sang cấu trúc chuẩn này và dọn gọn (toàn bộ bản gốc vẫn được lưu an toàn trong lịch sử Git).

---

## 2. Phân biệt rõ các khái niệm trong hệ thống

| Khái niệm | Ý nghĩa | Vị trí trong dự án |
|---|---|---|
| **Phương pháp kiểm thử (Methodology)** | Black-box Testing (phân hoạch tương đương, giá trị biên, kịch bản chức năng), White-box Testing (CFG, $V(G)$, phủ nhánh) | `testing/test-cases/blackbox/`, `testing/test-cases/whitebox/` |
| **Cấp độ / Loại kiểm thử (Test Level / Type)** | Unit, Integration, API, UI/E2E, Performance | `testing/test-reports/{unit,integration,api,ui,performance}/` |
| **Công cụ & Mã nguồn thực thi (Tools / Source)** | Pytest, Jasmine/Karma, Postman/Newman, Selenium, Playwright, k6 | `backend/tests/`, `frontend/src/`, `e2e/`, `tests/` |
| **Báo cáo & Tổng hợp kết quả (Test Reports)** | Ghi nhận kết quả thực tế (Pass/Fail/Blocked), thời điểm chạy, môi trường, danh sách lỗi | `testing/test-reports/` |

---

## 3. Bộ lệnh thực thi kiểm thử chuẩn

```powershell
# 1. Backend Unit Tests (+ xuất JUnit XML & Branch Coverage)
cd backend
pytest tests/unit -v --junitxml=../testing/test-reports/unit/results/unit-results.xml --cov=app --cov-branch --cov-report=html:../testing/test-reports/whitebox/coverage_report

# 2. Frontend Unit Tests (Jasmine / Karma)
cd frontend
npm run test -- --watch=false --browsers=ChromeHeadless

# 3. Backend Integration Tests (PostgreSQL 16 + Redis 7 qua Docker Compose)
make test-integration

# 4. API Tests (Newman — chạy từng module M1..M6 trên Local)
newman run tests/postman/collections/01_M1_Auth_Profile_Settings.json -e tests/postman/environments/TalkWithMe_Local.postman_environment.json -r cli,junit --reporter-junit-export testing/test-reports/api/results/01_M1-results.xml
# (Tương tự cho 02_M2..06_M6)

# 5. UI Tests — Selenium POM (Chrome + Fake Mic)
pytest tests/selenium -v

# 6. UI Tests — Playwright E2E
npm run test:e2e

# 7. Performance Test — k6 Full Web Load Test
k6 run --summary-export=testing/test-reports/performance/results/k6-summary.json tests/k6/full_web_load_test.js
```

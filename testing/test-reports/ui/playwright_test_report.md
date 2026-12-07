# Báo Cáo UI Testing — Playwright E2E — Talk-With-Me

> Nguồn kiểm kê thực tế từ `playwright.config.ts` và 6 file spec trong `e2e/`.

---

## 1. Mục tiêu kiểm thử
Kiểm thử End-to-End (E2E) các luồng nghiệp vụ trọng yếu trên toàn web bằng Playwright (Desktop Chrome với giả lập micro).

## 2. Phạm vi kiểm thử (`e2e/` — 6 file spec, 12 test cases)

| File spec (`e2e/`) | Phân hệ | Số test | Danh sách kịch bản |
|---|---|---:|---|
| `auth.spec.ts` | **M1** | 1 | Register, Login, Update Profile, and Change Settings |
| `onboarding.spec.ts` | **M2** | 2 | Complete Onboarding via Self-Selected Level; Complete Onboarding via Voice Test (Dev Mock / Fake STT) |
| `coach.spec.ts` | **M3** | 1 | Select Coach Topic, Start Voice Session, Tap Mic to Speak, Auto-play & Replay, End Session |
| `scenarios.spec.ts` | **M4** | 1 | Scenario Library → Detail 3 Tabs → Drill Skip/Next → Roleplay → Mission Evaluation Report |
| `gamification.spec.ts` | **M5** | 1 | Complete Coach session → XP, Streak, Daily Mission & Dashboard updated |
| `admin-scenarios.spec.ts` | **M6** | 6 | Admin CRUD scenario; review/enable Coach topic; edit rule & XP ledger; inspect session & revoke login; analytics & audit log; create daily mission & badge |
| **Tổng cộng Playwright E2E** | **M1 – M6** | **12** | — |

## 3. Môi trường kiểm thử (theo `playwright.config.ts`)
- **Base URL mặc định:** `http://localhost:4200` (có thể ghi đè bằng `PLAYWRIGHT_BASE_URL`).
- **Trình duyệt:** Desktop Chrome (`chromium`) với `--use-fake-device-for-media-stream`, `--use-fake-ui-for-media-stream`.
- **Cấu hình chạy:** `workers: 1`, `retries: 0`, `timeout: 30s`, `trace: 'on-first-retry'`.

## 4. Công cụ sử dụng
- `@playwright/test` (Node.js / TypeScript).

## 5. Quy trình thực hiện
```powershell
npm run test:e2e
```

## 6. Kết quả thực tế
- **Trạng thái:** **CHƯA CÓ DỮ LIỆU** *(hiện không có file kết quả thực thi Playwright — HTML/JSON/JUnit report, screenshots hay videos — được lưu trong repository).*

## 7. Số lượng Pass, Fail, Blocked
- **Passed:** CHƯA CÓ DỮ LIỆU
- **Failed:** CHƯA CÓ DỮ LIỆU
- **Blocked / Not Run:** CHƯA CÓ DỮ LIỆU (12 test cases hiện có trong mã nguồn `e2e/`).

## 8. Lỗi phát hiện
- **CHƯA CÓ DỮ LIỆU.**

## 9. Đánh giá và nhận xét
- Bộ Playwright E2E trong `e2e/` đã phủ đủ cả 6 phân hệ `M1`–`M6` (12 kịch bản luồng chính, nổi bật là 6 kịch bản quản trị ở `admin-scenarios.spec.ts`).
- **Việc cần làm tiếp:** Chạy `npm run test:e2e` trên môi trường Local đang khởi động, xuất report/screenshots/videos vào `testing/test-reports/ui/` để bổ sung số liệu thực tế cho báo cáo BTL.

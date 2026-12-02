# Kiến trúc hiện tại — AI HERITAGE

Tài liệu này mô tả hiện trạng M1–M6, không phải kiến trúc đích của toàn sản phẩm.

## Ứng dụng

- Next.js App Router, React, TypeScript và Tailwind CSS cung cấp giao diện và xử lý nghiệp vụ phía server.
- `src/app/` chứa route, Server Actions và biểu mẫu. Khu vực `/staff` yêu cầu phiên đăng nhập.
- `src/lib/auth/` xử lý tài khoản cấp sẵn qua `AUTH_ACCOUNTS`, mật khẩu scrypt, phiên và quyền. Phiên được giữ trong bộ nhớ một tiến trình; M3–M5 admin-only, M6 cho phép ba vai trò tạo/xem draft theo tổ chức.
- `src/lib/organizations/`, `src/lib/people/`, `src/lib/documents/`, `src/lib/scripts/` chứa validation và truy vấn PostgreSQL theo miền.
- `src/lib/ai/` định nghĩa DeepSeek adapter và mock dành cho Playwright; chỉ `DEEPSEEK_API_KEY` phía server mới bật gọi provider thật.
- `src/lib/db.ts` tạo PostgreSQL pool dùng chung trong tiến trình. Truy vấn dùng tham số; migration chạy riêng qua `scripts/migrate.mjs`.

## Dữ liệu

- PostgreSQL 17 qua Docker Compose, hai dịch vụ/volume tách biệt cho ứng dụng và kiểm thử.
- `db/migrations/001_organizations.sql` tạo tổ chức; `002_people.sql` thêm giáo viên/lớp; `003_documents.sql` thêm tài liệu; `004_scripts.sql` thêm phạm vi tổ chức/nguồn, draft, liên kết nguồn và usage ledger. Migration chạy tuần tự qua `schema_migrations`.
- Hồ sơ tài liệu M5 gồm nội dung và metadata; M6 gắn tổ chức, tiêu đề và URL nguồn. Tài liệu M5 hiện hữu được giữ nguyên với tổ chức chưa gán cho tới khi admin gán.
- Draft JSON lưu theo tổ chức và liên kết nguồn. Bảng `ai_usage` giữ reservation/usage để áp dụng cap ngân sách tháng.
- Playwright chỉ dùng `TEST_DATABASE_URL` riêng, tên DB kết thúc `_test`; app dùng `DATABASE_URL`.

## Kiểm thử và vận hành

- Playwright/Chromium kiểm tra desktop và viewport điện thoại; lint bằng ESLint; kiểm tra kiểu bằng TypeScript.
- Dev và build gọi Next.js với Webpack theo scripts trong `package.json`.
- Không có FastAPI, ORM, pgvector, RAG hoặc dịch vụ bản đồ trong hiện trạng M1–M6; DeepSeek API được gọi trực tiếp bằng `fetch`, không thêm SDK.

## Giới hạn đã biết

- Phiên đăng nhập mất khi restart và không dùng chung giữa nhiều tiến trình; chưa có giới hạn thử sai.
- Tài khoản teacher/expert cần `organizationId` trong `AUTH_ACCOUNTS`; chưa liên kết với hồ sơ giáo viên.
- M6 nhận bài viết dán thủ công, không tải URL và không xác minh độc lập nhà xuất bản.
- Không có duyệt nội dung hai bước hoặc chat AI; đây là mốc sau M6.
- M6–M18 trong `PROGRESS.md` là các mốc chức năng/tích hợp còn lại.

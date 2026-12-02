# Kiến trúc hiện tại — AI HERITAGE

Tài liệu này mô tả hiện trạng sau M5, không phải kiến trúc đích của toàn sản phẩm.

## Ứng dụng

- Next.js App Router, React, TypeScript và Tailwind CSS cung cấp giao diện và xử lý nghiệp vụ phía server.
- `src/app/` chứa route, Server Actions và biểu mẫu. Khu vực `/staff` yêu cầu phiên đăng nhập.
- `src/lib/auth/` xử lý tài khoản cấp sẵn qua `AUTH_ACCOUNTS`, mật khẩu scrypt, phiên và quyền. Phiên được giữ trong bộ nhớ một tiến trình; admin hiện là vai trò duy nhất quản lý tổ chức, giáo viên/lớp và tài liệu.
- `src/lib/organizations/`, `src/lib/people/`, `src/lib/documents/` chứa validation và truy vấn PostgreSQL theo từng miền.
- `src/lib/db.ts` tạo PostgreSQL pool dùng chung trong tiến trình. Truy vấn dùng tham số; migration chạy riêng qua `scripts/migrate.mjs`.

## Dữ liệu

- PostgreSQL 17 qua Docker Compose, hai dịch vụ/volume tách biệt cho ứng dụng và kiểm thử.
- `db/migrations/001_organizations.sql` tạo tổ chức; `002_people.sql` thêm giáo viên/lớp; `003_documents.sql` thêm tài liệu. Migration được áp dụng theo thứ tự và ghi vào `schema_migrations`.
- Hồ sơ tài liệu gồm UUID, tên tệp, nội dung văn bản, email người tải và thời gian tạo. M5 hỗ trợ `.txt` UTF-8 tối đa 1 MB; nội dung và metadata lưu trong bảng `documents`.
- Playwright chỉ dùng `TEST_DATABASE_URL` riêng, tên DB kết thúc `_test`; app dùng `DATABASE_URL`.

## Kiểm thử và vận hành

- Playwright/Chromium kiểm tra desktop và viewport điện thoại; lint bằng ESLint; kiểm tra kiểu bằng TypeScript.
- Dev và build gọi Next.js với Webpack theo scripts trong `package.json`.
- Không có FastAPI, ORM, pgvector, LLM/RAG hoặc dịch vụ bản đồ trong hiện trạng M1–M5.

## Giới hạn đã biết

- Phiên đăng nhập mất khi restart và không dùng chung giữa nhiều tiến trình; chưa có giới hạn thử sai.
- Quyền admin-only đang là chính sách tạm cho các màn hình quản trị; tài khoản chưa gắn với tổ chức hoặc giáo viên.
- Tài liệu hiện chưa gắn với tổ chức/kịch bản; chỉ đọc trong giao diện, chưa có tải xuống hoặc xóa.
- M6–M18 trong `PROGRESS.md` là các mốc chức năng/tích hợp còn lại.

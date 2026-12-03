# Kiến trúc hiện tại — AI HERITAGE

Ứng dụng chạy nghiệp vụ phía server trong Next.js và lưu dữ liệu bằng PostgreSQL.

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

## Duyệt, chuyến đi và học tập

- Migrations 005–008 quản lý duyệt hai bước, phiên bản kịch bản, chuyến, nhóm và mã. Chuyến ghim nội dung và tư liệu trước khi bắt đầu.
- `src/lib/participation` kiểm tra mã, chữ ký phiếu chọn nhóm, giới hạn thử mã, sức chứa và thiết bị đang giữ phiên. PostgreSQL khóa bản ghi khi nhiều thiết bị nhận cùng một nhóm.
- `src/lib/journeys` chứa tuyến và nguồn ảnh. Ảnh, font và giấy phép font được phục vụ từ thư mục public. Sơ đồ chỉ thể hiện thứ tự điểm.
- `src/lib/learning` kiểm tra quyền theo phiên nhóm hoặc người quản lý chuyến, kiểm tra GPS trước khi mở nhiệm vụ, lưu bài làm và truy xuất nguồn đã duyệt. Điểm GPS được cấu hình theo chuyến và phiên bản kịch bản.
- Bài làm, lượt tương tác và điểm gắn với nhóm. Hệ thống chặn đọc sau 90 ngày từ khi hoàn tất hoặc hủy. Khi server hoạt động, tác vụ khởi động và tác vụ mỗi giờ dọn các bản ghi hết hạn. Quá trình dọn giữ lại hồ sơ chuyến và cấu hình nhóm của M9.
- Phiên người phụ trách M2 vẫn nằm trong bộ nhớ một tiến trình. Phiên thiết bị nhóm lưu dạng hash trong DB. Camera và GPS dùng quyền trình duyệt, cần HTTPS khi truy cập từ điện thoại qua mạng.

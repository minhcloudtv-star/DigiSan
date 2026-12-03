# Dự án: AI HERITAGE – Smart Heritage Learning Platform

## Mục tiêu
Web App hỗ trợ học sinh tìm hiểu di sản và giáo viên tổ chức hoạt động học tập về di sản với sự hỗ trợ của AI. Dự án thí điểm tại Thành cổ Quảng Trị, sử dụng LLM/RAG để hỗ trợ tra cứu và học tập dựa trên tài liệu di sản.

## Tech stack
- M1 đã cài: Next.js 16.4.6 (App Router), React/React DOM 19.3.0, TypeScript 5.9.3, Tailwind CSS 4.3.3, PostCSS 8.5.34.
- Runtime: Node.js 24.x (`.nvmrc`); đã kiểm tra với Node.js 24.23.0 và npm 11.20.0.
- Test: Playwright 1.65.2, Chromium; desktop và kích thước điện thoại.
- Lint: ESLint 9.39.5, eslint-config-next 16.4.6.
- Dev/build dùng Webpack vì Turbopack gặp lỗi mở cổng nội bộ trong môi trường kiểm tra.
- M3 đã cài: PostgreSQL 17.12 qua Docker Compose (image khóa digest), pg 8.23.1 và @types/pg 8.23.1; Next.js xử lý nghiệp vụ phía server.
- M6–M8 không thêm thư viện AI hoặc SDK; DeepSeek gọi qua `fetch`. Chưa cài Python/FastAPI, pgvector hoặc RAG.

## M2 — Xác thực thí điểm
- Không thêm thư viện: dùng `node:crypto` (scrypt, token ngẫu nhiên), Next.js Server Actions và cookie.
- Tài khoản cấp sẵn qua `AUTH_ACCOUNTS` trong `.env`; mật khẩu là salt:hash, không lưu mật khẩu thô.
- Vai trò: admin, teacher, expert; cả ba vào /staff, chỉ admin xem nội dung /staff/admin.
- Phiên trong bộ nhớ một tiến trình, hết hạn 8 giờ, đăng xuất thu hồi phía server; restart mất phiên.
- Cookie HttpOnly, SameSite=Lax, Secure ở production (cần HTTPS).
- Chưa dùng DB; cần kho phiên dùng chung và giới hạn thử sai trước khi triển khai công khai/nhiều tiến trình.

## M3 — Tổ chức
- Admin được xem danh sách/chi tiết, tạo và sửa tổ chức; teacher/expert/khách bị chặn cả ở thao tác ghi.
- Hồ sơ: UUID, mã duy nhất tối đa 40 ký tự Latin/số/gạch ngang/gạch dưới (chuẩn hóa chữ hoa), tên tối đa 200, loại school/education_unit, địa chỉ tùy chọn tối đa 500.
- PostgreSQL lưu bền vững; db/migrations/001_organizations.sql được theo dõi bằng schema_migrations.
- DATABASE_URL dùng cho app; TEST_DATABASE_URL dùng cho Playwright và migration test, phải riêng biệt, tên DB kết thúc _test. Không dùng DB thật cho test.
- Chưa có xóa. M6 dùng `organizationId` để giới hạn tài khoản theo tổ chức; M8 bổ sung `teacherId` cho tài khoản giáo viên. Giáo viên và lớp đã liên kết với tổ chức từ M4.

## M4 — Giáo viên và lớp
- Migration 002 thêm teachers/classes, giữ nguyên bảng/dữ liệu organizations; lớp tham chiếu tổ chức và tùy chọn giáo viên cùng tổ chức.
- Hồ sơ giáo viên: tên bắt buộc, email tùy chọn; lớp: tên bắt buộc, khối/năm học tùy chọn.
- Quyền quản lý giáo viên/lớp vẫn admin-only theo chính sách M3; `teacherId` bổ sung ở M8 chỉ dùng để nhận diện người duyệt bước hai, không cấp quyền quản lý M4. Teacher/expert/khách bị chặn thao tác M4.
- Chưa có xóa hoặc nhiều giáo viên/lớp. M8 bổ sung liên kết tài khoản giáo viên với hồ sơ bằng `teacherId` trong `AUTH_ACCOUNTS`.

## M5 — Tài liệu lịch sử
- Admin tải và đọc lại tài liệu văn bản `.txt` UTF-8, giới hạn 1 MB; nội dung và hồ sơ lưu trong PostgreSQL bằng migration `003_documents.sql`.
- Teacher/expert chưa có quyền quản lý tài liệu.

## M6 — Bản nháp kịch bản
- Dùng DeepSeek `deepseek-flash`, key phía server trong `DEEPSEEK_API_KEY`; test tự động chỉ dùng mock.
- Admin/teacher/expert làm việc trong phạm vi tổ chức; teacher/expert cần `organizationId` trong `AUTH_ACCOUNTS`.
- Tối đa 5 bài nguồn HTTPS, 8.000 ký tự/bài, 30.000 input token ước tính, 4.000 output token; ngân sách app tối đa $5/tháng.
- Đầu ra JSON được kiểm tra server-side. Chưa có duyệt chuyên gia/giáo viên hoặc chat AI trong M6.

## Lệnh
Chạy tại thư mục gốc với Node.js 24 (`nvm use` nếu có nvm).
- Cài dependencies theo lockfile: `npm ci`
- Cài trình duyệt kiểm thử lần đầu: `npx playwright install chromium`
- Khởi động DB: `docker compose up -d db db-test` (cần Docker Desktop và cấu hình .env).
- Migration DB ứng dụng: `npm run db:migrate`
- Migration DB kiểm thử: `npm run db:migrate:test`
- M7/M8 dùng migrations `005_script_expert_reviews.sql` và `006_teacher_script_reviews.sql`; đã chạy trên TEST database, DB ứng dụng cần chạy migration trước khi dùng duyệt.
- Test riêng M4: `npm run test:people`
- Test riêng M3: `npm run test:organizations`
- Test DB mất kết nối: `npm run test:organizations:db-error`
- Chạy dev: `npm run dev` — mở http://localhost:3000
- Tạo hash mật khẩu bằng nhập kín: `npm run auth:hash`
- Test riêng M2: `npm run test:auth`
- Test production sau build: `M2_TEST_PRODUCTION=1 npm test`
- Test: `npm test` — tự bật server kiểm thử tại 127.0.0.1:3100; cần cổng 3100 trống.
- Test toàn bộ tuần tự (khuyến nghị vì test M6/M7 dùng dữ liệu DB chung): `npm test -- --workers=1`
- Test duyệt M7/M8: `npx playwright test tests/script-reviews.spec.ts tests/teacher-script-review.spec.ts`
- Test M9: `npm test -- tests/trips.spec.ts tests/trip-rules.spec.ts tests/trip-codes.spec.ts --workers=1`
- Lint: `npm run lint` — không chấp nhận warning.
- Kiểm tra kiểu: `npm run typecheck`
- Build: `npm run build`
- Chạy production sau build: `npm start` — dừng dev trước nếu dùng cùng cổng 3000.

## Quy tắc bắt buộc
- Sau mỗi thay đổi, chạy test và lint; chỉ báo "xong" khi cả hai pass.
- Làm từng bước nhỏ, mỗi lần một tính năng.
- Không xóa file, không đổi thư viện, không sửa schema DB nếu chưa hỏi.
- Không ghi secret/API key vào code, dùng `.env`.
- Trước khi code, tóm tắt kế hoạch và chờ tôi đồng ý.

## M7 — Duyệt chuyên gia
- Admin phân công chuyên gia có tài khoản cùng tổ chức; server chỉ cho người được giao ra quyết định.
- Kết quả gồm duyệt, yêu cầu sửa, từ chối; hai kết quả sau cần nhận xét.
- Migration `005_script_expert_reviews.sql` thêm trạng thái, revision, lịch sử append-only và DB trigger chặn chuyển trạng thái sai.

## M8 — Giáo viên duyệt hoạt động
- Giáo viên cần `teacherId` trong `AUTH_ACCOUNTS`, khớp hồ sơ bảng `teachers` cùng tổ chức. Mọi giáo viên hợp lệ trong tổ chức có thể duyệt kịch bản đã qua bước chuyên gia.
- Chỉ sửa `tasks[].title`, `tasks[].content`, `tasks[].question`, `tasks[].hints`. Trường lịch sử, nguồn, `sourceIds`, `unverifiedClaims` và metadata chỉ đọc; server ghép các trường hoạt động vào nội dung hiện có từ DB.
- Kết quả thêm vào `script_review_events`, không ghi đè. `isDraftReadyForTrip` gọi helper M7 `isScriptReadyForTrip` và kiểm tra fingerprint lịch sử/hoạt động hiện tại.
- Migration `006_teacher_script_reviews.sql` mở rộng cơ chế M7; chạy `npm run db:migrate` trước khi dùng DB ứng dụng.
- Giới hạn: nếu dữ liệu lịch sử đổi sau `fully_approved`, readiness bị vô hiệu nhưng chưa có luồng admin tái mở duyệt chuyên gia. Chưa triển khai chuyến đi M9.

## M9 — Chuyến đi và nhóm
- M9 hoàn thành. M10–M18 được theo dõi trong docs/PROGRESS.md; qrcode và jsQR được bổ sung ở M10.
- Migrations `007_trips.sql` và `008_trip_group_guard.sql` thêm trips, groups, mã tham gia và DB guards; đã áp dụng TEST DB, DB ứng dụng cần chạy `npm run db:migrate`.
- Teacher tạo/quản lý chuyến đi của mình trong tổ chức; admin quản lý mọi chuyến; expert/khách bị chặn. Người tạo nhận diện bằng email tài khoản, không cần thêm liên kết M4.
- Mỗi chuyến ghim snapshot kịch bản, nguồn, revision và fingerprint. Tạo/sửa/bắt đầu gọi `isDraftReadyForTrip` của M8; không viết lại điều kiện duyệt hai bước.
- Mã 8 ký tự sinh bằng `node:crypto`, chỉ lưu HMAC với `TRIP_JOIN_CODE_SECRET` trong `.env`, và chỉ hiển thị mã thô khi cấp. M9 chỉ có mã chữ, chưa có QR hoặc luồng học sinh M10.
- Không lưu thành viên hoặc thông tin cá nhân học sinh. Giới hạn thử mã thuộc M10.
- Nhóm chỉ lưu tên (tối đa 120 ký tự, duy nhất trong chuyến đi); sức chứa là số nguyên dương, form mặc định 6 và giới hạn 1.000 nhưng server/DB chưa áp dụng trần 1.000. Chưa có luồng tham gia để thực thi sức chứa. Cần ít nhất một nhóm trước khi bắt đầu.

## Tài liệu liên quan
- Đặc tả: `docs/SPEC.md`
- Tiến độ và các mốc: `docs/PROGRESS.md`
- Kiến trúc hiện tại: `docs/ARCHITECTURE.md`

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

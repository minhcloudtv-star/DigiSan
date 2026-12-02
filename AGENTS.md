# Dự án: AI HERITAGE – Smart Heritage Learning Platform

## Mục tiêu
Web App hỗ trợ học sinh tìm hiểu di sản và giáo viên tổ chức hoạt động học tập về di sản với sự hỗ trợ của AI. Dự án thí điểm tại Thành cổ Quảng Trị, sử dụng LLM/RAG để hỗ trợ tra cứu và học tập dựa trên tài liệu di sản.

## Tech stack
- M1 đã cài: Next.js 16.4.6 (App Router), React/React DOM 19.3.0, TypeScript 5.9.3, Tailwind CSS 4.3.3, PostCSS 8.5.34.
- Runtime: Node.js 24.x (`.nvmrc`); đã kiểm tra với Node.js 24.23.0 và npm 11.20.0.
- Test: Playwright 1.65.2, Chromium; desktop và kích thước điện thoại.
- Lint: ESLint 9.39.5, eslint-config-next 16.4.6.
- Dev/build dùng Webpack vì Turbopack gặp lỗi mở cổng nội bộ trong môi trường kiểm tra.
- Backend/DB và AI dự kiến cho mốc sau, chưa cài: Python, FastAPI, PostgreSQL, pgvector, LLM/RAG.

## M2 — Xác thực thí điểm
- Không thêm thư viện: dùng `node:crypto` (scrypt, token ngẫu nhiên), Next.js Server Actions và cookie.
- Tài khoản cấp sẵn qua `AUTH_ACCOUNTS` trong `.env`; mật khẩu là salt:hash, không lưu mật khẩu thô.
- Vai trò: admin, teacher, expert; cả ba vào /staff, chỉ admin xem nội dung /staff/admin.
- Phiên trong bộ nhớ một tiến trình, hết hạn 8 giờ, đăng xuất thu hồi phía server; restart mất phiên.
- Cookie HttpOnly, SameSite=Lax, Secure ở production (cần HTTPS).
- Chưa dùng DB; cần kho phiên dùng chung và giới hạn thử sai trước khi triển khai công khai/nhiều tiến trình.

## Lệnh
Chạy tại thư mục gốc với Node.js 24 (`nvm use` nếu có nvm).
- Cài dependencies theo lockfile: `npm ci`
- Cài trình duyệt kiểm thử lần đầu: `npx playwright install chromium`
- Chạy dev: `npm run dev` — mở http://localhost:3000
- Tạo hash mật khẩu bằng nhập kín: `npm run auth:hash`
- Test riêng M2: `npm run test:auth`
- Test production sau build: `M2_TEST_PRODUCTION=1 npm test`
- Test: `npm test` — tự bật server kiểm thử tại 127.0.0.1:3100; cần cổng 3100 trống.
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

## Tài liệu liên quan
@./SPEC.md
@./PROGRESS.md

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

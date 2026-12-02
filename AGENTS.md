# Dự án: AI HERITAGE – Smart Heritage Learning Platform

## Mục tiêu
Web App hỗ trợ học sinh tìm hiểu di sản và giáo viên tổ chức hoạt động học tập về di sản với sự hỗ trợ của AI. Dự án thí điểm tại Thành cổ Quảng Trị, sử dụng LLM/RAG để hỗ trợ tra cứu và học tập dựa trên tài liệu di sản.

## Tech stack
- Frontend: Next.js, TypeScript, Tailwind CSS.
- Backend/DB: Python, FastAPI, PostgreSQL, pgvector.
- AI: LLM/RAG.
- Test: Đề xuất Vitest/Playwright cho frontend và pytest cho backend; chưa được xác nhận.

## Lệnh quan trọng
Các lệnh npm dưới đây giả định scripts tương ứng đã được cấu hình tại thư mục gốc; chưa xác nhận chúng tồn tại. Kiểm tra `package.json` trước khi chạy; nếu thiếu, báo lại và đề xuất cấu hình.
- Chạy dev: `npm run dev`
- Test: `npm test`
- Lint: `npm run lint`
- Build: `npm run build`

## Quy tắc bắt buộc
- Sau mỗi thay đổi, chạy test và lint; chỉ báo "xong" khi cả hai pass.
- Làm từng bước nhỏ, mỗi lần một tính năng.
- Không xóa file, không đổi thư viện, không sửa schema DB nếu chưa hỏi.
- Không ghi secret/API key vào code, dùng `.env`.
- Trước khi code, tóm tắt kế hoạch và chờ tôi đồng ý.

## Tài liệu liên quan
@./SPEC.md
@./PROGRESS.md

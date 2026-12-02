# AI HERITAGE

Nền tảng hỗ trợ học tập về di sản, thí điểm tại Thành cổ Quảng Trị.
M1 cung cấp trang chủ tiếng Việt và bộ khung Next.js App Router, TypeScript, Tailwind CSS.

## Chạy tại máy

Dùng Node.js 24.x và npm. Nếu có nvm, chạy `nvm use` trước.

```bash
npm ci
npx playwright install chromium
npm run dev
```

Mở http://localhost:3000. M1 chưa cần API key hoặc biến môi trường.
Không đưa secret vào Git; `.env` đã được bỏ qua.

## Kiểm tra

```bash
npm test
npm run lint
npm run typecheck
npm run build
```

Playwright tự khởi động server riêng tại cổng 3100, kiểm tra nội dung trang chủ,
ngôn ngữ, HTTP 200 và không tràn ngang ở desktop/điện thoại trên Chromium.
Cần để trống cổng 3100. Đây là kiểm tra kích thước điện thoại mô phỏng, chưa phải thiết bị thật.

Sau build, dừng dev rồi chạy `npm start` và mở http://localhost:3000 để thử production.
Dev/build dùng Webpack vì Turbopack gặp lỗi mở cổng nội bộ trong môi trường kiểm tra.

## Tài liệu

- [Quy tắc và lệnh thực tế](AGENTS.md)
- [Đặc tả](docs/SPEC.md)
- [Tiến độ](docs/PROGRESS.md)

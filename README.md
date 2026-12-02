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

## M2 — Đăng nhập người phụ trách

Tài khoản được người vận hành cấp sẵn qua biến server `AUTH_ACCOUNTS`.
Không có đăng ký hoặc khôi phục mật khẩu trong M2.

1. Dùng Node.js 24, chạy `npm run auth:hash` trong terminal tương tác.
2. Nhập mật khẩu từ 12 ký tự; công cụ chỉ xuất `salt:hash`, không hiển thị mật khẩu.
3. Trong `.env`, cấu hình JSON theo mẫu sau, thay email/tên/hash bằng dữ liệu của bạn:

```dotenv
AUTH_ACCOUNTS='[{"email":"teacher@your-school.example","name":"Tên giáo viên","role":"teacher","passwordHash":"REPLACE_WITH_SALT_AND_HASH"}]'
```

Có thể thêm tài khoản trong mảng với role `admin`, `teacher`, `expert`; email phải duy nhất.
Xem `.env.example`. Không commit `.env` hoặc dùng biến `NEXT_PUBLIC_` cho tài khoản.
Khởi động lại server sau khi thay đổi tài khoản.

4. Chạy `npm run dev`, mở http://localhost:3000/login.
5. Đăng nhập, tải lại `/staff`, kiểm tra tên và vai trò; thử `/staff/admin`.
6. Chỉ quản trị xem được nội dung quản trị; giáo viên/chuyên gia thấy thông báo không có quyền.
7. Đăng xuất rồi mở `/staff` để kiểm tra yêu cầu đăng nhập lại.

Các lệnh kiểm tra:

```bash
npm run test:auth
npm test
npm run lint
npm run typecheck
npm run build
M2_TEST_PRODUCTION=1 npm test
```

Lệnh cuối kiểm tra bản đã build bằng `npm start` tại cổng 3100, gồm cookie `Secure`.
Tài khoản `example.test` chỉ được truyền vào server do Playwright khởi động, không tạo tài khoản thật.
Test M1 giữ nguyên. Hết hạn 8 giờ được kiểm tra trực tiếp ở kho phiên bằng thời gian mô phỏng;
các luồng đăng nhập/phân quyền/đăng xuất kiểm tra qua trình duyệt.

Phiên ngẫu nhiên được lưu bằng hash token trong bộ nhớ một tiến trình, cookie `HttpOnly`,
`SameSite=Lax`, hết hạn sau 8 giờ, `Secure` ở production. Production cần HTTPS.
Đăng xuất thu hồi phiên phía server; khởi động lại mất các phiên hiện tại.
Chưa phù hợp triển khai nhiều tiến trình/serverless hoặc mở đăng nhập công khai:
cần kho phiên dùng chung và giới hạn thử sai trước bước đó.

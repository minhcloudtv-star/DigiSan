# AI HERITAGE

Nền tảng hỗ trợ học tập về di sản, thí điểm tại Thành cổ Quảng Trị.

## Khởi động trên máy mới

Cần Node.js 24.x, Bash và Docker với Compose v2 trở lên. Chạy tại thư mục gốc của dự án, có kết nối mạng trong lần cài đầu. Cần cổng 3000 cho web và 15433 cho PostgreSQL trên cấu hình mới.

```bash
./scripts/start-local.sh
```

Script tạo khóa và mật khẩu ngẫu nhiên nếu chưa có `.env`, build container web, khởi động PostgreSQL, áp dụng migration và nạp chuyến Thành cổ. Mở [trang chủ](http://127.0.0.1:3000). Dữ liệu nằm trong Docker volume. Chạy lại lệnh trên sau khi cập nhật mã nguồn để build lại ứng dụng và tiếp tục dùng dữ liệu cũ.

- Nếu đã có `.env`, script dùng cấu hình hiện tại. Cổng DB được lấy từ `DATABASE_URL`. Với DB cũ đã có chuyến, tiếp tục dùng mã tham gia và mật khẩu hiện hành.
- Máy mới lưu mật khẩu trong `.local/accounts-*/admin-password`, `teacher-password` và `expert-password` cùng thư mục. Tài khoản tương ứng là `admin@digisan.test`, `teacher@digisan.test`, `expert@digisan.test`. Máy đã cấu hình trước đây có thể dùng mật khẩu tại `~/.config/digisan/`.
- Xem mã nhóm và nhật ký khởi động bằng `docker compose logs web`. Nếu mã đã được cấp lại, giáo viên có thể cấp mã mới ở trang quản lý chuyến.
- Muốn chạy Next.js trực tiếp bằng npm trên máy, chạy `docker compose stop web` nếu container web đang mở, rồi `./scripts/start-local.sh --host`. Chế độ này dùng chung PostgreSQL và giữ terminal mở. Dừng bằng Ctrl+C.
- Dừng bản container bằng `docker compose --profile local stop web db`. Muốn đổi cổng web, chạy `WEB_PORT=3001 ./scripts/start-local.sh` rồi mở cổng tương ứng.

## Trình diễn một chuyến học

1. Mở [thư viện](http://127.0.0.1:3000/journeys), chọn **81 ngày đêm – Dấu ấn lịch sử**. Chọn một chặng khác để xem ảnh và câu hỏi thay đổi.
2. Trong cửa sổ thường, [đăng nhập](http://127.0.0.1:3000/login) với vai giáo viên. Mở [theo dõi chuyến Khám phá Thành cổ Quảng Trị](http://127.0.0.1:3000/staff/trips/63e28873-f94b-4139-ac12-f23a2eed65aa/learning). Nhóm Sông Thạch Hãn đã nộp hai bài, có một bài chờ chấm.
3. Trong cửa sổ riêng tư, mở [trang tham gia](http://127.0.0.1:3000/join), nhập mã do script in ra, chọn **Hoa Phượng**, nhập số học sinh rồi bấm **Vào nhóm**. Nếu nhóm đã có thiết bị, dùng nhóm Sen Hồng hoặc cấp mã đổi thiết bị từ cửa sổ giáo viên.
4. Bấm **Check-in GPS**. Trong môi trường phát triển, nhiệm vụ mở ngay cả khi trình duyệt chặn vị trí. Nhóm vẫn cần phiên hợp lệ, chuyến đang diễn ra và làm đúng thứ tự chặng. Khi chạy bản production, ứng dụng yêu cầu quyền vị trí và kiểm tra tọa độ, sai số, thời điểm đo cùng bán kính do giáo viên cấu hình.
5. Chọn **Xin gợi ý tiếp theo**, hỏi một câu về Thành cổ và mở nguồn trong **Ba lô tư liệu**. Khi chưa cấu hình DeepSeek, hệ thống tra cứu trích đoạn tài liệu đã duyệt. Nhập câu trả lời và bấm **Lưu và tiếp tục**.
6. Trong cửa sổ giáo viên bấm **Cập nhật tiến độ**, mở bài vừa nộp, nhập điểm rồi bấm **Lưu điểm**. Tải lại trang nhóm để xem kết quả.
7. Mở [báo cáo Hành trình ký ức Thành cổ](http://127.0.0.1:3000/staff/trips/d39ecacc-f730-4ed7-b1c5-d83297ac6e2c/learning) để xem nhóm Cỏ May đã hoàn thành 6 chặng, đạt 53/60 điểm. Nếu muốn cấp bản ghi nhận cho nhóm đang trình diễn, nộp đủ 6 bài rồi để giáo viên hoàn tất chuyến. Sau đó nhóm mở bản ghi nhận từ trang kết quả.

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

## M3 — Quản lý nhà trường/đơn vị

Dùng Docker Desktop đang chạy và Node.js 24. Trong `.env`, cấu hình
`POSTGRES_PASSWORD`, `POSTGRES_TEST_PASSWORD` bằng hai mật khẩu ngẫu nhiên khác nhau,
và `DATABASE_URL`, `TEST_DATABASE_URL` tương ứng theo `.env.example`.
Nếu mật khẩu có ký tự đặc biệt, URL-encode mật khẩu trong URL kết nối.

```bash
docker compose up -d db db-test
npm run db:migrate
npm run db:migrate:test
npm run dev
```

DB ứng dụng ở localhost:5433, DB test ở localhost:5434. Hai DB có volume riêng,
chỉ mở cổng trên loopback. Migration ghi nhận phiên bản đã áp dụng và có thể chạy lại.
Không dùng `docker compose down -v` nếu cần giữ dữ liệu. Đổi biến mật khẩu không tự
đổi mật khẩu trong DB đã khởi tạo; cần quản lý mật khẩu DB riêng trong trường hợp đó.

Đăng nhập bằng admin đã cấu hình trong AUTH_ACCOUNTS, mở **Quản lý tổ chức**:
- Tạo hồ sơ với mã, tên, loại đơn vị; địa chỉ tùy chọn.
- Mã dài tối đa 40 ký tự Latin/số/gạch ngang/gạch dưới, được chuẩn hóa thành chữ hoa và duy nhất.
- Tên tối đa 200 ký tự, địa chỉ tối đa 500 ký tự; khoảng trắng đầu/cuối được bỏ.
- Mở chi tiết để sửa, tải lại hoặc khởi động lại app để xác nhận hồ sơ đã lưu.
- Teacher/expert/khách không được xem hoặc ghi hồ sơ tổ chức.

Chưa có xóa hồ sơ hoặc quản lý giáo viên/lớp. Dữ liệu ghi trực tiếp từ Next.js vào
PostgreSQL qua pg; chưa dựng FastAPI. Quyền được kiểm tra trước mọi thao tác ghi.

```bash
npm run test:organizations
npm test
npm run test:organizations:db-error
npm run lint
npm run typecheck
npm run build
M2_TEST_PRODUCTION=1 npm test
M2_TEST_PRODUCTION=1 npm run test:organizations:db-error
```

Playwright chỉ dùng TEST_DATABASE_URL, từ chối URL trùng DB ứng dụng và yêu cầu tên
DB kết thúc `_test`. Test tạo mã ngẫu nhiên riêng, không xóa dữ liệu thật; dữ liệu test
được giữ trong DB test. Test mất kết nối chạy server riêng với URL không khả dụng,
không dừng hoặc sửa DB đang dùng. Lỗi tải/lưu hiển thị thông báo chung, không lộ kết nối.


## M4 — Quản lý giáo viên và lớp

Migration `002_people.sql` chỉ thêm bảng `teachers` và `classes`, khóa ngoại tới tổ chức hiện có và chỉ mục tổ chức; không sửa/xóa dữ liệu M3. Lớp thuộc một tổ chức, giáo viên phụ trách là tùy chọn và phải thuộc cùng tổ chức. Giáo viên có tên và email tùy chọn; lớp có tên, khối/năm học tùy chọn. Admin quản lý; teacher/expert/khách bị chặn.

```bash
npm run db:migrate
npm run db:migrate:test
npm run dev
```

Trong khu vực người phụ trách mở Giáo viên hoặc Lớp. Tạo giáo viên trong một tổ chức, sau đó tạo lớp trong cùng tổ chức và chọn giáo viên; tải lại trang để xác nhận lưu bền vững. Ở M4 tài khoản chưa liên kết hồ sơ; M8 bổ sung liên kết teacher qua `teacherId` trong `AUTH_ACCOUNTS`.

```bash
npm run test:people
npm test
npm run lint
npm run typecheck
npm run build
```

## M5 — Tải và đọc tài liệu lịch sử

Tài liệu `.txt` UTF-8 tối đa 1 MB được lưu cùng nội dung trong PostgreSQL. Sau khi pull code,
chạy `npm run db:migrate` và `npm run db:migrate:test` để tạo bảng documents ở DB tương ứng.
Admin mở **Tài liệu lịch sử**, tải tài liệu rồi chọn tên tài liệu để đọc nội dung đã lưu.
Teacher/expert chưa có quyền truy cập tài liệu trong M5.

```bash
npm test
npm run lint
```

Playwright tải tệp mẫu và kiểm tra DB riêng qua TEST_DATABASE_URL.

## M6 — Soạn bản nháp kịch bản

Chạy `npm run db:migrate` và `npm run db:migrate:test` để áp dụng migration `004_scripts.sql`.
Migration thêm phạm vi tổ chức/nguồn cho documents và các bảng draft/usage; tài liệu M5 cũ giữ nguyên
với `organization_id` rỗng cho tới khi admin mở tài liệu và gán tổ chức cùng URL nguồn.

Teacher/expert cần có `organizationId` trong mỗi account tương ứng của `AUTH_ACCOUNTS`; admin có thể
chọn tổ chức khi tạo draft. Tại **Kịch bản → Tạo bản nháp bằng AI**, nhập tối đa 5 bài bằng cách dán
tiêu đề, URL HTTPS và nội dung, hoặc chọn nguồn đã lưu trong cùng tổ chức. App không tự tải URL và
không xác minh độc lập tính chính thống của trang; người nhập chịu trách nhiệm chọn nguồn phù hợp.

Đặt `DEEPSEEK_API_KEY` trong `.env` để gọi DeepSeek `deepseek-flash`. Không đưa key vào code hoặc
client. Mỗi yêu cầu bị giới hạn 30.000 input token ước tính và 4.000 output token, không tự retry;
ngân sách app tối đa $5/tháng được theo dõi trong PostgreSQL. Playwright luôn dùng mock provider,
không gọi DeepSeek thật. Nếu chưa cấu hình key, form báo lỗi trước khi dành ngân sách.

```bash
npm test
npm run lint
npm run typecheck
npm run build
```

## M7–M8 — Duyệt kịch bản hai bước

Áp dụng migrations `005_script_expert_reviews.sql` và `006_teacher_script_reviews.sql` cho DB cần dùng:

```bash
npm run db:migrate
npm run db:migrate:test
```

Migrations giữ nguyên dữ liệu M1–M6; migration 006 mở rộng chính bảng lịch sử duyệt M7. Tài khoản chuyên gia cần `organizationId` giống tổ chức của draft. Admin phân công chuyên gia theo email tài khoản cùng tổ chức. Chuyên gia được giao duyệt nội dung lịch sử; mỗi lần duyệt, yêu cầu sửa hoặc từ chối được lưu thành sự kiện riêng.

Giáo viên cần `organizationId` và `teacherId` khớp UUID hồ sơ trong bảng `teachers` cùng tổ chức, ví dụ:

```dotenv
AUTH_ACCOUNTS='[{"email":"teacher@your-school.example","name":"Tên giáo viên","role":"teacher","organizationId":"UUID_CUA_TO_CHUC","teacherId":"UUID_HO_SO_GIAO_VIEN","passwordHash":"REPLACE_WITH_SALT_AND_HASH"}]'
```

Giáo viên mở **Kịch bản → Duyệt hoạt động giáo viên**, xem lịch sử và nguồn ở chế độ chỉ đọc, chỉnh tiêu đề/nội dung/câu hỏi/gợi ý hoạt động rồi gửi duyệt bước hai. Các trường lịch sử, nguồn, claims và metadata không được sửa. Mọi giáo viên có hồ sơ hợp lệ trong cùng tổ chức có thể duyệt draft đã qua bước chuyên gia.

`isDraftReadyForTrip` dùng fingerprint hai bước và helper M7 để kiểm tra kịch bản đủ điều kiện; chưa có luồng tạo chuyến đi. Nếu phần lịch sử thay đổi sau khi duyệt đủ hai bước, readiness bị vô hiệu. Hiện chưa có thao tác admin tái mở duyệt chuyên gia từ trạng thái đó.

```bash
npx playwright test tests/script-reviews.spec.ts tests/teacher-script-review.spec.ts
npm test -- --workers=1
npm run lint
npm run typecheck
```

Chạy toàn bộ test tuần tự vì một số test M6/M7 đang dùng chung dữ liệu TEST database.

## M9 — Tạo chuyến đi và nhóm

Trong `.env`, đặt `TRIP_JOIN_CODE_SECRET` bằng giá trị ngẫu nhiên ít nhất 32 byte trước khi tạo chuyến đi. Mã tham gia 8 ký tự được sinh bằng `node:crypto`; DB chỉ lưu HMAC. Mã thô chỉ hiện một lần sau khi cấp; nếu mất, cấp lại sẽ thu hồi mã cũ. M9 chỉ hiển thị mã chữ, chưa có QR, nhập mã hay màn hình học sinh.

Áp dụng migrations `007_trips.sql` và `008_trip_group_guard.sql` cho DB cần dùng:

```bash
npm run db:migrate
npm run db:migrate:test
npm run dev
```

Teacher tạo chuyến đi trong tổ chức của mình, chọn lớp và kịch bản đủ hai bước duyệt, tạo nhóm và đặt sức chứa tối đa mỗi nhóm. Khi bắt đầu, server kiểm tra lại readiness M8 và fingerprint phiên bản đã ghim. Admin quản lý mọi chuyến đi; expert không truy cập chuyến đi. M9 không lưu thông tin cá nhân học sinh.

Teacher chỉ quản lý chuyến đi mình tạo, nhận diện bằng email tài khoản; không cần `teacherId` cho M9. Admin có thể chọn tổ chức để tạo chuyến đi. Hồ sơ gồm tên (tối đa 160 ký tự), lớp, kịch bản, thời gian dự kiến tùy chọn (giờ Việt Nam), trạng thái và sức chứa mỗi nhóm. Số nhóm do người phụ trách tự tạo; tên nhóm tối đa 120 ký tự và duy nhất trong chuyến đi. Form mặc định 6 học sinh/nhóm, giới hạn đến 1.000; server/DB hiện chỉ kiểm tra sức chứa là số nguyên dương trong phạm vi kiểu dữ liệu DB. Cần ít nhất một nhóm trước khi bắt đầu; kiểm soát số thành viên thực tế thuộc luồng tham gia M10.

```bash
npm test -- tests/trips.spec.ts tests/trip-rules.spec.ts tests/trip-codes.spec.ts --workers=1
npm test -- --workers=1
npm run lint
npm run typecheck
```

M10 bổ sung luồng tham gia bằng mã/QR, giới hạn thử mã và xử lý đổi thiết bị; không thuộc M9.

## Chạy luồng học tập M10–M18

1. Dùng Node.js 24, chạy `npm ci`, khởi động hai DB, áp dụng `npm run db:migrate` và `npm run db:migrate:test`.
2. Mở `/journeys` để xem 12 tuyến, chọn số chặng trên sơ đồ để đổi ảnh, hoặc mở J10 để tùy chọn thời lượng và chủ đề.
3. Tại khu vực kịch bản, chọn một tổ chức, nguồn lịch sử và hành trình để tạo bản nháp. Admin phân công chuyên gia; chuyên gia duyệt lịch sử và giáo viên duyệt hoạt động.
4. Tạo chuyến, chọn lớp và kịch bản đã duyệt. Thêm nhóm, mở **Điểm GPS, theo dõi nhóm và báo cáo** để cấu hình tọa độ và bán kính. Với tuyến thư viện, cần đủ điểm GPS trước khi bắt đầu. Lưu mã chữ hoặc QR lúc cấp.
5. Học sinh mở `/join`, nhập mã hoặc dùng camera, chọn nhóm và khai số người. Mã nhận nhóm có hiệu lực trong chuyến đã lên kế hoạch hoặc đang diễn ra. Giáo viên có thể cấp mã đổi thiết bị một lần trong 10 phút.
6. Sau check-in, nhóm nộp bài, hỏi từ nguồn đã duyệt và xin gợi ý. Giáo viên chấm điểm và xem báo cáo ngay trong chuyến. Kết quả giữ 90 ngày sau khi kết thúc.
7. Để kiểm tra bản production, chạy `npm run build`, sau đó `M2_TEST_PRODUCTION=1 npm test -- --workers=1` và `M2_TEST_PRODUCTION=1 npm run test:organizations:db-error -- --workers=1`. Các test dùng DB riêng và vị trí mô phỏng.

Khi chạy sau reverse proxy tin cậy có ghi đè X-Real-IP, có thể bật TRUST_JOIN_PROXY=1 để áp dụng ngưỡng thử mã theo địa chỉ mạng. Mặc định máy chủ dùng chung một ngưỡng mạng 100 lần sai/10 phút cùng ngưỡng thiết bị 5 lần sai/10 phút.

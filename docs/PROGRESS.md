# Tiến độ — AI HERITAGE

## Theo dõi thực hiện

- Mốc hiện tại là nghiệm thu M18. M1–M9 đã có biên bản bàn giao bên dưới. Các chức năng M10–M17 đã được triển khai trên local.
- Thư viện tại `/journeys` có 12 tuyến, 57 chặng và 20 ảnh. Các tuyến trong thư viện là đề xuất. Để tổ chức chuyến học, cần tạo bản nháp trong tổ chức, duyệt chuyên gia và duyệt hoạt động giáo viên.
- Migrations 009–011 bổ sung phiên nhóm, cấu hình GPS, bài làm, tương tác, điểm và số học sinh trong nhóm. DB ứng dụng và DB kiểm thử local đã áp dụng migrations 001–011.
- Điều kiện nghiệm thu thực địa còn mở là khảo sát tọa độ/bán kính, thử camera và GPS trên điện thoại thật. AI được kiểm thử tự động bằng nguồn và phản hồi có kiểm soát; chưa xác minh DeepSeek thật.

### Checklist nghiệm thu ngày 03/12/2026

- [x] Build production trên Node.js 24.11.1, chạy ứng dụng tại cổng 3000. `npm run lint` và `npm run typecheck` đều đạt.
- [x] Chạy `M2_TEST_PRODUCTION=1 npm test -- --workers=1` trên DB kiểm thử riêng. Cả 96 ca trên Chromium desktop và mobile đều đạt.
- [x] Chạy `M2_TEST_PRODUCTION=1 npm run test:organizations:db-error -- --workers=1`. Cả hai ca mất kết nối DB đều đạt.
- [x] Mở cả 12 tuyến ở chiều rộng 390 px. Đếm đủ 57 điểm trên sơ đồ, ảnh nền của cả 12 trang tải được và các trang không tràn ngang.
- [ ] Chuyên gia và giáo viên duyệt nội dung tuyến dùng cho buổi thí điểm. Bản nháp J01 đã có trong tổ chức DIGISAN_LOCAL.
- [ ] Đo tọa độ, chọn bán kính tại di tích và kiểm tra mở nhiệm vụ, quét QR trên điện thoại thật. Xác minh địa điểm còn mở ở J12 trước khi đưa điểm đó vào chuyến.
- [ ] Kiểm tra câu trả lời và trích dẫn với dịch vụ DeepSeek thật trước khi dùng dịch vụ cho buổi thí điểm.

## Nguyên tắc thực hiện

- Căn cứ: SPEC.md đã duyệt; mỗi mốc là một phần việc nhỏ, mục tiêu hoàn thành trong một phiên.
- Mỗi mốc dùng lại kết quả các mốc phụ thuộc; có dữ liệu kiểm thử để chạy và kiểm tra riêng phần việc của mốc.
- Trước khi code: tóm tắt kế hoạch và chờ đồng ý theo AGENTS.md.
- Chốt các câu hỏi còn mở liên quan trong SPEC trước khi triển khai mốc; không tự chọn thay người dùng. Duyệt SPEC không đồng nghĩa đã chốt stack hoặc các câu hỏi còn mở.
- Không xóa file, đổi thư viện hoặc sửa schema DB nếu chưa hỏi; secret/API key dùng .env.
- Sau mỗi thay đổi chạy test và lint; chỉ đánh dấu hoàn thành khi cả hai pass và đạt tiêu chí của mốc. Ghi lệnh và kết quả vào phần theo dõi.
- Các lệnh npm thực tế được khai báo trong package.json; kiểm tra scripts trước khi hướng dẫn chạy.
- Tiêu chí nghiệp vụ dưới đây lấy từ SPEC §5; M1 là mốc nền bổ sung theo yêu cầu của người dùng.

## Các mốc

### M1 — Bộ khung chạy được

- Trạng thái: **Đã hoàn thành ngày 02/12/2026**.
- Kết quả: trang chủ tiếng Việt chạy được ở dev và production (HTTP 200); `npm test` 2/2 pass trên Chromium desktop/mobile; `npm run lint`, `npm run typecheck` và `npm run build` pass. Test và lint đã được tự chạy lại để xác minh, cả hai trả mã thoát 0.
- Quyết định thư viện và công cụ:
  - Next.js 16.4.6 (App Router), React/React DOM 19.3.0: dựng nền giao diện và định tuyến theo stack đã duyệt.
  - TypeScript 5.9.3 cùng bộ khai báo kiểu Node/React: kiểm tra kiểu trong quá trình phát triển.
  - Tailwind CSS 4.3.3, @tailwindcss/postcss 4.3.3 và PostCSS 8.5.34: xây dựng giao diện thích ứng, tích hợp CSS vào quá trình build.
  - Playwright 1.65.2 và Chromium: kiểm tra trang chủ trên trình duyệt thật ở desktop và kích thước điện thoại; chưa cần thêm Vitest cho phạm vi M1.
  - ESLint 9.39.5 và eslint-config-next 16.4.6: kiểm tra quy tắc Next.js/TypeScript; lint không chấp nhận warning.
  - Node.js 24.x, đã kiểm tra với 24.23.0; npm và package-lock.json: thống nhất runtime và cài lại dependencies bằng `npm ci`.
  - Dùng Webpack có sẵn trong Next.js cho dev/build vì Turbopack gặp lỗi mở cổng nội bộ trong môi trường kiểm tra.
  - Dùng font hệ thống để không phụ thuộc tải font ngoài; chưa cài backend, DB, AI hoặc thư viện nghiệp vụ vì chưa cần cho M1.

- Phụ thuộc: chưa có; cần chốt stack và công cụ test/lint trước khi code.
- Mục tiêu: có project và trang chủ chạy được.
- Việc cần làm: dựng project tối thiểu, trang chủ, cấu hình chạy dev/test/lint/build và hướng dẫn chạy ngắn.
- Tiêu chí xong: khởi động được trang chủ; test kiểm tra trang chủ pass; test, lint và build chạy thành công bằng scripts đã cấu hình.

### M2 — Đăng nhập người phụ trách

- Trạng thái: **Đã hoàn thành ngày 02/12/2026** theo phương án thí điểm đã duyệt.
- Quyết định: email/mật khẩu; tài khoản cấp sẵn qua AUTH_ACCOUNTS phía server, mật khẩu dạng salt:hash scrypt; không thêm thư viện, dùng node:crypto và Next.js Server Actions.
- Quyền ban đầu: admin, teacher, expert đều vào /staff; chỉ admin xem nội dung /staff/admin. Chưa chốt quyền nghiệp vụ của các mốc sau.
- Phiên: token ngẫu nhiên 32 byte, kho phiên giữ hash token trong bộ nhớ server; hết hạn sau 8 giờ; đăng xuất thu hồi phiên và xóa cookie. Cookie HttpOnly, SameSite=Lax, Secure ở production; production cần HTTPS.
- Kết quả: đăng nhập hợp lệ, lỗi đăng nhập, giữ phiên khi tải lại, chặn khách/token giả, phân quyền ba vai trò và thu hồi cookie cũ sau đăng xuất đều được kiểm tra. Hết hạn được kiểm tra trực tiếp ở kho phiên bằng thời gian mô phỏng.
- Kiểm thử bổ sung: tests/auth-errors.spec.ts kiểm tra bỏ trống từng ô/cả hai kể cả bỏ kiểm tra trình duyệt, email sai định dạng, nhập sai rồi sửa đúng, mở login khi đã đăng nhập, quay lại/tải lại sau đăng xuất và tab khác mất quyền sau đăng xuất. Tổng cộng 22/22 test dev pass; lint pass, mã thoát 0. Bộ production 16/16 pass trước khi bổ sung file test lỗi; chưa chạy lại 22 test trên production.
- Hồi quy: tests/home.spec.ts không bị sửa và cả hai test M1 tiếp tục pass. Lần test M2 đầu có lỗi bộ chọn alert trùng route announcer Next.js; đã đặt tên truy cập riêng và sửa bộ chọn trong test mới.
- Giới hạn đã duyệt: chưa đăng ký/quên mật khẩu/quản lý tài khoản; cấu hình tài khoản cần restart; kho phiên chỉ dùng một tiến trình. Không có thay đổi schema DB.

- Phụ thuộc: M1; chốt cách đăng nhập, cấp tài khoản và quyền ban đầu.
- Mục tiêu: người phụ trách truy cập bằng tài khoản.
- Việc cần làm: luồng đăng nhập, phiên truy cập và kiểm tra quyền theo phương án được duyệt.
- Tiêu chí xong: tài khoản kiểm thử hợp lệ đăng nhập được; truy cập màn hình đúng quyền đã thống nhất. Đối chiếu SPEC: Đăng nhập và tham gia, Màn hình người phụ trách.

### M3 — Quản lý nhà trường/đơn vị

- Trạng thái: **Đã hoàn thành ngày 02/12/2026** theo kế hoạch đã duyệt.
- Phạm vi: admin xem danh sách/chi tiết, tạo/sửa; teacher/expert/khách không có quyền xem hoặc ghi. Chưa xóa, chưa quản lý giáo viên/lớp hoặc liên kết tài khoản với tổ chức.
- Hồ sơ: UUID tự sinh; mã duy nhất, chuẩn hóa chữ hoa, 1–40 ký tự Latin/số/gạch ngang/gạch dưới; tên bắt buộc tối đa 200; loại nhà trường/đơn vị giáo dục; địa chỉ tùy chọn tối đa 500. Bỏ khoảng trắng đầu/cuối.
- Quyết định: PostgreSQL 17.12 qua Docker Compose khóa image digest, volume bền vững; pg 8.23.1 để truy vấn có tham số, @types/pg 8.23.1 cho TypeScript. Chưa thêm ORM hoặc FastAPI; nghiệp vụ xử lý trong Next.js phía server theo phương án đã duyệt.
- Schema: db/migrations/001_organizations.sql, ràng buộc mã duy nhất tại DB; migration chạy trong transaction, khóa chống chạy đồng thời và ghi schema_migrations.
- Kiểm thử: 14 lượt M3 (desktop/mobile) cùng 22 lượt M1/M2 = 36/36 pass ở dev và production; thêm 2 lượt DB không khả dụng pass ở mỗi chế độ. Bao gồm tạo/sửa, đọc DB thật, mã trùng/ghi đồng thời, dữ liệu sai, ID sai, quyền trang và gửi lại lệnh ghi bằng vai trò thiếu quyền.
- Lưu bền vững: đã đọc hồ sơ có từ lần chạy trước bằng Chromium sau khi bật một tiến trình production mới.
- Hồi quy: giữ nguyên tests/home.spec.ts, tests/auth.spec.ts và tests/auth-errors.spec.ts. Test cũ phát hiện lỗi không ổn định ở form đăng nhập; đã sửa code form để chỉ nhận thao tác sau hydration và hiển thị lỗi tại chỗ qua useActionState. Cấu hình test làm nóng các route trước khi chạy trên dev.
- Bàn giao M4: dùng lại tổ chức đã lưu trong PostgreSQL và cơ chế đăng nhập/kiểm tra quyền M2. Các đề xuất gộp code từ lượt rà soát chỉ là đề xuất, chưa được triển khai.
- Giới hạn: chưa có phân quyền theo từng trường, phân trang hoặc xử lý xung đột sửa đồng thời; phiên xác thực vẫn có giới hạn một tiến trình của M2. Dữ liệu test giữ ở DB riêng, mã ngẫu nhiên, không dọn DB ứng dụng.

- Phụ thuộc: M2; chốt trường hồ sơ và quyền quản lý.
- Mục tiêu: quản lý tổ chức giáo dục.
- Việc cần làm: lưu và hiển thị hồ sơ tổ chức; màn hình thao tác theo quyền được duyệt.
- Tiêu chí xong: người được phân quyền quản lý và xem lại được hồ sơ tổ chức theo các thao tác đã thống nhất. Đối chiếu SPEC: Quản lý tổ chức.

### M4 — Quản lý giáo viên và lớp

- Trạng thái: **Đã hoàn thành ngày 02/12/2026** theo schema tối thiểu đã được duyệt.
- Giáo viên: UUID, tổ chức, tên bắt buộc, email tùy chọn. Lớp: UUID, tổ chức, tên bắt buộc, khối/năm học tùy chọn, giáo viên phụ trách tùy chọn.
- Quan hệ: lớp thuộc một tổ chức; nếu được gán giáo viên thì giáo viên thuộc cùng tổ chức. Quyền quản lý admin-only theo M3; tài khoản chưa liên kết hồ sơ giáo viên.
- Schema: migration mới `002_people.sql` chỉ thêm bảng và index/FK; giữ nguyên bảng và dữ liệu M3. Migration chạy trên DB ứng dụng và DB test qua runner hiện có.
- Quyết định: không thêm thư viện; dùng Next.js Server Actions và repository PostgreSQL hiện có. Thêm khóa ngoại ghép `(teacher_id, organization_id)` để DB bảo đảm giáo viên phụ trách thuộc cùng tổ chức với lớp. Chỉ admin được quản lý giáo viên/lớp vì tài khoản chưa có định danh bền vững để gán cho hồ sơ giáo viên.
- Kiểm thử: test M4 trên desktop/mobile gồm tạo giáo viên/lớp, đọc dữ liệu liên kết trực tiếp từ DB test, quyền truy cập và validation; toàn bộ M1–M4 42/42 pass sau hoàn thiện.
- Giới hạn: chưa liên kết tài khoản với giáo viên, chưa hỗ trợ nhiều giáo viên phụ trách một lớp, chưa có xóa hồ sơ.

### M5 — Tải và đọc tài liệu lịch sử

- Trạng thái: **Đã hoàn thành ngày 02/12/2026**.
- Phạm vi: admin tải và đọc lại văn bản `.txt` UTF-8 tối đa 1 MB; teacher/expert/khách không được truy cập.
- Lưu trữ: migration `003_documents.sql` thêm bảng `documents` và index thời gian; giữ nguyên migrations, bảng và dữ liệu M1–M4. Nội dung được lưu trong PostgreSQL, không thêm thư viện.
- Kiểm thử mới: `tests/documents.spec.ts` kiểm tra upload/đọc lại từ DB, từ chối PDF/tệp rỗng/tệp quá giới hạn và phân quyền desktop/mobile.
- Migration đã áp dụng thành công vào DB test. `npm run lint` pass. Toàn bộ `npm test`: 48/48 pass sau khi sửa selector của test M5; phiên bản Node môi trường kiểm tra là 26.13.0 thay vì 24.x theo `.nvmrc`.
- Giới hạn: chỉ hỗ trợ văn bản UTF-8 `.txt`; chưa có xóa, tải xuống hoặc liên kết tài liệu với tổ chức/kịch bản. Chưa chạy build/production sau M5.

### M6 — AI soạn bản nháp kịch bản

- Trạng thái: **Đã hoàn thành ngày 02/12/2026; chưa xác minh gọi DeepSeek thật.**
- Quyết định: DeepSeek API qua `fetch` dùng model `deepseek-flash`, không thêm SDK; API key chỉ đọc từ `DEEPSEEK_API_KEY` phía server. Không tự tải URL; người dùng nhập tối đa 5 bài HTTPS với tiêu đề, URL và nội dung.
- Đầu vào: 8.000 ký tự/bài, tổng tối đa 24.000 byte nguồn; request bị chặn nếu prompt vượt 30.000 byte ước tính. Draft theo tổ chức nguồn; teacher/expert cần `organizationId` trong `AUTH_ACCOUNTS`, admin chọn tổ chức.
- Đầu ra: JSON phiên bản 1 với tóm tắt, cốt truyện, nhiệm vụ, nguồn hỗ trợ và `unverifiedClaims`; server kiểm tra schema trước khi lưu.
- Chi phí/lỗi: tối đa 4.000 output token, không retry; app cap $5/tháng với reservation DB, ghi usage và chặn request khi vượt cap. Lỗi thiếu key được chặn trước khi đặt reservation.
- Schema: `004_scripts.sql` thêm tổ chức/tiêu đề/URL nguồn vào documents và bảng draft, quan hệ nguồn, usage. Tài liệu M5 cũ được giữ nguyên, `organization_id` để NULL cho đến khi admin gán.
- Kiểm thử mới: `tests/scripts.spec.ts`, `tests/ai-provider.spec.ts`; Playwright truyền cờ mock riêng, không gọi DeepSeek. Mốc ban đầu có 58/58 test pass trên desktop/mobile; lượt hồi quy hiện tại bao gồm M6–M8 và đạt 72/72 khi chạy tuần tự. Các kiểm tra gồm tạo/lưu draft từ nhiều bài, phân quyền org, validation và nội dung prompt injection được gửi như dữ liệu không tin cậy.
- Giới hạn: trang tin/URL do người dùng khai báo, app không xác minh độc lập tính chính thống; chưa chạy AI thật vì chưa có key trong `.env`. M6 không gồm duyệt hai bước hoặc chat.
- Phụ thuộc: M5; chốt nhà cung cấp AI, cấu trúc nhiệm vụ và giới hạn nội dung.
- Mục tiêu: tạo cốt truyện, nhiệm vụ từ tài liệu có sẵn.
- Việc cần làm: tích hợp AI soạn nháp; lưu, hiển thị bản nháp và tài liệu nguồn.
- Tiêu chí xong: từ tài liệu kiểm thử, AI tạo bản nháp có cốt truyện và nhiệm vụ để xem lại. Đối chiếu SPEC: Tài liệu và soạn kịch bản.

### M7 — Chuyên gia duyệt lịch sử

- Trạng thái: **Đã hoàn thành ngày 02/12/2026.**
- Quyết định: admin phân công chuyên gia theo email tài khoản thuộc cùng tổ chức; chuyên gia chỉ quyết định bản được giao. Kết quả có ba giá trị: duyệt, yêu cầu sửa, từ chối; yêu cầu sửa/từ chối cần nhận xét. Gửi duyệt lại yêu cầu nội dung lịch sử hoặc nguồn đã đổi.
- Trạng thái và lưu vết: `awaiting_assignment → pending_expert_review → expert_approved | changes_requested | rejected`. Nội dung/nguồn lịch sử được gắn với `history_revision` và SHA-256; mỗi kết quả ghi một dòng append-only trong `script_review_events`. Server khóa bản nháp, xác minh người được giao, trạng thái, revision và fingerprint; trigger DB chặn chuyển trạng thái sai.
- Kiểm thử: `tests/script-reviews.spec.ts` kiểm tra phân quyền, gửi lệnh trực tiếp, trạng thái sai, phiên bản cũ, cạnh tranh hai quyết định và tính append-only. Test M7 riêng đạt 8/8 lượt desktop/mobile; nằm trong toàn bộ 72/72 test tuần tự.
- Giới hạn: migration `005_script_expert_reviews.sql` cần được áp dụng ở DB tương ứng; lịch sử không thể sửa/xóa qua ứng dụng. Phiên bản đăng nhập hiện vẫn là bộ nhớ một tiến trình.

### M8 — Giáo viên hoàn tất duyệt hoạt động

- Trạng thái: **Đã hoàn thành ngày 02/12/2026.**
- Quyết định giới hạn chỉnh sửa: giáo viên chỉ sửa `tasks[].title`, `tasks[].content`, `tasks[].question`, `tasks[].hints`. Tên kịch bản, tóm tắt, cốt truyện, nguồn, `sourceIds`, `unverifiedClaims` và metadata là chỉ đọc. Server chỉ nhận các trường hoạt động được cho phép và ghép lại với nội dung lịch sử đọc từ DB.
- Quyết định duyệt lại: sửa hoạt động làm mất hiệu lực lần duyệt giáo viên trước; chuyên gia chỉ cần duyệt lại khi phần lịch sử/nguồn thay đổi. Tài khoản giáo viên được nhận diện bằng `teacherId` trỏ đến hồ sơ `teachers` cùng tổ chức; mọi giáo viên hợp lệ trong tổ chức đều có thể duyệt kịch bản đã qua bước một.
- Sơ đồ trạng thái cuối: `awaiting_assignment → pending_expert_review → expert_approved → pending_teacher_review → fully_approved`. Chuyên gia có thể kết thúc bước một bằng `changes_requested` hoặc `rejected`; sau khi nội dung lịch sử được sửa, admin gửi lại vào hàng chờ chuyên gia. Giáo viên gửi lại sau khi sửa hoạt động sẽ tạo sự kiện mới và trạng thái quay qua `pending_teacher_review` trước khi đạt `fully_approved`.
- Fingerprint và điều kiện sử dụng: sự kiện giáo viên lưu `history_hash` và `activity_hash`; không ghi đè lịch sử M7. `isDraftReadyForTrip` đọc trạng thái/snapshot mới nhất và gọi lại `isScriptReadyForTrip` của M7; chỉ trả true nếu trạng thái đủ hai bước và cả hai fingerprint trùng nội dung hiện tại.
- Migration: `006_teacher_script_reviews.sql` mở rộng bảng sự kiện M7 với stage giáo viên, mã hồ sơ giáo viên và fingerprint hoạt động; thêm hai trạng thái cuối. Đã áp dụng vào TEST database, chưa áp dụng DB ứng dụng. Không thêm thư viện.
- Kiểm thử: `tests/teacher-script-review.spec.ts` bao gồm trường bị giả mạo, phân quyền/tổ chức, thiếu bước, fingerprint cũ, readiness và gửi form trên desktop/mobile. Toàn bộ `npm test -- --workers=1`: 72/72 pass; `npm run lint`, `npm run typecheck` pass.
- Giới hạn: nếu nội dung lịch sử đổi sau `fully_approved`, readiness trả false nhưng hiện chưa có thao tác admin tái mở duyệt chuyên gia từ trạng thái đó. Tài khoản teacher chưa có liên kết lớp/chuyến đi; phạm vi duyệt là toàn tổ chức. Chưa tạo chuyến đi (M9).

### M9 — Tạo chuyến đi và nhóm

- Phụ thuộc: M4, M8; chốt trường chuyến đi, quy mô nhóm và cách cấp mã.
- Mục tiêu: giáo viên chuẩn bị đoàn tham quan.
- Việc cần làm: tạo chuyến đi, chọn kịch bản đã duyệt, gắn lớp và nhóm, cấp mã/QR tham gia.
- Tiêu chí xong: giáo viên tạo, xem lại được chuyến đi và nhóm; chỉ chọn được kịch bản đủ hai bước duyệt. Đối chiếu SPEC: Quản lý tổ chức, Duyệt nội dung, Màn hình người phụ trách.
- Trạng thái: **Đã hoàn thành ngày 02/12/2026**.
- Quyết định về quyền: teacher có `organizationId` được tạo và quản lý chuyến đi mình tạo trong tổ chức; admin được tạo trong tổ chức đã chọn và quản lý mọi chuyến; expert/khách bị chặn. Người tạo lưu bằng email tài khoản, không yêu cầu `teacherId` hay thêm liên kết tài khoản–giáo viên M4.
- Trường chuyến đi: UUID, tổ chức, lớp, kịch bản, email người tạo, tên bắt buộc (tối đa 160 ký tự), thời gian dự kiến tùy chọn (form dùng giờ Việt Nam), trạng thái, sức chứa mỗi nhóm; kèm snapshot kịch bản/nguồn, revision, fingerprint lịch sử/hoạt động và các mốc tạo/cập nhật/bắt đầu/hoàn tất.
- Quy mô nhóm: người phụ trách tự tạo số nhóm cần dùng; tên nhóm bắt buộc, tối đa 120 ký tự và không trùng trong chuyến đi khi bỏ khoảng trắng đầu/cuối và không phân biệt hoa thường. Sức chứa là số nguyên dương, mặc định form là 6, form giới hạn đến 1.000; server/DB hiện chỉ kiểm tra số nguyên dương trong phạm vi kiểu dữ liệu DB. Phải có ít nhất một nhóm trước khi bắt đầu. Chưa có thành viên nên chưa thực thi giới hạn sức chứa khi tham gia.
- Duyệt/phiên bản: danh sách chỉ hiện draft sẵn sàng; server action tạo/sửa/bắt đầu gọi `isDraftReadyForTrip`, dùng helper `isScriptReadyForTrip` của M7. Trip lưu snapshot JSONB kịch bản, nguồn, revision và fingerprint. Bắt đầu bị từ chối nếu phiên bản hiện hành không còn qua đủ hai bước hoặc không khớp snapshot đã ghim.
- Trạng thái chuyến đi: `draft → planned → in_progress → completed`, có thể hủy trước khi hoàn tất. Server kiểm tra quyền/chuyển trạng thái; DB trigger chặn trạng thái sai, sửa nội dung chuyến đi và thay đổi nhóm sau khi bắt đầu.
- Mã: mã 8 ký tự sinh bằng `node:crypto`, HMAC-SHA256 với `TRIP_JOIN_CODE_SECRET` trong `.env`; chỉ lưu HMAC, hiển thị mã thô một lần, cấp lại thu hồi mã cũ. Không thêm thư viện QR; M9 chỉ cung cấp mã chữ. Không lưu thành viên hoặc thông tin cá nhân học sinh.
- Migration additive: `007_trips.sql` thêm bảng chuyến đi/nhóm/mã và FK cùng tổ chức; `008_trip_group_guard.sql` siết trigger đóng băng chuyến đi/nhóm. Cả hai đã chạy trên TEST DB; chưa áp dụng lên DB ứng dụng. Không đổi hoặc xóa dữ liệu M1–M8.
- Kiểm thử: thêm `tests/trips.spec.ts`, `tests/trip-rules.spec.ts`, `tests/trip-codes.spec.ts`; kiểm tra phân quyền, draft chưa duyệt kể cả gọi trực tiếp server action, trạng thái DB, mã HMAC/thu hồi và phiên bản ghim trên desktop/mobile. Toàn bộ `npm test -- --workers=1`: 90/90 pass; `npm run lint`, `npm run typecheck`, `npm run build`, `git diff --check` pass. Test cũ không bị sửa.
- Lệnh kiểm thử riêng toàn bộ M9: `npm test -- tests/trips.spec.ts tests/trip-rules.spec.ts tests/trip-codes.spec.ts --workers=1`.
- Kiểm tra lại khi cập nhật tài liệu ngày 02/12/2026: `npm test -- --workers=1` pass 90/90 (3,4 phút), `npm run lint`, `npm run typecheck` và `git diff --check` pass. Môi trường dùng Node.js 26.13.0; chưa xác nhận lại trên Node.js 24 theo `.nvmrc`. Lần cập nhật tài liệu không chạy lại build; kết quả build ở trên là kết quả bàn giao M9 đã ghi trước đó.
- Giới hạn/bàn giao M10: chưa làm QR, nhập mã, quét QR, gia nhập nhóm, giới hạn thử mã, thành viên hoặc màn hình học sinh. M10 cần chốt thời hạn mã/cách khôi phục thiết bị và giới hạn thử mã server-side.

### M10 — Nhóm tham gia bằng mã/QR

Học sinh nhập mã hoặc quét QR tại `/join`. Nhóm dùng một thiết bị, máy chủ kiểm tra sức chứa và thu hồi phiên cũ khi đổi thiết bị thành công.

- Phụ thuộc: M9; chốt thời hạn mã và cách khôi phục phiên/đổi thiết bị.
- Mục tiêu: học sinh vào đúng nhóm trên thiết bị dùng chung.
- Việc cần làm: màn hình nhập mã/quét QR, xác định nhóm và chuyến đi.
- Tiêu chí xong: dùng mã hoặc QR kiểm thử tham gia đúng nhóm/chuyến đi trên một thiết bị, không cần tài khoản học sinh. Đối chiếu SPEC: Đăng nhập và tham gia.

### M11 — Bản đồ điểm nhiệm vụ

Sơ đồ thứ tự chặng theo Figma dùng ảnh nền tương ứng. Có 12 hành trình, nguồn ảnh, tuyến tùy biến J10 và trạng thái chờ xác minh của J12.

- Phụ thuộc: M10; chốt nhà cung cấp bản đồ, địa điểm, tuyến và tọa độ điểm.
- Mục tiêu: nhóm nhìn được các điểm nhiệm vụ.
- Việc cần làm: liên kết điểm với nhiệm vụ/kịch bản; hiển thị bản đồ trong chuyến đi.
- Tiêu chí xong: sau khi tham gia, nhóm mở được bản đồ và thấy các điểm nhiệm vụ của chuyến đi. Đối chiếu SPEC: Bản đồ/GPS, Màn hình học sinh.

### M12 — GPS mở nhiệm vụ

Giáo viên nhập tọa độ và bán kính theo chặng. Máy chủ kiểm tra khoảng cách, sai số và độ mới của bản đo. Đã có luồng GPS mô phỏng; cần thử điện thoại thật tại điểm.

- Phụ thuộc: M11; chốt bán kính, sai số, cách xử lý lỗi và quyền vị trí.
- Mục tiêu: kiểm tra vị trí trước khi mở nhiệm vụ.
- Việc cần làm: lấy vị trí, kiểm tra điều kiện mở; hỗ trợ kiểm thử bằng vị trí mô phỏng.
- Tiêu chí xong: với tọa độ kiểm thử trong/ngoài điều kiện đã chốt, nhiệm vụ chỉ mở ở trường hợp đủ điều kiện; kiểm tra thêm trên thiết bị thực. Đối chiếu SPEC: Bản đồ/GPS.

### M13 — Trả lời nhiệm vụ và lưu tiến độ

Chuyến đang diễn ra cho phép nhóm đã check-in nộp văn bản theo thứ tự chặng. Bài làm và mốc thời gian được lưu trong PostgreSQL.

- Phụ thuộc: M12; chốt loại câu trả lời, thứ tự chặng, điểm và thời gian.
- Mục tiêu: nhóm hoàn thành nhiệm vụ theo cốt truyện.
- Việc cần làm: màn hình nội dung/câu hỏi, gửi câu trả lời; lưu trạng thái, điểm, thời gian và tiến độ nhóm.
- Tiêu chí xong: nhóm mở nhiệm vụ đủ điều kiện, gửi câu trả lời, thấy tiến độ cập nhật; đọc lại được câu trả lời và kết quả đã lưu. Đối chiếu SPEC: Nhiệm vụ theo cốt truyện, Lưu dữ liệu.

### M14 — AI dẫn chuyện và hỏi đáp có căn cứ

AI Tutor truy xuất đoạn văn từ nguồn đã ghim của nhiệm vụ. Có khóa DeepSeek thì mô hình chọn đoạn trả lời; khi thiếu khóa, hệ thống trả trích đoạn liên quan. Lưu câu hỏi, phản hồi và nguồn theo nhóm.

- Phụ thuộc: M8, M13; chốt xử lý câu hỏi ngoài phạm vi, nguồn tài liệu và bộ câu hỏi kiểm thử.
- Mục tiêu: nhóm tương tác AI trong phạm vi đã duyệt.
- Việc cần làm: giao diện chat, dẫn chuyện theo kịch bản, truy xuất tài liệu đã duyệt và lưu lịch sử hỏi đáp.
- Tiêu chí xong: bộ câu hỏi kiểm thử cho câu trả lời nằm trong phạm vi tài liệu đã duyệt; lịch sử hỏi/đáp đọc lại được theo nhóm. Đối chiếu SPEC: AI hỏi đáp, Lưu dữ liệu, Màn hình học sinh.

### M15 — Gợi ý và độ khó thích ứng

Nhóm xin lần lượt các gợi ý đã duyệt. Chặng kế tiếp hiển thị hỗ trợ sớm khi nhóm đã cần gợi ý hoặc được giáo viên chấm dưới 6/10 ở chặng trước. J04 dùng nhật ký tri ân.

- Phụ thuộc: M14; chốt quy tắc thích ứng, giới hạn và bộ tình huống kiểm thử.
- Mục tiêu: AI điều chỉnh cách dẫn dắt cho từng nhóm.
- Việc cần làm: xử lý xin gợi ý, điều chỉnh độ khó theo phản hồi; lưu số lần xin gợi ý.
- Tiêu chí xong: các tình huống kiểm thử cho thấy gợi ý/độ khó thay đổi đúng quy tắc, không vượt kịch bản; đọc lại đúng số lần xin gợi ý. Đối chiếu SPEC: AI thích ứng, Lưu dữ liệu.

### M16 — Giáo viên theo dõi các nhóm

Giáo viên có quyền mở màn hình theo dõi, cập nhật tiến độ, đọc bài nộp và các lượt hỏi đáp/gợi ý của từng nhóm.

- Phụ thuộc: M15; chốt quyền xem dữ liệu và cách cập nhật tiến độ.
- Mục tiêu: giáo viên quan sát được quá trình tham gia.
- Việc cần làm: màn hình theo dõi nhóm, xem câu trả lời, lịch sử hỏi đáp và số lần xin gợi ý.
- Tiêu chí xong: sau thao tác của nhóm kiểm thử, giáo viên xem được tiến độ và các dữ liệu tương tác tương ứng. Đối chiếu SPEC: Theo dõi và báo cáo, Lưu dữ liệu.

### M17 — Kết quả nhóm và báo cáo chuyến đi

Giáo viên chấm bài trên thang 0–10. Báo cáo tổng hợp số chặng, thời gian, gợi ý và điểm; J04 không chấm điểm. Nhóm có thể mở lại kết quả và in bản ghi nhận sau khi hoàn thành chuyến.

- Phụ thuộc: M16; chốt quyền, thời hạn lưu và thông tin báo cáo.
- Mục tiêu: xem lại kết quả học tập sau chuyến đi.
- Việc cần làm: màn hình kết quả nhóm và báo cáo cho giáo viên từ dữ liệu đã lưu.
- Tiêu chí xong: nhóm xem được kết quả của mình; giáo viên xem được báo cáo có tiến độ, điểm, thời gian theo quy tắc đã chốt. Đối chiếu SPEC: Theo dõi và báo cáo, Lưu dữ liệu, Màn hình học sinh.

### M18 — Kiểm tra luồng đầy đủ

Bộ kiểm thử xuyên suốt gồm tải tài liệu, soạn nháp bằng mock, hai vai trò duyệt, tạo chuyến, mã/QR, đổi thiết bị, GPS mô phỏng, nộp bài, hỏi đáp, chấm điểm, báo cáo và hết hạn dữ liệu.

- Phụ thuộc: M17.
- Mục tiêu: xác nhận các phần bắt buộc hoạt động cùng nhau.
- Việc cần làm: chạy luồng tài liệu → soạn → duyệt hai bước → tạo chuyến đi → tham gia → bản đồ/GPS → nhiệm vụ/AI → kết quả/báo cáo; kiểm tra quyền các màn hình.
- Tiêu chí xong: luồng hoàn tất với dữ liệu kiểm thử; đạt toàn bộ tiêu chí SPEC §5 và các quy tắc đã chốt; test/lint pass, ghi nhận kết quả thực tế trước khi đề nghị nghiệm thu.

## Sau M18 — AI Explorer (đã ghi nhận thiết kế, chờ triển khai)

1. **Supervisor và Hint Agent.** Tận dụng gợi ý đã duyệt của M15. Chốt ba cấp Socratic cho chặng thí điểm trong Quest Studio, quy tắc xác nhận trả lời sai và bộ câu hỏi tiếng Việt để kiểm thử điều phối.
2. **Historian Agent.** Tận dụng truy xuất trích đoạn M14. Chốt quy trình Ban quản lý duyệt kho và phạm vi nguồn ghim theo chặng cho `search_verified_archive`. Kiểm thử trích dẫn, câu thiếu căn cứ, trường hợp lộ đáp án và đo số lượt gọi mô hình, độ trễ tại thực địa.
3. **Evaluator Agent (tùy chọn).** Thử nghiệm bài tự luận với rubric và kết quả chấm mẫu của giáo viên. Ảnh hiện vật, cập nhật điểm tự động và huy hiệu triển khai sau khi chốt điều kiện đánh giá, chính sách điểm và xử lý ảnh.

Xem [yêu cầu và tiêu chí nghiệm thu](SPEC.md#8-ai-explorer--đề-xuất-mở-rộng-sau-m18) và [thiết kế AI Explorer](ARCHITECTURE.md#ai-explorer--kiến-trúc-đề-xuất-sau-m18).

## Sau M18 — Quest Studio (đã ghi nhận thiết kế, chờ triển khai)

1. **Kho tư liệu có kiểm duyệt.** Bắt đầu từ tài liệu văn bản M5. Chốt metadata, người duyệt và quyền dùng cho soạn kịch bản hoặc hỏi đáp. Dùng kho này làm nguồn thí điểm cho Historian. Đánh giá parser, OCR và tìm kiếm vector trên cùng bộ tư liệu trước khi chọn công nghệ.
2. **Tạo và rà soát.** Tận dụng luồng JSON và theo dõi chi phí của M6. Thử vòng tạo–rà soát có giới hạn, đối chiếu cảnh báo với đánh giá của chuyên gia và đo thời gian soạn. So sánh phương án điều phối, mô hình và chất lượng Structured Output trước khi chốt.
3. **Kiểm duyệt và bàn giao cho Explorer.** Bổ sung bước admin kiểm tra hồ sơ trước hai bước chuyên gia và giáo viên của M7–M8. Kiểm thử xuất bản theo phiên bản, ghi vết duyệt và ghim snapshot kịch bản, gợi ý, nguồn cho chuyến thí điểm.

Xem [yêu cầu và tiêu chí nghiệm thu](SPEC.md#9-quest-studio--đề-xuất-mở-rộng-sau-m18) và [thiết kế Quest Studio](ARCHITECTURE.md#quest-studio--kiến-trúc-đề-xuất-sau-m18).


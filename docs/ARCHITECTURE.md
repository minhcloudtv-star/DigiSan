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

## AI Explorer — kiến trúc đề xuất sau M18

AI Explorer mở rộng AI Tutor M14 và luồng gợi ý M15. M14 hiện xếp hạng trích đoạn bằng từ khóa từ nguồn đã ghim. DeepSeek chọn trích đoạn khi được cấu hình. M15 hiện mở tuần tự gợi ý đã duyệt theo số lần xin. M17 hiện lưu điểm do giáo viên chấm.

### Supervisor lai (rule-based và LLM nhỏ)

Supervisor chạy phía server trong Next.js. Server lấy nhóm, chuyến và chặng từ phiên đã xác thực, kiểm tra chuyến đang diễn ra và chặng đã mở qua luồng GPS hiện tại trước khi điều phối. Kịch bản ghim theo chặng cung cấp nội dung dẫn chuyện và nhân vật nhập vai.

| Tương tác | Điều phối |
| --- | --- |
| Bấm **Xin gợi ý** | Gọi thẳng `hint_agent` theo quy tắc, không gọi LLM. |
| Nhập câu hỏi tự do | Áp dụng quy tắc chặn trước, sau đó dùng LLM nhỏ để nhận diện câu hỏi lịch sử, xin gợi ý, xin đáp án, lạc đề, thiếu trang nghiêm hoặc chưa rõ. |
| Nộp bài tự luận hoặc ảnh ở nhiệm vụ có rubric | Nếu đã bật Evaluator cho nhiệm vụ, chuyển bài nộp qua luồng chấm. |

Supervisor chuyển câu hỏi lịch sử sang Historian và yêu cầu gợi ý sang Hint. Yêu cầu xin đáp án nhận lời mời dùng gợi ý. Với câu hỏi lạc đề hoặc thiếu trang nghiêm, hệ thống dùng phản hồi có sẵn để hướng nhóm trở lại nhiệm vụ. Khi phân loại chưa rõ, sai định dạng hoặc hết thời gian, hệ thống đề nghị diễn đạt lại hoặc dùng nút gợi ý. Server kiểm tra nhãn hợp lệ và giữ quyền quyết định tuyến. Các agent là mô-đun theo nhiệm vụ trong cùng ứng dụng.

### Ba agent chuyên biệt

**Hint Agent.** Lấy ba cấp gợi ý Socratic được biên soạn trong Quest Studio và duyệt cùng phiên bản nhiệm vụ. Cấp 1 hướng nhóm đến khu vực cần quan sát, cấp 2 gợi chú ý đến chi tiết trên hiện vật hoặc bia ký, cấp 3 đặt câu hỏi dẫn dắt để nhóm tự suy luận. Quy tắc thí điểm đề xuất mở cấp 1, 2 hoặc 3 tương ứng với 0, 1 hoặc từ 2 lần trả lời sai đã được server xác nhận cho nhóm tại chặng. Với nhiệm vụ chưa xác định đúng/sai, tiếp tục mở tuần tự theo số lần xin gợi ý như M15. Chỉ trả nội dung gợi ý đã duyệt và kiểm tra cả ba cấp để tránh tiết lộ đáp án.

**Historian Agent.** Gọi tool chỉ đọc `search_verified_archive` để lấy đoạn trích và mã nguồn. Server cung cấp phạm vi truy vấn từ nhóm, chặng và phiên bản nguồn đã ghim, đồng thời giới hạn kết quả vào tư liệu được Ban quản lý di tích duyệt cho mục đích hỏi đáp. Có thể tận dụng bộ truy xuất từ khóa hiện tại để thử nghiệm. Agent trả lời bằng giọng nhân vật đã duyệt, dẫn nguồn cho các thông tin lịch sử và báo thiếu căn cứ nếu tư liệu chưa đủ. Trong lúc nhiệm vụ còn mở, chỉ cung cấp nội dung được phép hiển thị trước khi hoàn thành để hạn chế lộ đáp án qua cả phần giải thích và đoạn trích. Server kiểm tra mã trích dẫn dựa trên kết quả tool. Câu hỏi và đoạn nguồn được xử lý như dữ liệu. Mô hình chỉ được yêu cầu gọi các tool được server cho phép. [Nghiên cứu về RAG](https://arxiv.org/abs/2005.11401)

**Evaluator Agent (tùy chọn).** Đọc bài tự luận ngắn hoặc ảnh hiện vật và rubric đã duyệt, dùng LLM hoặc Vision để trả nhận xét và đề xuất điểm theo từng tiêu chí. Giáo viên xác nhận các ca thiếu căn cứ hoặc chưa chắc chắn. Server kiểm tra kết quả theo rubric, áp dụng quy tắc điểm và huy hiệu một lần cho mỗi bài nộp đã chốt, kể cả khi yêu cầu được gửi lại. Giáo viên có thể rà soát và điều chỉnh điểm. J04 tiếp tục là nhật ký tri ân và không chấm điểm. Thử nghiệm ảnh cần chốt cách xử lý ảnh có thông tin nhận dạng học sinh và thời hạn lưu trước khi bật.

### Đo hiệu năng

- Giả thuyết giảm 50–60% tổng lượt gọi mô hình được so với phương án gọi mô hình ở mọi tương tác, trên cùng tập tương tác thí điểm. Tính cả lượt phân loại, hỏi đáp, chấm điểm nếu bật và gọi lại. Theo dõi chi phí riêng bằng sổ sử dụng AI hiện có.
- Mục tiêu thử nghiệm dưới 2 giây được đo từ thao tác đến khi phản hồi hiển thị ở phân vị 95 trên mạng thực địa. Báo cáo riêng luồng gợi ý, hỏi đáp và chấm bài nếu bật.

## Quest Studio — kiến trúc đề xuất sau M18

Quest Studio mở rộng luồng M5–M8. Hiện tại M5 lưu tài liệu `.txt`, M6 dùng DeepSeek soạn JSON từ nguồn được chọn, admin phân công chuyên gia ở M7 và giáo viên duyệt hoạt động ở M8. Luồng đề xuất bổ sung kho nguồn đã duyệt theo phiên bản, vòng rà soát tự động và bước kiểm tra hồ sơ của admin trước hai bước duyệt hiện có.

### Lớp 1 — chuẩn bị và duyệt tư liệu

1. Nhập văn bản sẵn có. Với PDF hoặc ảnh tư liệu, dùng trình phân tích tài liệu hoặc OCR để trích xuất văn bản, giữ liên kết tới tệp và trang gốc để người duyệt đối chiếu. Đối chiếu các đoạn OCR chưa rõ trước khi đưa vào kho.
2. Chuẩn hóa mã tài liệu, phiên bản, nguồn gốc, trang hoặc vị trí đoạn trích, phạm vi tổ chức và quyền sử dụng. Phân biệt quyền dùng để soạn kịch bản và quyền trích dẫn cho học sinh qua AI Explorer. Một tài liệu cập nhật tạo phiên bản mới để duyệt.
3. Đưa phiên bản đã được người có thẩm quyền duyệt vào kho tri thức. Truy xuất luôn lọc theo tổ chức, phiên bản, trạng thái duyệt và mục đích sử dụng. AI Explorer chỉ truy xuất tập tài liệu Ban quản lý di tích đã duyệt cho hỏi đáp và đã ghim theo chặng của chuyến.

### Lớp 2 — tạo, rà soát và xuất bản

Lớp này dùng RAG và vòng lặp Evaluator–Optimizer để tạo, rà soát và sửa bản nháp theo nguồn. Quy trình Human-in-the-loop (HITL) bắt đầu khi hồ sơ được chuyển cho admin và kết thúc khi giáo viên duyệt hoạt động.

1. **Tạo bản nháp.** RAG lấy đoạn nguồn phù hợp và giữ thông tin truy vết. AI tạo kịch bản có cấu trúc gồm bối cảnh, nhân vật, nhiệm vụ theo chặng, ba cấp gợi ý Socratic, nguồn và rubric nếu áp dụng. Mỗi nhận định lịch sử cần có đoạn dẫn chứng hoặc được đánh dấu thiếu căn cứ.
2. **Rà soát và chỉnh sửa.** Bước Evaluator của Quest Studio đối chiếu từng nhận định lịch sử với đoạn nguồn, kể cả trong nội dung nhiệm vụ và gợi ý. Kết quả nêu vị trí, căn cứ và lý do nếu nguồn thiếu hoặc mâu thuẫn. Bước tạo sửa theo nhận xét rồi rà lại. Giới hạn số vòng, thời gian và chi phí. Nếu vẫn còn nghi vấn khi hết giới hạn, lưu báo cáo và chuyển người duyệt. Người duyệt xử lý từng mục bằng cách bổ sung nguồn đã duyệt, sửa hoặc loại bỏ nhận định trước khi xuất bản.
3. **Kiểm duyệt ba tầng.** Admin kiểm tra hồ sơ, nguồn gốc, quyền sử dụng và phân công chuyên gia. Chuyên gia lịch sử đối chiếu căn cứ, xác nhận nội dung lịch sử hoặc yêu cầu sửa hay từ chối. Giáo viên xác nhận độ phù hợp của nhiệm vụ, gợi ý và rubric. Thay đổi nguồn hoặc nội dung lịch sử đưa phiên bản về bước chuyên gia. Thay đổi hoạt động yêu cầu giáo viên duyệt lại và kiểm tra xem có thêm nhận định lịch sử cần chuyên gia xem hay không.
4. **Xuất bản cho AI Explorer.** Server kiểm tra JSON theo hợp đồng có phiên bản, tính hợp lệ của tham chiếu đến từng đoạn nguồn, kết quả xử lý cảnh báo và quyết định duyệt của đúng phiên bản. Tận dụng lịch sử duyệt, revision, fingerprint và cơ chế ghim snapshot theo chuyến. Explorer chỉ đọc kịch bản và nguồn đã xuất bản theo snapshot của chuyến. Dữ liệu dành cho người duyệt, đáp án và tiêu chí chấm nội bộ được giữ phía server theo quyền của từng luồng.

### Công nghệ để thử nghiệm

- Thử truy xuất từ khóa trên PostgreSQL với nguồn duyệt trước, rồi so sánh với tìm kiếm vector kèm metadata. Chọn parser, OCR và giải pháp vector dựa trên độ đúng khi đọc tên riêng, niên đại và khả năng tìm đúng đoạn trên bộ tư liệu thí điểm.
- LangGraph là ứng viên điều phối vòng tạo–rà soát. Nếu thử `interrupt()` cho các điểm chờ duyệt, dùng checkpoint bền vững để tiếp tục sau khi khởi động lại. Quyền, phiên bản và quyết định duyệt vẫn được xác minh ở server từ dữ liệu ứng dụng. [LangGraph Interrupts](https://docs.langchain.com/oss/javascript/langgraph/interrupts)
- Dùng DeepSeek hiện tại làm mốc so sánh. Đánh giá Gemini Pro và Claude Sonnet theo độ đúng căn cứ, tỷ lệ phát hiện nhận định thiếu nguồn, khả năng xuất JSON và chi phí trên cùng bộ tư liệu. Structured Output ràng buộc định dạng. Server vẫn kiểm tra tham chiếu và chuyên gia vẫn đối chiếu ý nghĩa với nguồn. [Gemini Structured Output](https://ai.google.dev/gemini-api/docs/structured-output) · [Claude Structured Outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs)

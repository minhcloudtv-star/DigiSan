# AI HERITAGE – Smart Heritage Learning Platform

## 1. Mục tiêu và người dùng

- Web app giúp tiếp cận sự kiện lịch sử trực quan, giảm nhàm chán và bối rối về lộ trình khi tham quan di tích.
- Học sinh đi theo đoàn trường là người dùng chính; mỗi nhóm dùng chung một thiết bị.
- Giáo viên, nhà trường và đơn vị giáo dục tổ chức, quản lý hoạt động.
- AI dẫn dắt nhiệm vụ theo cốt truyện đã chuẩn hóa, hỗ trợ tìm hiểu lịch sử qua câu hỏi.

## 2. Tính năng theo mức ưu tiên

### Bắt buộc — bản đầu

- Tài khoản cho người phụ trách; học sinh tham gia nhóm bằng mã hoặc QR, không cần tài khoản riêng.
- Quản lý nhà trường, giáo viên, lớp và chuyến đi.
- Tải tài liệu lịch sử có sẵn; AI hỗ trợ soạn cốt truyện và nhiệm vụ.
- Duyệt hai bước: chuyên gia duyệt nội dung lịch sử, giáo viên điều chỉnh hoạt động phù hợp với học sinh trước khi sử dụng.
- Bản đồ và GPS xác nhận vị trí để mở nhiệm vụ.
- Học theo nhóm qua nhiệm vụ gắn với cốt truyện.
- AI dẫn chuyện, hỏi đáp trong tài liệu đã duyệt; điều chỉnh gợi ý và độ khó theo phản hồi của nhóm, trong giới hạn kịch bản đã duyệt.
- Lưu kết quả nhóm và quá trình tương tác: tiến độ, câu trả lời, điểm, thời gian, lịch sử hỏi đáp và số lần xin gợi ý.
- Màn hình học sinh: tham gia nhóm, bản đồ, nhiệm vụ/chat AI, kết quả.
- Màn hình người phụ trách: tạo chuyến đi, theo dõi nhóm, báo cáo; quản lý tài liệu, kịch bản, duyệt nội dung, nhà trường, giáo viên và lớp.

### Nên có

- **Evaluator Agent (đề xuất sau M18):** phản hồi sớm cho bài tự luận ngắn hoặc ảnh hiện vật theo tiêu chí chấm đã duyệt. Điểm và huy hiệu cập nhật theo quy tắc của nhiệm vụ sau khi kết quả được chốt. Giáo viên rà soát các ca cần xác nhận.

### Để sau

- AR/VR, tái hiện 3D, phục vụ khách du lịch tự do, đa ngôn ngữ.
- Thanh toán, bán vé, tích hợp hệ thống nhà trường, chế độ mất mạng.

## 3. Luồng người dùng chính

### Chuẩn bị nội dung

- Bước 1: Người phụ trách có tài khoản đưa tài liệu lịch sử vào hệ thống.
- Bước 2: AI hỗ trợ soạn cốt truyện và nhiệm vụ từ tài liệu.
- Bước 3: Chuyên gia duyệt nội dung lịch sử.
- Bước 4: Giáo viên điều chỉnh hoạt động cho học sinh và hoàn tất bước duyệt trước khi sử dụng.

### Tổ chức và tham quan

- Bước 1: Giáo viên đăng nhập, tạo chuyến đi và chọn kịch bản đã duyệt.
- Bước 2: Mỗi nhóm dùng một thiết bị, nhập mã hoặc quét QR để tham gia.
- Bước 3: Nhóm xem bản đồ và di chuyển tới điểm nhiệm vụ.
- Bước 4: GPS xác nhận vị trí; hệ thống mở nhiệm vụ tương ứng.
- Bước 5: AI dẫn chuyện, giao nhiệm vụ; nhóm trả lời, hỏi thêm hoặc xin gợi ý.
- Bước 6: AI điều chỉnh cách dẫn dắt và độ khó trong giới hạn kịch bản đã duyệt.
- Bước 7: Giáo viên theo dõi tiến độ; nhóm xem kết quả, giáo viên xem báo cáo sau chuyến đi.

## 4. Mô hình dữ liệu

- Các đối tượng và trường nghiệp vụ dưới đây mô tả thông tin đã xác nhận; chưa chốt schema, kiểu dữ liệu hoặc ràng buộc DB.
- **Tài khoản người phụ trách:** vai trò, nhà trường/đơn vị liên quan; thông tin đăng nhập chưa chốt.
- **Nhà trường/đơn vị giáo dục:** giáo viên, lớp, chuyến đi liên quan; trường hồ sơ chưa chốt.
- **Lớp:** nhà trường, giáo viên và chuyến đi liên quan; trường hồ sơ chưa chốt.
- **Tài liệu lịch sử:** nội dung tài liệu dùng làm căn cứ xây dựng kịch bản.
- **Kịch bản:** tài liệu nguồn, cốt truyện, nhiệm vụ, nội dung duyệt của chuyên gia, điều chỉnh của giáo viên, trạng thái duyệt hai bước.
- **Điểm tham quan:** vị trí GPS, nhiệm vụ gắn với điểm.
- **Nhiệm vụ:** kịch bản, điểm tham quan, nội dung, câu hỏi, gợi ý và giới hạn điều chỉnh đã duyệt.
- **Chuyến đi:** giáo viên phụ trách, lớp/nhà trường liên quan, kịch bản, các nhóm tham gia.
- **Nhóm:** tên nhóm, chuyến đi, mã/QR tham gia, tiến độ, điểm, thời gian thực hiện.
- **Kết quả nhiệm vụ:** nhóm, nhiệm vụ, câu trả lời, trạng thái hoàn thành, điểm, thời gian, số lần xin gợi ý.
- **Lịch sử tương tác:** nhóm, nhiệm vụ liên quan, câu hỏi của nhóm, phản hồi của AI.

## 5. Tiêu chí hoàn thành cho tính năng bắt buộc

- **Đăng nhập và tham gia:** người phụ trách có thể đăng nhập; nhóm dùng mã/QR của chuyến đi để tham gia trên một thiết bị mà không tạo tài khoản học sinh.
- **Quản lý tổ chức:** người có quyền có thể quản lý nhà trường, giáo viên, lớp và các chuyến đi liên quan; ma trận quyền cần chốt trước khi kiểm thử quyền truy cập.
- **Tài liệu và soạn kịch bản:** người phụ trách tải được tài liệu thuộc định dạng được chấp thuận; AI tạo được bản nháp cốt truyện và nhiệm vụ từ tài liệu đó. Định dạng chưa chốt.
- **Duyệt nội dung:** kịch bản chưa qua đủ hai bước không thể được sử dụng cho chuyến đi; kịch bản hoàn tất hai bước có thể được giáo viên chọn.
- **Bản đồ/GPS:** nhóm xem được điểm nhiệm vụ trên bản đồ; nhiệm vụ chỉ mở khi vị trí đáp ứng điều kiện GPS đã thống nhất. Ngưỡng và sai số cần chốt.
- **Nhiệm vụ theo cốt truyện:** nhóm mở nhiệm vụ đủ điều kiện, xem nội dung, gửi câu trả lời và thấy tiến độ được cập nhật.
- **AI hỏi đáp:** với bộ câu hỏi kiểm thử từ tài liệu đã duyệt, câu trả lời nằm trong phạm vi tài liệu; cách xử lý câu hỏi ngoài phạm vi cần chốt.
- **AI thích ứng:** với các phản hồi nhóm khác nhau trong bộ tình huống kiểm thử, AI thay đổi gợi ý/độ khó theo quy tắc được duyệt và không vượt giới hạn kịch bản. Quy tắc và bộ tình huống cần chốt.
- **Lưu dữ liệu:** sau khi nhóm trả lời, hỏi AI hoặc xin gợi ý, giáo viên xem lại được câu trả lời, lịch sử hỏi đáp và số lần xin gợi ý; kết quả có tiến độ, điểm và thời gian theo quy tắc được thống nhất.
- **Theo dõi và báo cáo:** giáo viên xem được tiến độ từng nhóm trong chuyến đi và báo cáo kết quả sau chuyến đi; nhóm xem được kết quả của mình.
- **Màn hình học sinh:** sau khi tham gia nhóm, học sinh mở được bản đồ, nhiệm vụ/chat AI và kết quả nhóm.
- **Màn hình người phụ trách:** người được phân quyền mở được màn hình tạo chuyến đi, theo dõi nhóm, báo cáo, tài liệu/kịch bản, duyệt và quản lý trường/giáo viên/lớp; quyền cụ thể cần chốt.

## 6. Ngoài phạm vi bản đầu

- AR/VR và tái hiện lịch sử 3D.
- Trải nghiệm dành cho khách du lịch tự do; đa ngôn ngữ.
- Thanh toán, bán vé, tích hợp hệ thống nhà trường.
- Chế độ hoạt động khi mất mạng.

## 7. Tech stack hiện tại

- Next.js, TypeScript và Tailwind CSS phục vụ giao diện. Next.js xử lý nghiệp vụ phía server, kể cả kiểm tra điều kiện GPS để mở nhiệm vụ.
- PostgreSQL lưu tổ chức, chuyến đi, nhóm, nội dung và kết quả.
- DeepSeek được gọi qua `fetch`. AI Tutor hiện tìm theo từ khóa trong tài liệu đã ghim cho chuyến.
- Playwright kiểm thử luồng người dùng trên Chromium ở cấu hình máy tính và điện thoại.
- Thiết kế AI Explorer ở mục 8 có thể thử nghiệm trên nền hiện tại. Việc mở rộng công nghệ truy xuất sẽ được xem xét dựa trên kết quả thí điểm.

## 8. AI Explorer — đề xuất mở rộng sau M18

AI Explorer hướng nhóm chủ động quan sát hiện vật và giải mã nhiệm vụ tại điểm tham quan. Khi nhóm mở chặng bằng GPS, hệ thống dùng bối cảnh và nhân vật của kịch bản đã duyệt để dẫn chuyện, gợi ý và trả lời.

| Thành phần | Yêu cầu |
| --- | --- |
| **Supervisor** | Nút **Xin gợi ý** vào thẳng luồng gợi ý. Câu hỏi tự do qua kiểm tra theo quy tắc và phân loại bằng LLM nhỏ. Câu hỏi lạc đề, thiếu trang nghiêm hoặc xin đáp án được hướng về nhiệm vụ bằng phản hồi phù hợp. |
| **Hint Agent** | Chọn trong ba cấp gợi ý Socratic đã duyệt trong Quest Studio, dựa trên số lần trả lời sai được xác nhận. Khi nhiệm vụ chưa xác định đúng/sai, mở tuần tự theo số lần xin. Mỗi cấp hướng nhóm quan sát hoặc suy luận tại điểm và giữ kín đáp án. |
| **Historian Agent** | Giải đáp theo giọng nhân vật và dẫn nguồn. Chỉ dùng đoạn trích từ tư liệu được Ban quản lý di tích duyệt cho mục đích hỏi đáp, đúng phiên bản nguồn của chuyến. Báo thiếu căn cứ khi kho nguồn không hỗ trợ câu trả lời. |
| **Evaluator Agent (tùy chọn)** | Đánh giá bài tự luận ngắn hoặc ảnh hiện vật theo rubric đã duyệt. Phản hồi theo từng tiêu chí, chuyển ca chưa chắc chắn cho giáo viên và áp dụng điểm, huy hiệu theo kết quả đã chốt. J04 giữ nhật ký tri ân không chấm điểm. |

### Tiêu chí nghiệm thu cho phần mở rộng

- Kiểm thử nút gợi ý đi đúng tuyến với 0 lượt gọi LLM, gợi ý lên cấp đúng trạng thái nhóm và các ca xin đáp án không làm lộ đáp án qua gợi ý, chat hoặc trích đoạn.
- Bộ câu hỏi thí điểm bao gồm câu đúng phạm vi, lạc đề, thiếu trang nghiêm, thiếu nguồn và yêu cầu dùng nguồn ngoài phạm vi. Kiểm tra điều phối, giọng nhập vai và căn cứ của câu trả lời, kể cả khi mô hình không phản hồi.
- Nếu bật Evaluator, đối chiếu kết quả với bài mẫu do giáo viên chấm. Kiểm tra ca đưa về giáo viên, gửi lại cùng bài và điều chỉnh điểm. Mỗi bài đã chốt chỉ được tính một lần.
- Đo giả thuyết giảm 50–60% lượt gọi mô hình và mục tiêu phản hồi dưới 2 giây tại thực địa theo cách đo trong [kiến trúc AI Explorer](ARCHITECTURE.md#ai-explorer--kiến-trúc-đề-xuất-sau-m18).

## 9. Quest Studio — đề xuất mở rộng sau M18

Quest Studio giúp giáo viên và cán bộ di tích chuyển tư liệu thành kịch bản tham quan trong ứng dụng mà không cần lập trình. Mục tiêu thí điểm là hoàn thành một kịch bản mẫu trong vài giờ. Đo tổng thời gian từ khi nhập tư liệu đến khi xuất bản, ghi riêng thời gian thao tác và thời gian chờ duyệt.

| Lớp | Yêu cầu |
| --- | --- |
| **1. Chuẩn bị tài liệu** | Nhập và chuẩn hóa tư liệu, lưu liên kết đến bản gốc, phiên bản và quyền sử dụng. Người có thẩm quyền kiểm tra tư liệu trước khi đưa vào kho dùng cho RAG. |
| **2. Tạo, rà soát và xuất bản** | AI tạo bản nháp từ kho đã duyệt, đối chiếu từng nhận định với đoạn nguồn gốc và sửa qua vòng lặp có giới hạn. Admin kiểm tra hồ sơ và quyền sử dụng, chuyên gia duyệt lịch sử, giáo viên duyệt hoạt động. AI Explorer sử dụng đúng phiên bản đã qua ba tầng và được xuất bản cho chuyến. |

### Tiêu chí nghiệm thu cho phần mở rộng

- Với bộ tư liệu mẫu, người duyệt truy ngược từ nhận định đến đúng đoạn và phiên bản gốc. Nguồn chưa duyệt hoặc ngoài phạm vi sử dụng không xuất hiện trong kết quả truy xuất.
- Chuyên gia chấm bộ mẫu gồm nhận định có căn cứ, thiếu căn cứ, mâu thuẫn và trường hợp OCR đọc sai tên riêng hoặc niên đại. Đo tỷ lệ AI phát hiện các lỗi đó và kiểm tra mọi cảnh báo lịch sử đã được xử lý trước khi xuất bản.
- Kiểm thử bỏ qua tầng duyệt, duyệt sai vai trò, thay đổi phiên bản sau duyệt và gửi lại quyết định. Kiểm tra Explorer đọc đúng kịch bản, gợi ý và nguồn đã ghim, đồng thời giữ kín đáp án và rubric nội bộ đối với học sinh.

Xem [kiến trúc Quest Studio](ARCHITECTURE.md#quest-studio--kiến-trúc-đề-xuất-sau-m18).


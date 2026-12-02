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

- Chưa có tính năng nào được xác nhận ở mức này.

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

## 7. Tech stack đề xuất — chưa xác nhận

- **Next.js, TypeScript, Tailwind CSS:** xây dựng giao diện web app cho học sinh và người phụ trách.
- **Python, FastAPI:** triển khai nghiệp vụ backend và tích hợp AI.
- **PostgreSQL:** lưu dữ liệu tổ chức, chuyến đi, nhóm, nội dung và kết quả.
- **pgvector và LLM/RAG:** tìm kiếm tài liệu liên quan để hỗ trợ AI trả lời dựa trên nguồn được duyệt.
- **PostGIS:** hỗ trợ kiểm tra vị trí GPS và khoảng cách tới điểm nhiệm vụ.
- **Vitest, Playwright, pytest:** đề xuất kiểm thử giao diện, luồng người dùng và backend; chưa được xác nhận.
- Nhà cung cấp LLM, bản đồ và dịch vụ triển khai chưa chốt.


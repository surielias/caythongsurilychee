# Cây thông Noel 3D bằng ký tự ASCII

Tán cây hiện dần, từng vòng kim tuyến quấn quanh cành rồi các quả châu và năm hộp quà lần lượt xuất hiện. Trang vẽ lại cảnh 3D trên lưới 180 × 96 ký tự và tự điều chỉnh theo màn hình.

[Mở cây thông](https://surielias.github.io/caythongsurilychee/) · [Soạn thư gửi qua Gmail](https://noel-ascii-3d-vl7.meo-moe-4301.chatgpt.site/gui)

## Thư Giáng sinh

1. Chọn **Viết thư** rồi **Gửi qua Gmail**. Đăng nhập ChatGPT và cho phép dùng Gmail của chính bạn khi được hỏi.
2. Điền tên, email người nhận và lời chúc. Bấm **Gửi bằng Gmail của tôi**. Khi Gmail xác nhận, thư tan thành hạt sáng bay lên ngôi sao. Nếu có yêu cầu kết nối, hãy quay lại và bấm gửi sau khi cấp quyền.
3. Người nhận mở link trong email, chạm một trong năm hộp quà rồi nhập tên đã ghi. Ví dụ, với **Đỗ Ánh**, có thể nhập **do anh**. Người nhận không phải đăng nhập.

**Tạo link** cho phép tự chia sẻ mà không dùng Gmail. Nếu trình duyệt chặn sao chép, bạn có thể lấy lại link bằng cách chạm vào ngôi sao. **Cho mình** vẫn giữ thư trên thiết bị.

## Chạy trên máy

Chạy lệnh dưới đây trong thư mục chứa `index.html`, sau đó mở [localhost:8000](http://localhost:8000).

```sh
python -m http.server 8000
```

Trang dùng HTML, CSS, JavaScript và Canvas 2D. Có thể đưa thẳng thư mục chứa trang lên máy chủ web tĩnh hỗ trợ HTTPS.

## Tương tác

- Kéo ngang hoặc dùng hai phím mũi tên để xoay cây. Chạm lên cành hoặc hộp quà để tạo tia sáng.
- Chọn **Viết thư** hoặc chạm vào ngôi sao. Khi gửi, phong thư tan thành những hạt sáng bay lên ngôi sao. Chạm lại vào sao để đọc thư, xem lại hiệu ứng hoặc xóa từng thư.
- Chọn **Nhạc** để bật đoạn nhạc từ video hoặc dán link YouTube. Trình phát hỗ trợ đường dẫn video thông thường, YouTube Music, Shorts, đường dẫn rút gọn và danh sách phát. Một số video giới hạn quyền nhúng. Khi đó có thể chọn **Mở trên YouTube**.
- Chọn **Hình nền** để đổi cảnh, dùng ảnh trên máy, chỉnh độ tối và bật hoặc tắt tuyết.
- Dùng phím cách để tạm dừng hoặc tiếp tục chuyển động, R để xem lại, F để mở toàn màn hình nếu trình duyệt hỗ trợ. L mở thư, M mở nhạc và B mở hình nền. Trình phát YouTube có nút điều khiển riêng.

## Dữ liệu và tài nguyên

Thư cá nhân và thư tạo link được lưu trong localStorage trên trình duyệt hiện tại. Người dùng chung hồ sơ trình duyệt có thể đọc được chúng. Với Gmail, trang chỉ giữ bản sao thư đã gửi trong bộ nhớ cho đến khi tải lại. Trong lúc đăng nhập, bản nháp được giữ tạm trong sessionStorage của tab để khôi phục khi quay lại. Ảnh nền cá nhân chỉ được xử lý trong bộ nhớ. YouTube chỉ tải khi chọn phát.

Nội dung được mã hóa trong phần sau dấu # của link. Tên dùng để mở thư có thể bị đoán. Không dùng cho thông tin nhạy cảm. Người có link và biết tên có thể đọc lại thư, kể cả sau khi bạn xóa bản trên thiết bị. Trang không có chức năng thu hồi link hay tìm thư theo tên.

Phần gửi thư chạy riêng trên máy chủ có xác thực. Gmail nhận địa chỉ đích và link qua kết nối của chính người gửi. Máy chủ lưu dấu băm để chống gửi trùng và trạng thái gửi. Không ghi địa chỉ, đường link hay nội dung thư vào cơ sở dữ liệu. Khi không chắc thư đã gửi hay chưa, hãy kiểm tra mục **Đã gửi** của Gmail trước khi thử lại.

Noto Serif được đóng gói kèm trang với bộ ký tự tiếng Việt, theo [giấy phép SIL Open Font License](FONT-LICENSE.txt).

Hiệu ứng lấy cảm hứng từ video của @buildmeri. Đoạn âm thanh Last Christmas trích từ video tham chiếu dùng cho bản riêng tư. Nếu chia sẻ công khai, hãy thay bằng nhạc có quyền sử dụng phù hợp.

## Cấu trúc

| Tệp | Nội dung |
| --- | --- |
| `render.js` | Phép chiếu, độ sâu và bảng ký tự theo độ sáng |
| `tree.js`, `ornaments.js` | Cành thông, ngôi sao, kim tuyến, quà và vị trí các quả châu |
| `magic.js` | Phong thư, hạt sáng, quầng sáng và các tia lấp lánh |
| `landscape.js` | Bầu trời, rừng thông, cực quang và hình nền |
| `ui.js`, `youtube.js` | Hộp thoại, lưu thư và trình phát nhạc |
| `letters.js`, `gift.js` | Soạn thư, đăng nhập, mã hóa và mở hộp quà |
| `main.js` | Đồng hồ hoạt ảnh, tuyết và điều khiển cảm ứng, chuột, bàn phím |

## Máy chủ gửi Gmail

Thư mục [`_sender`](_sender) chứa mã máy chủ, mẫu cấu hình, lược đồ D1 và kiểm thử. GitHub Pages phục vụ giao diện tĩnh. Máy chủ gửi thư dùng danh tính và quyền Gmail của từng khách đăng nhập trên ChatGPT Sites.

Để kiểm thử trên máy với Node 24, chạy từ thư mục gốc của kho mã.

```sh
mkdir -p _sender/web _sender/.openai
cp *.js *.html *.m4a *.woff *.css FONT-LICENSE.txt _sender/web/
cd _sender
cp hosting.example.json .openai/hosting.json
npm run build
npm run validate
node --test test/mail.test.mjs
```

Các bài kiểm thử dùng Gmail mô phỏng và SQLite trong bộ nhớ. Khi triển khai bản riêng, cần thay mã dự án mẫu, kiểm tra quyền dùng Gmail, thay đường dẫn web trong `gift.js` và `_sender/worker/server.mjs`, rồi triển khai phần máy chủ riêng. Không đưa khóa truy cập vào kho mã.

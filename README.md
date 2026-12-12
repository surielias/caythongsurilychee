# Cây thông Noel 3D bằng ký tự ASCII

Tán cây hiện dần, từng vòng kim tuyến quấn quanh cành rồi các quả châu và năm hộp quà lần lượt xuất hiện. Trang vẽ lại cảnh 3D trên lưới 180 × 96 ký tự và tự điều chỉnh theo màn hình.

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

Thư được lưu bằng localStorage của trình duyệt trên thiết bị đang dùng. Người dùng chung hồ sơ trình duyệt có thể đọc được thư. Xóa dữ liệu trang sẽ xóa thư. Ảnh cá nhân chỉ được xử lý trong bộ nhớ của tab. Trình phát YouTube chỉ tải khi có yêu cầu phát. Trang không có máy chủ thu thập thư hoặc ảnh.

Hiệu ứng lấy cảm hứng từ video của @buildmeri. Đoạn âm thanh Last Christmas trích từ video tham chiếu dùng cho bản riêng tư. Nếu chia sẻ công khai, hãy thay bằng nhạc có quyền sử dụng phù hợp.

## Cấu trúc

| Tệp | Nội dung |
| --- | --- |
| `render.js` | Phép chiếu, độ sâu và bảng ký tự theo độ sáng |
| `tree.js`, `ornaments.js` | Cành thông, ngôi sao, kim tuyến, quà và vị trí các quả châu |
| `magic.js` | Phong thư, hạt sáng, quầng sáng và các tia lấp lánh |
| `landscape.js` | Bầu trời, rừng thông, cực quang và hình nền |
| `ui.js`, `youtube.js` | Hộp thoại, lưu thư và trình phát nhạc |
| `main.js` | Đồng hồ hoạt ảnh, tuyết và điều khiển cảm ứng, chuột, bàn phím |
